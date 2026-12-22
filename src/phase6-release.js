// Release UI and small run-state helpers. Route/encounter planning is pure in phase6-routes.js.
const phase6 = {
  seed:'', weapon:'sword', challenge:false, dropReady:0, repickAt:0, direction:0, directionUntil:0,
  random:null, starter:false, hunt:false,
};
const phase6Input=document.querySelector('#phase6Seed');
const phase20Mode=document.querySelector('#phase20Mode');
const phase6Directions=document.querySelector('#phase6Direction');
const phase6DirectionCopy=phase6Directions.querySelector('b');
const phase6Legend=document.querySelector('#phase6Legend');
const phase6Progress=()=>Math.min(8,Math.max(phase5.deliveries,phase5SafeCount()-1,0));

function phase6SeedText(value) {
  return String(value||'').trim().toUpperCase().replace(/[^\w-]/g,'').slice(0,24);
}
const PHASE6_LEGACY_RECORDS='chicken-run-v11-records';
const PHASE6_STYLE_RECORDS='chicken-run-style-records-v1';
const PHASE20_HUNT_RECORDS='chicken-run-hunt-records-v1';
const phase6StyleStorage=()=>phase6.hunt?PHASE20_HUNT_RECORDS:PHASE6_STYLE_RECORDS;
function phase6ReadRecords(storage=PHASE6_LEGACY_RECORDS) {
  try {
    const data=JSON.parse(localStorage.getItem(storage)||'{}');
    return data&&typeof data==='object'&&!Array.isArray(data)?data:{};
  } catch (_) { return {}; }
}
function phase6Reset(){
  const supplied=phase6SeedText(phase6Input.value);
  phase6Input.value=supplied;
  phase6.seed=supplied||Math.random().toString(36).slice(2,10).toUpperCase();
  phase6.challenge=!!supplied;phase6.weapon=selectedWeapon;
  phase6.hunt=phase20Mode?.value==='hunt';
  phase6.random={
    terrain:ChickRoutes.rng(phase6.seed+':terrain'),
    world:ChickRoutes.rng(phase6.seed+':world'),
    loot:ChickRoutes.rng(phase6.seed+':loot')
  };
  phase6.dropReady=phase6.repickAt=phase6.directionUntil=0;
  phase6.starter=false;
  phase6.radarRange=0;phase6.radarContact=null;phase6.radarAt=0;
  phase6.brokenPacks=new Map();
  phase6.tacticUntil=0;
  phase6.tacticMessage='';
  phase6.tacticImmediate=false;
  world.width=4200;world.height=3300;
}
function phase6SaveBest(storage,key,seconds){
  const records=phase6ReadRecords(storage);
  const previous=records[key],known=Number.isFinite(previous)&&previous>0;
  if(known&&seconds>=previous)return {saved:true,improved:false,best:previous};
  delete records[key];
  records[key]=seconds;
  try{
    const limit=storage===PHASE6_STYLE_RECORDS||storage===PHASE20_HUNT_RECORDS?72:64;
    localStorage.setItem(storage,JSON.stringify(Object.fromEntries(Object.entries(records).slice(-limit))));
    return {saved:true,improved:true,best:seconds};
  }catch(_){
    return {saved:false,improved:false,best:seconds};
  }
}
// An optional refit changes the tradeoff, not the legacy per-weapon fastest time.
function phase6Build(){
  if(player.gunMode){
    if(phase14CoverPistol())return 'cover-pistol';
    if(player.phase20AnchorRifle)return 'anchor-rifle';
    if(player.phase20Recoil)return 'recoil-shotgun';
    return 'gun';
  }
  if(player.phase10ColdPledge)return player.phase11Technique==='tech-cross-hammer'?'cross-hammer':player.phase11Technique==='tech-angle-spear'?'angle-spear':player.phase11Technique==='tech-guard-sword'?'guard-sword':'cold';
  return 'base';
}
const PHASE6_BUILD_LABEL={gun:'转枪','cover-pistol':'护航手铳','anchor-rifle':'留影步枪',
  'recoil-shotgun':'退蹬霰弹','cross-hammer':'侧步横锤','angle-spear':'牵线回枪','guard-sword':'守锋截斩',cold:'冷兵器专精',base:'未选分支'};
const PHASE20_TRIAL_STYLES=Object.freeze({sword:['cover-pistol','guard-sword'],spear:['anchor-rifle','angle-spear'],
  hammer:['cross-hammer','recoil-shotgun']});
