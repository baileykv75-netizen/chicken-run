'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},offline:true,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const native=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:native(f);});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#startButton').tap();
  const result=await p.evaluate(()=>{
   const subjects=['slash','spear','slam','death','warning','hatch','guardContact','breakContact','hit','shot'];
   let op={}; const originals={};
   for(const method of ['stroke','fill','arc','lineTo','beginPath']) {
    originals[method]=context[method];
    context[method]=function(...args){op[method]=(op[method]||0)+1;return originals[method].apply(this,args);};
   }
   const paint=(light,auto,raster)=>{
    stage4e1LightRendering=light;stage4cLowFxMode=auto;stage4e1AutoScale=raster;phase4lEffects=[];
    const output={};
    for(const kind of subjects){
     op={};phase4lEmit(kind,player.x,player.y,{radius:48,angle:.42});
     const e=phase4lEffects.at(-1);e.age=.08;
     phase4lDrawEffect(e);
     output[kind]={...op,age:e.age,life:e.duration,damage:player.health};
    }
    return output;
   };
   try{
    const [normal,manual,auto,raster]=[paint(false,false,false),paint(true,false,false),paint(false,true,false),paint(false,false,true)];
    stage4e1LightRendering=false;stage4cLowFxMode=false;stage4e1AutoScale=false;
    particles=[];addParticles(player.x,player.y,'✦',8);const normalParticles=particles.length;
    stage4e1AutoScale=true;particles=[];addParticles(player.x,player.y,'✦',8);const slowParticles=particles.length;
    return {normal,manual,auto,raster,normalParticles,slowParticles,manualPreference:stage4e1VisualToggle.checked};
   }
   finally{for(const [method,f] of Object.entries(originals))context[method]=f;}
  });
  const {normal,manual,auto,raster,normalParticles,slowParticles,manualPreference}=result;
  for(const variant of [manual,auto,raster]){
   for(const k of ['slash','spear','slam','death','guardContact','breakContact','shot']){
    assert.ok(variant[k].beginPath<normal[k].beginPath,JSON.stringify(result));
    assert.ok((variant[k].stroke||variant[k].fill)>0,JSON.stringify(result));
    assert.deepEqual([variant[k].age,variant[k].life,variant[k].damage],[normal[k].age,normal[k].life,normal[k].damage]);
   }
   for(const k of ['warning','hatch'])assert.deepEqual(variant[k],normal[k]);
  }
  assert.equal(normalParticles,8);assert.equal(slowParticles,1);assert.equal(manualPreference,false);
  assert.deepEqual(errors,[]);
  console.log('Canvas draw counts normal/manual/slow-FX/auto-raster:',Object.fromEntries(Object.keys(normal).map(k=>[k,[normal[k].beginPath,manual[k].beginPath,auto[k].beginPath,raster[k].beginPath]])),{normalParticles,slowParticles});
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
