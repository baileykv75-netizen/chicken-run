'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
   const p=await b.newPage({viewport:{width:400,height:780},offline:true,hasTouch:true});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   await p.locator('#startButton').click();
   const report=await p.evaluate(()=>{
     const ward=chicks[0],x=player.x+180,y=player.y+8;ward.x=x;ward.y=y;
     const foe={x,y,radius:14,health:500,maxHealth:500,dead:false,stunnedFor:0,hitFlash:0,type:'normal',xp:0,target:ward};
     phase4j.solids=[];foxes=[foe];
     const captive={x,y,health:0},dummy={x,y,health:100,lost:false};
     stage4bGunShots=[{life:.047},{life:.16},{life:.28}];phase5Decoys=[{life:.086,level:3,dummy,owner:ward}];
     phase5BurnZones=[{life:.340,tick:.072,x,y,r:90,owner:ward}];
     phase5Traps=[{life:.249,tick:.082,x,y,radius:82,level:2,owner:ward}];
     const first=[stage4bGunShots,phase5Decoys,phase5BurnZones,phase5Traps],marks=Array(first.length).fill(0);
     const observed=new Set(),samples=[];
     for(let i=0;i<120;i++){
       if(i%16===1)ward.carriedBy=captive;
       if(i%16===4)ward.carriedBy=null;
       if(i===35)phase4i.deliveries++;
       if(i%19===7)stage4bGunShots.push({life:.077});
       elapsed+=.017;
       const stale=[stage4bGunShots,phase5Decoys,phase5BurnZones,phase5Traps];
       updateStage4bSystems(.017);phase5UpdateGearCombat(.017);updateEffects(.017);
       [stage4bGunShots,phase5Decoys,phase5BurnZones,phase5Traps].forEach((now,k)=>{if(now!==stale[k])marks[k]++;});
       for(const e of phase4lEffects)if(e.kind==='warning'||e.kind==='hatch')observed.add(e);
       samples.push([Number(foe.health.toFixed(6)),Number(foe.stunnedFor.toFixed(6)),
         stage4bGunShots.map(s=>Math.round(s.life*1000)),phase5Decoys.length,phase5BurnZones.length,phase5Traps.length,
         dummy.lost,phase4lEffects.map(e=>e.kind)]);
     }
     return {same:JSON.stringify([stage4bGunShots===first[0],phase5Decoys===first[1],phase5BurnZones===first[2],phase5Traps===first[3]]),
       replacements:marks, warnings:[...observed].filter(e=>e.kind==='warning').length,
       hatches:[...observed].filter(e=>e.kind==='hatch').length,samples};
   });
   const sig=createHash('sha256').update(JSON.stringify(report.samples)).digest('hex');
   const {same,replacements,warnings,hatches}=report;
   console.log('Timer workloads exact outcome',JSON.stringify({sig,same,replacements,warnings,hatches}));
   assert.deepEqual(errors,[]);
   assert.deepEqual([warnings,hatches],[8,1]);
   assert.deepEqual(replacements,[0,0,0,0]);assert.equal(same,'[true,true,true,true]');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
