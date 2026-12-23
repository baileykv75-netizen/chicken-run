// Late escort reward: a genuine two-bird combination can momentarily break
// the front of one nearby current pack. No global slow, extra shot, kill or
// reward. A solo guardian can still bank every egg with the original rules.
function phase72SquadRelay(opener,finisher,hit){
  const egg=phase5.carried,outing=phase5.encounter;
  if(!egg||!outing||outing.relayBreak||!hit?.phase5Ambush||hit.phase6Run!==phase5.runs||
      !hit.phase6Order||opener===finisher||!player||state!=='playing')return false;
  const safe=phase5SafeCount();
  // Keeping two companions deployed reduces the safe counter. Do not
  // make that choice postpone their late chapter until after ten trips.
  if(Math.max(safe,phase5.deliveries)<6||safe>8||distanceSquared(player,hit)>285**2)return false;
  const available=c=>c&&!c.lost&&!c.carriedBy&&!c.atCoop&&!c.scouting&&c.health>0&&
    distanceSquared(player,c)<300**2;
  if(!available(opener)||!available(finisher))return false;
  // The other foxes have to be part of the same attack and in sight.
  // Do not interrupt an elite, a fox already stunned, or a live abduction.
  const pack=hit.phase6Order.pack;
  let near=null,other=null,best=164**2,second=164**2;
  for(const fox of foxes){
    if(fox===hit||fox.dead||fox.health<=0||fox.carrying||fox.phase4gKind||fox.phase8BruteTell||
        fox.phase6Run!==phase5.runs||fox.phase6Order?.pack!==pack||!fox.phase5Ambush||
        (fox.stunnedFor||0)>=.35||distanceSquared(player,fox)>285**2)continue;
    const d=distanceSquared(hit,fox);
    if(d>=second||!phase4jLineClear(fox.x,fox.y,hit.x,hit.y,5))continue;
    if(d<best){other=near;second=best;near=fox;best=d;}
    else {other=fox;second=d;}
  }
  if(!near)return false;
  outing.relayBreak=true;
  phase5RunStats.relayBreaks++;
  near.stunnedFor=Math.max(near.stunnedFor||0,1.05);
  if(other)other.stunnedFor=Math.max(other.stunnedFor||0,1.05);
  phase5RolePing(near,'协防·逼停','#e5dfa5','squad-break',true);
  // Actual attack warnings and existing rescue guidance get priority.
  if(!outing.warning&&!(phase6.tacticImmediate&&elapsed<phase6.tacticUntil))
    phase6Tactic('双鸡协防 · 追兵停了一拍，快带蛋通过',1.28,true);
  return true;
}

// Midgame refit advice stays in the coop, using the actual living roster,
// contribution and spendable gold rather than changing combat or handing out
// a free kit. Once the late phase starts, coordination hints take precedence.
function phase72SquadRefitTip(deployed){
  const ready=deployed.filter(c=>!c.carriedBy&&!c.scouting&&c.health>0&&c.equipment?.length&&
    phase13CoopCanGather(c)&&phase13EscortCredits.has(c));
  const hurt=ready.find(c=>c.health<c.maxHealth*.4&&phase5.gold>=phase13CarePrice(c));
  if(hurt)return phase72ChickName(hurt)+'伤得很重：先点「治伤」，再出战。';
  // Prefer the bird that has actually taken more damage. Preserve its kit
  // and tell the player the existing recall/refit/deploy sequence.
  ready.sort((a,b)=>a.health/a.maxHealth-b.health/b.maxHealth||a.id-b.id);
  for(const c of ready){
    const name=phase72ChickName(c),items=phase5ChickItems(c);
    const armor=PHASE5_GEAR_BY_ID.armor;
    if(c.trainingLevel===1&&items.length<4&&!items.some(i=>i.id==='armor')){
      const spare=phase5Arsenal.items.find(i=>i.id==='armor'&&i.ownerId===null&&i.level<=c.trainingLevel);
      if(spare)return '整备建议 · '+name+'：留守→从背包装铁壁装甲（已有）→出战。';
      if(phase5.gold>=armor.cost)return '整备建议 · '+name+'：留守→购买并装上铁壁装甲（'+armor.cost+'金，生命上限+30）→出战。';
    }
    if(c.trainingLevel===1&&phase5.gold>=35)
      return '整备建议 · '+name+'：留守→升级小鸡（35金，生命上限+60）→出战。';
    const slot=items.find(i=>i.level<c.trainingLevel&&i.level<3&&phase5.gold>=(i.level===1?25:55));
    if(slot)return '整备建议 · '+name+'：留守→强化'+PHASE5_GEAR_BY_ID[slot.id].name+'（'+(slot.level===1?25:55)+'金）→出战。';
  }
  return '';
}

