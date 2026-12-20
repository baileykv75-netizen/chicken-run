'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:390,height:844}});
  await page.addInitScript(()=>{const f=requestAnimationFrame.bind(window);window.requestAnimationFrame=n=>n.name==='gameLoop'?0:f(n);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  await page.locator('#startButton').click();
  const proof=await page.evaluate(()=>{
   function scene(fraction,armed,block=false){
    Math.random=ChickRoutes.rng('wounded-tuck');
    resetGame();soundEnabled=false;elapsed=20;
    const chick=chicks[0],gear=phase5AddItem('armor');
    if(armed&&!phase5EquipItem(chick,gear.uid))throw Error('equip failed');
    if(!phase5DispatchChick(chick))throw Error('deploy failed');
    const start={x:1000,y:950},destX=start.x+(block?165:53);
    Object.assign(chick,start,{health:fraction*chick.maxHealth,wanderAngle:0});
    Object.assign(player,{x:destX,y:start.y});
    foxes=[];phase4j.mud=[];
    phase4j.solids=block?[{kind:'log',ax:1030,ay:900,bx:1030,by:1000,r:13}]:[];phase4jInvalidateGeometry();
    const before=chick.health;
    let cross=false,peak=0,gap=0;
    for(let i=0;i<(block?145:25);i++){
     const prior={x:chick.x,y:chick.y};
     elapsed+=1/60;updateChicks(1/60);
     const radius=chick.radius||10;
     cross||=!phase4jClear(chick.x,chick.y,radius)||!phase4jLineClear(prior.x,prior.y,chick.x,chick.y,radius);
     peak=Math.max(peak,60*Math.hypot(chick.x-prior.x,chick.y-prior.y));
     gap=Math.hypot(chick.x-player.x,chick.y-player.y);
    }
    return {gap,peak,cross,healthStayed:chick.health===before,speed:player.speed};
   }
   return {healthy:scene(1,true),wounded:scene(.30,true),boundary:scene(.4,true),noGear:scene(.3,false),
     wall:scene(.30,true,true)};
  });
  console.log(proof);
  assert.ok(proof.healthy.gap>47&&proof.boundary.gap>47&&proof.noGear.gap>47);
  assert.ok(proof.wounded.gap<=43);
  assert.ok(proof.wall.gap<85);
  for(const outcome of Object.values(proof))assert.ok(!outcome.cross&&outcome.healthStayed&&outcome.peak<=outcome.speed+.01);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
