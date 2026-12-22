// Phase 5A/B: a single objective, player-carried eggs, safe coop and map.
// Builds on the existing combat/director, without changing weapon growth.
const PHASE5_GOAL = 10;
const PHASE8_DROP_PATTERNS=new Set(['重撞','冲锋','扑击']);
const phase5FreshStats=()=>({ routes:{short:0,cover:0,risk:0}, routeCaptures:{short:0,cover:0,risk:0,field:0}, eggDrops:0, revives:0, rescued:0, lost:0, gearLost:0, ralliedPacks:0, brokenPacks:0, fordBountyGold:0, relayBreaks:0, heaviestHit:0, lastImpact:null, foxTells:{charger:0,stalker:0,caller:0}, chickStrikes:{pounce:0,contact:0}, hits:{近身:0,重撞:0,冲锋:0,扑击:0,号令:0} });
let phase5RunStats=phase5FreshStats();
let phase5DebriefEntry=null;
let phase72LastRescue=null;
let phase72ReleasedBirds=new Set();
function phase8RecordHit(amount,pattern,fox){
  phase5RunStats.lastImpact={pattern,route:fox.phase6Route||'野地'};
  phase5RunStats.hits[pattern]=(phase5RunStats.hits[pattern]||0)+1;
}
function phase13PaintDebrief(won,safe){
  const meter=document.querySelector('#resultFlock');
  ui.resultPanel.dataset.outcome=won?'home':'field';
  ui.resultEmoji.textContent='';
  if(meter.children.length!==PHASE5_GOAL){
    meter.replaceChildren(...Array.from({length:PHASE5_GOAL},()=>document.createElement('span')));
  }
  for(let i=0;i<PHASE5_GOAL;i++)meter.children[i].classList.toggle('is-home',i<safe);
}
function phase5Debrief(won){
  const safe=phase5SafeCount();
  phase13PaintDebrief(won,safe);
  phase15PaintFlockReceipt();
  phase72PaintRescuePostcard();
  phase5DebriefEntry={
    won, safe, routes:{...phase5RunStats.routes}, eggDrops:phase5RunStats.eggDrops,
    saves:phase5RunStats.revives+phase5RunStats.rescued,
    lost:chicks.filter(c=>c.lost).length, gearLost:phase5RunStats.gearLost, lastImpact:phase5RunStats.lastImpact,
  };
  const stage='归巢 '+safe+'/10 · 狐狸击退 '+foxesDefeated+' 只';
  const route='路线完成：近径 '+phase5RunStats.routes.short+' · 林隙 '+phase5RunStats.routes.cover+' · 险滩 '+phase5RunStats.routes.risk;
  // Attribute a real capture to the fox's original pursuit route, even if
  // it survives banking or the player has started a different expedition.
  const captureNames={short:'近径',cover:'林隙',risk:'险滩',field:'野地'};
  const captures=Object.keys(captureNames).filter(k=>phase5RunStats.routeCaptures[k]>0)
    .map(k=>captureNames[k]+' '+phase5RunStats.routeCaptures[k]+' 次').join(' · ');
  const captureReceipt=captures?'追兵叼鸡：'+captures:'';

  const contribution=typeof phase10SquadReport==='function'?phase10SquadReport(phase5RoleStats):'';
  let relay='';
  if(typeof phase13TeamRelays!=='undefined'&&phase13TeamRelays){
    const opener=PHASE5_GEAR_BY_ID[phase13LastRelay?.from]?.name;
    const finisher=PHASE5_GEAR_BY_ID[phase13LastRelay?.to]?.name;
    relay='小鸡接力 '+phase13TeamRelays+(opener&&finisher?'（最近：'+opener+' → '+finisher+'）':'');
  }
  if(phase5RunStats.relayBreaks)relay+=(relay?' · ':'')+'协防逼停 '+phase5RunStats.relayBreaks+' 次';
  const gear=contribution?'小队贡献：'+contribution:'';
  const technique=player.phase11Uses&&typeof PHASE11_RIPOSTE!=='undefined'?
    '战技：'+(player.phase11Technique==='tech-cross-hammer'?'侧步横锤':player.phase11Technique==='tech-angle-spear'?'牵线回枪':player.phase11Technique==='tech-guard-sword'?'守锋截斩':player.phase11Technique==='tech-escort'?'替队友断后':PHASE11_RIPOSTE[player.weapon][2])+' '+player.phase11Uses+' 次':
    phase14CoverPistol()?'护航手铳：截招 '+(player.phase14CoverUses||0)+' 次':
    player.phase20AnchorRifle?'留影步枪：弹影命中 '+(player.phase20AnchorContacts||0)+' 次 · 绕障 '+(player.phase20AnchorFlanks||0)+' 次':
    player.phase20Recoil?'退蹬霰弹：后撤 '+(player.phase20RecoilUses||0)+' 次':'';
  const recovery='营救 '+phase5DebriefEntry.saves+' 次 · 落蛋 '+phase5RunStats.eggDrops+' 次'+
    (phase5DebriefEntry.lost?' · 失散 '+phase5DebriefEntry.lost+' 只':'')+
    (phase5DebriefEntry.gearLost?' · 损失装备 '+phase5DebriefEntry.gearLost+' 件':'');
  const ford=phase5RunStats.fordBountyGold>0?'险滩赏金：额外 '+phase5RunStats.fordBountyGold+' 金'+(phase5.fordSignalUnlocked?' · 曾获岔路风旗':''):'';
  const tactic=phase5RunStats.brokenPacks||phase5RunStats.ralliedPacks?
    '狐群节奏：打散 '+phase5RunStats.brokenPacks+' 队 · 敌方号令 '+phase5RunStats.ralliedPacks+' 次':'';
  const hit=phase5DebriefEntry.lastImpact?.pattern;
  // A first-trip contact loss calls for a retreat lesson, not a suggestion
  // to choose the same easy route again. Keep specialist/later advice intact.
  const firstCarry=!won&&safe<=1&&phase5.deliveries===0&&!!phase5.carried&&hit==='近身'&&
    !phase5DebriefEntry.lost&&!phase5RunStats.eggDrops;
  const hint=won?'':hit==='铁面封路'?'最后一击是铁面狐封路：横着跑出虚线，或用岩石挡住路线；再强的武器也不能截停它。':
    hit==='冲锋'?'最后一击是冲锋：看到地上的长线时横向撤开，别沿线往后跑。':
    hit==='扑击'?'最后一击是扑击：狐狸伏低后只扑向原位置，换侧即可躲开。':
    hit==='重撞'?'最后一击是重撞：别贴着蛮力狐，看到赭色扇面就从侧边绕开。':
    phase5DebriefEntry.lost>0?'下局看到叼鸡标记，先追上携带者，再考虑取蛋。':
    phase5RunStats.eggDrops?'下局先绕开重击，再拾回蛋。重拾不会引来第二轮。':
    firstCarry?'背蛋后先往鸡棚走。狐狸堵住去路，再用战术技开路。':
    hit==='近身'&&(phase5DebriefEntry.lastImpact.route==='risk'||phase5.carried?.route==='risk')&&safe>=3?
      (contribution?'险滩被贴身打倒：先横撤到开阔地。下局可先送一趟林隙，再挑战险滩。':
        '险滩被贴身打倒：下局先送一趟林隙拿白装，带上护卫小鸡再走险滩。'):
    hit==='近身'&&safe>=3?'最后一击是近身：先退到开阔地，再穿过狐狸拦截线。':
    phase5RunStats.routes.short>=2&&!phase5RunStats.routes.cover?
      '下局可试林隙，首次送回林隙的蛋会获得一件白装。':
    phase5RunStats.routes.short?'负伤的装备鸡可在鸡棚付费治疗，再带它出战。':
    '下一趟可先走近径，留补给应对后半程。';
  return [firstCarry?hint:'',stage,route,recovery,captureReceipt,ford,gear,relay,technique,tactic,!firstCarry?hint:''].filter(Boolean).join('\n');
}
// One deliberately composed special per selected pack, never an invisible
// upgrade triggered merely by having left a browser tab open.
function phase8PackSpecial(order,progress,route){
  if(!order||order.first||order.slot!==1||progress<2)return null;
  if(route==='short')return progress>=6&&order.pack===1?'charger':null;
  if(route==='cover'){
    if(order.pack===1)return 'stalker';
    return progress>=6&&order.pack===2?'caller':null;
  }
  if(route==='risk'){
    if(order.pack===0)return 'charger';
    if(order.pack===1)return progress>=5?'caller':null;
    if(order.pack===2&&progress>=6)return 'stalker';
  }
  return null;
}
const phase5 = { eggs: [], carried: null, runs: 0, waveTimer: 0, waveLeft: 0, gold: 0, encounter: null, dropped: null, deliveries: 0, trails: {}, breathUntil: 0 };
const phase5Map = document.createElement('canvas');
phase5Map.id = 'phase5Map';
phase5Map.width = 222;
phase5Map.height = 162;
phase5Map.setAttribute('aria-label', '牧场小地图：鸡棚、玩家和鸡蛋位置');
phase5Map.style.cssText = 'position:fixed;right:14px;top:72px;width:222px;height:162px;z-index:8;border:2px solid #746d50;border-radius:12px;background:#dce8ce;box-shadow:0 3px 14px #0004;pointer-events:none';
document.querySelector('#app').appendChild(phase5Map);
const phase5CoopButton = document.createElement('button');
phase5CoopButton.type = 'button';
phase5CoopButton.id = 'phase5CoopButton';
phase5CoopButton.textContent = '鸡棚：带上 / 留守小鸡';
phase5CoopButton.style.cssText = 'position:fixed;bottom:92px;left:50%;transform:translateX(-50%);z-index:12;border:2px solid #ac905c;border-radius:12px;padding:10px 18px;background:#fbefcf;color:#493e2b;font-weight:bold;display:none';
document.querySelector('#app').appendChild(phase5CoopButton);
const phase5Status = document.createElement('div');
phase5Status.id = 'phase5Status';
phase5Status.style.cssText = 'position:fixed;right:14px;top:243px;z-index:8;padding:7px 9px;border-radius:9px;background:#f7edd9e8;color:#483c2d;font:700 13px sans-serif;pointer-events:none';
document.querySelector('#app').appendChild(phase5Status);
// Keep navigation visible on mobile without covering the entire play area.
function phase5SizeNavigation(){
  const small=window.innerWidth<700;
  phase5Map.style.width=small?'150px':'222px';
  phase5Map.style.height=small?'110px':'162px';
  phase5Map.style.top=small?'98px':'72px';
  phase5Status.style.top=small?'216px':'243px';
  phase5Status.style.fontSize=small?'11px':'13px';
}
window.addEventListener('resize',phase5SizeNavigation);
phase5SizeNavigation();

