// Release UI and small run-state helpers. Route/encounter planning is pure in phase6-routes.js.
const phase6 = {
  seed:'', weapon:'sword', challenge:false, dropReady:0, repickAt:0, direction:0, directionUntil:0,
  random:null, starter:false,
};
const phase6Input=document.querySelector('#phase6Seed');
const phase6Directions=document.querySelector('#phase6Direction');
const phase6Legend=document.querySelector('#phase6Legend');
const phase6Progress=()=>Math.min(8,Math.max(phase5.deliveries,phase5SafeCount()-1,0));

function phase6SeedText(value) {
  return String(value||'').trim().toUpperCase().replace(/[^\w-]/g,'').slice(0,24);
}
function phase6ReadRecords() {
  try {
    const data=JSON.parse(localStorage.getItem('chicken-run-v1-records')||'{}');
    return data&&typeof data==='object'&&!Array.isArray(data)?data:{};
  } catch (_) { return {}; }
}
function phase6Reset(){
  const supplied=phase6SeedText(phase6Input.value);
  phase6Input.value=supplied;
  phase6.seed=supplied||Math.random().toString(36).slice(2,10).toUpperCase();
  phase6.challenge=!!supplied;phase6.weapon=selectedWeapon;
  phase6.random={
    terrain:ChickRoutes.rng(phase6.seed+':terrain'),
    world:ChickRoutes.rng(phase6.seed+':world'),
    loot:ChickRoutes.rng(phase6.seed+':loot')
  };
  phase6.dropReady=phase6.repickAt=phase6.directionUntil=0;
  phase6.starter=false;
  world.width=4200;world.height=3300;
}
function phase6RecordVictory(){
  const key=(phase6.challenge?phase6.seed:'normal')+':'+phase6.weapon;
  const r=phase6ReadRecords();
  const seconds=Math.max(1,Math.round(elapsed));
  const previous=r[key];
  const isRecord=!Number.isFinite(previous)||seconds<previous;
  if(isRecord){
    delete r[key];
    r[key]=seconds;
    try{localStorage.setItem('chicken-run-v1-records',JSON.stringify(Object.fromEntries(Object.entries(r).slice(-64))));}catch(_){}
  }
  updateBestText();
  ui.resultBest.textContent='用时 '+formatEndlessTime(seconds)+' · '+(isRecord?'个人新纪录':'当前最佳 '+formatEndlessTime(previous))+' · 种子 '+phase6.seed;
  document.querySelector('#phase6Replay').classList.remove('hidden');
}
const phase6StartButton=document.querySelector('#startButton');
phase6StartButton.addEventListener('click',()=>document.querySelector('#phase6Replay').classList.add('hidden'),true);
document.querySelector('#restartFromPauseButton').addEventListener('click',()=>document.querySelector('#phase6Replay').classList.add('hidden'),true);
document.querySelector('#phase6Replay').addEventListener('click',()=>{
  phase6Input.value=phase6.seed;
  document.querySelector('#restartButton').click();
  phase6Input.focus();
});
const requestSeed=new URLSearchParams(location.search).get('seed');
if(requestSeed)phase6Input.value=phase6SeedText(requestSeed);
document.querySelector('#phase6Daily').addEventListener('click',()=>{
  phase6Input.value='DAY-'+new Date().toISOString().slice(0,10);
  phase6Input.focus();
});
updateBestText=function updateHomecomingBest(){
  const best=Object.entries(phase6ReadRecords()).filter(([key,secs])=>key.startsWith('normal:')&&Number.isFinite(secs))
    .reduce((min,[,secs])=>Math.min(min,secs),Infinity);
  ui.bestText.textContent=Number.isFinite(best)?'最快普通归巢 '+formatEndlessTime(best):'从 1 只小鸡开始，护送 10 只平安回家';
};
updateBestText();
const phase6OriginalFinish=finishGame;
finishGame=function finishHomecoming(){
  if(state==='result')return;
  phase6OriginalFinish();
  ui.resultTitle.textContent='这次没能归巢';
  ui.resultText.textContent='安全归巢 '+phase5SafeCount()+'/10 · 完成取蛋 '+phase5.deliveries+' 次 · 击退 '+foxesDefeated+' 只狐狸';
  ui.resultBest.textContent='下局可以先走近径；受伤时回鸡棚买补给。种子 '+phase6.seed;
  document.querySelector('#phase6Replay').classList.remove('hidden');
};
function phase6UIFrame(){
  const playing=state==='playing';
  if(!playing)phase5ShopButton.style.display='none';
  const nearGoal=playing&&phase5SafeCount()===9&&chicks.some(c=>!c.atCoop&&!c.lost&&!c.carriedBy&&c.equipment?.length);
  const label=nearGoal?'还差一只：可以回鸡棚把出战小鸡调回留守。':
    '① 近径 · ② 林隙 · ③ 险滩';
  phase6Legend.hidden=!playing;
  if(phase6Legend.textContent!==label)phase6Legend.textContent=label;
  phase6Directions.hidden=!playing||elapsed>=phase6.directionUntil;
  if(!phase6Directions.hidden)phase6Directions.style.setProperty('--direction',phase6.direction+'rad');
}
