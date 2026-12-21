// Phase 5D: independent four-slot combat behaviors, HP effects and controls.
// All catalog entries have a real activation or passive effect.
let phase5Decoys=[],phase5BurnZones=[],phase5Traps=[],phase10Scythes=[];
// Only deployed, living chicks contribute. These counters describe actual plays,
// not equipment purchases; use them to explain a run after returning home.
const phase5RoleStats={interrupts:0,guards:0,punishes:0,damage:0,kills:0,controls:0,snares:0,rescues:0,healed:0,boosted:0,salvaged:0};
let phase13EscortCredits=new WeakMap();
function phase13Credit(chick,kind,amount=1){
  if(!(amount>0))return;
  phase5RoleStats[kind]+=amount;
  if(!chick)return;
  let stats=phase13EscortCredits.get(chick);
  if(!stats){stats=Object.create(null);phase13EscortCredits.set(chick,stats);}
  stats[kind]=(stats[kind]||0)+amount;
}
// Keep the currency unit next to the amount in narrow cards and summaries.
const phase14SalvagerText=gold=>'磁环 +'+gold+'\u00a0金';
function phase13EscortReceipt(chick){
  const stats=phase13EscortCredits.get(chick);
  if(!stats)return '';
  const labels=[['rescues','救回'],['kills','击退'],['guards','掩护'],['interrupts','打断'],['snares','截逃'],
    ['healed','战斗治疗'],['boosted','旗阵加伤'],['controls','牵制'],['punishes','追击']];
  const skills=labels.filter(([key])=>stats[key]>=1).map(([key,title])=>title+' '+Math.round(stats[key]));
  const money=stats.salvaged?phase14SalvagerText(stats.salvaged):'';
  if(money)return [...skills.slice(0,1),money].join(' · ');
  return skills.slice(0,2).join(' · ')||(stats.damage>=1?'伤害 '+Math.round(stats.damage):'');
}
let phase10GearContext=null;
let phase10SquadTrip={...phase5RoleStats};
let phase14BannerCueAt=new WeakMap();
let phase10SquadSignals=new WeakMap(),phase13FinisherText=new WeakMap();
let phase13TeamRelays=0,phase13LastRelay=null;
let phase14GravityPulls=new WeakMap();
const PHASE10_TEAM_INK=Object.freeze({
  rotary:'#ffedaa',sniper:'#fff3d1','storm-spear':'#b3daf6',frost:'#c4ecf8',
  pulse:'#b9e0f3',hammer:'#e7bfa0',orbit:'#dadad0',gravity:'#d7c4e8',timeslow:'#c2dfce',banner:'#edcf92',
  'bramble-line':'#d7e8a0',armor:'#edcb78',drone:'#d4e9a5',heal:'#d4e9a5',hookbow:'#c7ece4','return-scythe':'#d7e3dc',
});
const phase5RolePings=[];
// Only a visible, successful hook owns a trail; failed attempts reuse this.
const phase15HookTraceScratch=[];
const phase8EmptyGear=Object.freeze([]);
let phase8GearMemo=new WeakMap(),phase8GearInventory=null,phase8GearCount=-1,phase8GearSerial=-1;
function phase8CombatLoadout(chick){
  const stock=phase5Arsenal.items;
  // Slot reassignment and item removal are physical mutations, never inferred
  // from the current UI tab. Preserve item objects so cooldown/rank stay live.
  if(stock!==phase8GearInventory||stock.length!==phase8GearCount||phase5Arsenal.serial!==phase8GearSerial){
    phase8GearInventory=stock;phase8GearCount=stock.length;phase8GearSerial=phase5Arsenal.serial;
    phase8GearMemo=new WeakMap();
  }
  const slots=chick.equipment||phase8EmptyGear;
  const prev=phase8GearMemo.get(chick);
  if(prev&&slots.length===prev.slots.length&&slots.every((uid,i)=>uid===prev.slots[i]))return prev;
  const pieces=phase5ChickItems(chick);
  const ordered=pieces.filter(i=>PHASE5_GEAR_BY_ID[i.id].cooldown>0).sort(
    (a,b)=>Number(PHASE5_GEAR_BY_ID[b.id].category==='控制')-Number(PHASE5_GEAR_BY_ID[a.id].category==='控制'));
  const byType=Object.create(null);
  for(const piece of pieces)(byType[piece.id]||=[]).push(piece);
  const controlCount=ordered.findIndex(i=>PHASE5_GEAR_BY_ID[i.id].category!=='控制');
  const layout={slots:slots.slice(),count:pieces.length,ordered,byType,controlCount:controlCount<0?ordered.length:controlCount};
  // Rescue/guard/control silhouettes beat generic firepower in a mixed kit.
  layout.visualRole=byType['bramble-line']?'rescue':byType.armor?'guard':byType.frost?'frost':
    pieces.some(item=>PHASE5_GEAR_BY_ID[item.id].category==='火力')?'fire':null;
  phase8GearMemo.set(chick,layout);return layout;
}
function phase8CombatItems(chick,id){
  return phase8CombatLoadout(chick).byType[id]||phase8EmptyGear;
}
function phase5RolePing(fox,label,color,gear=phase10GearContext,decisive=false) {
  const name=PHASE5_GEAR_BY_ID[gear]?.name;
  const caption=name?name+' · '+label:label,x=fox.x,top=fox.y-34;
  const half=caption.length*7.5;
  let y=null,replacement=null;
  const lanes=decisive?4:3;
  for(let lane=0;lane<lanes;lane++){
    const slot=top-19*lane;
    let over=null,two=false;
    for(const p of phase5RolePings){
      if(p.until<=elapsed||Math.abs(p.x-x)>=half+p.half+4||
          Math.abs(p.y+(p.until-elapsed-1.15)*30-slot)>=18)continue;
      if(over){two=true;break;}
      over=p;
    }
    if(!over){y=slot;break;}
    if(decisive&&!two&&!over.decisive&&(!replacement||over.until<replacement.over.until)){
      replacement={over,slot};
    }
  }
  // At a crowded target, prefer the only cue for a real rescue/interrupt
  // to another routine hit. Nobody has to read a pile of overprinted text.
  if(y===null){
    if(!replacement)return;
    phase5RolePings.splice(phase5RolePings.indexOf(replacement.over),1);y=replacement.slot;
  }
  if(phase5RolePings.length>=8)phase5RolePings.shift();
  phase5RolePings.push({x,y,label:caption,half,decisive,color,until:elapsed+1.15});
}
function phase10SquadAction(chick,foe,item,ended,source=chick,decisive=false,hookTrail=null) {
  // Make room to see what caused an opening before a weapon exploits it in
  // the same simulation tick. Still paint at most one short cue per chick.
  const previous=phase10SquadSignals.get(chick);
  const priority=decisive?2:ended?1:0;
  if(ended&&!(phase13FinisherText.get(chick)>elapsed)){
    phase13FinisherText.set(chick,elapsed+.26);
    phase5RolePing(foe,'小鸡击退','#f7cf8b',item,true);
  }
  // A pull onto the very same frost point may replace that ice trace, but
  // never hide a rescue or an unrelated control signal from this chick.
  const sameFrozenTarget=hookTrail&&previous?.item==='frost'&&
    Math.abs(previous.toX-hookTrail[0])<1&&Math.abs(previous.toY-(hookTrail[1]-4))<1;
  if(previous&&!sameFrozenTarget&&((previous.priority>priority&&elapsed<previous.until-.12)||
      (previous.priority===priority&&(previous.item===item||decisive)&&elapsed<previous.until-.18)))return;
  const cue={fromX:source.x,fromY:source.y-5,toX:foe.x,toY:foe.y-4,until:elapsed+.44,ended,item,priority};
  if(hookTrail)cue.hookTrail=hookTrail.slice();
  phase10SquadSignals.set(chick,cue);
}
const PHASE13_ESCORT_SOUND_PRIORITY={'frost-bind':-1,'scythe-return':0,guard:1,interrupt:2,snare:3};
let phase15ScytheSoundReady=0,phase20FrostSoundReady=0;
let phase13EscortSound=null,phase13EscortSoundReady=0;
function phase13MarkEscortSound(kind,target){
  if(!soundEnabled||state!=='playing'||document.hidden||elapsed<phase13EscortSoundReady||
      (kind==='scythe-return'&&elapsed<phase15ScytheSoundReady)||
      (kind==='frost-bind'&&elapsed<phase20FrostSoundReady)||
      distanceSquared(player,target)>300**2||!phase4jVisible(target,24))return;
  if(!phase13EscortSound||PHASE13_ESCORT_SOUND_PRIORITY[kind]>PHASE13_ESCORT_SOUND_PRIORITY[phase13EscortSound])
    phase13EscortSound=kind;
}

