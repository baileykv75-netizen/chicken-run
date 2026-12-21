'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
  const errors=[],network=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await p.goto(pathToFileURL(resolve(process.argv[2])).href);
  await p.locator('#startButton').click();
  await p.waitForFunction(()=>stage4d2Ready('chick'));
  const proof=await p.evaluate(()=>{
   soundEnabled=false;
   const home=phase5Coop(),first=chicks[0];
   const snap=(chick,low=false,reduced=false)=>({...phase72YardPose(chick,low,reduced)});
   let snapshots=[];
   for(let n=0;n<8;n++){
    Object.assign(player,home);
    phase5.carried=phase5.eggs.shift();
    phase5Deliver();
    snapshots.push(chicks.map(c=>c.phase72YardSlot));
   }
   const original=chicks.map(c=>({x:c.x,y:c.y,health:c.health,atCoop:c.atCoop}));
   const a=chicks.map(c=>snap(c)),frozen=chicks.map(c=>snap(c,false,true)),lite=chicks.map(c=>snap(c,true,false));
   elapsed+=.74;
   const moving=chicks.map(c=>snap(c)),still=chicks.map(c=>snap(c,false,true)),againLite=chicks.map(c=>snap(c,true,false));
   const poses=[];
   const prior=stage4d2DrawImage;
   stage4d2DrawImage=(key,x,y,...extra)=>{if(key==='chick')poses.push({x,y});return prior(key,x,y,...extra);};
   for(const chick of chicks)drawChick(chick);
   stage4d2DrawImage=prior;
   const unchanged=JSON.stringify(chicks.map(c=>({x:c.x,y:c.y,health:c.health,atCoop:c.atCoop})))===JSON.stringify(original);
   const before=first.phase72YardSlot;
   const dispatched=phase5DispatchChick(first),left=!phase72YardPose(first);
   const fox={x:first.x,y:first.y,target:first,health:100};foxes.push(fox);
   const recalled=phase5RecallChick(first),returned=snap(first);
   const same=first.phase72YardSlot===before;
   const safe=phase5SafeCount();
   const avoid=fox.target===null;
   Object.assign(player,{x:home.x,y:home.y+50});
   // Show a clean yard as part of visual QA when a caller requests a file.
   foxes.length=0;particles.length=0;elapsed+=.7;updateHud(true);updateCamera(0,true);draw();
   return {safe,slots:chicks.map(c=>c.phase72YardSlot),snapshots,a,moving,poses,frozen,still,lite,againLite,unchanged,
    home,dispatched,recalled,left,same,avoid,returned};
  });
  assert.equal(proof.safe,9);assert.equal(new Set(proof.slots).size,9);
  assert(proof.snapshots.every((list,i)=>list.length===i+2&&list.every((slot,j)=>slot===proof.slots[j])));
  for(const p of [...proof.a,...proof.moving])assert(Math.hypot(p.x-proof.home.x,p.y-proof.home.y)<105);
  assert(proof.a.some((a,i)=>a.x!==proof.moving[i].x));
  assert.deepEqual(proof.frozen,proof.still);assert.deepEqual(proof.lite,proof.againLite);
  assert.equal(new Set(proof.poses.map(p=>p.x)).size,9);
  for(const key of ['unchanged','dispatched','recalled','left','same','avoid'])assert.equal(proof[key],true,key);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  if(process.argv[3])await p.screenshot({path:process.argv[3]});
  console.log('Nine genuine arrivals settle without overlapping slots; no state change under rendering; motion toggles and recall/dispatch still work.',proof.slots);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
