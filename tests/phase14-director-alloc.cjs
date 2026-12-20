'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:800,height:680}});
  await page.addInitScript(()=>{const f=requestAnimationFrame.bind(window);window.requestAnimationFrame=n=>n.name==='gameLoop'?0:f(n);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  await page.locator('#phase6Seed').fill('FARM-MEADOW');
  await page.locator('#startButton').click();
  const report=await page.evaluate(()=>{
   function trial(name,{route='',heat=38,near=false,roamers=0,all=false}={}){
    Math.random=ChickRoutes.rng('director-diff/'+name);
    resetGame();soundEnabled=false;elapsed=30;
    phase4f.pressure=heat;phase4f.multiplier=.90+heat*.008;
    phase5.deliveries=4;spawnTimer=.075;
    const coop=phase5Coop();
    Object.assign(player,{x:coop.x+(near?0:1120),y:coop.y+90});
    player.health=heat<40?31:99;
    Object.assign(camera,{x:player.x,y:player.y,zoom:1});
    phase4j.solids=[];phase4j.mud=[];phase4jInvalidateGeometry();
    const escort=chicks[0],gear=phase5AddItem('armor');
    if(!phase5EquipItem(escort,gear.uid)||!phase5DispatchChick(escort))throw Error('invalid escort fixture');
    if(route){
     const egg=phase5.eggs.find(e=>e.route===route);
     phase5.eggs.splice(phase5.eggs.indexOf(egg),1);phase5.carried=egg;phase5TriggerAmbush();
    }
    foxes=[];
    for(let i=0;i<(all?currentFoxLimit():roamers);i++){
     if(!phase5SpawnThreat('normal',false,{x:player.x+320+i,y:player.y}))throw Error('cannot fill fox fixture');
    }
    const filter=Array.prototype.filter,counts={fox:0,chick:0},proof=[];
    Array.prototype.filter=function(...args){
     if(this===foxes)counts.fox++;else if(this===chicks)counts.chick++;
     return filter.apply(this,args);
    };
    let spawned=0,priorStamp;
    try{
     for(let i=0;i<240;i++){
      elapsed+=1/30;
      const before=foxes.length;
      updateDirector(1/30);
      spawned+=foxes.length-before;
      const stamp=[spawnTimer,waveRemaining,phase5.encounter?.next??null,phase5.encounter?.warning?.point??null,
          dangerLevel,phase5.patrol?.point??null,foxes.length];
      const nextStamp=JSON.stringify(stamp.slice(1));
      if(i%30===0||foxes.length!==before||nextStamp!==priorStamp){
       proof.push([i,stamp,foxes.slice(Math.max(0,before-1)).map(f=>[
        f.type,f.phase4gKind||null,f.health,f.speed,f.phase6Run??null,Math.round(f.x),Math.round(f.y)])]);
      }
      priorStamp=nextStamp;
     }
    }finally{Array.prototype.filter=filter;}
    return {spawned,counts,proof};
   }
   return {
    idle:trial('idle',{near:true}),outward:trial('outward',{heat:42}),
    short:trial('short',{route:'short',heat:33,roamers:3}),
    heated:trial('heated',{route:'risk',heat:89,roamers:7}),
    full:trial('full',{route:'cover',heat:70,all:true})
   };
  });
  const {createHash}=require('node:crypto');
  const hash=createHash('sha256').update(JSON.stringify(Object.fromEntries(Object.entries(report).map(([k,v])=>[k,v.proof])))).digest('hex');
  console.log(JSON.stringify({hash,summary:Object.fromEntries(Object.entries(report).map(([k,v])=>[k,[v.spawned,v.counts,v.proof.length]]))}));
  assert.ok(report.outward.spawned>0&&report.short.spawned>0&&report.heated.spawned>0);
  assert.equal(report.idle.spawned,0);assert.equal(report.full.spawned,0);
  if(process.env.EXPECT_DIRECTOR_HASH)assert.equal(hash,process.env.EXPECT_DIRECTOR_HASH);
  if(process.env.BASELINE!=='1')
    for(const v of Object.values(report))assert.deepEqual(v.counts,{fox:0,chick:0});
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
