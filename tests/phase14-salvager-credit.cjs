'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},offline:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const frame=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:frame(fn);
  });
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  await page.locator('#startButton').click();
  const got=await page.evaluate(()=>{
   elapsed=40;soundEnabled=false;
   const issue=(lv,status,member=null)=>{
    const c=member||phase4hCreateChick();
    if(!member)chicks.push(c);
    Object.assign(c,{...phase5Coop(),trainingLevel:3,atCoop:true,health:100,maxHealth:100});
    if(!phase5EquipItem(c,phase5AddItem('salvager',lv).uid))throw Error('equip failed');
    if(status!=='home'&&!phase5DispatchChick(c))throw Error('dispatch failed');
    if(status==='down')c.health=0;
    if(status==='held')c.carriedBy={};
    if(status==='lost')c.lost=true;
    return c;
   };
   const a=issue(1,'field',chicks[0]),b=issue(3,'field');
   const inactive=[issue(1,'home'),issue(1,'down'),issue(1,'held'),issue(1,'lost')];
   const foe=(type='normal')=>({x:phase5Coop().x+100,y:phase5Coop().y,radius:10,speed:0,
        health:0,maxHealth:1,stunnedFor:0,hitFlash:0,type,xp:0,dead:false,carrying:null});
   const start=phase5.gold;
   const normal=foe();defeatFox(normal);
   const first=phase5.gold-start;defeatFox(normal);
   const duplicate=phase5.gold-start;
   defeatFox(foe('brute'));
   const second=phase5.gold-start-duplicate;
   const receipts=[a,b,...inactive].map(c=>phase13EscortReceipt(c));
   const bank=phase10BankSquadTrip(),duplicateBank=phase10BankSquadTrip();
   const debrief=phase5Debrief(false);
   const roster=phase5RosterEntry(a,null,false);
   const {salvaged,damage}=phase5RoleStats;
   if(!phase5NearCoop()||!phase5RecallChick(b))throw Error('recall failed');
   const beforeThird=phase5.gold;defeatFox(foe());const third=phase5.gold-beforeThird;
   resetGame();
   return {first,duplicate,second,receipts,bank,duplicateBank,debrief,roster,
     salvaged,damage,third,newRun:phase5RoleStats.salvaged, newReceipt:phase13EscortReceipt(chicks[0])};
  });
  const {first,duplicate,second,third,salvaged,damage,receipts,bank,duplicateBank,debrief,roster,newRun,newReceipt}=got;
  console.log({first,duplicate,second,third,salvaged,damage,receipts,bank,duplicateBank,newRun,newReceipt});
  // Old balance: 1 gold for normal/4 brute. Deployed magnets add 1+3, then only 1 after recall.
  assert.deepEqual([first,duplicate,second,third],[5,5,8,2]);
  assert.deepEqual([salvaged,damage],[8,0]);
  assert.deepEqual(receipts,['磁环 +2\u00a0金','磁环 +6\u00a0金','','','','']);
  assert.equal(bank,'磁环 +8\u00a0金');
  assert.equal(duplicateBank,'');
  assert.match(debrief,/小队贡献：磁环 \+8\u00a0金/);
  assert.match(roster,/本局 磁环 \+2\u00a0金/);
  assert.deepEqual([newRun,newReceipt],[0,'']);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
