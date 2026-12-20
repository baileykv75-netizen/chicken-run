'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1000,height:710}});
  const faults=[];page.on('pageerror',e=>faults.push(e.message));
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  const report=await page.evaluate(()=>{
   phase6Input.value='FARM-PR-01';
   document.querySelector('#startButton').click();
   elapsed=30;phase4f.pressure=70;
   phase4j.solids=[];phase4j.mud=[];phase4j.bushes=[];phase4jInvalidateGeometry();
   const playerPoint={x:1300,y:1500},spawn={x:1600,y:1410};
   const setup=(route,deliveries=6)=>{
     foxes=[];Object.assign(player,playerPoint);
     phase5.runs=9;phase5.deliveries=deliveries;
     phase5.encounter={route};phase5.carried={route};phase5.dropped=null;
   };
   const prior=(x,y,extra={})=>{
     if(!phase5SpawnThreat('normal',true,{x,y},{pack:0,slot:0,first:true}))throw Error('prior spawn');
     const fox=foxes.at(-1);
     phase4gMakeElite(fox,'charger');
     Object.assign(fox,{phase6Run:phase5.runs-1,...extra});return fox;
   };
   const add=(pack,slot=1,first=false)=>{if(!phase5SpawnThreat('normal',true,spawn,{pack,slot,first}))throw Error('new spawn');
     return foxes.at(-1).phase4gKind||null;};
   setup('cover');const returned=[prior(3250,1600),prior(3000,2000)];
   const before=returned.map(f=>[f.x,f.y,f.health,f.phase4gMode]);
   const cover=[add(1),add(2)];
   const intact=before.every((arr,i)=>foxes.includes(returned[i])&&
    JSON.stringify(arr)===JSON.stringify([returned[i].x,returned[i].y,returned[i].health,returned[i].phase4gMode]));
   setup('risk');prior(1590,1550);prior(1510,1730);
   const convergence=add(0);
   setup('risk');for(let i=0;i<4;i++)prior(3100+i*50,2100);
   const global=add(0);
   setup('risk');prior(3080,1810,{phase6Run:phase5.runs});prior(3280,1710,{phase6Run:phase5.runs});
   const current=add(0);
   setup('cover',2);prior(3100,1510);prior(3000,1800);const early=[add(1),add(2)];
   setup('short',2);const close=add(1);
   setup('risk');prior(3280,1710);prior(1590,1620);const mix=[add(0),add(1)];
   return {cover,intact,convergence,global,current,early,close,mix};
  });
  assert.deepEqual(report,{cover:['stalker','caller'],intact:true,convergence:null,global:null,current:null,
    early:['stalker',null],close:null,mix:['charger',null]});
  assert.deepEqual(faults,[]);
  console.log('Distant previous packs cannot erase route-specific threats; nearby returning foxes and the global ceiling still count.',report);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
