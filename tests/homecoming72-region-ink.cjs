// The five surface tiles stay purely cosmetic, deterministic and bounded.
'use strict';
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const inspect=async(file,w,candidate)=>{
      const page=await browser.newPage({viewport:{width:w,height:760},
        deviceScaleFactor:w<600?2:1,hasTouch:w<600,isMobile:w<600,offline:true});
      const errors=[],remote=[];
      page.on('pageerror',e=>errors.push(String(e)));
      page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
      await page.addInitScript(()=>{
        const raf=window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
      });
      await page.goto(pathToFileURL(resolve(file)).href);
      const report=await page.evaluate(async({candidate,w})=>{
        await Promise.all([...Object.values(stage4d2Sprites),...Object.values(stage4eSceneImages)].map(a=>a.decode()));
        phase6Input.value='FARM-PR-02';soundEnabled=false;
        document.querySelector('#startButton').click();
        const signature=()=>JSON.stringify([phase8Landmarks(),phase8Trails(),phase4j.solids,
          phase4j.mud,phase4j.bushes,phase5.eggs.map(({route,x,y})=>({route,x,y}))]);
        const geometry=signature();
        if(!candidate)return {geometry};
        const canvasFor=w=>w.getContext('2d').getImageData(0,0,w.width,w.height).data;
        const nativeRandom=Math.random;
        let stamp,mud;
        Math.random=()=>{throw new Error('surface ink consumed simulation RNG');};
        try {
          stamp=phase8Landmarks().map(site=>phase8BiomeStamp(site.kind));
          mud=phase4jMudSurface();
        }finally{Math.random=nativeRandom;}
        const ink=stamp.map(image=>image.toDataURL());
        const alpha=(tile,x,y)=>canvasFor(tile)[(x+tile.width*y)*4+3];
        const stats=stamp.map(t=>{
          const data=canvasFor(t);
          let painted=0,sumA=0;
          for(let i=3;i<data.length;i+=4){painted+=data[i]>35;sumA+=data[i];}
          return [painted,Math.round(sumA/(t.width*t.height))];
        });
        let loopCalls=0,matchedMud=true,sameGeometry=true,rawStateKept=true;
        for(const local of phase8Landmarks()){
          // Render visible tiles through the production background. Because
          // this is the light-mode path too, the slowdown cue cannot vanish.
          camera.x=local.x;camera.y=local.y;camera.zoom=1;
          stage4e1LightRendering=w<600;
          const nativeDraw=context.drawImage,nativeEllipse=context.ellipse,patches=[];
          let before=context.getTransform().toFloat64Array().join();
          context.drawImage=function(image,...rest){
            if(stamp.includes(image))loopCalls++;
            if(image===mud)patches.push(rest);
            return nativeDraw.call(this,image,...rest);
          };
          try{phase4jDrawTerrain();}finally{context.drawImage=nativeDraw;}
          rawStateKept&&=before===context.getTransform().toFloat64Array().join()&&nativeEllipse===context.ellipse;
          const expected=phase4j.mud.filter(m=>phase4jVisible(m,130));
          matchedMud&&=patches.length===expected.length&&expected.every((m,i)=>{
            const [x,y,dx,dy]=patches[i];
            return x===m.x-m.rx&&y===m.y-m.ry&&dx===2*m.rx&&dy===2*m.ry&&
              phase4jMudAt(m.x+.99*m.rx,m.y);
          });
          sameGeometry&&=geometry===signature();
        }
        return {geometry,distinct:new Set(ink).size,stats,opaqueSouth:alpha(mud,64,65),
          corners:[[0,0],[127,0],[0,71],[127,71]].map(([x,y])=>alpha(mud,x,y)),
          cached:phase4jMudSurface()===mud&&phase8Landmarks().every((s,i)=>phase8BiomeStamp(s.kind)===stamp[i]),
          bytes:[...stamp,mud].reduce((n,c)=>n+c.width*c.height*4,0),
          loopCalls,matchedMud,sameGeometry,rawStateKept};
      },{candidate,w});
      if(process.env.SCREEN_DIR){
        for(const kind of ['stone','hedge','mud','logs']){
          await page.evaluate(kind=>{
            const site=phase8Landmarks().find(s=>s.kind===kind);
            camera.x=player.x=site.x;camera.y=player.y=site.y;
            draw();
          },kind);
          await page.screenshot({path:resolve(process.env.SCREEN_DIR,(candidate?'after':'before')+'-'+w+'-'+kind+'.png')});
        }
      }
      assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
      await page.close();
      report.geometry=createHash('sha256').update(report.geometry).digest('hex');
      return report;
    };
    const [file='index.html',baseline]=process.argv.slice(2);
    for(const w of [390,1366]){
      const report=await inspect(file,w,true);
      if(baseline)assert.equal(report.geometry,(await inspect(baseline,w,false)).geometry);
      assert.equal(report.distinct,4);
      assert(report.stats.every(([area,alpha])=>area>6000&&alpha>14&&alpha<95));
      assert(report.opaqueSouth>125&&report.corners.every(a=>a===0));
      assert(report.cached&&report.matchedMud&&report.sameGeometry&&report.rawStateKept);
      assert(report.bytes<900*1024&&report.loopCalls>=4&&report.loopCalls<=16);
      console.log(w+'px',report);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