const PHASE20_GUN_TRIALS=new Set(['gun','cover-pistol','anchor-rifle','recoil-shotgun']);
function phase20NextBuildTrial(current,trials,recorded){
  const gun=PHASE20_GUN_TRIALS.has(current);
  const unplayed=kind=>kind!==current&&!recorded(kind);
  if(current==='base')return trials.find(unplayed)||['cold','gun'].find(unplayed);
  // Offer a genuinely different rhythm first, rather than “try cold”
  // to someone who just finished with a named cold technique.
  const opposite=gun?'cold':'gun';
  return trials.find(kind=>unplayed(kind)&&PHASE20_GUN_TRIALS.has(kind)!==gun)||
    trials.find(unplayed)||(unplayed(opposite)?opposite:undefined);
}
const phase15BuildCompare=document.querySelector('#phase15BuildCompare');
const phase15BuildSummary=document.querySelector('#phase15BuildSummary');
const phase15BuildTimes=document.querySelector('#phase15BuildTimes');
const phase15FlockReceipt=document.querySelector('#phase15FlockReceipt');
const phase15FlockSummary=document.querySelector('#phase15FlockSummary');
const phase15FlockRows=document.querySelector('#phase15FlockRows');
function phase15ClearFlockReceipt(){
  phase15FlockReceipt.open=false;
  phase15FlockReceipt.classList.add('hidden');
  phase15FlockSummary.textContent='';
  phase15FlockRows.replaceChildren();
}
function phase15PaintFlockReceipt(){
  phase15ClearFlockReceipt();
  // Credit actual effects, not deployments or purchases. Keep lost helpers
  // on the report: their roster number and battle credit stay with them.
  let count=0;
  for(let i=0;i<chicks.length;i++){
    const chick=chicks[i],stats=phase13EscortCredits.get(chick);
    const contribution=stats?phase10SquadReport(stats):'';
    if(!contribution)continue;
    const row=document.createElement('div'),name=document.createElement('dt'),effect=document.createElement('dd');
    name.textContent=(i+1)+'号 '+phase72ChickName(chick);
    if(chick.lost){
      const status=document.createElement('small');
      status.textContent='失散';name.append(status);
    }
    effect.textContent=contribution;
    row.append(name,effect);
    phase15FlockRows.append(row);count++;
  }
  if(count){
    phase15FlockSummary.textContent='查看小鸡战报 · '+count+' 只提供支援';
    phase15FlockReceipt.classList.remove('hidden');
  }
}
const phase72RescuePostcard=document.querySelector('#phase72RescuePostcard');
const phase72RescuePostcardCopy=phase72RescuePostcard.querySelector('strong');
function phase72PaintRescuePostcard(clear=false){
  const bird=clear?null:phase72LastRescue?.bird;
  const name=bird&&phase72ChickName(bird);
  phase72RescuePostcard.classList.toggle('hidden',!name);
  if(!name){phase72RescuePostcardCopy.textContent='';return;}
  const helper=phase72ChickName(phase72LastRescue.helper);
  const outcome=bird.lost?'后来还是失散了':bird.carriedBy?'后来又被狐狸叼走':
    bird.atCoop?'已平安归巢':bird.health<=0?'倒在野地，未能归巢':'尚未归巢';
  phase72RescuePostcardCopy.textContent=(helper?helper+'从狐狸嘴里救回了'+name:name+'从狐狸嘴里逃了出来')+'，'+outcome+'。';
}
function phase15ClearBuildCompare(){
  phase15BuildCompare.open=false;
  phase15BuildCompare.classList.add('hidden');
  phase15BuildTimes.replaceChildren();
  phase15BuildSummary.textContent='';
}
function phase15ShowBuildCompare(current, unsavedSeconds=0){
  const trials=PHASE20_TRIAL_STYLES[phase6.weapon]||[];
  const records=phase6ReadRecords(phase6StyleStorage());
  const prefix=phase6.seed+':'+phase6.weapon+':';
  const recorded=style=>Number.isFinite(records[prefix+style])&&records[prefix+style]>0;
  // A successful unbranched run is a legitimate baseline. Display it when
  // it is this run or has a saved time, but never add another empty row.
  const styles=[...(current==='base'||recorded('base')?['base']:[]),'cold','gun',...trials];
  const next=phase20NextBuildTrial(current,trials,recorded);
  phase15BuildCompare.open=false;
  phase15BuildSummary.textContent=next?'同图换打法：试试'+PHASE6_BUILD_LABEL[next]:'查看本图各流派纪录';
  phase15BuildTimes.replaceChildren(...styles.map(style=>{
    const row=document.createElement('div'),name=document.createElement('dt'),time=document.createElement('dd');
    name.textContent=PHASE6_BUILD_LABEL[style];
    if(style===current)row.setAttribute('aria-current','true');
    const best=recorded(style)?formatEndlessTime(records[prefix+style]):'';
    time.textContent=style===current&&unsavedSeconds
      ? '本局 '+formatEndlessTime(unsavedSeconds)+'（未保存）'+(best?' · 最佳 '+best:'')
      : best||'尚未通关';
    row.append(name,time);return row;
  }));
  phase15BuildCompare.classList.remove('hidden');
}

// A small horizontal progression ledger: no currency, starting stats,
// equipment access or enemy tuning depends on these browser-local badges.
const PHASE72_BADGE_STORAGE='chicken-run-pasture-badges-v1';
const PHASE72_BADGES=Object.freeze([
  ['home','第一次回家','十只小鸡平安归巢'],
  ['no-loss','不弃一羽','通关且没有小鸡永久失散'],
  ['hunt','巡猎归巢','在巡猎模式完成归巢'],
  ['three-routes','牧场领路人','一局中分别交回过近径、林隙和险滩的蛋并通关'],
  ['ford','险滩风旗','获得额外赏金和岔路风旗并通关'],
  ['rescue','失而复得','从狐狸嘴里救回一只小鸡，并在通关时已安全留守'],
  ...Object.values(PHASE20_TRIAL_STYLES).flat().map(id=>[id,PHASE6_BUILD_LABEL[id]+'行家','用'+PHASE6_BUILD_LABEL[id]+'完成归巢'])
]);
function phase72ReadBadges(){
  const saved=phase6ReadRecords(PHASE72_BADGE_STORAGE);
  return new Set(PHASE72_BADGES.filter(([id])=>saved[id]===true).map(([id])=>id));
}
function phase72PaintBadges(){
  const known=phase72ReadBadges();
  document.querySelector('#phase72BadgeSummary').textContent='牧场纪念册 · '+known.size+'/'+PHASE72_BADGES.length;
  document.querySelector('#phase72BadgeList').replaceChildren(...PHASE72_BADGES.map(([id,title,description])=>{
    const row=document.createElement('div'),name=document.createElement('dt'),condition=document.createElement('dd');
    row.classList.toggle('is-earned',known.has(id));
    name.textContent=(known.has(id)?'✓ ':'○ ')+title;condition.textContent=description;
    row.append(name,condition);return row;
  }));
}
function phase72ClearBadgeReceipt(){
  const panel=document.querySelector('#phase72BadgeReceipt');
  panel.open=false;panel.classList.add('hidden');
  document.querySelector('#phase72BadgeReceiptSummary').textContent='';
  document.querySelector('#phase72BadgeReceiptRows').replaceChildren();
}
function phase72RecordBadges(style){
  phase72ClearBadgeReceipt();
  // Some legacy test paths call the result UI directly. An actual safe
  // roster must satisfy the escort objective before a mark can be earned.
  if(phase5SafeCount()<PHASE5_GOAL)return;
  const known=phase72ReadBadges();
  const qualified=new Set(['home',style]);
  if(!chicks.some(c=>c.lost))qualified.add('no-loss');
  if(phase6.hunt)qualified.add('hunt');
  if(['short','cover','risk'].every(k=>phase5RunStats.routes[k]>0))qualified.add('three-routes');
  if(phase5RunStats.fordBountyGold>0&&phase5.fordSignalUnlocked)qualified.add('ford');
  if(chicks.some(c=>phase72ReleasedBirds.has(c)&&c.atCoop&&!c.lost&&!c.carriedBy))qualified.add('rescue');
  const earned=PHASE72_BADGES.filter(([id])=>qualified.has(id)&&!known.has(id));
  if(!earned.length)return;
  for(const [id] of earned)known.add(id);
  let stored=true;
  try{localStorage.setItem(PHASE72_BADGE_STORAGE,JSON.stringify(Object.fromEntries([...known].map(id=>[id,true]))));}
  catch(_){stored=false;}
  const panel=document.querySelector('#phase72BadgeReceipt');
  document.querySelector('#phase72BadgeReceiptSummary').textContent='新获纪念勋章 '+earned.length+' 枚'+(stored?' · '+known.size+'/'+PHASE72_BADGES.length:'（浏览器未保存）');
  document.querySelector('#phase72BadgeReceiptRows').replaceChildren(...earned.map(([,title,description])=>{
    const row=document.createElement('div'),name=document.createElement('dt'),condition=document.createElement('dd');
    name.textContent=title;condition.textContent=description;row.append(name,condition);return row;
  }));
  panel.classList.remove('hidden');
}

