// Compare the batched painter to the legacy live-glyph rendering on real Canvas.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:390,height:520},deviceScaleFactor:3,hasTouch:true,isMobile:true});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{window.requestIdleCallback=undefined;const original=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:original(fn);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  // Control the browser idle queue without touching render/update. The
  // regular menu schedules warm-up but must yield immediately on start.
  const menu=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,isMobile:true});
  await menu.addInitScript(()=>{
    window.atlasIdle=[];
    window.requestIdleCallback=callback=>{if(callback.name==='warmParticleStep')window.atlasIdle.push(callback);return window.atlasIdle.length;};
    const raf=window.requestAnimationFrame;
    window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
  });
  await menu.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  const warmed=await menu.evaluate(()=>{
    const doIdle=budget=>window.atlasIdle.shift()?.({timeRemaining:()=>budget});
    const initial=stage4cParticleStamps.size,scheduled=window.atlasIdle.length;
    doIdle(1);const tightBudget=stage4cParticleStamps.size;
    const snapshots=[];
    for(let i=0;i<4;i++){doIdle(25);snapshots.push(stage4cParticleStamps.size);}
    return {initial,scheduled,tightBudget,snapshots,keys:[...stage4cParticleStamps.keys()]};
  });
  assert.equal(warmed.initial,0);assert.equal(warmed.scheduled,1);assert.equal(warmed.tightBudget,0);
  assert.deepEqual(warmed.snapshots,[1,2,3,4]);
  assert.deepEqual(warmed.keys,['#e86464|!','#e86464|✦','#e86464|💨','#e86464|❄']);
  await menu.reload();
  await menu.locator('#startButton').click();
  assert.equal(await menu.evaluate(()=>{
    const before=stage4cParticleStamps.size;
    const pending=window.atlasIdle.shift();
    if(pending)pending({timeRemaining:()=>30});
    return stage4cParticleStamps.size-before;
  }),0,'never prewarm after the player enters the run');
  await menu.close();
  const evidence=await page.evaluate(()=>{
    context.setTransform(deviceScale,0,0,deviceScale,0,0);
    context.clearRect(0,0,width,height);
    context.fillStyle='#75432e';
    context.textBaseline='alphabetic';
    camera.x=180;camera.y=180;camera.zoom=1;
    const symbols=['✦','💥','💨','❄','鼎','⚙️','!','◷'];
    particles=symbols.map((symbol,i)=>({symbol,x:35+42*i,y:85,life:i%2?.29:.61,size:13.35+1.1*i}));
    const original=JSON.stringify(particles);
    function glyphStats(){
      const {data,width:w,height:h}=context.getImageData(0,0,canvas.width,Math.ceil(96*deviceScale));
      return particles.map(p=>{
        let opacity=0,weightedX=0,weightedY=0;
        for(let y=0;y<h;y++)for(let x=Math.floor((p.x-18)*deviceScale);x<(p.x+18)*deviceScale;x++){
          const alpha=data[(y*w+x)*4+3];opacity+=alpha;weightedX+=x*alpha;weightedY+=y*alpha;
        }
        return {opacity,x:weightedX/opacity/deviceScale,y:weightedY/opacity/deviceScale};
      });
    }
    for(const p of particles){
      context.save();context.globalAlpha=clamp(p.life/.55,0,1);context.font=p.size+'px sans-serif';
      context.textAlign='center';context.fillText(p.symbol,p.x,p.y);context.restore();
    }
    const originalStats=glyphStats();
    context.clearRect(0,0,width,height);
    stage4cDrawParticles();
    const rebuilt=glyphStats();
    const countFirst=stage4cParticleStamps.size;
    context.clearRect(0,0,width,height);
    particles[0].size=21.14;stage4cDrawParticles();particles[0].size=13.35;
    const countSecond=stage4cParticleStamps.size;
    const wide=stage4cParticleStamp('wide text that should not rasterize','black');
    for(let i=0;i<120;i++)stage4cParticleStamp('✦','rgb('+(80+i)+',40,30)');
    return {originalStats,rebuilt,countFirst,countSecond,size:stage4cParticleStamps.size,
      atlas:[stage4cParticleSheet.width,stage4cParticleSheet.height],
      outside:stage4cParticleStamp('⁂','black'),wide,unchanged:JSON.stringify(particles)===original,
      contextPreserved:context.globalAlpha===1&&context.fillStyle==='#75432e'};
  });
  assert.equal(evidence.originalStats.length,8);
  evidence.originalStats.forEach((o,i)=>{
    const n=evidence.rebuilt[i];assert(o.opacity>300&&n.opacity>300,{i,o,n});
    assert(Math.abs(o.x-n.x)<1.8&&Math.abs(o.y-n.y)<1.8,{i,o,n});
    assert(n.opacity/o.opacity>.55&&n.opacity/o.opacity<1.6,{i,o,n});
  });
  assert.equal(evidence.countFirst,8);
  assert.equal(evidence.countSecond,8);
  assert.equal(evidence.size,64);
  assert.deepEqual(evidence.atlas,[512,512]);assert.equal(evidence.outside,null);assert.equal(evidence.wide,null);
  assert(evidence.unchanged&&evidence.contextPreserved);
  assert.deepEqual(errors,[]);
  console.log('Particle atlas: 8 visible symbols with similar placement, no new raster for fractional size, bounded cache, original simulation and drawing state unchanged.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