// Show readiness in the coop roster, not as another warning on the field.
// Count actual gear on living, nearby escorts; a distant or downed bird
// cannot fill a role just because it is still listed under "deployed".
function phase72SquadBenchTip(deployed){
  const safe=phase5SafeCount();
  const progress=Math.max(safe,phase5.deliveries);
  if(safe>=8)return '';
  if(progress<6)return progress>=3?phase72SquadRefitTip(deployed):'';
  let offered=0,active=0;
  const openingKits=['frost','pulse','hookbow','armor'];
  for(const c of deployed){
    if(c.carriedBy||c.scouting||c.health<=0||!phase5WithinRecallRange(c))continue;
    const items=phase5ChickItems(c);
    if(items.length)active++;
    const roles=Number(items.some(i=>openingKits.includes(i.id)))|
      (items.some(i=>PHASE5_GEAR_BY_ID[i.id].category==='火力')?2:0)|
      (items.some(i=>i.id==='gravity')?4:0)|(items.some(i=>i.id==='grenade')?8:0);
    // Check earlier birds before pooling this one. One chick carrying
    // both roles cannot count as its own partner.
    // The gravity pull doesn't mark an opening. Only a teammate's grenade
    // can exploit its separate pull marker; a rifle alone does not qualify.
    if((roles&4&&offered&8)||(roles&8&&offered&4))
      return '双鸡已就位：引力核心拉拢追兵，爆裂榴弹接上群攻才有机会逼停同队追兵。';
    if((roles&1&&offered&2)||(roles&2&&offered&1))
      return '双鸡已就位：返程别甩开小队。控制与火力接上，才有机会逼停同队追兵。';
    offered|=roles;
  }
  const hurt=deployed.find(c=>c.equipment?.length&&!c.carriedBy&&c.health>0&&
    c.health<c.maxHealth*.4&&phase5WithinRecallRange(c));
  if(hurt)return phase72ChickName(hurt)+'带伤出战。可以先治伤；缺位时也能换一只出战，不必硬撑。';
  if(active===0)return '目前没有带装备的小鸡跟在身边。想练协防，先给两只小鸡配装，再让它们出战。';
  if(active===1){
    if((offered&2)&&!(offered&1)&&!(offered&4))
      return '协防少一只控场鸡。等掉队的跟上或救回同伴；若需补位，在「购买装备→控制」选冰霜，交给另一只小鸡。';
    if((offered&1)&&!(offered&2)&&!(offered&4))
      return '协防少一只火力鸡。等掉队的跟上或救回同伴；若需补位，在「购买装备→火力」选机铳，交给另一只小鸡。';
    return '返程少一只可配合的小鸡。等掉队的跟上、救回被叼走的，或在留守栏选一只带装备的替补。';
  }
  if(offered&4)return '想用引力核心打协防？给另一只小鸡装爆裂榴弹，等追兵聚拢后接上群攻。';
  return '试试双鸡搭配：把控制和火力分给不同小鸡，例如冰霜装一只、连发机铳装另一只。';
}