function phase6RecordVictory(){
  const seconds=Math.max(1,Math.round(elapsed));
  // Keep the original ordinary/challenge fastest records. This second view
  // compares the same map, starting weapon and committed build, even if
  // the first attempt was entered through a random map.
  const legacyKey=(phase6.challenge?phase6.seed:'normal')+':'+phase6.weapon;
  if(!phase6.hunt)phase6SaveBest(PHASE6_LEGACY_RECORDS,legacyKey,seconds);
  const style=phase6Build();
  const styleLabel=PHASE6_BUILD_LABEL[style];
  const key=phase6.seed+':'+phase6.weapon+':'+style;
  const same=phase6SaveBest(phase6StyleStorage(),key,seconds);
  const score=same.saved?(same.improved?'同地图新纪录':'同地图最佳 '+formatEndlessTime(same.best)):
    '本局纪录未保存';
  updateBestText();
  ui.resultBest.textContent=(phase6.hunt?'巡猎 · ':'')+styleLabel+' · 用时 '+formatEndlessTime(seconds)+' · '+score+' · 种子 '+phase6.seed;
  document.querySelector('#phase6Replay').classList.remove('hidden');
  phase15ShowBuildCompare(style,same.saved?0:seconds);
  phase72RecordBadges(style);
}
const phase6StartButton=document.querySelector('#startButton');
phase6StartButton.addEventListener('click',()=>document.querySelector('#phase6Replay').classList.add('hidden'),true);
document.querySelector('#restartFromPauseButton').addEventListener('click',()=>document.querySelector('#phase6Replay').classList.add('hidden'),true);
document.querySelector('#phase6Replay').addEventListener('click',()=>{
  document.querySelector('#restartButton').click();
  phase6Input.value=phase6.seed;
  phase6Input.focus();
});
const requestSeed=new URLSearchParams(location.search).get('seed');
if(requestSeed)phase6Input.value=phase6SeedText(requestSeed);
document.querySelector('#phase6Daily').addEventListener('click',()=>{
  const today=new Date();
  // Players read "today" in their own calendar, not at a UTC rollover.
  const month=String(today.getMonth()+1).padStart(2,'0');
  const day=String(today.getDate()).padStart(2,'0');
  phase6Input.value='DAY-'+today.getFullYear()+'-'+month+'-'+day;
  phase6Input.focus();
});
updateBestText=function updateHomecomingBest(){
  const best=Object.entries(phase6ReadRecords()).filter(([key,secs])=>key.startsWith('normal:')&&Number.isFinite(secs))
    .reduce((min,[,secs])=>Math.min(min,secs),Infinity);
  ui.bestText.textContent=Number.isFinite(best)?'最快普通归巢 '+formatEndlessTime(best):'从 1 只小鸡开始，护送 10 只平安回家';
};
updateBestText();
// Update-only expedition notices would otherwise freeze at their last
// countdown beside the result. Keep the final world and statistics intact.
function phase13PresentDebrief(){
  for(const node of [phase4hHud,phase4hChoices,phase4hMessage,ui.waveNotice])node.classList.add('hidden');
  phase5Map.style.display='none';
  phase5Status.style.display='none';
  phase6UIFrame();
  ui.resultTitle.focus({preventScroll:true});
}
document.querySelector('#restartButton').addEventListener('click',()=>{
  phase15ClearBuildCompare();
  phase15ClearFlockReceipt();
  phase72ClearBadgeReceipt();
  phase72PaintRescuePostcard(true);
  if(state==='menu'){
    phase6Input.value='';
    if(phase20Mode)phase20Mode.value=phase6.hunt?'hunt':'standard';
    phase6StartButton.focus({preventScroll:true});
  }
});
const phase6OriginalFinish=finishGame;
finishGame=function finishHomecoming(){
  if(state==='result')return;
  phase15ClearBuildCompare();
  phase72ClearBadgeReceipt();
  phase6OriginalFinish();
  ui.resultTitle.textContent='这次没能归巢';
  ui.resultText.textContent=phase5Debrief(false);
  ui.resultBest.textContent=(phase6.hunt?'巡猎 · ':'')+PHASE6_BUILD_LABEL[phase6Build()]+' · 种子 '+phase6.seed;
  document.querySelector('#phase6Replay').classList.remove('hidden');
  phase13PresentDebrief();
};
const PHASE14_RADAR_TELLS={charger:'冲锋狐',stalker:'潜行狐',caller:'号令狐'};
function phase14RadarContact(){
  const range=phase14RadarRange(),outer=range*range;
  if(!range){phase6.radarRange=0;phase6.radarContact=null;return null;}
  const qualifies=fox=>!!fox&&!!PHASE14_RADAR_TELLS[fox.phase4gKind]&&
    !fox.dead&&fox.health>0&&!fox.carrying&&!phase4jVisible(fox,16)&&
    distanceSquared(player,fox)<=outer;
  const old=phase6.radarContact;
  if(range===phase6.radarRange&&elapsed<phase6.radarAt&&(!old||qualifies(old)))return old;
  let closest=null,best=Infinity;
  for(const fox of foxes){
    if(!qualifies(fox))continue;
    const d=distanceSquared(player,fox);
    if(d<best){closest=fox;best=d;}
  }
  phase6.radarRange=range;phase6.radarAt=elapsed+.23;
  phase6.radarContact=closest;
  return closest;
}
function phase6UIFrame(){
  const playing=state==='playing';
  if(!playing)phase5ShopButton.style.display='none';
  let rescue=null,rescueChick=null,fallen=null,patient=null,lagging=null,min=Infinity,downGap=Infinity,lagGap=Infinity,least=1,recallReady=0;
  const freeTravel=playing&&!phase5.carried&&!phase5.dropped&&player;
  const withEgg=playing&&phase5.carried&&!phase5.dropped&&player;
  const nearbyAid=320**2;
  const mark=freeTravel&&typeof phase7SelectedEgg==='function'?phase7SelectedEgg():null;
  const atHome=freeTravel&&phase5NearCoop();
  if(freeTravel||withEgg){
    for(const chick of chicks){
      if(chick.lost||chick.atCoop)continue;
      if(chick.carriedBy&&!chick.carriedBy.dead){
        const d=distanceSquared(chick.carriedBy,player);
        // Keep the return arrow for the egg. Only interrupt its text for a
        // nearby capture the player still has a chance to contest.
        if(d<min&&(freeTravel||d<nearbyAid)){min=d;rescue=chick.carriedBy;rescueChick=chick;}
      }else if(chick.health<=0){
        const d=distanceSquared(chick,player);
        if(freeTravel&&d<downGap){downGap=d;fallen=chick;}
      }else if(atHome&&chick.equipment?.length){
        const fraction=chick.health/chick.maxHealth;
        if(phase5WithinRecallRange(chick)){
          if(!chick.carriedBy)recallReady++;
          if(fraction<.38&&fraction<least){least=fraction;patient=chick;}
        }else{
          const d=distanceSquared(chick,player);
          if(d<lagGap){lagGap=d;lagging=chick;}
        }
      }
    }
  }
  // A distant grounded teammate stays on the roster and becomes the
  // suggested target again on unpin. Don't override a route the player
  // just chose unless there's a reachable fall or a time-critical capture.
  const deferFallen=!!(mark&&fallen&&downGap>=nearbyAid&&!rescue);
  if(deferFallen)fallen=null;
  const rescueName=rescue?phase5EscortName(rescueChick,true):'';
  const fallenName=fallen?phase5EscortName(fallen,true):'';
  const captureChoice=rescue&&withEgg&&(rescueName+(!phase4jVisible(rescue,12)?
    '被叼往'+phase4iCompass(rescue.x,rescue.y):'被叼走')+' · 打倒狐狸救援，或先送蛋');
  const help=rescue?(captureChoice||'救'+rescueName+' · 追上叼鸡狐，重击或打倒'):fallen
    ? (phase5NearCoop()&&phase13CoopCanGather(fallen)?fallenName+'倒在棚内 · 可在整备栏接回并治疗':
       fallenName+'倒地 · 赶开狐狸，靠近 1.5 秒扶起') : patient?'装备鸡负伤 · 可在鸡棚付费治伤':'';
  const tactic=withEgg&&elapsed<phase6.tacticUntil&&phase6.tacticMessage;
  const need=freeTravel?PHASE5_GOAL-phase5SafeCount():0;
  const lastChick=need===1;
  // The player can finish by stowing the flock already here; don't send
  // them on another egg run by default. Never auto-recall or steal a pin.
  const flockReady=atHome&&!mark&&!rescue&&!fallen&&need>1&&recallReady>=need
    ? '凑齐小鸡 · 在鸡棚「留守」 '+need+' 只即可通关' : '';
  // Stowing a healthy escort is a shortcut to the goal, not an order.
  // Keep a deliberately pinned last-egg route in both the arrow and caption.
  const finalRoute=lastChick&&mark&&!rescue&&!fallen;
  const finalHint=lastChick&&!deferFallen&&!finalRoute?phase6FinalEscortHint():'';
  const lagHint=lagging?'装备鸡还在'+phase4iCompass(lagging.x,lagging.y)+' · 等它跟上再留守':'';
  const herbArrival=freeTravel&&phase13HerbArrival?'往院里走 · 等 '+phase5EscortName(phase13HerbArrival.escort,true)+' 跟上领草药':'';
  // A nearby live capture has a short rescue window. Keep the home arrow
  // while letting the player see the choice even during ordinary route advice.
  // An active, unavoidable-by-damage lane has its own clock. It should not
  // disappear because another fox just triggered a line or the egg dropped.
  const fixedLane=playing&&typeof phase20MaskWarning==='function'&&phase20MaskWarning();
  // On touch layouts the arrival banner and this caption share a slot.
  // Give the live lane the slot without deleting or restarting the banner.
  phase6Legend.classList.toggle('has-mask-warning',!!fixedLane);
  const label=fixedLane||(phase6.tacticImmediate&&tactic)||captureChoice||tactic||finalHint||flockReady||((deferFallen||finalRoute)&&phase7RouteCaption())||help||herbArrival||lagHint||phase6RouteLegend(rescue);
  if(phase6Legend.hidden===playing)phase6Legend.hidden=!playing;
  if(phase6Legend.textContent!==label)phase6Legend.textContent=label;
  const incoming=playing&&elapsed<phase6.directionUntil;
  const dropped=playing&&!incoming&&phase5.dropped;
  const home=playing&&!incoming&&phase5.carried?phase5Coop():null;
  const target=dropped||home||(!incoming&&(rescue||fallen||mark))||lagging;
  const route=target&&player&&!phase4jVisible(target,9)?target:null;
  // An optional reconnaissance hint never displaces an objective or emergency.
  const radar=freeTravel&&!incoming&&!target&&!phase5NearCoop()?phase14RadarContact():null;
  const hideDirection=!incoming&&!route&&!radar;
  if(phase6Directions.hidden!==hideDirection)phase6Directions.hidden=hideDirection;
  phase6Directions.classList.toggle('is-radar',!!radar);
  if(hideDirection)return;
  const copy=incoming?(phase5.patrol?'巡哨方向':'来袭方向'):
    radar?'雷达预警 · '+PHASE14_RADAR_TELLS[radar.phase4gKind]:
    (dropped?'遗落的蛋':home?'回鸡棚':rescue?'救援 '+rescueName:fallen?fallenName+'倒地方向':route===lagging?'掉队装备鸡':route.label)+' · '+Math.round(Math.hypot(route.x-player.x,route.y-player.y)/50)*50+' 步';
  if(phase6DirectionCopy.textContent!==copy)phase6DirectionCopy.textContent=copy;
  phase6Directions.classList.toggle('is-route',!incoming&&!radar);
  phase6Directions.classList.toggle('is-dropped',!incoming&&!radar&&(route===dropped||route===rescue||route===fallen));
  const subject=route||radar;
  const bearing=incoming?phase6.direction:Math.atan2(subject.y-player.y,subject.x-player.x);
  const step=Math.PI/16;
  const dir=Math.round(bearing/step)*step+'rad';
  if(phase6Directions.style.getPropertyValue('--direction')!==dir)phase6Directions.style.setProperty('--direction',dir);
}

