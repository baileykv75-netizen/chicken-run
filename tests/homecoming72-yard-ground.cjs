'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const width of [390,1366]){
   const p=await b.newPage({offline:true,viewport:{width,height:760}});
   const errors=[],network=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2])).href);await p.locator('#startButton').click();
   await p.waitForFunction(()=>stage4eSceneReady('coopYard')&&stage4eSceneReady('coop'));
   const r=await p.evaluate(()=>{
    const home=phase5Coop();
    const yard=stage4d2Raster(stage4eSceneImages.coopYard),image=yard.getContext('2d').getImageData(0,0,yard.width,yard.height).data;
    const alpha=(x,y)=>image[(Math.floor(y*yard.height)*yard.width+Math.floor(x*yard.width))*4+3];
    const geometry=()=>JSON.stringify({home:phase5Coop(),p:[player.x,player.y],safe:phase5SafeCount(),grid:phase4j.solids.length});
    const base=stage4eDrawSceneImage,calls=[];
    stage4eDrawSceneImage=function(key,...args){calls.push(key);return base(key,...args);};
    const frame=(x,y,light)=>{
      stage4cLowFxMode=light;camera.x=x;camera.y=y;camera.zoom=1;calls.length=0;
      drawBackground();
      return [...calls];
    };
    const before=geometry();
    return {near:frame(home.x,home.y,false),light:frame(home.x,home.y,true),
      far:frame(world.width-440,world.height-440,false),painted:alpha(.48,.70)>100,clear:alpha(.03,.03)===0,
      shared:yard===stage4d2Raster(stage4eSceneImages.coopYard),same:before===geometry()};
   });
   for(const keys of [r.near,r.light]){
    assert.equal(keys.filter(x=>x==='coopYard').length,1);
    assert.equal(keys.indexOf('coopYard')+1,keys.indexOf('coop'));
   }
   assert(!r.far.includes('coopYard')&&r.painted&&r.clear&&r.shared&&r.same);
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   console.log(width+'px: painted yard below coop, one reused blit near, culled far, zero gameplay changes');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