// Match the number on the coop card, including after earlier arrivals are lost.
function phase5EscortName(chick,short=false){
  const number=phase5RosterNumber(chick);
  return number ? number+'号'+(short?'':'小鸡') : '小鸡';
}
// Names are stable on the same pasture seed and unique across a normal flock.
const PHASE72_CHICK_NAMES=Object.freeze([
  '麦穗','栗子','豆包','稻芽','圆柚','铃铛','松果','草团','小满','金盏','瓜籽','杏仁',
  '南瓜','柿饼','苔苔','暖豆','芝麻','阿粟','绒球','芦芽','谷粒','雨点','枣泥','露露',
]);
function phase72ChickName(chick){
  const index=phase5RosterNumber(chick)-1;
  if(index<0)return '';
  let offset=0;
  const seed=phase6.seed||'';
  for(let i=0;i<seed.length;i++)offset=(Math.imul(offset,31)+seed.charCodeAt(i))>>>0;
  const name=PHASE72_CHICK_NAMES[(offset+index*5)%PHASE72_CHICK_NAMES.length];
  const generation=Math.floor(index/PHASE72_CHICK_NAMES.length);
  return name+(generation?' '+(generation+1):'');
}
function phase72ChickNameSuffix(chick){
  const name=phase72ChickName(chick);
  return name?'（'+name+'）':'';
}
// A stable cosmetic perch in the yard. Nothing in targeting, movement or
// the roster reads it; dispatch still starts next to the guardian.
function phase72YardOccupy(chick){
  let taken=0;
  for(const c of chicks){
    if(c===chick||!c.atCoop||c.lost||!Number.isInteger(c.phase72YardSlot))continue;
    taken|=1<<c.phase72YardSlot;
  }
  let slot=chick.phase72YardSlot;
  if(!Number.isInteger(slot)||(taken&(1<<slot))){
    slot=0;while(slot<10&&(taken&(1<<slot)))slot++;
  }
  chick.phase72YardSlot=slot<10?slot:undefined;
}
function phase72ChickRelief(chick){
  chick.phase72ReliefUntil=elapsed+.6;
}
// Confirm a bird was actually released, whether it was the guardian or
// its squad that struck. This is not triggered by hatch, revive or a snare.
let phase72RescueCallReady=0;
function phase72ConfirmRelease(chick){
  // Keep only the last confirmed release. Status is read at settlement so
  // a bird recaptured later is never presented as having made it home.
  phase72LastRescue={bird:chick,helper:null};
  phase72ReleasedBirds.add(chick);
  phase72ChickRelief(chick);
  chick.phase72FreedUntil=elapsed+.68;
  if(!soundEnabled||state!=='playing'||document.hidden||elapsed<phase72RescueCallReady||
      distanceSquared(player,chick)>300**2||!phase4jVisible(chick,24))return;
  phase72RescueCallReady=elapsed+.45;
  // Keep the small team chatter out of the chirp. This doesn't suppress a
  // fox warning, the player's hit sound, or the visible equipment action.
  phase13EscortSound=null;
  phase13EscortSoundReady=Math.max(phase13EscortSoundReady,elapsed+.23);
  playStage72RescueCall();
}
// Every deployed chick has its own HP. No awakened/cultivated immunity.
// Repeated fox contact is throttled, but there is no automatic regeneration.
function phase5TryAttackChick(fox, chick) {
  if (!chick || chick.atCoop || chick.lost || chick.carriedBy) return;
  chick.maxHealth ??= 100;
  chick.health ??= chick.maxHealth;
  if ((chick.downedFor || 0)>0 || (chick.invulnerableFor || 0)>0) return;
  if (chick.health>0) {
    const baseDamage=fox.type==='brute'?34:fox.phase4gKind?30:22;
    const armor=typeof phase5GearDamageReduction==='function'?phase5GearDamageReduction(chick):0;
    const threatScale=fox.phase9EscortScale??fox.phase5DamageScale??1;
    phase5RunStats.chickStrikes[fox.phase4gMode==='pounce'?'pounce':'contact']++;
    chick.health=Math.max(0,chick.health-Math.max(2,Math.round(baseDamage*threatScale*(1-armor))));
    chick.invulnerableFor=.8;
    addParticles(chick.x,chick.y,'!',2);
    if(chick.health===0 && typeof phase5GearPreventFatal==='function'
       && phase5GearPreventFatal(chick))return;
    if(typeof phase5GearOnHit==='function')phase5GearOnHit(chick,fox);
    if(chick.health===0) {
      chick.downedFor=2.2;chick.reviveProgress=0;chick.phase5AidHint='倒地';
      phase4iMessage(phase5EscortName(chick)+'倒地：赶走周围狐狸，贴近 1.5 秒扶起');
    }
    return;
  }
  fox.carrying=chick;
  chick.carriedBy=fox;
  const captureRoute=Object.hasOwn(phase5RunStats.routeCaptures,fox.phase6Route)?fox.phase6Route:'field';
  phase5RunStats.routeCaptures[captureRoute]++;
  chick.downedFor=0;chick.reviveProgress=0;
  fox.target=null;
  fox.phase4jEscape=null;fox.phase4jEscapeFacing=null;fox.phase4jPickupFor=.65;fox.phase13SnareUntil=0;
  phase4iMessage(phase5EscortName(chick)+'被叼走'+phase72ChickNameSuffix(chick)+'！打倒狐狸，或用强力眩晕救回');
  addParticles(fox.x,fox.y,'!',2);
  playTone(170,.1,.04,'sawtooth');
}
function phase5Coop() { return phase4iCoop(); }
function phase5SafeCount() {
  // Called by the HUD, director and delivery check; count without an array.
  let safe=0;
  for(let i=0;i<chicks.length;i++){
    const c=chicks[i];
    if(c.atCoop&&!c.lost)safe++;
  }
  return safe;
}
function phase5NearCoop() {
  const coop = phase5Coop();
  return Math.hypot(player.x-coop.x, player.y-coop.y) <= PHASE4I.deliveryRadius;
}
function phase5RefillEggs() {
  if (phase5SafeCount() >= PHASE5_GOAL || phase5.dropped || phase5.carried) return;
  const useSeed = phase6.seed;
  const planned = ChickRoutes.plan({
    seed: useSeed, round: phase5.deliveries, world, coop: phase5Coop(),
    clear: phase4jReachable, existing: phase5.eggs, landmarks:phase8Landmarks(), spacing:800,
  });
  phase5.eggs.push(...planned.slice(0, 3-phase5.eggs.length));
}
function phase14RouteBanner(copy,seconds){
  phase5.routeBanner=copy;
  ui.waveNotice.textContent=copy;
  ui.waveNotice.classList.remove('hidden');
  waveNoticeTimer=seconds;
}
function phase14EndRouteBanner(){
  // The boss uses the same DOM node. Only remove the banked route's alert.
  if(phase5.routeBanner!==undefined&&ui.waveNotice.textContent===phase5.routeBanner){
    ui.waveNotice.classList.add('hidden');
    waveNoticeTimer=0;
  }
  phase5.routeBanner=undefined;
}
const phase20TrailLevel=route=>phase5.trails[route]||0;
const phase20TrailCopy=route=>phase20TrailLevel(route)>=3?
  (route==='cover'?'林隙足迹太重，末队会换侧截路':'狐狸熟悉归路，两处拦截'):
  phase20TrailLevel(route)>=2?'狐狸认出足迹，前方拦截':'';