// Keep the last-chick note consistent with the roster's actual recall range.
function phase6FinalEscortHint(){
  const escorts=chicks.filter(c=>!c.atCoop&&!c.lost&&c.equipment?.length);
  const free=escorts.filter(c=>!c.carriedBy);
  if(!free.length){
    const captured=escorts.find(c=>c.carriedBy);
    return captured?'还差一只：'+phase5EscortName(captured,true)+'被叼走，抢回它，或另寻鸡蛋。':'';
  }
  const nearCoop=phase5NearCoop();
  const down=free.find(c=>c.health<=0);
  if(nearCoop){
    const available=free.filter(phase13CoopCanGather);
    if(available.some(c=>c.health>0))return '还差一只：打开鸡棚，在出战栏选「留守」。';
    if(available.length)return '还差一只：打开鸡棚，在出战栏选「接回鸡棚」。';
  }
  if(down&&(nearCoop||!free.some(c=>c.health>0))){
    const steps=Math.round(Math.hypot(down.x-player.x,down.y-player.y));
    return '还差一只：'+phase5EscortName(down,true)+'倒在'+phase4iCompass(down.x,down.y)+' '+steps+' 步；扶起它，或另寻蛋。';
  }
  if(!nearCoop)return '还差一只：带出战小鸡一起回鸡棚。';
  return '还差一只：出战小鸡还没到棚，先让它跟上。';
}

