'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,touch,zoom] of [[1366,768,false,1.18],[1150,650,false,1.18],[1000,600,false,1],[390,844,true,.7],[568,320,true,.82]]){
   const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:touch});
   const errors=[],requests=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   await page.locator('#phase6Seed').fill('FARM-CAMERA-QA');await page.locator('#startButton').click();
   const facts=()=>page.evaluate(()=>({world:[world.width,world.height],view:camera.zoom,spawn:[camera.spawnX,camera.spawnY,camera.spawnZoom],player:[player.x,player.y],mode:state,logical:phase72LargeDesktop(),width:innerWidth,height:innerHeight}));
   const start=await facts();assert.equal(start.view,zoom);assert.deepEqual(start.world,[4200,3300]);assert.equal(start.spawn[2],touch?zoom:1);
   const expected=width>=1150&&!touch;
   // In both modes simulate the same path (including clamped edges) and seeded
   // actual spawn calls. Camera rotation, zoom and culling are not mechanics.
   const track=async()=>page.evaluate(()=>{
     const old=Math.random;Math.random=ChickRoutes.rng('spawn-camera-fix');
     try{
       const coords=[[750,725],[50,50],[46,200],[500,650],[1600,1000],[4050,3220],[4100,3250],[3800,3000],[720,420]];
       const results=[];coords.forEach(([x,y],i)=>{Object.assign(player,{x,y});updateCamera(.15,i===0);results.push({spawn:[camera.spawnX,camera.spawnY],spawnPoint:spawnPointNearCamera(),view:[camera.x,camera.y,camera.zoom]});});
       return results;
     }finally{Math.random=old;}
   });
   const near=await track();
   if(expected){
     await page.keyboard.press('Escape');assert.equal(await page.locator('#phase72WideViewRow').isVisible(),true);
     const paused=await facts();await page.locator('#phase72WideView').check();const wide=await facts();
     assert.equal(wide.view,1);assert.deepEqual(wide.spawn,paused.spawn);assert.deepEqual(wide.player,paused.player);assert.equal(wide.mode,'paused');
     if(process.env.CAMERA_SCREEN&&width===1366)await page.screenshot({path:process.env.CAMERA_SCREEN});
     await page.locator('#resumeButton').click();const wideTrack=await track();
     assert.deepEqual(wideTrack.map(({spawn,spawnPoint})=>({spawn,spawnPoint})),near.map(({spawn,spawnPoint})=>({spawn,spawnPoint})));
     await page.reload();await page.locator('#phase6Seed').fill('FARM-CAMERA-QA');await page.locator('#startButton').click();assert.equal((await facts()).view,1);
     await page.keyboard.press('Escape');assert(await page.locator('#phase72WideView').isChecked());await page.locator('#phase72WideView').uncheck();assert.equal((await facts()).view,1.18);
     // The camera preference applies again on resize, no extra row on narrow.
     await page.setViewportSize({width:1000,height:600});await page.waitForFunction(()=>camera.zoom===1);assert.equal(await page.locator('#phase72WideViewRow').isVisible(),false);
     await page.setViewportSize({width,height});await page.waitForFunction(()=>camera.zoom===1.18);assert.equal(await page.locator('#phase72WideViewRow').isVisible(),true);
   }else{
     await page.keyboard.press('Escape');assert.equal(await page.locator('#phase72WideViewRow').isVisible(),false);
   }
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   console.log(width,height,touch,JSON.stringify({start,near:near.map(({spawn,spawnPoint})=>({spawn,spawnPoint}))}));await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