function phase5SetPressure(score,reason){
  phase4f.pressure=score;
  phase4f.phase=ChickRoutes.pressureBudget(score).phase;
  phase4f.lastDecision=reason;
  phase4f.multiplier=.90+score*.008;
}
function phase5OnBreather(){
  return !phase5.carried&&!phase5.dropped&&elapsed<phase5.breathUntil;
}
function phase5TriggerAmbush() {
  const egg = phase5.carried;
  const home = phase5Coop();
  const distance = Math.hypot(player.x-home.x,player.y-home.y);
  phase5.breathUntil=0;
  phase5SetPressure(ChickRoutes.pressureOnPickup({score:phase4f.pressure,round:phase6Progress(),
    banked:phase5.deliveries,hunt:phase6.hunt,health:player.health/player.maxHealth,route:egg?.route}),
    '背蛋追击 · 仅影响后续增援');
  const plan = ChickRoutes.encounter({
    seed: phase6.seed, round: phase5.deliveries, route: egg?.route || 'short',
    distance, speed: player.speed, pressure:phase4f.pressure, trail:phase20TrailLevel(egg?.route)
  });
  phase5.runs++;
  phase5.encounter = { plan, route:egg?.route||'short', next:0, clock:0, realClock:0, warning:null };
  phase5.waveLeft = waveRemaining = plan.count;
  phase5.waveTimer = 0;
  phase5.ambushUntil = elapsed + plan.duration;
  phase14RouteBanner('⚠ 狐狸潮 · '+(egg?.hint || '背蛋返回鸡棚！'),3.8);
  addParticles(player.x,player.y,'!',6);
  playTone(230,.18,.055,'sawtooth');
}
function phase6Incoming(spawn,awayFrom=null) {
  const home = phase5Coop();
  const toward = Math.atan2(home.y-player.y,home.x-player.x) + spawn.angle;
  const distance = Math.min(460,Math.max(330,Math.hypot(player.x-home.x,player.y-home.y)*.60));
  for (let i=0;i<13;i++){
    const a=toward+(i===0?0:Math.ceil(i/2)*.38*(i%2?1:-1));
    const x=player.x+Math.cos(a)*distance, y=player.y+Math.sin(a)*distance;
    if (x<50||y<50||x>world.width-50||y>world.height-50) continue;
    if (Math.hypot(x-home.x,y-home.y)<215 ||
        (awayFrom&&(x-awayFrom.x)**2+(y-awayFrom.y)**2<250**2) || !phase4jReachable(x,y,25)) continue;
    return { x,y,angle:a };
  }
  return null;
}
// Routes pay for different needs, not just three travel times. The escort
// route reward is finite; the safest path is still valid but isn't every build's
// automatic choice. Banking never heals the deployed chick.
const PHASE10_PACK_BOUNTY=12;
const PHASE13_HERB_DISCOUNT=6;
let phase13HerbArrival=null;
function phase13HerbWound(chick){
  return !chick.lost&&!chick.atCoop&&!chick.carriedBy&&chick.health>0&&chick.equipment?.length
    ? Math.floor(chick.maxHealth-chick.health) : 0;
}
function phase13HerbEscort(onArrival=false){
  const hasVoucher=chicks.some(c=>!c.lost&&c.phase13Herbs);
  if(hasVoucher||phase13HerbArrival||phase5SafeCount()>=PHASE5_GOAL-1)return null;
  let recipient=null,biggestWound=19;
  for(const chick of chicks){
    if(onArrival&&distanceSquared(chick,phase5Coop())>(PHASE4I.deliveryRadius+135)**2)continue;
    const missing=phase13HerbWound(chick);
    if(missing>biggestWound){biggestWound=missing;recipient=chick;}
  }
  return recipient;
}
function phase13AwardHerbs(chick){
  chick.phase13Herbs=true;
  return '草药给 '+phase5EscortName(chick,true)+'（治疗折扣）';
}
function phase13TickHerbArrival(){
  if(!phase13HerbArrival)return;
  const {escort,until}=phase13HerbArrival;
  if(elapsed>=until||!phase5NearCoop()||phase5.carried||phase5SafeCount()>=PHASE5_GOAL||phase13HerbWound(escort)<20){
    phase13HerbArrival=null;return;
  }
  if(distanceSquared(escort,phase5Coop())<=PHASE4I.deliveryRadius**2){
    phase13HerbArrival=null;
    phase4iMessage(phase13AwardHerbs(escort));
  }
}
function phase10RouteSupply(route){
  if(route==='short'){
    const trail=phase20TrailLevel('short');
    // Fresh shortcut is still the emergency option. After four deliveries,
    // repeated use of the same exposed lane leaves less supply to bank.
    if(phase5.deliveries>=4&&trail>=2)return trail>=3?8:12;
    return phase5.deliveries<2?20:16;
  }
  return route==='cover'?12:8;
}
function phase10RouteOffer(egg) {
  if(!egg)return '';
  const read=phase20TrailCopy(egg.route);
  const reduced=egg.route==='short'&&phase5.deliveries>=4&&phase20TrailLevel('short')>=2;
  const supply='最多回 '+phase10RouteSupply(egg.route)+' HP'+(reduced?' · 近径补给告急':'')+(read?' · '+read:'');
  if(egg.route==='cover'){
    const estate=supply+' · 绕掩体可拖慢增援';
    if(phase5RunStats.routes.cover===0)return estate+' · 首送白装';
    if(phase13HerbEscort())return estate+' · 护伤鸡到棚可领草药';
    return estate;
  }
  if(egg.route==='risk')return supply+' · 击倒★另 +'+PHASE10_PACK_BOUNTY+' 金'+(phase5.fordSignalUnlocked?'':' · 首获风旗');
  return supply+(phase72RoadEligible()?' · 近径可能列阵，可绕行':'');
}
function phase10RoutePayout(egg) {
  const wounded=Math.max(0,player.maxHealth-player.health);
  const supply=phase10RouteSupply(egg.route);
  const recovered=Math.min(wounded,supply);
  player.health+=recovered;
  const notes=[];
  if(recovered>=1)notes.push('补给 +'+Math.floor(recovered)+' HP');
  if(egg.route==='cover'&&phase5RunStats.routes.cover===0&&typeof phase5AddItem==='function'){
    const stocked=new Set(phase5Arsenal.items.map(i=>i.id));
    const picks=['pulse','armor','rotary','frost'].filter(id=>!stocked.has(id));
    const choices=picks.length?picks:['pulse','armor','rotary','frost'];
    // No shared combat RNG draw: opening chests can't reshuffle this reward.
    const pick=choices[Math.floor(ChickRoutes.rng('cover-reward/'+phase6.seed)()*choices.length)];
    if(phase5AddItem(pick))notes.push('白装：'+PHASE5_GEAR_BY_ID[pick].name);
  }
  // The first woodland run still gives equipment. Later runs can save on
  // treatment, but only if the wounded escort actually makes it to the yard.
  if(egg.route==='cover'&&phase5RunStats.routes.cover>0){
    const escort=phase13HerbEscort(true);
    if(escort){
      if(distanceSquared(escort,phase5Coop())<=PHASE4I.deliveryRadius**2)notes.push(phase13AwardHerbs(escort));
      else {
        phase13HerbArrival={escort,until:elapsed+2.6};
        notes.push('往院里走，等 '+phase5EscortName(escort,true)+' 跟上');
      }
    }
  }
  if(egg.route==='risk'&&egg.phase10Bounty===true){
    phase5.gold+=PHASE10_PACK_BOUNTY;phase5RunStats.fordBountyGold+=PHASE10_PACK_BOUNTY;notes.push('破阵 +'+PHASE10_PACK_BOUNTY+' 金');
    if(!phase5.fordSignalUnlocked&&phase5AddItem('ford-signal')){
      phase5.fordSignalUnlocked=true;notes.push('背包获得岔路风旗');
    }
  }
  return notes.join(' · ');
}
function phase5Deliver() {
  phase13TickHerbArrival();
  if (!phase5NearCoop()) {
    // A deployed chick has now left the yard and can be delivered on return.
    for (const chick of chicks) chick.phase5Departing = false;
    return;
  }
  let delivered = 0;
  let routeBonus = 0, routeReward='', hatchName='', firstPractice=false;
  let pursuit = false;
  if (phase5.carried) {
    routeBonus=phase5.carried.bonus||0;
    phase5.gold+=routeBonus;routeReward=phase10RoutePayout(phase5.carried);phase5.deliveries++;
    // Spend the breather on departure or on regrouping. It is not renewed by
    // waiting, returning without an egg, or repeatedly dropping an egg.
    phase5.breathUntil=elapsed+Math.max(7,13-phase5.deliveries)-(phase6.hunt?2:0);
    if(phase5.carried.route in phase5RunStats.routes){
      phase5RunStats.routes[phase5.carried.route]++;
      phase5.trails=ChickRoutes.trailAfter(phase5.trails,phase5.carried.route);
    }
    phase6.directionUntil=0;
    phase14EndRouteBanner();
    // Banking closes only the reinforcement queue. The chasing foxes
    // keep their HP, targets (unless the target went safely inside) and tells.
    pursuit=foxes.some(fox=>!fox.dead&&!fox.carrying&&fox.phase5Ambush&&
      distanceSquared(fox,player)<480**2);
    phase5.carried = phase5.dropped = phase5.encounter = null;
    phase5.waveLeft=waveRemaining=0;
    // Already-safe hatchling: never count the same chick twice.
    const chick = phase4hCreateChick();
    chick.atCoop = true;
    chick.health = 100; chick.maxHealth = 100;
    chick.x = phase5Coop().x+22;
    chick.y = phase5Coop().y+20;
    chick.protectedFor = 0;
    chicks.push(chick);
    phase72YardOccupy(chick);
    hatchName=phase72ChickName(chick);
    phase72ChickRelief(chick);
    delivered++;
    phase4i.deliveries++;
    firstPractice=homecoming72FirstEscortPractice();
  }
  for (const chick of chicks) {
    if (chick.lost || chick.atCoop || chick.carriedBy || chick.phase5Departing ||
        !phase13CoopCanGather(chick)) continue;
    // Equipped escorts keep their expedition assignment on every return.
    // Only unarmed rescued/follower chicks are deposited automatically.
    // A player can deliberately recall an equipped chick from the coop panel.
    if (Array.isArray(chick.equipment) && chick.equipment.length > 0) continue;
    chick.atCoop = true;
    phase72YardOccupy(chick);
    // Stop enemies from continuing to chase a chick that is now safely home.
    for (const fox of foxes) if (fox.target === chick) fox.target = null;
    chick.x = phase5Coop().x + 18 + Math.random()*22;
    chick.y = phase5Coop().y + 12 + Math.random()*23;
    delivered++;
  }
  if (delivered) {
    const escort=routeBonus&&typeof phase10BankSquadTrip==='function'?phase10BankSquadTrip():'';
    addParticles(phase5Coop().x,phase5Coop().y,'✿',8);
    phase4iMessage('安全归巢 +' + delivered + ' · 鸡棚 ' + phase5SafeCount()+'/'+PHASE5_GOAL+(routeBonus?' · +'+routeBonus+' 金币':'')+(routeReward?' · '+routeReward:'')+
      (pursuit?' · 追兵还在！':'')+(firstPractice?' · 首趟历练，可选强化':'')+(hatchName?' · '+hatchName+'破壳':'')+(escort?' ｜小队 '+escort:''));
    if(hatchName&&phase5SafeCount()<PHASE5_GOAL)playStage72HomeCue();
    phase5RefillEggs();
  }
  if (phase5SafeCount() >= PHASE5_GOAL) phase5Victory();
}
function phase5Victory() {
  if (state!=='playing') return;
  state='result';
  if(phase5CoopButton.style.display!=='none')phase5CoopButton.style.display='none';
  ui.hud.classList.add('hidden');
  ui.upgradePanel.classList.add('hidden');
  ui.resultPanel.classList.remove('hidden');
  ui.resultEmoji.textContent='🏠';
  ui.resultTitle.textContent='十只小鸡，平安归巢！';
  ui.resultText.textContent=phase5Debrief(true);
  ui.resultBest.textContent='归巢通关 · '+formatEndlessTime(elapsed)+' · 不限时';
  phase6RecordVictory();
  phase13PresentDebrief();
  playStage72HomeCue(true);
}
// Disable the earlier timed single-egg scheduler; the Phase 5 world uses 3
// persistent, player-pickable eggs and replenishes on delivery, not a timer.
phase4iUpdateEgg = function phase5NoLegacyEggs(){};
const phase5ResetBase = resetGame;
resetGame = function resetPhase5() {
  stage72CancelHomeCue();
  phase5RunStats=phase5FreshStats();phase5DebriefEntry=null;phase72LastRescue=null;phase72ReleasedBirds.clear();phase13HerbArrival=null;
  phase5.eggs=[];phase5.carried=null;phase5.runs=0;phase5.deliveries=0;phase5.encounter=null;phase5.dropped=null;phase5.trails={};phase5.fordSignalUnlocked=false;phase5.roadblockUsed=false;
  phase6Reset();
  phase5.waveTimer=0;phase5.waveLeft=0;phase5.ambushUntil=0;phase5.gold=0;
  phase5.patrol=null;phase5.patrolReady=0;phase5.routeBanner=undefined;
  phase5.cleanPush=0;phase5.cleanPushAt=-Infinity;phase5.counterPacks=0;phase5.breathUntil=0;
  phase5ResetBase();
  phase5SetPressure(36,'动态压力：警戒');
  phase4i.egg=null;
  player.x=phase5Coop().x;player.y=phase5Coop().y+35;
  camera.x=player.x;camera.y=player.y;
  // Start with one safe chick. Leave it in the coop until explicitly selected.
  for (const chick of chicks) {
    chick.atCoop=true;
    phase72YardOccupy(chick);
    chick.x=phase5Coop().x+18;
    chick.y=phase5Coop().y+18;
    chick.health=100;chick.maxHealth=100;
  }
  phase5RefillEggs();
  updateCamera(0,true);updateHud();
};
// Coop occupants neither trail the player nor become fox targets.
const phase5UpdateChicksBase = updateChicks;
updateChicks = function updatePhase5Chicks(dt) {
  const all=chicks;
  for (const c of all) {
    if (c.atCoop || c.lost) continue;
    c.maxHealth ??= 100;
    c.health ??= c.maxHealth;
    c.invulnerableFor=Math.max(0,(c.invulnerableFor||0)-dt);
    c.downedFor=Math.max(0,(c.downedFor||0)-dt);
    if (c.health<=0 && !c.carriedBy) {
      // Hold position near a downed chick without an adjacent fox to revive it.
      const nearPlayer=distanceSquared(player,c)<57**2&&phase4jLineClear(player.x,player.y,c.x,c.y,3);
      const threatened=nearPlayer&&foxes.some(f=>!f.dead&&f.health>0&&distanceSquared(f,c)<68**2&&
        phase4jLineClear(f.x,f.y,c.x,c.y,3));
      // Reuse the actual revive check rather than inferring danger from the fall timer.
      c.phase5AidHint=nearPlayer?(threatened?'赶开狐狸':'扶起中'):'靠近扶起';
      c.reviveProgress=nearPlayer&&!threatened
        ? (c.reviveProgress||0)+dt : 0;
      if(c.reviveProgress>=1.5){
        c.health=15;c.reviveProgress=0;c.downedFor=0;c.invulnerableFor=1.5;phase5RunStats.revives++;
        addParticles(c.x,c.y,'+',5);
        phase72ChickRelief(c);
        phase4iMessage(phase5EscortName(c)+'已扶起'+phase72ChickNameSuffix(c)+'，仅恢复 15 点生命；借掩护撤回鸡棚');
      }
    }
  }
  chicks=all.filter(c=>!c.atCoop&&(c.health>0||c.carriedBy));
  try { phase5UpdateChicksBase(dt); }
  finally { chicks=all; }
};
const phase5NearestBase = nearestAvailableChick;
nearestAvailableChick = function phase5NearestOutside(fox) {
  if((fox.phase10GuardTargetUntil||0)>elapsed)return null;
  // The underlying selection already skips coop occupants. Keep one pass:
  // guardian-targeting foxes can ask again every tick without a chick target.
  const target=phase5NearestBase(fox);
  // Ordinary pack members split their pressure if a close escort is already
  // occupied. Swift/elite hunters, isolated or downed allies still get
  // pursued. This shifts the extra threat onto the guardian, not off the map.
  if(target?.equipment?.length&&target.health>0&&!fox.phase4gKind&&fox.type!=='swift'&&
     distanceSquared(player,target)<240**2){
    let occupied=0;
    for(const other of foxes){
      if(other!==fox&&!other.dead&&!other.carrying&&other.health>0&&other.target===target&&
         distanceSquared(other,target)<230**2&&++occupied>=2){
        fox.phase10GuardTargetUntil=elapsed+.5;return null;
      }
    }
  }
  return target;
};
// No instant loss because all the surviving chickens are safely in the coop.
// The existing game update has an old 'no living chickens' failure case,
// but 1+ safe chicks remain represented in the chick array.
// Phase 5 difficulty follows homecoming progress, never unlimited elapsed time.
// The ordinary director's periodic waves and three-minute bosses would undermine
// the new one-goal egg ambush loop; keep regular roaming foxes for XP and gold.
// Strength and pacing scale with homecomings, combat progression and actual
// director measurements. Time alone never raises the challenge indefinitely.
function phase5AdjustPressure(){
  const hp=Math.max(1,player.maxHealth);
  const active=!phase5NearCoop()||foxes.some(f=>!f.dead&&!f.carrying&&distanceSquared(f,player)<240**2);
  const next=ChickRoutes.pressureStep({score:phase4f.pressure,round:phase6Progress(),active,
    carrying:!!(phase5.carried||phase5.dropped),health:player.health/hp,damage:phase4f.damage/hp,
    kills:phase4f.killed,grabs:phase4f.grabs,losses:phase4f.lost,banked:phase5.deliveries,hunt:phase6.hunt,breath:phase5OnBreather()});
  // Only live performance can change the next pack's form. Kills without
  // harm or losses over two windows (or one large sweep) replace a later ordinary fox, not add one.
  const clean=active&&!!phase5.carried&&phase5.deliveries>=4&&player.health/hp>=.59&&
    phase4f.killed>=3&&phase4f.damage/hp<.105&&!phase4f.grabs&&!phase4f.lost;
  if(clean){phase5.cleanPush=Math.min(2,(phase5.cleanPush||0)+(phase4f.killed>=7?2:1));phase5.cleanPushAt=elapsed;}
  else if(active&&(phase4f.damage/hp>=.13||phase4f.grabs||phase4f.lost||
      elapsed-(phase5.cleanPushAt??-Infinity)>11))phase5.cleanPush=0;
  phase5SetPressure(next.score,next.reason);
  phase4f.spawned=phase4f.killed=phase4f.damage=phase4f.lost=phase4f.grabs=0;
}
function phase5Difficulty(progress=phase6Progress()){
  const base=1+progress*.105;
  const measured=phase4f?Math.max(.9,Math.min(1.7,phase4f.multiplier)):1;
  const fragile=(player?.health||0)<(player?.maxHealth||100)*.32;
  return Math.max(1,Math.min(2.5,base*measured*(fragile?.88:1)));
}
// The local limit covers this ambush and anything close enough to join it.
// A previous pack left across the farm should not turn the next route's
// scheduled threat into a regular fox. Keep a separate whole-map ceiling.
function phase13PackHasEliteRoom(entrant,progress){
  const limit=progress>=5?2:1;
  let nearby=0,worldwide=0;
  for(const foe of foxes){
    if(foe.dead||foe.health<=0||!foe.phase5Ambush||!foe.phase4gKind)continue;
    if(++worldwide>=4)return false;
    if((foe.phase6Run===phase5.runs||distanceSquared(foe,player)<700**2||
        distanceSquared(foe,entrant)<480**2)&&++nearby>=limit)return false;
  }
  return true;
}
function phase20CounterKind(incoming,order,progress,pressure){
  if(!incoming||!order||incoming.counterUsed||!phase5.carried||order.pack<1||order.first||
     (order.slot<1||order.slot>3)||order.type!=='normal')return null;
  const hp=player.health/player.maxHealth, recent=elapsed-(phase5.cleanPushAt??-Infinity)<=11;
  if(!phase6.hunt){
    if(progress<5||pressure<58||(phase5.cleanPush||0)<2||!recent||player.health<player.maxHealth*.56)return null;
  }else{
    // No escalation in the first three deliveries, when hurt, or underneath a
    // live iron-mask tell. This still replaces just one pre-budgeted body.
    const a=phase20Mask.attack,m=PHASE20_MASK;
    if(progress<3||pressure<54||hp<.62||a&&elapsed-a.at<m.tell+m.dash)return null;
    const clean=recent&&(phase5.cleanPush||0)>=1;
    if(!clean&&!(progress>=6&&pressure>=64&&hp>=.78))return null;
  }
  if(phase6.hunt&&incoming.route==='risk')return 'caller';
  return incoming.route==='cover'?'stalker':'charger';
}
function phase20ApplyCounter(fox,kind,incoming){
  const hp=fox.health,xp=fox.xp,speed=fox.speed;
  phase4gMakeElite(fox,kind);
  fox.health=fox.maxHealth=hp;fox.xp=xp;
  fox.speed=fox.phase4gBaseSpeed=speed;
  fox.phase4gCooldown=kind==='caller'?1.35:.57;
  // The hunted ford's rear unit rallies the existing squad without
  // adding bodies; naturally occurring callers keep their old behavior.
  if(kind==='caller')fox.phase8Called=true;
  fox.phase20CounterPack=true;incoming.counterUsed=true;
  phase5.counterPacks=(phase5.counterPacks||0)+1;
  phase5.cleanPush=0;
  // Do not tell the eye to leave a more recent or more urgent real telegraph.
  if(!(phase6.tacticImmediate&&elapsed<phase6.tacticUntil))
    phase6Tactic(kind==='stalker'?'后队换潜行狐 · 看小鸡脚下的扑击线':
      kind==='caller'?'后队换号令狐 · 见扩散圆环可截断':'后队换冲锋狐 · 看长线，横移别直退',1.7);
}
function phase5SpawnThreat(forced=null,isAmbush=false,point=null,order=null){
  if(foxes.length>=currentFoxLimit())return false;
  const before=foxes.length;
  const eliteSuppressed=phase4g.suppressElite;
  phase4g.suppressElite=true;
  let created;
  try{created=spawnFox(forced);}
  finally{phase4g.suppressElite=eliteSuppressed;}
  if(!created||foxes.length<=before)return false;
  const fox=foxes[foxes.length-1];
  if(point){fox.x=point.x;fox.y=point.y;}
  if(!fox.phase4gKind || fox.phase4gKind!=='boss'){
    const progress=phase6Progress();
    const intensity=phase5Difficulty();
    // Higher health creates room for equipped chicks to actually fire their
    // independent weapons before the player clears every target alone.
    const hpFactor=1.08+.18*(intensity-1)+(isAmbush?.08:0);
    const speedFactor=1.02+.06*(intensity-1)+(isAmbush?.04:0);
    fox.health=Math.round(fox.health*hpFactor);
    fox.maxHealth=fox.health;
    fox.speed*=speedFactor;
    const heat=ChickRoutes.pressureBudget(phase4f.pressure);
    fox.phase5DamageScale=Math.min(2.05,(1.10+progress*.070+(isAmbush?.13:0))*heat.damage);
    // Extra bodies already make a short escort harder to protect. Do not
    // also spike per-hit chick damage in the first two outings.
    fox.phase9EscortScale=progress<2?1.02+progress*.063+(isAmbush?.09:0):
      Math.min(1.82,fox.phase5DamageScale*.96);
    fox.phase5Ambush=!!isAmbush;
    fox.phase6Route=isAmbush?phase5.encounter?.route:null;
    fox.phase6Order=order;fox.phase6Run=isAmbush?phase5.runs:null;
    if(isAmbush&&!fox.phase4gKind){
      // Head foxes keep their route-specific behavior. Adjacent escorts add
      // charge, pounce or rally pressure that can be countered by the squad.
      const scripted=phase8PackSpecial(order,progress+(phase4f.pressure>=64?1:0),fox.phase6Route);
      if(scripted&&phase13PackHasEliteRoom(fox,progress))phase4gMakeElite(fox,scripted);
      else if(!scripted){
        const kind=phase20CounterKind(phase5.encounter,order,progress,phase4f.pressure);
        if(kind&&phase13PackHasEliteRoom(fox,progress))phase20ApplyCounter(fox,kind,phase5.encounter);
      }
    }
    if(isAmbush)phase15PrepBrace(fox,phase5.encounter,progress,phase4f.pressure);
  }
  return true;
}
// A single territorial scout can contest the outward leg. Its position is
// announced first, remains fixed, and can be skirted without fighting it.
function phase10UpdatePatrol() {
  if(phase5.carried||phase5.dropped||phase5NearCoop()||phase5.deliveries<2){
    phase5.patrol=null;return;
  }
  if(phase5.patrol){
    const alarm=phase5.patrol;
    const gap=distanceSquared(alarm.point,player);
    if(!phase5.eggs.includes(alarm.egg)||gap>720**2||gap<160**2){
      phase5.patrol=null;phase5.patrolReady=elapsed+3.5;
      return;
    }
    phase6.directionUntil=elapsed+.15;
    phase6.direction=Math.atan2(alarm.point.y-player.y,alarm.point.x-player.x);
    if(elapsed<alarm.at)return;
    if(phase5SpawnThreat('swift',false,alarm.point)){
      const scout=foxes.at(-1);
      scout.phase10Patrol=true;
      phase4gMakeElite(scout,alarm.egg.route==='cover'?'stalker':'charger');
      scout.phase4gCooldown=.60;
      // A patrol must get a tell out rather than evaporating in one burst,
      // but isn't a high-HP elite: there is only one, never a damage sponge.
      scout.health=scout.maxHealth=Math.round(scout.health*.68);
      alarm.egg.phase10Patrolled=true;
    }
    phase5.patrol=null;phase5.patrolReady=elapsed+5;
    return;
  }
  if(phase5OnBreather()||phase4f.pressure<47||elapsed<(phase5.patrolReady||0)||foxes.length>=currentFoxLimit()||
     foxes.some(f=>f.phase10Patrol&&!f.dead&&f.health>0))return;
  let egg=null,closest=560**2;
  for(const e of phase5.eggs){
    const d=distanceSquared(e,player);
    if(!e.phase10Patrolled&&d>330**2&&d<closest){closest=d;egg=e;}
  }
  if(!egg)return;
  const bearing=Math.atan2(player.y-egg.y,player.x-egg.x);
  const sign=ChickRoutes.rng('patrol/'+egg.id)()<.5?-1:1;
  let point=null;
  for(const angle of [1.22,-1.22,1.65,-1.65,2.15,-2.15]){
    const a=bearing+angle*sign;
    const p={x:egg.x+Math.cos(a)*144,y:egg.y+Math.sin(a)*144};
    if(distanceSquared(p,player)>=Math.max(360,170+player.speed*1.12)**2&&distanceSquared(p,player)<=595**2&&
       distanceSquared(p,phase5Coop())>=330**2&&phase4jReachable(p.x,p.y,25)){point=p;break;}
  }
  if(!point){phase5.patrolReady=elapsed+1.8;return;}
  phase5.patrol={egg,point,at:elapsed+1.05};
  phase6.directionUntil=elapsed+1.08;
  phase6.direction=Math.atan2(point.y-player.y,point.x-player.x);
  waveNoticeTimer=2.4;
  ui.waveNotice.textContent='⚠ 巡哨伏在前方 · 可绕开，也可骗招后反打';
  ui.waveNotice.classList.remove('hidden');
  playTone(204,.15,.045,'triangle');
}
function phase13AnnouncePack(incoming,point,redirected=false,readTrail=false,cutback=false,road=null){
  incoming.warning={point,ready:incoming.realClock+(road?PHASE72_ROAD.tell:.95),redirected,road};
  phase6.directionUntil=elapsed+1.1;
  phase6.direction=Math.atan2(point.y-player.y,point.x-player.x);
  const routeName={short:'近径 · 绕开正面拦截线',cover:'林隙 · 用岩石或灌丛隔断追击',risk:'险滩 · 击倒星标头狐，打散同队'}[incoming.route];
  if(road){
    phase14RouteBanner(readTrail?'⚠ 循足迹封路｜近径列阵，可从浅金箭痕绕开':'⚠ 近径列阵｜可从浅金箭痕绕开',2.9);
    return;
  }
  phase14RouteBanner((redirected?'⚠ 追兵转向｜':cutback?'⚠ 林隙末队换侧｜':readTrail?'⚠ 循足迹封路｜':'⚠ 狐狸接近｜')+
    (cutback?'看标记方向，从另一边绕开':routeName),Math.max(waveNoticeTimer,2.1));
}
updateDirector = function updatePhase5Director(dt) {
  const progress=phase6Progress();
  const heat=ChickRoutes.pressureBudget(phase4f.pressure);
  dangerLevel=Math.min(10,2+Math.floor(progress*.65)+Math.floor(phase4f.pressure/23));
  if (waveNoticeTimer>0) {
    waveNoticeTimer=Math.max(0,waveNoticeTimer-dt);
    if (waveNoticeTimer===0) ui.waveNotice.classList.add('hidden');
  }
  phase10UpdatePatrol();
  const incoming=phase5.encounter;
  if (incoming && (phase5.carried||phase5.dropped)) {
    // Time itself never pauses. An already announced pack remains committed,
    // while the woodland window delays only reinforcements not yet announced.
    const pauseKey=incoming.route==='risk'?'fordQuiet':'woodlandQuiet';
    const quiet=!incoming.warning?Math.min(dt,incoming[pauseKey]||0):0;
    if(quiet>0)incoming[pauseKey]-=quiet;
    incoming.clock+=(dt-quiet)*heat.pace;
    incoming.realClock=(incoming.realClock||0)+dt;
    const event=incoming.plan.spawns[incoming.next];
    const packLimit=({short:5,cover:7,risk:10})[incoming.route]+Math.floor(progress/4)+heat.pack;
    let free=foxes.length<currentFoxLimit();
    if(free){
      let active=0;
      for(const f of foxes){
        if(!f.dead&&f.phase5Ambush&&f.phase6Run===phase5.runs&&++active>=packLimit){free=false;break;}
      }
    }
    const announces=event&&(event.first??incoming.next===0);
    if (announces&&!incoming.warning&&free&&quiet<dt&&incoming.clock>=event.at-.95*heat.pace) {
      const road=phase72RoadAnnounce(incoming,event);
      const point=road?.lead??phase6Incoming(event);
      if(point)phase13AnnouncePack(incoming,point,false,event.readTrail,event.cutback,road);
    }
    if (incoming.warning) {
      const warning=incoming.warning;
      if(!warning.redirected&&free&&incoming.realClock>=warning.ready&&
         distanceSquared(warning.point,player)<225**2){
        warning.blockedSince??=incoming.realClock;
        // Briefly passing the warning is safe and keeps the original point.
        // Holding it should not cancel all the other packs. One new point is
        // allowed, never a silent move and never without a fresh full tell.
        if(incoming.realClock-warning.blockedSince>=2.15&&
           incoming.realClock>=(warning.probeAt||0)&&incoming.realClock+1.05<incoming.plan.duration+9){
          warning.probeAt=incoming.realClock+.5;
          const alternate=phase6Incoming(event,warning.point);
          if(alternate)phase13AnnouncePack(incoming,alternate,true,event?.readTrail,event?.cutback);
        }
      }else warning.blockedSince=null;
      const p=incoming.warning.point;
      phase6.direction=Math.atan2(p.y-player.y,p.x-player.x);
    }
    if (event&&free&&(incoming.warning||quiet<dt)&&incoming.clock>=event.at&&(!announces||
        (incoming.warning&&incoming.realClock>=incoming.warning.ready))) {
      const wing=phase72RoadWing(incoming,event);
      const point=incoming.warning?.point ?? wing ?? phase6Incoming(event);
      // An announced pack waits until its latest fixed point is clear,
      // even when the player cuts through it during the warning.
      // Unannounced wing spawns still use the original terrain-safe generator.
      if(point&&distanceSquared(point,player)>=225**2&&phase5SpawnThreat(event.type,true,point,event)) {
        if(incoming.warning?.road){
          incoming.road=incoming.warning.road;
          incoming.road.until=elapsed+PHASE72_ROAD.hold;
          phase5.roadblockUsed=true;
          phase72RoadHold(foxes.at(-1),point,incoming.road);
        }else if(wing)phase72RoadHold(foxes.at(-1),wing,incoming.road);
        incoming.next++;incoming.warning=null;
        phase5.waveLeft=waveRemaining=incoming.plan.spawns.length-incoming.next;
      }
    }
    if(incoming.realClock>incoming.plan.duration+9+(incoming.woodlandUsed?2:incoming.fordGapUsed?1.5:0)){phase5.encounter=null;phase5.waveLeft=waveRemaining=0;}
  } else {
    phase5.waveLeft=waveRemaining=0;
  }
  spawnTimer-=dt;
  // Most ticks cannot spawn a rover. Don't build filtered lists or measure
  // its interval until the timer, location and entity cap actually allow it.
  // Near the coop, existing enemies still chase normally.
  if (spawnTimer<=0 && !phase5OnBreather() && !phase5NearCoop() && foxes.length<currentFoxLimit()) {
    const roamLimit=4+Math.floor(progress/2)+heat.roaming;
    let roaming=0;
    for(const f of foxes)if(!f.dead&&!f.phase5Ambush&&++roaming>=roamLimit)return;
    const difficulty=phase5Difficulty(progress);
    const forced=progress>=4&&phase6.random.world()<.21?'swift':'normal';
    phase5SpawnThreat(forced,false);
    const fragile=player.health<player.maxHealth*.32;
    spawnTimer=Math.max(1.85,(4.6-progress*.24)/(Math.sqrt(difficulty)*heat.pace))*(fragile?1.25:1)*(phase5.carried?1.4:1);
  }
};
const phase5UpdateBase = update;
update = function updatePhase5(dt) {
  const oldHp=player?.health,priorImpact=phase5RunStats.lastImpact;
  phase5UpdateBase(dt);
  if(oldHp>player?.health)phase5RunStats.heaviestHit=Math.max(phase5RunStats.heaviestHit,oldHp-player.health);
  if (state!=='playing') return;
  // A damaging strike with a readable heavy tell can dislodge the egg;
  // late-game ordinary contact still hurts, but doesn't create a pickup loop.
  const impact=phase5RunStats.lastImpact;
  if (phase5.carried && phase5.deliveries>=2 && impact!==priorImpact&&PHASE8_DROP_PATTERNS.has(impact?.pattern)&&
        oldHp-player.health>=16&&!phase5NearCoop()&&elapsed>=phase6.dropReady) {
    phase5.dropped={...phase5.carried,x:player.x,y:player.y};
    phase5.carried=null;phase5RunStats.eggDrops++;
    phase6.dropReady=elapsed+6;
    phase6.repickAt=elapsed+0.55;
    phase4iMessage('鸡蛋掉了！回到脚印处拾取，不会再引来一波狐狸');
    playTone(185,.12,.06,'triangle');
  }
  if (phase5.dropped && elapsed>=phase6.repickAt && Math.hypot(phase5.dropped.x-player.x,phase5.dropped.y-player.y)<=44){
    phase5.carried=phase5.dropped;phase5.dropped=null;
    playTone(625,.11,.04,'triangle');
  }
  // The legacy timed director becomes a baseline with bounded difficulty;
  // egg pickup contributes the meaningful bursts.
  if (!phase5.carried && !phase5.dropped) {
    const egg=phase5.eggs.find(e=>Math.hypot(e.x-player.x,e.y-player.y)<=36);
    if (egg) {
      phase5.eggs.splice(phase5.eggs.indexOf(egg),1);
      phase5.carried=egg;
      phase5TriggerAmbush();
    }
  }
  phase5Deliver();
  // All deployment and recall now happens in the coop management panel.
  if(phase5CoopButton.style.display!=='none')phase5CoopButton.style.display='none';
};
function phase5DispatchChick(chick){
  if(!chick || chick.lost || !chick.atCoop || chick.carriedBy || (chick.health??100)<=0) return false;
  chick.atCoop=false;
  chick.phase5Departing=true;
  // A quick recall/redeploy should not reset defensive consumables.
  if(elapsed>=(chick.phase8PhoenixReady||0))chick.phase5PhoenixUsed=false;
  if(elapsed>=(chick.phase8PlateReady||0))chick.phase5ArmorGuardUsed=false;
  chick.x=player.x+30;chick.y=player.y+30;
  // Deployed chicks need to leave the safety region before they can be delivered again.
  return true;
}
function phase5WithinRecallRange(chick){
  return !!chick&&Math.hypot(chick.x-player.x,chick.y-player.y)<=260;
}
// A follower can walk toward the coop from the established recall range.
// A fallen chick cannot: only bring it inside if it actually fell in the yard.
function phase13CoopCanGather(chick){
  return phase5WithinRecallRange(chick)&&((chick.health??100)>0||
    distanceSquared(chick,phase5Coop())<=PHASE4I.deliveryRadius**2);
}
function phase5RecallChick(chick){
  if(!chick || chick.lost || chick.atCoop || chick.carriedBy || !phase5NearCoop())return false;
  if(!phase13CoopCanGather(chick))return false;
  chick.atCoop=true;chick.phase5Departing=false;
  phase72YardOccupy(chick);
  chick.x=phase5Coop().x+20;chick.y=phase5Coop().y+20;
  for(const fox of foxes)if(fox.target===chick)fox.target=null;
  return true;
}
// Kept for compatibility with existing coop flow and smoke tests;
// the visible coop controls live in the new roster screen.
phase5CoopButton.addEventListener('click',()=>{
  if(state!=='playing'||!phase5NearCoop())return;
  const deployed=chicks.filter(c=>!c.atCoop&&!c.lost&&!c.carriedBy);
  if(deployed.length){
    for(const chick of deployed)phase5RecallChick(chick);
  }else{
    const chick=chicks.find(c=>c.atCoop&&!c.lost);
    if(chick)phase5DispatchChick(chick);
  }
  updateHud();
});
const home72LedgerMarks=Array.from(document.querySelectorAll('.home72-ledger-marks i'));
const phase5HudBase = updateHud;
updateHud = function updatePhase5Hud(force=false) {
  phase5HudBase(force);
  if(!player) return;
  const safe=phase5SafeCount();
  const next=phase5.carried ? ' · 背蛋归巢' : ' · 地图寻蛋';
  const chapter=typeof homecoming72Chapter==='function'?homecoming72Chapter(safe):'';
  const pill='归巢 '+safe+'/'+PHASE5_GOAL+(chapter?' · '+chapter:next);
  if(phase4iPill.textContent!==pill)phase4iPill.textContent=pill;
  const recall=typeof homecoming72RecallHint==='function'?homecoming72RecallHint(safe):'';
  // Teach the next action in the existing HUD, not a blocking tutorial.
  const first=phase5.deliveries===0;
  const firstBank=phase5.deliveries===1&&phase5OnBreather()&&phase5NearCoop();
  const status=phase5.dropped?'遗落的蛋 · 跟随红色标记':
    first&&phase5.carried?'回鸡棚孵化 · 狐狸在追':
    phase5.carried?'背蛋中 · '+(phase5.carried.label||'归巢'):
    recall?recall.replace(/^ · /,''):firstBank?(stage4e2PendingUpgrades?'可选强化 · 鸡棚可换装':'点鸡棚按钮整备'):
    first?(phase7SelectedEgg()?'跟地图标记 · 靠近拾蛋':'点地图上的蛋 · 选路'):
    phase5OnBreather()?'归巢喘息 · 追兵仍在':(chapter?chapter+' · ':'')+'地图选蛋';
  if(phase5Status.textContent!==status)phase5Status.textContent=status;
  const safeText=String(safe);
  if(ui.chicksAlive.textContent!==safeText){
    ui.chicksAlive.textContent=safeText;
    for(let i=0;i<home72LedgerMarks.length;i++)
      home72LedgerMarks[i].classList.toggle('settled',i<safe);
  }
};
const phase5DrawBase = drawWorld;
drawWorld = function drawPhase5World() {
  phase5DrawBase();
  const coop=phase5Coop();
  context.save();
  // HP indicators: visible even for non-cultivated chicks in danger.
  for(const chick of chicks) {
    if(chick.lost||chick.atCoop||chick.carriedBy||chick.scouting||!phase4jVisible(chick,74))continue;
    const fraction=clamp((chick.health??100)/(chick.maxHealth||100),0,1);
    // Use a tiny inward chevron rather than a new floating label; the
    // status is readable without color and takes no motion or audio cue.
    const covering=fraction<.4&&chick.equipment?.length&&
      phase14CloseCover(chick,phase8CombatLoadout(chick).count);
    // A chick directly behind the guardian otherwise places its bar
    // over the guardian's own HP/reload strip during close formation.
    const overlaps=player&&chick.health>0&&Math.abs(chick.x-player.x)<42&&
      chick.y-player.y>=30&&chick.y-player.y<=70;
    const y=chick.y+(overlaps?16:-23);
    context.fillStyle='#4d4539';context.fillRect(chick.x-15,y,30,5);
    context.fillStyle=covering||fraction<=.35?'#d87c66':'#80b377';
    context.fillRect(chick.x-14,y+1,28*fraction,3);
    if(covering){
      context.strokeStyle='#4d4539';context.lineWidth=3.5;
      context.beginPath();context.moveTo(chick.x-22,y-2);context.lineTo(chick.x-18,y+2.5);
      context.lineTo(chick.x-22,y+7);context.stroke();
      context.strokeStyle='#f5d5a6';context.lineWidth=1.5;context.stroke();
    }
    if((chick.health||0)<=0) {
      context.font='bold 12px sans-serif';context.textAlign='center';
      const revive=Math.min(1,(chick.reviveProgress||0)/1.5);
      context.lineWidth=3;context.strokeStyle='#f7ebcb';
      const action=phase5EscortName(chick,true)+' · '+(chick.phase5AidHint||'倒地');
      context.strokeText(action,chick.x,chick.y-32);context.fillStyle='#903e30';context.fillText(action,chick.x,chick.y-32);
      if(revive>0){
        context.fillStyle='#5b513e';context.fillRect(chick.x-20,chick.y-26,40,5);
        context.fillStyle='#e4c36b';context.fillRect(chick.x-19,chick.y-25,38*revive,3);
      }
    }
  }
  context.strokeStyle='rgba(112,137,81,.7)';
  context.lineWidth=3;
  context.beginPath();context.arc(coop.x,coop.y,PHASE4I.deliveryRadius,0,Math.PI*2);context.stroke();
  for (const egg of [...phase5.eggs,...(phase5.dropped?[phase5.dropped]:[])]) {
    context.fillStyle=egg===phase5.dropped?'#e58770':egg.color||'#f8efca';context.strokeStyle='#6f6046';context.lineWidth=2;
    if(!stage4d2DrawImage('egg',egg.x,egg.y,26,35)){
      context.beginPath();context.ellipse(egg.x,egg.y,12,17,0,0,Math.PI*2);context.fill();context.stroke();
    }
    context.strokeStyle=egg===phase5.dropped?'#c75140':egg.color||'#a2844a';
    context.beginPath();context.arc(egg.x,egg.y,28+Math.sin(elapsed*4)*2,0,Math.PI*2);context.stroke();
  }
  if(phase5.patrol&&phase4jVisible(phase5.patrol.point,25)){
    const {x,y}=phase5.patrol.point;
    context.beginPath();context.arc(x,y,26,0,Math.PI*2);
    context.lineWidth=2.5;context.strokeStyle='#bb724f';context.stroke();
    context.textAlign='center';context.font='bold 14px sans-serif';
    context.fillStyle='#8f4228';context.fillText('狐哨',x,y-31);
  }
  if (phase5.carried) {
    context.fillStyle='#fff2c9';context.strokeStyle='#9f8c5b';context.lineWidth=2;
    context.beginPath();context.ellipse(player.x,player.y-35,11,14,0,0,Math.PI*2);
    context.fill();context.stroke();
  }
  context.restore();
};
// Minimap is screen-space, so render it after the main world draw.
const phase5DrawBaseScreen=draw;
draw = function drawPhase5Screen() {
  phase5DrawBaseScreen();
  phase6UIFrame();
  const display=state==='playing'?'block':'none';
  if(phase5Map.style.display!==display)phase5Map.style.display=display;
  if(phase5Status.style.display!==display)phase5Status.style.display=display;
  if (state !== 'playing' || !player) return;
  phase7DrawMap();
};
const phase5DefeatBase = defeatFox;
defeatFox = function defeatPhase5Fox(fox) {
  const wasAlive=!fox.dead;
  const rescued=fox.carrying;
  phase5DefeatBase(fox);
  if (wasAlive && rescued && fox.dead && !rescued.lost && !rescued.carriedBy) {
    rescued.health=Math.max(18,rescued.health||0);
    rescued.downedFor=0;rescued.reviveProgress=0;rescued.invulnerableFor=1.2;
    phase5RunStats.rescued++;
    phase72ConfirmRelease(rescued);
    phase4iMessage(phase5EscortName(rescued)+'已抢回'+phase72ChickNameSuffix(rescued)+'！拉开距离，再让队伍跟上');
  }
  if (wasAlive && fox.dead) phase5.gold+=fox.phase4gKind==='boss'?25:fox.phase4gKind?8:fox.type==='brute'?4:fox.type==='swift'?2:1;
};