// Only foxes assigned to an egg ambush use these roles. The world, chick
// following, capture escape, decoys and the regular director remain independent.
// At the coop, name a tradeoff based on what is useful right now. This
// never pins an egg or interrupts the player's own route or rescue choice.
function phase20CoopRouteTip(){
  if(state!=='playing'||!phase5NearCoop())return '';
  let near=null,woods=null,ford=null;
  for(const e of phase5.eggs){
    if(e.route==='short')near=e;
    else if(e.route==='cover')woods=e;
    else if(e.route==='risk')ford=e;
  }
  const health=player.health/player.maxHealth,trail=phase20TrailLevel('short');
  if(near&&health<.58&&phase10RouteSupply('short')>phase10RouteSupply('cover')&&trail<2)
    return '伤重赶路：①近径 · 回棚补 '+phase10RouteSupply('short')+' HP';
  const safe=phase5SafeCount();
  if(Math.max(safe,phase5.deliveries)>=6&&safe<=8){
    let deployed=0;
    for(const c of chicks){
      if(!c.atCoop&&!c.lost&&!c.carriedBy&&c.health>0&&c.equipment?.length&&++deployed===2)break;
    }
    if(deployed<2)return '后段协防 · 冰霜搭连发，分给两只出战小鸡';
  }
  if(woods&&trail>=2&&phase20TrailLevel('cover')<2){
    const captures=phase5RunStats.routeCaptures.short;
    if(captures)return '近径追兵已叼鸡 '+captures+' 次 · ②林隙可甩尾';
    return '近径足迹暴露：②林隙可甩尾，回来就能淡化足迹';
  }
  if(near&&woods&&phase20TrailLevel('cover')>=3&&trail<2&&health<.83)
    return '林隙末队会换侧：①近径足迹轻，送一趟可让林隙降温';
  if(woods&&!phase5RunStats.routes.cover&&health>=.58)
    return '想给小鸡配装备：②林隙 · 首次归巢送白装';
  if(ford&&phase5.deliveries>=3&&health>=.83&&!phase5.fordSignalUnlocked&&
     chicks.some(c=>!c.atCoop&&!c.lost&&!c.carriedBy&&c.health>0&&c.equipment?.length))
    return '小队有余力：③险滩 · 击倒头狐可拿风旗';
  return '';
}
function phase6RouteLegend(rescue){
  if(!player || phase5.dropped)return '① 近径 · ② 林隙 · ③ 险滩';
  if(phase5.carried){
    if(elapsed<phase6.tacticUntil)return phase6.tacticMessage;
    if(phase5.carried.route==='risk'){
      const bonus=PHASE10_PACK_BOUNTY+' 金';
      return phase5.carried.phase10Bounty?'破阵已记 · 带蛋回棚领额外 '+bonus:'险滩 · 可直接绕行，或击倒 ★ 头狐多拿 '+bonus;
    }
    if(phase5.carried.route==='cover'){
      if(phase5RunStats.routes.cover>0&&phase13HerbEscort())return '林隙 · 带受伤的护航鸡一起到棚领草药';
      if(!phase5.encounter?.woodlandUsed)return '林隙 · 带小队绕掩体，甩开两只追兵可拖慢增援';
    }
    return phase5.carried.hint||'背蛋回鸡棚';
  }
  if(rescue)return '追上叼鸡狐 · 重击或打倒';
  // The reward and the navigation arrow should keep describing the same
  // chosen egg. Without a pin, the nearest-route contextual tip takes over.
  const caption=typeof phase7RouteCaption==='function'&&phase7RouteCaption();
  if(caption)return caption;
  const nearby=phase5.eggs.find(e=>Math.hypot(player.x-e.x,player.y-e.y)<285);
  if(nearby)return (nearby.landmark?nearby.landmark+' · ':'')+nearby.label+' +'+nearby.bonus+' 金 · '+phase10RouteOffer(nearby)+' · '+nearby.hint;
  const stationTip=phase20CoopRouteTip();
  if(stationTip)return stationTip;
  for(const egg of phase5.eggs)if(phase20TrailLevel(egg.route)>=2)
    return egg.label+'足迹暴露 · 换路可甩开，原路仍可突围';
  return '点蛋标记 · ①近径 ②林隙 ③险滩';
}
function phase6Tactic(message,seconds,immediate=false){
  phase6.tacticMessage=message;
  phase6.tacticImmediate=immediate;
  phase6.tacticUntil=elapsed+seconds;
}
function phase6PackKey(fox){
  return (fox.phase6Run??phase5.runs)+':'+fox.phase6Order.pack;
}

