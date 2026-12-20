'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await b.newPage({viewport:{width:390,height:844},offline:true});
  const faults=[];page.on('pageerror',e=>faults.push(e.message));
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  const result=await page.evaluate(()=>{
   function ready(weapon,solids=[],gun=true){
    document.querySelector('[data-weapon='+weapon+']').click();
    document.querySelector('#startButton').click();
    Object.assign(player,{x:1500,y:1300});if(gun)activateGunWorldline();
    player.dashEvery=0;phase4j.solids=solids;phase4jInvalidateGeometry();
    stage4bDelayedCleanup();
   }
   function stage4bDelayedCleanup(){stage4bGunShots=[];stage4cDelayedSlams=[];}
   const make=(dx,dy=0)=>({x:1500+dx,y:1300+dy,radius:12,speed:0,health:10000,
     maxHealth:10000,stunnedFor:0,hitFlash:0,type:'normal',xp:1,dead:false,carrying:null});
   const rock=(x,r)=>({kind:'rock',x:1500+x,y:1300,r});
   ready('spear',[rock(140,25)]);player.spearCount=1;
   const inFront=make(69),behind=make(218);foxes=[inFront,behind];
   const rifleFired=performRifleAttack();
   const r=stage4bGunShots[0],rifle={fired:rifleFired,end:r.x2-1500,nearHit:inFront.health<10000,farHit:behind.health<10000};
   phase4j.solids=[];phase4jInvalidateGeometry();stage4bGunShots=[];
   foxes=[make(69),make(218)];performRifleAttack();
   rifle.clear=stage4bGunShots[0].x2-1500;rifle.range=stage4bRifleRange();
   // A diagonal fallen log clips a rifle trace too. Existing piercing through
   // multiple foxes on the open part of the lane still works.
   phase4j.solids=[{kind:'log',ax:1610,ay:1240,bx:1660,by:1360,r:13}];
   phase4jInvalidateGeometry();stage4bGunShots=[];
   const first=make(47),second=make(79),across=make(204);foxes=[first,second,across];
   performRifleAttack();
   rifle.logEnd=stage4bGunShots[0].x2-1500;
   rifle.openPierce=first.health<10000&&second.health<10000;
   rifle.logBlocks=across.health===10000;
   // A real-width diagonal log interrupts only the added wing lane.
   // The target centre remains visible between the traces, so testing just
   // guardian-to-target LOS is insufficient. A clean wing still hits it.
   phase4j.solids=[{kind:'log',ax:1715,ay:1238,bx:1810,by:1255,r:13}];
   phase4jInvalidateGeometry();stage4bGunShots=[];
   player.spearCount=2;player.spearThrows=0;
   const aim=make(53),wing=make(370,-31);wing.radius=21;foxes=[aim,wing];
   const centreClear=phase4jLineClear(player.x,player.y,wing.x,wing.y,5);
   performRifleAttack();
   const wingReport={centreClear,mainHit:aim.health<10000,clippedHit:wing.health<10000,
     clippedX:stage4bGunShots[1].x2-1500,mainX:stage4bGunShots[0].x2-1500};
   phase4j.solids=[];phase4jInvalidateGeometry();stage4bGunShots=[];
   player.spearThrows=0;
   const openAim=make(53),openWing=make(370,-31);openWing.radius=21;foxes=[openAim,openWing];
   performRifleAttack();
   wingReport.openHit=openWing.health<10000;
   wingReport.openX=stage4bGunShots[1].x2-1500;
   document.querySelector('#restartButton').click();
   ready('hammer',[rock(79,17)]);
   stage4cApplyOverlimit('hammer-sky');
   const front=make(38),far=make(122);foxes=[front,far];
   const fired=performShotgunAttack();
   const shot=stage4bGunShots[0],echo=stage4cDelayedSlams[0],initial=[front.health,far.health];
   // The recorded wave originates at the landing point after the player
   // moves; it does not go through a rock merely because the player did.
   player.x=1650;player.y=1300;
   const detached=phase4jLineClear(player.x,player.y,front.x,front.y,5)===false;
   stage4cUpdateDelayedSlams(.45);
   const shotResult={fired,traceEnd:shot.x2-1500,echoEnd:echo.x-1500,detached,
     hitFront:front.health<initial[0],hitBehind:far.health<initial[1],
     pending:stage4cDelayedSlams.length,waveAt:hammerSlams.some(x=>x.x===echo.x&&x.y===echo.y)};
   document.querySelector('#restartButton').click();
   ready('hammer',[rock(65,18)],false);
   stage4cApplyOverlimit('hammer-sky');
   player.phase10ColdPledge=true;player.phase11Technique='tech-riposte';
   player.phase11ReadyAt=elapsed+10;
   player.hammerDirection={x:1,y:0};
   const nearest=make(34),secondNear=make(27,49),blocked=make(115);
   foxes=[nearest,secondNear,blocked];
   resolveHammerAttack();
   const coldEcho=stage4cDelayedSlams[0];
   Object.assign(nearest,{x:1534,y:1300});Object.assign(secondNear,{x:1534,y:1346});
   nearest.phase5OpeningUntil=elapsed+1;
   const before=[nearest.health,blocked.health];
   player.x=1640;player.phase11ReadyAt=0;
   stage4cUpdateDelayedSlams(.45);
   const cold={anchored:coldEcho.echoOwner===player&&coldEcho.x<1544,
     hitsWithoutGuardianView:nearest.health<before[0],blocks:blocked.health===before[1],
     retainedTechnique:player.phase11Uses>0};
   return {rifle,wingReport,shotResult,cold};
  });
  console.log(result);
  const {rifle,wingReport,shotResult,cold}=result;
  assert.ok(rifle.fired&&rifle.nearHit&&!rifle.farHit);
  assert.ok(rifle.end>104&&rifle.end<118,'rifle trace at near rock edge');
  assert.equal(rifle.clear,rifle.range);
  assert.ok(rifle.logEnd>109&&rifle.logEnd<131&&rifle.openPierce&&rifle.logBlocks);
  assert.ok(wingReport.centreClear&&wingReport.mainHit&&wingReport.openHit);
  assert.ok(wingReport.clippedX<315&&wingReport.mainX>=389&&wingReport.openX>=380);
  assert.equal(wingReport.clippedHit,false,'a clipped rifle wing may not damage beyond its trace');
  assert.ok(shotResult.fired&&shotResult.detached);
  assert.ok(shotResult.traceEnd>51&&shotResult.traceEnd<64);
  assert.ok(shotResult.echoEnd>51&&shotResult.echoEnd<64);
  assert.ok(shotResult.hitFront&&!shotResult.hitBehind,'echo uses fixed impact origin, not player position');
  assert.equal(shotResult.pending,0);
  assert.equal(shotResult.waveAt,true);
  assert.deepEqual(cold,{anchored:true,hitsWithoutGuardianView:true,blocks:true,retainedTechnique:true});
  assert.deepEqual(faults,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
