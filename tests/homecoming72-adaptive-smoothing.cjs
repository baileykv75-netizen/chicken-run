'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,touch,dpr] of [[1366,768,false,1],[1366,768,false,2],[568,320,true,2]]){
   const p=await b.newPage({offline:true,viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:dpr});
   const errs=[],req=[];p.on('pageerror',e=>errs.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url()))req.push(r.url())});
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f)});
   await p.goto(pathToFileURL(resolve(process.argv[2])).href);
   await p.locator('#startButton')[touch?'tap':'click']();
   const r=await p.evaluate(()=>{
    update(1/60);
    const sim=()=>JSON.stringify({world,camera,elapsed,player:[player.x,player.y,player.health],
      chicks:chicks.map(c=>[c.id,c.health]),eggs:phase5.eggs.map(e=>[e.id,e.x,e.y]),foxes:foxes.length,pref:localStorage.getItem(stage4e1VisualKey)});
    const facts=()=>({quality:context.imageSmoothingQuality,low:stage72SmoothingLow,width:canvas.width,scale:deviceScale});
    const before=sim(),initial=facts();
    const feed=(n,ms,active=true)=>{for(let i=0;i<n;i++)stage4e1ObserveFrame(ms,active);};
    // 30 Hz-like display misses change filtering but not the existing DPR rule.
    feed(1,300);feed(34,16);const isolated=facts();
    feed(16,33);const first=facts();
    feed(16,33);const second=facts();
    feed(300,16,false);const paused=facts();
    feed(16,33);feed(60,16);const shortSmooth=facts();
    feed(200,16);const recovered=facts();
    const fixed=sim()===before;
    return {initial,isolated,first,second,paused,shortSmooth,recovered,fixed};
   });
   const q=touch?'medium':'high';
   assert.equal(r.initial.quality,q);assert.equal(r.isolated.quality,q);assert.equal(r.first.quality,q);
   assert.equal(r.second.quality,'medium');assert.equal(r.second.low,!touch);
   assert.equal(r.paused.quality,'medium');assert.equal(r.shortSmooth.quality,'medium');
   assert.equal(r.recovered.quality,q);assert.equal(r.recovered.low,false);
   assert(r.fixed);assert.equal(r.initial.width,r.second.width);assert.equal(r.initial.scale,r.second.scale);
   assert.deepEqual(errs,[]);assert.deepEqual(req,[]);
   console.log(JSON.stringify({width,height,touch,dpr,...r}));await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