// Each blocker commits to a fixed point across the return line instead of
// sliding sideways with the player. Flanking it makes the sentry miss its stop.
function phase6Intercept(fox,order){
  const home=phase5Coop();
  const d=Math.hypot(home.x-player.x,home.y-player.y)||1;
  const nx=(home.x-player.x)/d,ny=(home.y-player.y)/d;
  const across=Math.sign(order.angle||1)*Math.min(74,Math.abs(order.angle)*135)-order.gapSide*30;
  const ahead=Math.min(248,Math.max(0,d-185));
  const x=player.x+nx*ahead-ny*across,y=player.y+ny*ahead+nx*across;
  if(ahead<115||!phase4jReachable(x,y,22))return null;
  return {x,y,until:elapsed+1.85};
}
// One scout tries the edge of a late forest screen only if the guardian
// camps the first sight break. Moving on keeps the original full escape gap.
function phase13ForestPost(fox,order,screen){
  if(distanceSquared(screen,player)>85**2||phase5NearCoop())return null;
  if(!phase4jBushAt(player.x,player.y)&&phase4jLineClear(fox.x,fox.y,player.x,player.y,4))return null;
  const d=normalized(screen.x-fox.x,screen.y-fox.y);
  const side=order.gapSide<0?1:-1;
  for(const lateral of [96,72]){
    const x=fox.x+d.x*29-d.y*lateral*side,y=fox.y+d.y*29+d.x*lateral*side;
    if(distanceSquared({x,y},player)<105**2||!phase4jReachable(x,y,fox.radius||14)||
      !phase4jLineClear(fox.x,fox.y,x,y,(fox.radius||14)+2))continue;
    return {x,y,until:elapsed+1.1,forest:true,screen};
  }
  return null;
}
// A cover reward earned in the field rather than a larger cash payout.
function phase20WoodlandBreak(fox,tx,ty){
  const outing=phase5.encounter;
  if(!outing||outing.route!=='cover'||outing.woodlandUsed||phase5.carried?.route!=='cover'||
     fox.phase6Run!==phase5.runs||outing.next>=outing.plan.spawns.length)return false;
  const target=fox.target||player,escorted=target!==player;
  if((tx-target.x)**2+(ty-target.y)**2>20**2)return false;
  // A fox tracking an equipped bird can lose the whole group at the
  // same cover, not just the guardian. Don't award a gap for an isolated
  // bird, bait/dummy or a chick the player has left on the exposed side.
  if(escorted&&(!target.equipment?.length||!chicks.includes(target)||target.lost||
     target.carriedBy||target.scouting||target.atCoop||!(target.health>0)||
     distanceSquared(player,target)>105**2||
     !phase4jLineClear(player.x,player.y,target.x,target.y,5)||
     (!phase4jBushAt(player.x,player.y)&&phase4jLineClear(fox.x,fox.y,player.x,player.y,4))))return false;
  // Two distinct pursuers in the same short maneuver still required.
  const previous=outing.woodlandWitness;
  if(!previous||previous.fox===fox||elapsed-previous.at>.85){
    outing.woodlandWitness={fox,at:elapsed,escorted};
    return false;
  }
  outing.woodlandUsed=true;
  outing.woodlandWitness=null;
  outing.woodlandQuiet=2;
  phase6Tactic(escorted||previous.escorted?'小队甩掉两只追兵 · 后续援军晚 2 秒':'甩掉两只追兵 · 后续援军晚 2 秒',1.65,true);
  phase4iMessage('林隙甩尾 · 已在场的狐狸不会消失');
  return true;
}
const phase6OriginalSteer=phase4jSteer;
phase4jSteer=function steerRouteFox(fox,tx,ty){
  const order=fox.phase6Order;
  if(!order || !fox.phase5Ambush || fox.phase6Run!==phase5.runs || fox.carrying || fox.phase4gKind ||
     fox.target?.phase5Dummy || (!phase5.carried && !phase5.dropped)){
    return phase6OriginalSteer(fox,tx,ty);
  }
  const range=Math.hypot(fox.x-tx,fox.y-ty);
  if(order.role==='block'){
    if(fox.phase6Post===undefined)fox.phase6Post=phase6Intercept(fox,order);
    const post=fox.phase6Post;
    if(post && elapsed<post.until && range>105){
      if(Math.hypot(fox.x-post.x,fox.y-post.y)<15)return {x:0,y:0};
      return phase6OriginalSteer(fox,post.x,post.y);
    }
    if(post){fox.phase6Post=null;fox.phase4jWaypoint=fox.phase4jPath=null;}
  } else if(order.role==='flank'){
    // A real sight break buys one window per fox. It cannot be maintained
    // forever by camping inside a shrub, and does not protect nearby chicks.
    if(!fox.phase6BlindUntil && range>86 && range<370 &&
        (phase4jBushAt(tx,ty)||!phase4jLineClear(fox.x,fox.y,tx,ty,4))){
      fox.phase6BlindUntil=elapsed+1.45;
      if(phase5.carried?.route==='cover'&&phase6Progress()>=6&&order.slot===2&&(!fox.target||fox.target===player))
        fox.phase13ForestScreen={x:player.x,y:player.y};
      if(!phase20WoodlandBreak(fox,tx,ty)&&!(phase6.tacticImmediate&&elapsed<phase6.tacticUntil))
        phase6Tactic('侧袭狐丢了视野，趁机撤离',1.35);
    }
    if(elapsed<fox.phase6BlindUntil && range>86)return {x:0,y:0};
    const watchesGuardian=(!fox.target||fox.target===player)&&phase5.carried?.route==='cover';
    if(fox.phase13ForestScreen){
      const screen=fox.phase13ForestScreen;
      fox.phase13ForestScreen=null;
      if(watchesGuardian&&range>112){
        fox.phase6Post=phase13ForestPost(fox,order,screen);
        if(fox.phase6Post){
          fox.phase8Nav=null;
          phase6Tactic('侧袭狐绕掩体 · 趁空档换边',1.35);
        }
      }
    }
    const forestPost=fox.phase6Post;
    if(forestPost){
      if(watchesGuardian&&elapsed<forestPost.until&&range>100&&
         distanceSquared(player,forestPost.screen)<190**2){
        if(distanceSquared(fox,forestPost)>15**2)
          return phase6OriginalSteer(fox,forestPost.x,forestPost.y);
        return {x:0,y:0};
      }
      fox.phase6Post=null;fox.phase4jWaypoint=fox.phase4jPath=null;
    }
  } else if(order.role==='pincer' && !order.first){
    // Followers arriving just after a leader fell also hesitate, but never
    // longer than the original break. No XP or gold is awarded for this.
    const until=phase6.brokenPacks?.get(phase6PackKey(fox));
    if(until>elapsed){
      if(fox.phase6Post){fox.phase6Post=null;fox.phase4jWaypoint=fox.phase4jPath=null;}
      return {x:0,y:0};
    }
    // A single follower in a late risk pack tries to cut across the escape
    // lane. Commit once to an observable point; leave the other side open
    // rather than steering the net around the player in real time.
    if(phase5.carried&&phase6Progress()>=4&&order.pack>=1&&order.slot===2){
      if(fox.phase6Post===undefined){
        const spot=phase6Intercept(fox,order);
        fox.phase6Post=spot&&distanceSquared(fox,spot)<310**2?spot:null;
        if(fox.phase6Post)phase6Tactic('险滩 · 狐狸在截路，换侧突围',1.55);
      }
      const spot=fox.phase6Post;
      if(spot&&elapsed<spot.until&&range>96){
        if(Math.hypot(fox.x-spot.x,fox.y-spot.y)<15)return {x:0,y:0};
        return phase6OriginalSteer(fox,spot.x,spot.y);
      }
      if(spot){fox.phase6Post=null;fox.phase4jWaypoint=fox.phase4jPath=null;}
    }
  }
  return phase6OriginalSteer(fox,tx,ty);
};
// One late, high-pressure ford leader can cover its front. Its facing turns
// slowly, and committing to a shove exposes it. Other leaders stay unchanged.
const PHASE15_BRACE = Object.freeze({halfArc:.73,turnRate:1.35,damage:.65,minPressure:66});
function phase15PrepBrace(fox,outing,progress,pressure){
  if(!outing||outing.route!=='risk'||outing.braceUsed||progress<4||pressure<PHASE15_BRACE.minPressure||
     fox.type!=='brute'||fox.phase4gKind||!fox.phase6Order?.first||!phase12RiskLeader(fox))return false;
  outing.braceUsed=true;
  fox.phase15BraceYaw=Math.atan2(player.y-fox.y,player.x-fox.x);
  phase6Tactic('头狐护住正面 · 绕侧或等它蓄力',1.55);
  return true;
}
function phase15BraceLive(fox){
  return Number.isFinite(fox.phase15BraceYaw)&&!fox.dead&&!fox.carrying&&
    !fox.phase8BruteTell&&!(fox.stunnedFor>0)&&!(fox.phase8BruteReady>elapsed)&&
    !(fox.phase5OpeningUntil>elapsed)&&phase12RiskLeader(fox);
}
function phase15TurnBrace(fox,dt){
  if(!phase15BraceLive(fox))return;
  const desired=Math.atan2(player.y-fox.y,player.x-fox.x),delta=desired-fox.phase15BraceYaw;
  const limit=PHASE15_BRACE.turnRate*dt;
  fox.phase15BraceYaw+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-limit,limit);
}
function phase15BraceAbsorbs(fox,source){
  if(!source||!phase15BraceLive(fox))return false;
  const dx=source.x-fox.x,dy=source.y-fox.y,d=Math.hypot(dx,dy),a=fox.phase15BraceYaw;
  return d>=1&&dx*Math.cos(a)+dy*Math.sin(a)>=d*Math.cos(PHASE15_BRACE.halfArc);
}