function phase10SquadReport(stats,earlier=null) {
  const amount=k=>(stats[k]||0)-(earlier?.[k]||0);
  return [amount('rescues')?'救回 '+amount('rescues'):'',amount('kills')?'击退 '+amount('kills'):'',amount('guards')?'掩护 '+amount('guards'):'',
    amount('interrupts')?'打断 '+amount('interrupts'):'',amount('controls')?'牵制 '+amount('controls'):'',amount('punishes')?'追击 '+amount('punishes'):'',
    amount('snares')?'截逃 '+amount('snares'):'',amount('healed')>=1?'战斗治疗 '+Math.round(amount('healed')):'',amount('boosted')>=1?'旗阵加伤 '+Math.round(amount('boosted')):'',amount('damage')>=1?'伤害 '+Math.round(amount('damage')):'',
    amount('salvaged')?phase14SalvagerText(amount('salvaged')):''].filter(Boolean).join(' · ');
}
function phase10BankSquadTrip(){
  const note=phase10SquadReport(phase5RoleStats,phase10SquadTrip);
  phase10SquadTrip={...phase5RoleStats};
  return note;
}
function phase5Charging(fox){
  if(fox.carrying||fox.phase4gKind==='boss')return false;
  if(fox.phase8BruteTell)return true;
  return !!fox.phase4gKind&&['windup','dash','stalkTell','pounce','callTell'].includes(fox.phase4gMode);
}
function phase5Windup(fox){
  return phase5Charging(fox)&&(!!fox.phase8BruteTell||['windup','stalkTell','callTell'].includes(fox.phase4gMode));
}
function phase13EscortOpening(fox,owner,until,gear=phase10GearContext){
  // Keep the first effective opener when two hens touch the same interval.
  if(until>(fox.phase5OpeningUntil||0)){
    fox.phase13OpeningOwner=owner;
    fox.phase13OpeningGear=gear;
    fox.phase13OpeningTime=until;
  }
  fox.phase5OpeningUntil=until;
}
function phase13RelayOpening(fox,chick){
  const owner=fox.phase13OpeningOwner;
  if(!owner||owner===chick||fox.phase13OpeningTime<=elapsed||
      fox.phase13OpeningTime!==fox.phase5OpeningUntil)return false;
  // One relay per opening, even when several assault chicks share the target.
  fox.phase13OpeningOwner=null;
  phase13TeamRelays++;
  phase13LastRelay={from:fox.phase13OpeningGear,to:phase10GearContext};
  return true;
}
function phase5BreakCharge(fox,allowDash,chick){
  if(fox.dead||fox.health<=0)return false;
  // The opening can also be exploited against ordinary stunned foxes.
  phase13EscortOpening(fox,chick,elapsed+1.2);
  if(!phase5Charging(fox)||(!allowDash&&['dash','pounce'].includes(fox.phase4gMode)))return false;
  if(fox.phase8BruteTell){
    fox.phase8BruteTell=null;fox.phase8BruteReady=elapsed+PHASE8_BRUTE.recovery;
  }else{
    fox.phase4gMode='recover';fox.phase4gClock=0;fox.phase4gTelegraph=null;
    fox.phase4gCooldown=4.2;
  }
  phase13Credit(chick,'interrupts');
  if(chick)phase4lEmit('breakContact',fox.x,fox.y-1,{radius:24,angle:Math.atan2(fox.y-chick.y,fox.x-chick.x)});
  phase13MarkEscortSound('interrupt',fox);
  phase5RolePing(fox,'打断','#d0f2fb',phase10GearContext,true);
  phase10SquadAction(chick,fox,phase10GearContext,false,chick,true);
  return true;
}
function phase5Exposed(fox){
  return fox.phase4gMode==='recover'||fox.phase5OpeningUntil>elapsed;
}
function phase5ArmorGuard(chick,item){
  // A shared cooldown prevents stacking armor copies to lock a single fox.
  if((chick.phase5GuardReady||0)>elapsed)return;
  const reach=90+item.level*20;
  const friends=[player,...chicks.filter(c=>c!==chick&&!c.lost&&!c.atCoop&&
    !c.carriedBy&&(c.health||0)>0)].filter(c=>distanceSquared(c,chick)<=reach**2);
  if(!friends.length)return;
  let foe=null,ward=null,nearest=56**2;
  for(const a of phase5HostileFoxes(chick.x,chick.y,reach+56)){
    if(a.carrying||a.phase4gKind==='boss'||a.stunnedFor>0||a.phase4gMode==='recover')continue;
    for(const ally of friends){
      const d=distanceSquared(a,ally);
      if(d>=nearest||!phase4jLineClear(chick.x,chick.y,a.x,a.y,5)||
        !phase4jLineClear(ally.x,ally.y,a.x,a.y,5))continue;
      nearest=d;foe=a;ward=ally;
    }
  }
  if(!foe)return;
  const v=normalized(foe.x-ward.x,foe.y-ward.y);
  // Short collision steps prevent intercepts from pushing a fox through rocks.
  for(let i=0;i<4+item.level;i++)
    phase4jMoveEntity(foe,foe.x+v.x*8,foe.y+v.y*8,foe.radius||14);
  foe.stunnedFor=.24;
  phase13EscortOpening(foe,chick,Math.max(foe.phase5OpeningUntil||0,elapsed+.95),item.id);
  chick.phase5GuardReady=elapsed+6;
  phase13Credit(chick,'guards');
  phase4lEmit('guardContact',ward.x+v.x*13,ward.y+v.y*13-3,{radius:25,angle:Math.atan2(v.y,v.x)});
  phase13MarkEscortSound('guard',ward);
  phase5RolePing(foe,'替队友挡下','#ffdf95',item.id,true);
  phase10SquadAction(chick,ward,item.id,false,chick,true);
  addParticles(ward.x,ward.y,'◇',3);
}
function phase5HostileFoxes(x,y,range=Infinity){
  const limit=range*range;
  return foxes.filter(f=>!f.dead&&f.health>0&&(f.x-x)**2+(f.y-y)**2<=limit);
}
function phase5ClosestFox(x,y,range=Infinity,preferElite=false){
  let target=null,best=Infinity;
  for(const foe of phase5HostileFoxes(x,y,range)){
    const priority=(foe.carrying?-2e8:preferElite&&!foe.phase4gKind?1e8:0)+(foe.x-x)**2+(foe.y-y)**2;
    if(priority>=best||!phase4jLineClear(x,y,foe.x,foe.y,4))continue;
    best=priority;target=foe;
  }
  return target;
}
function phase14GrenadeTarget(chick,range,radius){
  const anchor=phase5ClosestFox(chick.x,chick.y,range);
  if(!anchor||anchor.carrying)return anchor; // Don't trade a real rescue for splash.
  const living=phase5HostileFoxes(chick.x,chick.y,range+radius);
  if(living.length<2)return anchor;
  // Probe at most five legal impact centers and four visible hits per center.
  // Ties keep the nearer, previously legal aim; no aim through a second wall.
  const limit=range*range,nearby=[];
  for(const f of living){
    if(f===anchor)continue;
    const d=distanceSquared(chick,f);
    if(d>limit||(nearby.length===4&&d>=nearby[3].d)||
       !phase4jLineClear(chick.x,chick.y,f.x,f.y,4))continue;
    const i=nearby.findIndex(it=>it.d>d);
    if(i<0)nearby.push({f,d});else nearby.splice(i,0,{f,d});
    if(nearby.length>4)nearby.pop();
  }
  const r2=radius*radius;
  const splash=f=>{
    let total=1;
    for(const other of living){
      if(other!==f&&distanceSquared(other,f)<=r2&&
         phase4jLineClear(f.x,f.y,other.x,other.y,5)&&++total===4)break;
    }
    return total;
  };
  let target=anchor,best=splash(anchor);
  for(const {f} of nearby){
    if(best===4)break;
    const score=splash(f);
    if(score>best){target=f;best=score;}
  }
  return target;
}
function phase14BannerBoost(chick){
  let sources=null,total=0;
  for(const ally of chicks){
    if(ally.lost||ally.atCoop||ally.carriedBy||(ally.health||0)<=0)continue;
    const distance=(ally.x-chick.x)**2+(ally.y-chick.y)**2;
    let gain=0;
    for(const flag of phase8CombatItems(ally,'banner')){
      if(distance<=(130+flag.level*40)**2)gain+=.06*flag.level;
    }
    if(!(gain>0))continue;
    (sources??=[]).push({ally,gain});
    total+=gain;
  }
  return sources&&{sources,total,multiplier:1+Math.min(.7,total)};
}
function phase14CreditBanner(boost,attacker,extra){
  if(!boost||extra<1e-6)return;
  for(const {ally,gain} of boost.sources){
    // Attribute only non-overkill damage and split, rather than multiply,
    // the same capped extra damage across several flag carriers.
    phase13Credit(ally,'boosted',extra*gain/boost.total);
    if(elapsed<(phase14BannerCueAt.get(ally)||0)||!phase4jVisible(ally,12))continue;
    phase14BannerCueAt.set(ally,elapsed+1.65);
    phase5RolePing(ally,'助攻','#edcf92','banner');
    if(ally!==attacker&&phase4jVisible(attacker,12))
      phase10SquadAction(ally,attacker,'banner',false,ally);
  }
}
function phase5Heal(target,value,source){
  if(!target||!Number.isFinite(value)||value<=0)return 0;
  const old=target.health||0;
  target.health=Math.min(target.maxHealth||100,old+value);
  const healed=Math.max(0,target.health-old);
  phase13Credit(source,'healed',healed);
  return healed;
}
function phase5Deal(chick,fox,damage,knockback=8,stun=0,source=chick){
  if(!fox||fox.dead||fox.health<=0)return 0;
  const previous=fox.health,captive=fox.carrying;
  const dir=normalized(fox.x-source.x,fox.y-source.y);
  const boost=phase14BannerBoost(chick);
  damageFox(fox,damage*(boost?.multiplier||1),dir,knockback,stun,source);
  const dealt=Math.max(0,previous-Math.max(0,fox.health));
  if(dealt>0){
    if(source===chick&&!chick.lost&&!chick.atCoop&&!chick.carriedBy&&chick.health>0){
      const until=elapsed+.15;
      // A single pose on a real contact, not a new sale, projectile, or field effect.
      if(!(chick.phase20FirePoseUntil>elapsed+.12)){
        chick.phase20FirePoseUntil=until;
        chick.phase20FireX=dir.x;
        chick.phase20FireY=dir.y;
      }
    }
    const ended=!!(fox.dead||fox.health<=0);
    const opener=fox.phase13OpeningOwner;
    // Any real equipment hit can exploit a teammate's still-open control
    // window late in the run. The rotary's original extra damage and its
    // dedicated relay ledger remain a separate, stronger special case.
    if(opener&&opener!==chick&&fox.phase13OpeningTime===fox.phase5OpeningUntil&&
        fox.phase13OpeningTime>elapsed)phase72SquadRelay(opener,chick,fox);
    phase13Credit(chick,'damage',dealt);
    if(ended)phase13Credit(chick,'kills');
    if(captive&&!fox.carrying&&!captive.carriedBy&&!captive.lost){
      phase13Credit(chick,'rescues');
      if(phase72LastRescue?.bird===captive)phase72LastRescue.helper=chick;
      phase4iMessage(phase72ChickName(chick)+'救回了'+phase72ChickName(captive)+'！拉开距离，让它跟上');
    }
    phase10SquadAction(chick,fox,phase10GearContext,ended,source);
    phase14CreditBanner(boost,chick,dealt-Math.min(previous,damage));
  }
  const siphons=phase8CombatItems(chick,'leech');
  if(siphons.length&&dealt>0&&!chick.lost&&!chick.atCoop&&!chick.carriedBy&&chick.health>0){
    const fraction=Math.min(.32,siphons.reduce((s,i)=>s+.025+i.level*.025,0));
    // Healing requires dealing real damage; no passive recovery in the coop.
    phase5Heal(chick,dealt*fraction,chick);
  }
  return dealt;
}
function phase5GearDamageReduction(chick){
  return Math.min(.42,phase8CombatItems(chick,'armor').reduce((s,i)=>s+.045*i.level,0));
}
function phase5GearPreventFatal(chick){
  if(chick.phase5PhoenixUsed)return false;
  const phoenix=phase8CombatItems(chick,'phoenix')[0];
  if(!phoenix)return false;
  chick.phase5PhoenixUsed=true;chick.phase8PhoenixReady=elapsed+28;
  chick.health=15+phoenix.level*17;
  chick.invulnerableFor=1+phoenix.level*.25;
  addParticles(chick.x,chick.y,'✦',10);
  return true;
}
function phase5GearOnHit(chick,fox){
  // Tier-3 plate armor supplies one emergency barrier per sortie.
  if(!chick.phase5ArmorGuardUsed && chick.health<=chick.maxHealth*.25
      && phase8CombatItems(chick,'armor').some(item=>item.level>=3)){
    chick.phase5ArmorGuardUsed=true;chick.phase8PlateReady=elapsed+28;
    chick.invulnerableFor=Math.max(chick.invulnerableFor||0,1.35);
    addParticles(chick.x,chick.y,'◇',5);
  }
  for(const spike of phase8CombatItems(chick,'thorns')){
    if(fox&&!fox.dead)phase5Deal(chick,fox,8+11*spike.level,12+6*spike.level,spike.level>=2?.16:0);
    if(spike.level>=3)
      for(const f of phase5HostileFoxes(chick.x,chick.y,77))
        if(f!==fox)phase5Deal(chick,f,11,26,.12);
  }
  if((chick.health||0)<=chick.maxHealth*.35&&(chick.phase5ShieldReady||0)<=elapsed){
    const shield=phase8CombatItems(chick,'shield')[0];
    if(shield){
      chick.invulnerableFor=Math.max(chick.invulnerableFor||0,.9+shield.level*.35);
      chick.phase5ShieldReady=elapsed+Math.max(5,11-shield.level*2);
      if(shield.level>=3)
        for(const f of phase5HostileFoxes(chick.x,chick.y,75))
          phase5Deal(chick,f,9,40,.17);
      addParticles(chick.x,chick.y,'◇',4);
    }
  }
}
function phase5GearActive(chick,item){
  const prior=phase10GearContext;
  phase10GearContext=item.id;
  try{return phase10ResolveGear(chick,item);}
  finally{phase10GearContext=prior;}
}
// Check the collision-resolved substep: moving a fox away from someone
// already in contact is useful, but adding contact threatens a live rescue.
function phase13PullStep(fox,dir,step,allies){
  const x=fox.x,y=fox.y,body=fox.radius||14;
  const clear=phase4jMoveEntity(fox,x+dir.x*step,y+dir.y*step,body);
  for(const ally of allies){
    const distance=distanceSquared(ally,fox);
    const contact=body+(ally.radius||(ally===player?16:10))+2;
    if(distance<=contact**2&&distance<(ally.x-x)**2+(ally.y-y)**2){
      fox.x=x;fox.y=y;return false;
    }
  }
  return clear;
}
function phase13PullAllies(){
  return [player,...chicks.filter(c=>!c.lost&&!c.atCoop&&!c.carriedBy)];
}
function phase10ResolveGear(chick,item){
  const level=item.level;
  const pickTarget=()=>phase5ClosestFox(chick.x,chick.y,260+level*40);
  const direct=(damage,range=260,knock=8,stun=0,elite=false)=>{
    const f=phase5ClosestFox(chick.x,chick.y,range,elite);
    if(!f)return false;
    phase5Deal(chick,f,damage,knock,stun);return true;
  };
  const blast=(x,y,radius,damage,knock=8,stun=0,onHit=null)=>{
    let any=false;
    for(const f of phase5HostileFoxes(x,y,radius)){
      if(!phase4jLineClear(x,y,f.x,f.y,4))continue;
      if(phase5Deal(chick,f,damage,knock,stun,{x,y})>0){any=true;onHit?.(f);}
    }
    return any;
  };
  switch(item.id){
    case 'bramble-line':{
      let foe=null,best=(160+level*22)**2;
      for(const f of foxes){
        // Don't spend it during pickup. The fox has to be moving, the
        // guardian must be close enough to follow, and a capture gets at
        // most one snare no matter how many equipment slots carry it.
        if(!f.carrying||f.dead||f.health<=0||f.phase4gKind==='boss'||
           f.phase4jPickupFor>0||f.phase13SnareUntil||distanceSquared(f,player)>240**2)continue;
        const gap=distanceSquared(f,chick);
        if(gap>=best||!phase4jLineClear(chick.x,chick.y,f.x,f.y,5))continue;
        foe=f;best=gap;
      }
      if(!foe)return false;
      foe.phase13SnareUntil=elapsed+.78+.27*level;
      phase13Credit(chick,'snares');
      phase13MarkEscortSound('snare',foe);
      phase5RolePing(foe,'绊慢叼鸡狐','#d7e8a0',item.id,true);
      phase10SquadAction(chick,foe,item.id,false,chick,true);
      return true;
    }
    case 'hookbow':{
      const reach=(245+level*23)**2;
      const openings=[];
      for(const f of foxes){
        if(f.dead||f.health<=0||f.carrying||f.phase4gKind==='boss'||phase5Charging(f)||
           (!phase5Exposed(f)&&(f.stunnedFor||0)<.12))continue;
        const gap=distanceSquared(f,chick);
        if(gap<75**2||gap>=reach||!phase4jLineClear(f.x,f.y,chick.x,chick.y,5))continue;
        openings.push({f,gap});
      }
      if(!openings.length)return false;
      openings.sort((a,b)=>a.gap-b.gap);
      const allies=phase13PullAllies();
      for(const {f:foe,gap} of openings){
        const v=normalized(chick.x-foe.x,chick.y-foe.y);
        const steps=Math.min(Math.floor((Math.sqrt(gap)-55)/6),9+level*3);
        const origin={x:foe.x,y:foe.y},trace=phase15HookTraceScratch;
        trace.length=2;trace[0]=origin.x;trace[1]=origin.y;
        for(let i=0;i<steps;i++){
          const moved=phase13PullStep(foe,v,6,allies);
          if(trace[trace.length-2]!==foe.x||trace[trace.length-1]!==foe.y)trace.push(foe.x,foe.y);
          if(!moved)break;
        }
        if(distanceSquared(foe,origin)<12**2){
          // Do not move a target or start cooldown on a failed cast. A
          // different opening might still be useful to the squad.
          foe.x=origin.x;foe.y=origin.y;continue;
        }
        foe.stunnedFor=Math.max(foe.stunnedFor||0,.13+level*.05);
        phase13EscortOpening(foe,chick,Math.max(foe.phase5OpeningUntil||0,elapsed+.75));
        phase13Credit(chick,'controls');
        phase5RolePing(foe,'拉回破绽','#c7ece4');
        phase10SquadAction(chick,foe,item.id,false,chick,true,trace);
        return true;
      }
      return false;
    }
    case 'return-scythe':{
      const reach=170+level*24;
      const goal=phase5ClosestFox(chick.x,chick.y,reach);
      if(!goal||phase10Scythes.length>=18)return false;
      const d=normalized(goal.x-chick.x,goal.y-chick.y),point={x:chick.x,y:chick.y};
      for(let u=10;u<=reach;u+=10){
        const x=chick.x+d.x*u,y=chick.y+d.y*u;
        if(!phase4jLineClear(point.x,point.y,x,y,6))break;
        Object.assign(point,{x,y});
      }
      if(distanceSquared(point,chick)<18**2)return false;
      const width=8+level*3;
      phase10SweepScythe(chick,chick,point,width,11+level*4);
      phase10Scythes.push({point,owner:chick,width,damage:17+6*level,at:elapsed+.48});
      return true;
    }
    case 'rotary': {
      const enemies=phase5HostileFoxes(chick.x,chick.y,270+level*30)
        .filter(f=>phase4jLineClear(chick.x,chick.y,f.x,f.y,5))
        .sort((a,b)=>Number(!!b.carrying)-Number(!!a.carrying)||Number(phase5Exposed(b))-Number(phase5Exposed(a))||
          distanceSquared(chick,a)-distanceSquared(chick,b));
      if(!enemies.length)return false;
      const shots=level===3?4:level===2?2:1;
      let hit=false;
      for(let i=0;i<shots;i++){
        const foe=enemies[i%enemies.length];
        const punish=i===0&&phase5Exposed(foe);
        if(phase5Deal(chick,foe,(9+level*4)*(punish?1.5:1),3)>0){
          hit=true;
          if(punish){
            phase13Credit(chick,'punishes');
            const relay=phase13RelayOpening(foe,chick);
            phase5RolePing(foe,relay?'接力追击':'追击','#ffcca6',item.id,relay);
          }
        }
      }
      if(hit)addParticles(enemies[0].x,enemies[0].y,'·',2);
      return hit;
    }
    case 'storm-spear':{
      const reach=220+level*45;
      const target=phase5ClosestFox(chick.x,chick.y,reach);
      if(!target)return false;
      const direction=normalized(target.x-chick.x,target.y-chick.y);
      const enemies=phase5HostileFoxes(chick.x,chick.y,reach)
        .filter(f=>pointSegmentDistance(f.x,f.y,chick.x,chick.y,chick.x+direction.x*reach,chick.y+direction.y*reach)<f.radius+14&&
          phase4jLineClear(chick.x,chick.y,f.x,f.y,5))
        .slice(0,2+level*2);
      for(const f of enemies)phase5Deal(chick,f,22+level*12,10);
      if(level>=3){
        const chain=phase5HostileFoxes(target.x,target.y,105).find(f=>f!==target&&!enemies.includes(f)&&phase4jLineClear(target.x,target.y,f.x,f.y,4));
        if(chain)phase5Deal(chick,chain,24,6,.14,target);
      }
      addParticles(target.x,target.y,'⚡',3);return true;
    }
    case 'sniper':{
      const crit=level>=2&&Math.random()<(level>=3?.36:.24);
      return direct((25+level*18)*(level>=3?1.4:1)*(crit?1.6:1),
        470+level*80,8,level>=3?.24:0,true);
    }
    case 'grenade':{
      const radius=58+level*23;
      const target=phase14GrenadeTarget(chick,260+level*40,radius);
      if(!target)return false;
      const {x,y}=target;
      let hits=0,linked=false,linkOwner=null,linkFox=null;
      if(!blast(x,y,radius,15+level*11,19,0,f=>{
        hits++;
        const pull=phase14GravityPulls.get(f);
        // Same simulation tick, actual damage, and a fox that was outside
        // this blast before the pull. Mere proximity doesn't earn a relay.
        if(!pull||pull.at!==elapsed||distanceSquared(pull,{x,y})<=radius*radius)return;
        phase14GravityPulls.delete(f);
        const cross=pull.by!==chick&&!pull.by.lost&&!pull.by.atCoop&&!pull.by.carriedBy&&pull.by.health>0;
        linked ||= cross;
        if(cross&&f.phase5Ambush&&f.phase6Run===phase5.runs&&!linkFox){linkOwner=pull.by;linkFox=f;}
      }))return false;
      if(level>=3)phase5BurnZones.push({x,y,r:88,life:2.8,tick:0,owner:chick});
      if(linked&&hits>=2){
        phase13TeamRelays++;
        phase13LastRelay={from:'gravity',to:'grenade'};
        if(linkFox)phase72SquadRelay(linkOwner,chick,linkFox);
        phase5RolePing({x,y},'聚阵接力','#edcf92',item.id,true);
      }else if(hits>=3)phase5RolePing({x,y},'炸开狐群','#edcf92',item.id);
      addParticles(x,y,'✦',5);return true;
    }
    case 'hammer':
      return blast(chick.x,chick.y,65+level*20,17+level*13,29+level*11,level>=3?.27:0);
    case 'orbit':{
      // Extra orbiting blade at tier 2+ attacks independently; tier 3 reaches farther.
      const hit=blast(chick.x,chick.y,53+level*13,9+level*7,9,0);
      if(hit&&level>=2)blast(chick.x,chick.y,57+level*13,6+level*6,4,0);
      return hit;
    }
    case 'frost':{
      const duration=.30+level*.085;
      // White frost has no damage to justify spending both copies on the
      // same already-controlled fox. Creating a genuine opening still counts.
      const worth=f=>level>=2||phase5Windup(f)||
        (f.phase5OpeningUntil||0)<elapsed+.32||
        ((f.stunnedFor||0)<.16&&!(f.phase13FrostReady>elapsed));
      const impact=f=>level===1&&worth(f)?((f.stunnedFor||0)<.16?2:1):0;
      const focus=phase5HostileFoxes(chick.x,chick.y,260+level*40)
        .filter(f=>!['dash','pounce'].includes(f.phase4gMode)&&phase4jLineClear(chick.x,chick.y,f.x,f.y,5))
        .sort((a,b)=>Number(phase5Windup(b))-Number(phase5Windup(a))||
          impact(b)-impact(a)||distanceSquared(chick,a)-distanceSquared(chick,b))[0];
      if(!focus)return false;
      let affected=false,held=0,opened=0,controlContact=null,freshBind=null;
      for(const f of phase5HostileFoxes(focus.x,focus.y,70+level*22)){
        if(['dash','pounce'].includes(f.phase4gMode)||!worth(f)||!phase4jLineClear(focus.x,focus.y,f.x,f.y,5))continue;
        affected=true;
        const newOpening=level===1&&(f.stunnedFor||0)>=.16&&(f.phase5OpeningUntil||0)<elapsed+.32;
        const fresh=(f.stunnedFor||0)<.16&&
          (distanceSquared(f,chick)<140**2||distanceSquared(f,player)<138**2);
        f.stunnedFor=Math.max(f.stunnedFor||0,duration);
        if(level===1)f.phase13FrostReady=elapsed+duration+.24;
        if(!phase5BreakCharge(f,false,chick)){
          if(fresh){
            phase13Credit(chick,'controls');held++;
            if(level===1&&!freshBind)freshBind=f;
          }
          else if(newOpening)opened++;
          if(level===1&&(fresh||newOpening)&&!controlContact)controlContact=f;
        }
        if(level>=2)phase5Deal(chick,f,6+level*3,0);
      }
      if(held)phase5RolePing(focus,'冻住 '+held+' 只追兵','#d0f2fb',item.id,true);
      else if(opened)phase5RolePing(focus,'露出破绽','#d0f2fb',item.id,true);
      if(affected){
        // One bounded confirmation per real white-frost opening; an
        // interrupted lunge already has its own stronger break contact.
        const shown=controlContact&&phase4lEmit('controlContact',controlContact.x,controlContact.y,{
          radius:22,angle:Math.atan2(controlContact.y-chick.y,controlContact.x-chick.x),
          impact:{palette:'escortControl',shape:'clamp',force:1,family:'escort-control'}
        });
        if(!shown)addParticles(focus.x,focus.y,'❄',3);
        // A fresh nearby lock is audible; refreshing frost/opening never chirps.
        if(freshBind)phase13MarkEscortSound('frost-bind',freshBind);
        phase10SquadAction(chick,focus,item.id,false,chick,held>0||opened>0);
      }
      return affected;
    }
    case 'pulse':{
      const enemies=phase5HostileFoxes(chick.x,chick.y,180+level*22)
        .filter(f=>phase4jLineClear(chick.x,chick.y,f.x,f.y,5))
        .sort((a,b)=>Number(phase5Charging(b))-Number(phase5Charging(a))||
          distanceSquared(chick,a)-distanceSquared(chick,b));
      if(!enemies.length)return false;
      for(const f of enemies.slice(0,level+1)){
        if(phase5Deal(chick,f,9+level*9,12,.24+level*.08)>0)phase5BreakCharge(f,true,chick);
      }
      addParticles(chick.x,chick.y,'⚡',3);return true;
    }
    case 'gravity':{
      const target=pickTarget();
      if(!target)return false;
      const group=phase5HostileFoxes(target.x,target.y,115+level*30);
      if(group.length===1&&level<3)return false;
      const allies=phase13PullAllies();
      let pulled=0,didDamage=false;
      for(const f of group){
        if(!phase4jLineClear(target.x,target.y,f.x,f.y,4))continue;
        const origin={x:f.x,y:f.y};
        const dx=target.x-f.x,dy=target.y-f.y,dist=Math.hypot(dx,dy);
        const dir=normalized(dx,dy);
        // Hold the selected fox as the anchor. A nearby fox should never
        // overshoot it, and a pull cannot drop prey onto a downed teammate.
        let budget=Math.min(dist,25+level*13);
        while(budget>=.01){
          const step=Math.min(budget,6);
          budget-=step;
          if(!phase13PullStep(f,dir,step,allies))break;
        }
        if(distanceSquared(f,origin)>=35.99){
          pulled++;
          if(phase14GravityPulls.get(f)?.at!==elapsed){
            origin.at=elapsed;origin.by=chick;
            phase14GravityPulls.set(f,origin);
          }
          phase13Credit(chick,'controls');
        }else{
          f.x=origin.x;f.y=origin.y;
        }
        if(level>=3&&phase5Deal(chick,f,14,0)>0)didDamage=true;
      }
      // No automatic cooldown for a lone target or a blocked white/green pull.
      if(!pulled&&!didDamage)return false;
      if(pulled){
        phase5RolePing(target,'聚拢 '+pulled+' 只追兵','#dcc6ef');
        phase10SquadAction(chick,target,item.id,false,chick,true);
      }
      addParticles(target.x,target.y,'◉',3);return true;
    }
    case 'trap':{
      if(!phase5ClosestFox(chick.x,chick.y,215+level*20))return false;
      const retreat=normalized(chick.x-player.x,chick.y-player.y);
      const x=chick.x+retreat.x*25,y=chick.y+retreat.y*25;
      const valid=phase4jLineClear(chick.x,chick.y,x,y,8);
      phase5Traps.push({x:valid?x:chick.x,y:valid?y:chick.y,
        radius:42+level*8,life:4+level,level,owner:chick,tick:0});
      return true;
    }
    case 'heal':{
      if(!pickTarget())return false;
      let healed=false;
      const targets=level===1?[chick]:chicks.filter(c=>!c.lost&&!c.atCoop&&!c.carriedBy&&Math.hypot(c.x-chick.x,c.y-chick.y)<120+level*35);
      for(const ally of targets){
        if((ally.health||0)>0&&ally.health<(ally.maxHealth||100)){
          const actual=phase5Heal(ally,level===3?18:level===2?14:11,chick);
          if(actual>0)healed=true;
          if(actual>=1)phase5RolePing(ally,'+'+Math.round(actual)+' HP','#cae7ae',item.id,true);
        }
      }
      if(healed){addParticles(chick.x,chick.y,'+',3);phase10SquadAction(chick,chick,item.id,false,chick,true);}
      return healed;
    }
    case 'drone':{
      if(!pickTarget())return false;
      const friends=[player,...chicks.filter(c=>!c.lost&&!c.atCoop&&!c.carriedBy&&(c.health||0)>0)]
        .filter(c=>Math.hypot(c.x-chick.x,c.y-chick.y)<165+level*50)
        .filter(c=>(c.health||0)<(c.maxHealth||100));
      if(!friends.length)return false;
      friends.sort((a,b)=>(a.health/a.maxHealth)-(b.health/b.maxHealth));
      const ally=friends[0],actual=phase5Heal(ally,10+level*12,chick);
      if(actual<=0)return false;
      if(actual>=1)phase5RolePing(ally,'+'+Math.round(actual)+' HP','#cae7ae',item.id,true);
      addParticles(ally.x,ally.y,'+',4);phase10SquadAction(chick,ally,item.id,false,chick,true);return true;
    }
    case 'lure':{
      const range=125+level*30;
      const candidates=phase5HostileFoxes(chick.x,chick.y,range+52);
      let toward=null,best=Infinity;
      for(const f of candidates){
        const d=distanceSquared(f,chick);
        if(d<best&&!f.phase4gKind&&!f.carrying&&
           phase4jLineClear(chick.x,chick.y,f.x,f.y,4)){toward=f;best=d;}
      }
      if(!toward)return false;
      const dir=normalized(toward.x-chick.x,toward.y-chick.y);
      const x=chick.x+dir.x*52,y=chick.y+dir.y*52;
      const open=phase4jLineClear(chick.x,chick.y,x,y,8);
      const dummy={x:open?x:chick.x,y:open?y:chick.y,
        radius:4,phase5Dummy:true,protectedFor:0,lost:false};
      let attracted=false;
      for(const f of candidates){
        if(!f.phase4gKind&&!f.carrying&&distanceSquared(f,dummy)<=range**2&&
           phase4jLineClear(f.x,f.y,dummy.x,dummy.y,4)){
          f.target=dummy;attracted=true;
        }
      }
      if(!attracted)return false;
      phase5Decoys.push({dummy,life:2.1+level*.7,level,owner:chick});
      addParticles(dummy.x,dummy.y,'?',3);return true;
    }
    case 'echo':{
      let other=null;
      for(const piece of phase8CombatLoadout(chick).ordered){
        if(PHASE5_GEAR_BY_ID[piece.id].category==='火力'&&(!other||piece.level>other.level))
          other=piece;
      }
      return direct(other?(13+level*12)*Math.max(1,other.level*.75):9+level*8,340,5,0);
    }
    case 'timeslow':{
      let first=null,held=0,nearest=Infinity;
      const duration=.25+level*.12;
      for(const f of phase5HostileFoxes(chick.x,chick.y,95+level*35)){
        // Frost or a teammate may have already bought time. Wait until at
        // least one reachable fox could move again soon before spending it.
        if((f.stunnedFor||0)>.15||f.phase13TimeBufferReady>elapsed||
           !phase4jLineClear(chick.x,chick.y,f.x,f.y,4))continue;
        f.stunnedFor=duration;
        // Copies can cover several lanes, not permanently freeze one fox.
        f.phase13TimeBufferReady=elapsed+duration+.35;
        held++;
        const d=distanceSquared(chick,f);
        if(d<nearest){first=f;nearest=d;}
      }
      if(!first)return false;
      phase13Credit(chick,'controls',held);
      phase5RolePing(first,'拖住 '+held+' 只追兵','#c2dfce');
      phase10SquadAction(chick,first,item.id,false,chick,true);
      addParticles(chick.x,chick.y,'◷',3);return true;
    }
    case 'overdrive':{
      if(!phase5ClosestFox(chick.x,chick.y,470))return false;
      let boosted=false;
      for(const ally of chicks){
        if(ally.lost||ally.atCoop||ally.carriedBy||(ally.health||0)<=0||
           distanceSquared(ally,chick)>=(100+level*50)**2||
           !phase8CombatLoadout(ally).ordered.some(i=>i.id!=='overdrive')) continue;
        ally.phase5OverdriveUntil=Math.max(ally.phase5OverdriveUntil||0,elapsed+1+level*.5);
        boosted=true;
      }
      if(boosted)addParticles(chick.x,chick.y,'✦',5);
      return boosted;
    }
    default:return false; // Remaining items are on-hit/on-kill/always-on passives.
  }
}
function phase10SweepScythe(owner,start,end,width,damage,returning=false){
  const reach=Math.hypot(end.x-start.x,end.y-start.y)+24;
  for(const foe of phase5HostileFoxes(start.x,start.y,reach)){
    if(pointSegmentDistance(foe.x,foe.y,start.x,start.y,end.x,end.y)<(foe.radius||14)+width&&
       phase4jLineClear(start.x,start.y,foe.x,foe.y,5)){
      const dealt=phase5Deal(owner,foe,damage,5,0,start);
      if(returning&&dealt>0)phase13MarkEscortSound('scythe-return',foe);
    }
  }
}
function phase10ShouldSpendControl(chick,item) {
  if(item.id!=='frost'&&item.id!=='pulse')return true;
  const range=item.id==='frost'?260+item.level*40:180+item.level*22;
  for(const f of foxes){
    if(f.dead||f.health<=0||f.carrying||distanceSquared(f,chick)>range**2)continue;
    const target=f.target&&!f.target.phase5Dummy?f.target:player;
    // Save the cooldown for a real attack tell or a fox already threatening
    // the squad. Don't spend it on the first distant roaming fox in sight.
    const closing=f.stunnedFor<=.1&&(distanceSquared(f,chick)<128**2||
      (!target.atCoop&&distanceSquared(f,target)<112**2));
    if((closing||phase5Charging(f))&&phase4jLineClear(chick.x,chick.y,f.x,f.y,5))return true;
  }
  return false;
}
// Keep one bounded scratch list. Array slots hold existing objects, not a
// per-frame copy of the roster or equipment.
const phase13FireLane=[];
function phase13ResolveEscortGear(chick,ordered,start,end,dt){
  for(let i=start;i<end;i++){
    const item=ordered[i],type=PHASE5_GEAR_BY_ID[item.id];
    item.cooldown=Math.max(0,(item.cooldown||0)-dt*(chick.phase5OverdriveUntil>elapsed?1.65:1));
    if(item.cooldown>0||!phase10ShouldSpendControl(chick,item))continue;
    if(phase5GearActive(chick,item))item.cooldown=type.cooldown*(item.level>=2?.88:1);
  }
}
function phase5UpdateGearCombat(dt){
  phase13EscortSound=null;
  if(phase10Scythes.length){
    phase10Scythes=phase10Scythes.filter(s=>{
      if(s.owner.lost||s.owner.atCoop||s.owner.carriedBy||s.owner.health<=0)return false;
      if(elapsed<s.at)return true;
      const prior=phase10GearContext;
      phase10GearContext='return-scythe';
      try{phase10SweepScythe(s.owner,s.point,s.owner,s.width,s.damage,true);}
      finally{phase10GearContext=prior;}
      return false;
    });
  }
  let live=0;
  for(const decoy of phase5Decoys) {
    decoy.life-=dt;
    if(decoy.life>0)phase5Decoys[live++]=decoy;
    else{
      decoy.dummy.lost=true;
      for(const f of foxes)if(f.target===decoy.dummy)f.target=null;
      if(decoy.level>=3)
        for(const f of phase5HostileFoxes(decoy.dummy.x,decoy.dummy.y,70))
          phase5Deal(decoy.owner,f,19,28,.12,decoy.dummy);
    }
  }
  phase5Decoys.length=live;live=0;
  for(const area of phase5BurnZones){
    area.life-=dt;area.tick-=dt;
    if(area.tick<=0){
      area.tick=.55;
      for(const f of phase5HostileFoxes(area.x,area.y,area.r))phase5Deal(area.owner,f,11,0,0,area);
    }
    if(area.life>0)phase5BurnZones[live++]=area;
  }
  phase5BurnZones.length=live;live=0;
  for(const trap of phase5Traps){
    trap.life-=dt;trap.tick-=dt;
    if(trap.tick<=0){
      trap.tick=.5;
      for(const f of phase5HostileFoxes(trap.x,trap.y,trap.radius)){
        if(!phase4jLineClear(trap.x,trap.y,f.x,f.y,4))continue;
        f.stunnedFor=Math.max(f.stunnedFor||0,trap.level>=3?.46:.18);
        if(trap.level>=2)phase5Deal(trap.owner,f,7+trap.level*3,3,0,trap);
      }
    }
    if(trap.life>0)phase5Traps[live++]=trap;
  }
  phase5Traps.length=live;
  for(const chick of chicks){
    if(chick.atCoop||chick.lost||chick.carriedBy||(chick.health||0)<=0||!chick.equipment?.length)continue;
    const layout=phase8CombatLoadout(chick);
    let armor=null;
    for(const plate of layout.byType.armor||phase8EmptyGear)
      if(!armor||plate.level>armor.level)armor=plate;
    if(armor)phase5ArmorGuard(chick,armor);
    phase13ResolveEscortGear(chick,layout.ordered,0,layout.controlCount,dt);
    if(layout.controlCount<layout.ordered.length)phase13FireLane.push(chick,layout);
  }
  // A later-arriving escort can create a real opening before earlier gear
  // spends its ready volley. This uses existing cooldowns and exposure time.
  for(let i=0;i<phase13FireLane.length;i+=2){
    const chick=phase13FireLane[i],layout=phase13FireLane[i+1];
    phase13ResolveEscortGear(chick,layout.ordered,layout.controlCount,layout.ordered.length,dt);
  }
  phase13FireLane.length=0;
  // Resolve simultaneous cues once, after all chicken slots have acted.
  if(phase13EscortSound&&soundEnabled&&state==='playing'&&!document.hidden){
    playStage4dEscortCue(phase13EscortSound);
    // This softer contact may yield to a rescue/guard on the same frame
    // and must not use the budget for an urgent signal on the next frame.
    if(phase13EscortSound==='frost-bind')phase20FrostSoundReady=elapsed+.95;
    else if(phase13EscortSound==='scythe-return')phase15ScytheSoundReady=elapsed+.7;
    else phase13EscortSoundReady=elapsed+.7;
  }
  phase13EscortSound=null;
}
function phase5GearLootReward(event,choice){
  // This wrapper retains the original event XP/health and adds a useful item.
  if(event?.id==='chest'&&event.status==='active'){
    const type=PHASE5_LOOT_GEAR[Math.floor(Math.random()*PHASE5_LOOT_GEAR.length)];
    const level=choice==='risk'&&Math.random()<.3?2:1;
    phase5AddItem(type.id,level);
  }
}
const phase5BaseEventReward=phase4hReward;
phase4hReward=function phase5EventReward(event,choice=''){
  phase5GearLootReward(event,choice);
  return phase5BaseEventReward(event,choice);
};
// Original class skills are now equipment mechanisms; preserve all other
// player upgrades and mission mechanics.
const phase5MechanismSkillsBase=currentSkillDefinitions;
currentSkillDefinitions=function phase5EquipmentSkills(){
  return phase5MechanismSkillsBase().filter(skill=>!['chick-awaken','rogue-cultivation','chicken-hill'].includes(skill.id));
};
const phase5GearResetBase=resetGame;
resetGame=function resetPhase5GearCombat(){
  phase5Decoys=[];phase5BurnZones=[];phase5Traps=[];phase10Scythes=[];
  Object.assign(phase5RoleStats,{interrupts:0,guards:0,punishes:0,damage:0,kills:0,controls:0,snares:0,rescues:0,healed:0,boosted:0,salvaged:0});
  phase13TeamRelays=0;phase13LastRelay=null;phase14GravityPulls=new WeakMap();phase10SquadTrip={...phase5RoleStats};phase10SquadSignals=new WeakMap();phase13FinisherText=new WeakMap();phase13EscortCredits=new WeakMap();phase14BannerCueAt=new WeakMap();phase10GearContext=null;
  phase5RolePings.length=0;phase13EscortSound=null;phase13EscortSoundReady=phase15ScytheSoundReady=phase20FrostSoundReady=phase72RescueCallReady=0;
  phase5GearResetBase();
};
const phase5GearDefeatBase=defeatFox;
defeatFox=function defeatPhase5GearFox(fox){
  const wasAlive=!fox.dead;
  phase5GearDefeatBase(fox);
  if(wasAlive&&fox.dead){
    for(const chick of chicks){
      if(chick.lost||chick.atCoop||chick.carriedBy||(chick.health||0)<=0)continue;
      let gold=0;
      for(const item of phase8CombatItems(chick,'salvager'))gold+=item.level;
      if(gold){
        phase5.gold+=gold;
        phase13Credit(chick,'salvaged',gold);
      }
    }
  }
};
function phase13DrawScytheGuide(s){
  const {point,owner}=s;
  if(state!=='playing'||owner.lost||owner.atCoop||owner.carriedBy||owner.health<=0||
     !stage4cVisibleSegment(point.x,point.y,owner.x,owner.y,25))return;
  // Keep the return route a hint, not a promise through scenery. If the
  // straight lane is obstructed, leave the returning blade itself visible.
  if(phase4jLineClear(point.x,point.y,owner.x,owner.y,6)){
    context.save();
    context.globalAlpha=.22+.30*clamp(1-(s.at-elapsed)/.48,0,1);
    context.strokeStyle=PHASE10_TEAM_INK['return-scythe'];
    context.lineWidth=1.5;
    context.setLineDash([5,7]);
    context.beginPath();context.moveTo(point.x,point.y);context.lineTo(owner.x,owner.y);context.stroke();
    context.restore();
  }
  context.strokeStyle='#eae8ce';context.lineWidth=2;
  context.beginPath();context.arc(point.x,point.y,10,elapsed*14,elapsed*14+Math.PI*1.34);context.stroke();
}
function phase14RadarRange(){
  let range=0;
  for(const chick of chicks){
    if(chick.lost||chick.atCoop||chick.carriedBy||chick.health<=0)continue;
    for(const item of phase8CombatItems(chick,'radar'))range=Math.max(range,350+item.level*200);
  }
  return range;
}
// The line from the chick shows where the hook landed; the arrow follows
// the resolved, collision-safe pull from the impact to the new fox position.
function phase15DrawHookTrace(cue){
  const trace=cue.hookTrail,last=trace.length-2;
  // Place the head on the pull's middle rather than across the fox sprite.
  const middle=Math.max(2,Math.ceil(last/4)*2),x=trace[middle],y=trace[middle+1]-4;
  if(!stage4cVisibleSegment(cue.fromX,cue.fromY,trace[0],trace[1],22))return;
  context.setLineDash([3,4]);context.lineWidth=1.3;
  context.beginPath();context.moveTo(cue.fromX,cue.fromY);context.lineTo(trace[0],trace[1]-4);context.stroke();
  context.setLineDash([]);
  const dx=x-trace[middle-2],dy=y-(trace[middle-1]-4),len=Math.hypot(dx,dy)||1;
  const arrow=Math.min(9,Math.hypot(trace[last]-trace[0],trace[last+1]-trace[1])*.24),wing=arrow*.55;
  const nx=dx/len,ny=dy/len;
  context.beginPath();context.moveTo(trace[0],trace[1]-4);
  for(let i=2;i<trace.length;i+=2)context.lineTo(trace[i],trace[i+1]-4);
  context.moveTo(x-nx*arrow-ny*wing,y-ny*arrow+nx*wing);context.lineTo(x,y);
  context.lineTo(x-nx*arrow+ny*wing,y-ny*arrow-nx*wing);
  context.strokeStyle='#456b60';context.lineWidth=3.6;context.stroke();
  context.strokeStyle=PHASE10_TEAM_INK.hookbow;context.lineWidth=1.7;context.stroke();
}
const phase5CombatDrawBase=drawWorld;
drawWorld=function drawPhase5GearFields(){
  phase5CombatDrawBase();
  context.save();
  for(const f of phase5BurnZones){
    context.fillStyle='rgba(202,120,55,.2)';
    context.beginPath();context.arc(f.x,f.y,f.r,0,Math.PI*2);context.fill();
  }
  for(const t of phase5Traps){
    context.strokeStyle='rgba(77,127,76,.65)';context.lineWidth=3;
    context.beginPath();context.arc(t.x,t.y,t.radius,0,Math.PI*2);context.stroke();
  }
  for(const d of phase5Decoys){
    context.fillStyle='rgba(211,196,233,.5)';
    context.beginPath();context.arc(d.dummy.x,d.dummy.y,11,0,Math.PI*2);context.fill();
  }
  for(const s of phase10Scythes)phase13DrawScytheGuide(s);
  // Keep the minimap reserved for eggs. Paint the original world circles
  // only where a player could see them.
  const range=phase14RadarRange();
  if(range>0){
    context.strokeStyle='#ffd38c';context.lineWidth=2;
    for(const f of foxes){
      if(f.dead||f.health<=0||!f.phase4gKind||!phase4jVisible(f,32)||distanceSquared(f,player)>range*range)continue;
      context.beginPath();context.ellipse(f.x,f.y+7,(f.radius||14)+9,10,0,0,Math.PI*2);context.stroke();
    }
  }
  for(const c of chicks){
    const cue=phase10SquadSignals.get(c);
    if(!cue||cue.until<=elapsed||c.atCoop||c.lost)continue;
    const f=(cue.until-elapsed)/.44;
    context.globalAlpha=Math.min(1,f*1.45);
    context.strokeStyle=PHASE10_TEAM_INK[cue.item]||'#ffe8b2';
    context.lineWidth=cue.item==='sniper'?2.8:1.8;
    if(cue.hookTrail){phase15DrawHookTrace(cue);continue;}
    if(cue.item==='armor'||cue.item==='heal'||cue.item==='drone'||cue.item==='hammer'||cue.item==='orbit'){
      context.beginPath();context.ellipse(cue.toX,cue.toY+13,12+(1-f)*17,7+(1-f)*9,0,0,Math.PI*2);context.stroke();
      // For support delivered to someone else, quietly mark the giver too.
      if((cue.item==='armor'||cue.item==='drone')&&
          (cue.fromX-cue.toX)**2+(cue.fromY-cue.toY)**2>25**2){
        context.beginPath();context.ellipse(cue.fromX,cue.fromY+11,7,4,0,0,Math.PI*2);context.stroke();
      }
    }else{
      context.beginPath();context.moveTo(cue.fromX,cue.fromY);
      context.lineTo(cue.toX,cue.toY);context.stroke();
      if(cue.item==='frost'||cue.item==='pulse'||cue.item==='bramble-line'){
        context.beginPath();context.arc(cue.toX,cue.toY,7+(1-f)*13,0,Math.PI*2);context.stroke();
      }
    }
  }
  context.globalAlpha=1;
  context.textAlign='center';context.font='bold 15px sans-serif';
  context.lineWidth=3;context.strokeStyle='#3c3327';
  for(let i=phase5RolePings.length-1;i>=0;i--){
    const event=phase5RolePings[i],remaining=event.until-elapsed;
    if(remaining<=0){phase5RolePings.splice(i,1);continue;}
    const y=event.y-21+remaining*30;
    context.globalAlpha=Math.min(1,remaining*4);context.fillStyle=event.color;
    context.strokeText(event.label,event.x,y);context.fillText(event.label,event.x,y);
  }
  context.restore();
};
