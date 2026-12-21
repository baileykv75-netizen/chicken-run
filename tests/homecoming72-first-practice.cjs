'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const width of [320,1280]){
   const touch=width===320;
   const p=await browser.newPage({offline:true,viewport:{width,height:touch?568:800},isMobile:touch,hasTouch:touch});
   const faults=[],net=[];
   p.on('pageerror',e=>faults.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url());});
   await p.addInitScript(()=>{
    const frame=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:frame(fn);
   });
   await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   const hit=loc=>loc[touch?'tap':'click']();
   const stateOf=()=>p.evaluate(()=>({
    state,level:player.level,xp:player.experience,banked:stage4e2PendingUpgrades,deliveries:phase5.deliveries
   }));
   const start=async()=>{await p.locator('#phase6Seed').fill('FARM-MEADOW');await hit(p.locator('#startButton'));};
   await start();
   await p.evaluate(()=>{
    // Exercise the real bank transaction for a cautious run with no kills.
    const egg=phase5.eggs.shift();phase5.carried=egg;
    Object.assign(player,egg);phase5Deliver();
    if(stage4e2PendingUpgrades||player.level!==1)throw Error('no reward outside yard');
    Object.assign(player,phase5Coop());
    phase5.dropped=egg;phase5.carried=null;phase5Deliver();
    if(stage4e2PendingUpgrades||player.level!==1)throw Error('empty return cannot earn a choice');
    phase5.dropped=null;phase5.carried=egg;phase5Deliver();updateHud(true);
   });
   const first=await stateOf();
   assert.equal(first.state,'playing');
   assert.equal(first.level,2);
   assert.equal(first.banked,1);
   assert.equal(first.deliveries,1);
   assert(first.xp>=0 && first.xp<1e-5);
   const claim=p.locator('#homecoming72Draft');
   assert.match(await claim.textContent(),/选择强化 · 1 项/);
   assert.equal(await p.evaluate(()=>phase5Status.textContent),'可选强化 · 鸡棚可换装');
   await hit(claim);
   assert.equal(await p.evaluate(()=>state),'upgrading');
   await hit(p.locator('.upgrade-choice').first());
   assert.equal((await stateOf()).banked,0);
   const second=await p.evaluate(()=>{
    const next=phase5.eggs.shift();phase5.carried=next;
    phase5Deliver();
    return {level:player.level,banked:stage4e2PendingUpgrades,deliveries:phase5.deliveries};
   });
   assert.deepEqual(second,{level:2,banked:0,deliveries:2});
   await p.evaluate(()=>{
    resetGame();state='playing';
    const egg=phase5.eggs.shift();
    phase5.carried=egg;
    gainExperience(5); // already earned a field choice, still carrying
    const before=player.experience;
    Object.assign(player,phase5Coop());phase5Deliver();
    if(player.experience!==before)throw Error('no bonus if combat made the first level');
   });
   assert.deepEqual([(await stateOf()).level,(await stateOf()).banked],[2,1]);
   assert.deepEqual(faults,[]);assert.deepEqual(net,[]);
   await p.close();
  }
  console.log('First egg assures the first deliberate coop draft; no early, dropped, repeat or duplicate combat payout.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