function phase12RiskLeader(fox){
  const egg=phase5.carried||phase5.dropped;
  return egg?.route==='risk'&&fox.phase5Ambush&&fox.phase6Run===phase5.runs&&
    fox.phase6Order?.first&&fox.phase6Order.role==='pincer';
}
function phase12MissedRush(fox){
  if(!phase12RiskLeader(fox))return;
  // The fox has committed to an arc. A real sidestep creates an opening,
  // not a damage button. Keep the window within the original sweep cooldown.
  fox.stunnedFor=Math.max(fox.stunnedFor||0,.52);
  fox.phase5OpeningUntil=Math.max(fox.phase5OpeningUntil||0,elapsed+.9);
  fox.phase12MissUntil=elapsed+.9;
  phase6Tactic('头狐扑空 · 趁破绽反打，或从侧边撤',1.15);
}
const phase6BeforeLeaderKill=defeatFox;
defeatFox=function breakRoutePack(fox){
  const leader=fox && !fox.dead && fox.phase6Order?.first && fox.phase6Order.role==='pincer';
  phase6BeforeLeaderKill(fox);
  if(!leader||!fox.dead||!phase6.brokenPacks)return;
  const key=phase6PackKey(fox),until=elapsed+1.7;
  phase6.brokenPacks.set(key,until);
  if(typeof phase5RunStats!=='undefined')phase5RunStats.brokenPacks++;
  const outing=phase5.carried||phase5.dropped;
  const qualifying=outing?.route==='risk'&&fox.phase6Run===phase5.runs;
  const first=qualifying&&!outing.phase10Bounty;
  if(qualifying)outing.phase10Bounty=true;
  const chase=phase5.encounter;
  // Win time, not an invulnerability buff. An existing warning belongs to
  // that pack: the same clock pause starts after it has entered play.
  const opened=first&&chase?.route==='risk'&&chase.next<chase.plan.spawns.length;
  if(opened){chase.fordGapUsed=true;chase.fordQuiet=1.5;}
  for(const other of foxes){
    if(other.dead||other.carrying||other.phase6Order?.role!=='pincer'||
       phase6PackKey(other)!==key)continue;
    other.stunnedFor=Math.max(other.stunnedFor||0,until-elapsed);
  }
  addParticles(fox.x,fox.y,'✦',5);
  if(qualifying){
    const receipt=first?(phase5.fordSignalUnlocked?'带蛋回棚领 +12 金':'带蛋回棚领风旗和 +12 金'):'趁同队失势撤离';
    phase6Tactic((opened?'已破阵 · 未预警援军晚 1.5 秒 · ':first?'已破阵 · ':'头狐倒下 · ')+receipt,opened?2.25:1.7);
  }
};

