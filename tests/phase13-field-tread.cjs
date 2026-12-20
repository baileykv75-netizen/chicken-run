// Pixel and cache regression for the existing track's ground-only art.
'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    for(const w of [390,1366]){
      const page=await browser.newPage({viewport:{width:w,height:768},deviceScaleFactor:w<700?3:1,
        hasTouch:w<700,isMobile:w<700});
      const errors=[];page.on('pageerror',e=>errors.push(String(e)));
      await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
        window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
      await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
      const result=await page.evaluate(()=>{
        const start=seed=>{phase6Input.value=seed;soundEnabled=false;
          document.querySelector('#startButton').click();};
        const sign=()=>JSON.stringify([phase8Trails(),phase8Landmarks(),phase4j.solids,phase4j.bushes,phase4j.mud]);
        start('FARM-PR-02');
        const old=phase8TrailTiles,track=sign();
        const beforeRng=Math.random;
        Math.random=()=>{throw new Error('Trail artwork consumed game RNG');};
        const count=phase8TrailTiles.length;
        let crossing;
        try {
          crossing=phase8BakeTrailTiles([[{x:PHASE8_TRAIL_TILE-40,y:60},{x:PHASE8_TRAIL_TILE+44,y:60}]]);
        }finally{Math.random=beforeRng;}
        const alphaAt=(tile,x,y)=>tile.layer.getContext('2d').getImageData(x,y,1,1).data[3];
        const right=crossing.find(a=>a.x===PHASE8_TRAIL_TILE), left=crossing.find(a=>!a.x);
        const across=[alphaAt(left,left.layer.width-1,30),alphaAt(right,0,30)];
        const off=alphaAt(left,left.layer.width-1,15)+alphaAt(right,0,15);
        // Actual game painter: every cached bitmap is reused and only visible tiles blit.
        const draw=context.drawImage, unique=new Set(), origins=new Set();
        let calls=0;
        context.drawImage=function(img,...rest){calls++;unique.add(img);origins.add(rest[0]+':'+rest[1]);return draw.call(this,img,...rest);};
        try { phase8DrawTrailInk();phase8DrawTrailInk(); } finally { context.drawImage=draw;}
        const kept=old===phase8TrailTiles&&track===sign();
        const checksum=tiles=>tiles.map(({x,y,layer})=>x+':'+y+'='+layer.toDataURL()).join('/');
        const originalPaint=checksum(old);
        start('FARM-PR-02');
        const sameReplay=phase8TrailTiles===old&&sign()===track;
        start('GOLDEN-MEADOW');
        const recreated=phase8TrailTiles!==old&&sign()!==track&&checksum(phase8TrailTiles)!==originalPaint;
        start('FARM-PR-02');
        const exact=sign()===track&&checksum(phase8TrailTiles)===originalPaint;
        return {count,across,off,calls,unique:unique.size,origins:origins.size,kept,sameReplay,recreated,exact,
          maximum:Math.ceil(world.width/PHASE8_TRAIL_TILE)*Math.ceil(world.height/PHASE8_TRAIL_TILE),
          maxSide:Math.max(...phase8TrailTiles.map(t=>t.layer.width))};
      });
      assert(result.across.every(alpha=>alpha>60)&&Math.abs(result.across[0]-result.across[1])<65,result);
      assert.equal(result.off,0);
      assert(result.count>2&&result.count<result.maximum*.6,result);
      assert(result.unique>0&&result.unique<result.count&&result.calls===2*result.unique&&result.unique===result.origins,result);
      assert.equal(result.maxSide,192);
      assert(result.kept&&result.sameReplay&&result.recreated&&result.exact,result);
      assert.deepEqual(errors,[]);
      console.log(w+'px trail art: visible tiles only, unbroken section, unchanged terrain and original map track, deterministic per seed',result);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