// World-space feedback avoids cluttering the minimap or showing hidden chests.
const phase6RouteWorldBase=drawWorld;
drawWorld=function drawRouteAmbush(){
  phase6RouteWorldBase();
  if(!player)return;
  context.save();
  context.textAlign='center';context.textBaseline='middle';
  context.font='bold 15px system-ui,sans-serif';
  const escorting=phase5.carried||phase5.dropped;
  const warning=phase5.encounter?.warning;
  if(warning&&phase4jVisible(warning.point,22)){
    const {x,y}=warning.point;
    const ready=warning.ready<=phase5.encounter.realClock;
    context.fillStyle=ready?'rgba(128,68,39,.20)':'rgba(182,120,61,.20)';
    context.strokeStyle='#915235';context.lineWidth=2;
    context.beginPath();context.ellipse(x,y,21,12,0,0,2*Math.PI);context.fill();context.stroke();
    context.fillStyle='#79452d';context.fillText('!',x,y-2);
  }
  for(const fox of foxes){
    if(fox.dead||fox.carrying)continue;
    const shove=fox.phase8BruteTell;
    const profile=shove?.profile||PHASE8_BRUTE;
    if(shove&&phase4jVisible(fox,profile.reach)){
      const a=Math.atan2(shove.dy,shove.dx);
      const started=Math.max(0,1-shove.left/profile.warning);
      context.beginPath();context.moveTo(fox.x,fox.y);
      context.arc(fox.x,fox.y,profile.reach,a-profile.arc,a+profile.arc);
      context.closePath();
      context.fillStyle='rgba(155,71,37,'+(.11+started*.18)+')';context.fill();
      context.strokeStyle='#90472e';context.lineWidth=3;context.stroke();
      if(profile===PHASE12_BRUTE_HEAD){
        context.beginPath();
        context.arc(fox.x,fox.y,profile.reach*.68,a-profile.arc,a+profile.arc);
        context.strokeStyle='#b36d42';context.lineWidth=2;context.stroke();
      }
    }
    // Coordinated lane marks belong to the current egg only. Actual windups
    // are still drawn above, including windups from earlier waves.
    if(!escorting||!fox.phase6Order||!fox.phase5Ambush||fox.phase6Run!==phase5.runs)continue;
    const post=fox.phase6Post;
    if(post && elapsed<post.until && phase4jVisible(post)&&(!post.forest||phase5.carried?.route==='cover')){
      context.strokeStyle='rgba(155,76,44,.72)';
      context.lineWidth=2.5;
      context.beginPath();context.arc(post.x,post.y,14,0,2*Math.PI);context.stroke();
      context.beginPath();context.moveTo(post.x-8,post.y);context.lineTo(post.x+8,post.y);context.stroke();
    }
    const leader=phase12RiskLeader(fox);
    const missed=leader&&fox.phase12MissUntil>elapsed;
    if(leader&&phase15BraceLive(fox)&&phase4jVisible(fox,20)){
      const a=fox.phase15BraceYaw,r=(fox.radius||14)+9,arc=PHASE15_BRACE.halfArc;
      context.beginPath();context.arc(fox.x,fox.y,r,a-arc,a+arc);
      context.strokeStyle='#f1dbab';context.lineWidth=6;context.stroke();
      context.strokeStyle=fox.phase15BraceFlash>elapsed?'#c58b4f':'#895e42';context.lineWidth=3;context.stroke();
    }
    const blind=fox.phase6BlindUntil>elapsed;
    if((leader||blind) && phase4jVisible(fox)){
      const y=fox.y-(fox.radius||14)-21;
      context.fillStyle=missed?'#9e572e':leader?'#713c57':'#29644d';
      context.beginPath();context.arc(fox.x,y,11,0,Math.PI*2);context.fill();
      context.fillStyle=leader?'#ffe197':'#fff8dd';
      context.fillText(missed?'✧':leader?'★':'?',fox.x,y+.5);
    }
  }
  context.restore();
};
