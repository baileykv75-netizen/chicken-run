// CHROMIUM_PATH=... node tests/phase8-render.cjs [index.html or offline HTML]
// Exercise the real draw chain, including idle transitions and fractional
// camera movement across the cached ground's horizontal and vertical seams.
'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const page=await browser.newPage({viewport:{width:900,height:630},offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.addInitScript(()=>{
      window.idleArtProbe=[];
      // Only run the sprite warmer here; particle and journal idle jobs have separate tests.
      window.requestIdleCallback=fn=>{if(fn.name==='warmRanchArt')window.idleArtProbe.push(fn)};
      const frame=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:frame(fn);
    });
    await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    const report=await page.evaluate(async()=>{
      soundEnabled=false;
      await Promise.all([...Object.values(stage4d2Sprites),...Object.values(stage4eSceneImages)].map(im=>im.decode()));
      const cacheCount=()=>[...Object.values(stage4d2Sprites),...Object.values(stage4eSceneImages)]
        .filter(image=>stage4d2RasterCache.has(image)).length;
      const runIdle=budget=>window.idleArtProbe.shift()?.({timeRemaining:()=>budget});
      const idleBefore=cacheCount();
      runIdle(2);
      const atSmallBudget=cacheCount()-idleBefore;
      runIdle(20);runIdle(20);
      const warmedTwo=cacheCount()-idleBefore;
      const coldFoxes=!stage4d2RasterCache.has(stage4d2Sprites.foxNormal)&&!stage4d2RasterCache.has(stage4d2Sprites.foxSwift);
      runIdle(20);runIdle(20);runIdle(20);
      const warmedFoxes=stage4d2RasterCache.has(stage4d2Sprites.foxNormal)&&stage4d2RasterCache.has(stage4d2Sprites.foxSwift);
      let calls=0;
      const paint=draw;
      draw=()=>{calls++;paint()};
      const frameStart=performance.now();
      for(let i=0;i<60;i++)gameLoop(frameStart+16*i);
      const menu=calls;
      phase6Input.value='FARM-BENCH-31';
      document.querySelector('#startButton').click();
      const beforePlayingIdle=cacheCount();
      runIdle(20);
      const neverWarmsDuringPlay=cacheCount()===beforePlayingIdle && window.idleArtProbe.length===0;
      calls=0;
      for(let i=0;i<5;i++)gameLoop(frameStart+1000+i*16);
      const active=calls;
      const sameRaster=stage4d2Raster(stage4d2Sprites.guardian)===stage4d2Raster(stage4d2Sprites.guardian);
      pauseGame();
      calls=0;
      const atPause=elapsed;
      for(let i=0;i<60;i++)gameLoop(frameStart+1100+16*i);
      const paused=calls, frozen=atPause===elapsed;
      calls=0;
      window.dispatchEvent(new Event('resize'));
      gameLoop(frameStart+2060);
      const resized=calls;
      resumeGame();
      calls=0;
      gameLoop(frameStart+2076);
      const resumed=calls;
      phase4lEffects=[];
      const px=player.x,py=player.y;
      phase4lEmit('warning',px,py);phase4lEmit('hatch',px,py);
      const first=phase4lEmit('hit',px+30,py);
      const merge=first&&!phase4lEmit('hit',px+32,py)&&phase4lEffects.length===3;
      const cap=phase4lQualityCap();
      for(let i=0;i<cap+20;i++){
        phase4lEmit('hit',px+(i%9)*22,py+60+Math.floor(i/9)*20);
      }
      const priorities=phase4lEffects[0]?.kind==='warning'&&phase4lEffects[1]?.kind==='hatch'&&phase4lEffects.length===cap;
      // Omitting identity operations must not change how fractional world
      // camera positions sample the SVG raster, or affect the caller state.
      const actors=[stage4d2Sprites.chick,stage4d2Sprites.foxNormal,stage4eSceneImages.fence];
      const priorTiles=actors.map(image=>stage4d2RasterCache.get(image));
      // Raw file:// images can taint readback. Give the same actual draw
      // helpers origin-clean, subpixel-detail tiles for this local test only.
      const sprites=actors.map((image,i)=>{
        const tile=document.createElement('canvas');tile.width=67;tile.height=43;
        const ink=tile.getContext('2d');
        ink.fillStyle=['#e98b36','#a7422b','#7a8364'][i];
        ink.beginPath();ink.ellipse(29.37,20.62,24.13,16.7,.23,0,Math.PI*2);ink.fill();
        ink.strokeStyle='#502a239b';ink.lineWidth=2.7;
        ink.beginPath();ink.moveTo(15.121,25.68);ink.lineTo(56.731,13.41);ink.stroke();
        stage4d2RasterCache.set(image,tile);
        return tile;
      });
      canvas.width=160;canvas.height=115;
      const saveTransform=()=>context.getTransform().toFloat64Array().join(',');
      const legacy=(image,x,y,w,h,rotation,flip,alpha,scene=false)=>{
        context.save();context.translate(x,y);context.rotate(rotation);
        if(!scene)context.scale(flip?-1:1,1);
        context.globalAlpha*=alpha;
        context.drawImage(image,-w/2,-h/2,w,h);context.restore();
      };
      const renderSprites=newPath=>{
        if(newPath){
          stage4d2DrawImage('chick',49.37,34.629,29.3,23.4);
          stage4d2DrawImage('foxNormal',80.575,55.23,34.67,33.1,.27,true,.81);
          stage4eDrawSceneImage('fence',103.24,42.137,36,21);
        }else{
          legacy(sprites[0],49.37,34.629,29.3,23.4,0,false,1);
          legacy(sprites[1],80.575,55.23,34.67,33.1,.27,true,.81);
          legacy(sprites[2],103.24,42.137,36,21,0,false,1,true);
        }
      };
      const nativeRotate=context.rotate,nativeScale=context.scale;
      let rotations=0,scales=0,spriteFidelity=true;
      for(const scale of [.63,1.12,1.5,1.82]){
        const reset=()=>{
          context.resetTransform();context.clearRect(0,0,160,115);
          context.setTransform(scale,0,0,scale,-30.074,-12.529);
          context.globalAlpha=.83;
        };
        reset();renderSprites(false);
        const a=context.getImageData(0,0,160,115).data;
        reset();const before=saveTransform(),beforeAlpha=context.globalAlpha;
        context.rotate=function(...args){rotations++;return nativeRotate.apply(this,args);};
        context.scale=function(...args){scales++;return nativeScale.apply(this,args);};
        try {renderSprites(true);} finally {context.rotate=nativeRotate;context.scale=nativeScale;}
        const b=context.getImageData(0,0,160,115).data;
        spriteFidelity&&=a.every((ch,i)=>ch===b[i])&&before===saveTransform()&&beforeAlpha===context.globalAlpha;
      }
      actors.forEach((image,i)=>{
        if(priorTiles[i])stage4d2RasterCache.set(image,priorTiles[i]);
        else stage4d2RasterCache.delete(image);
      });
      // Discard the old surface: only the opaque cached floor is tested here.
      canvas.width=321;canvas.height=157;
      let holes=0, maxDrift=0, maxPixels=0, rebuilt=true;
      for(const [density,zoom] of [[1,1],[1.25,1],[1.5,.7],[1.5,.82],[2,1]]){
        deviceScale=density;camera.zoom=zoom;
        const scale=density*zoom;
        for(const delta of [0,.07,.31,.5,.87]){
          context.setTransform(1,0,0,1,0,0);
          context.clearRect(0,0,321,157);
          context.setTransform(scale,0,0,scale,160-960*scale+delta,78-1920*scale-delta);
          stage4ePaintGround(.4,550,1640,1370,2200);
          const samples=context.getImageData(0,0,321,157).data;
          const cached=stage4eGround;
          stage4ePaintGround(.4,550,1640,1370,2200);
          rebuilt&&=cached===stage4eGround;
          const pixels=cached.strips.reduce((count,t)=>count+t.image.width*t.image.height,0);
          maxPixels=Math.max(maxPixels,pixels);
          context.fillStyle=stage4eBackgroundGradient(.4);
          context.fillRect(550,1640,820,560);
          context.fillStyle=stage4eGrassPattern;
          context.fillRect(550,1640,820,560);
          const reference=context.getImageData(0,0,321,157).data;
          let diff=0;
          for(let i=0;i<samples.length;i+=4){
            if(samples[i+3]!==255)holes++;
            for(let j=i;j<i+3;j++)diff+=Math.abs(samples[j]-reference[j]);
          }
          maxDrift=Math.max(maxDrift,diff/(321*157*3));
        }
      }
      const old=stage4eGround;
      stage4ePaintGround(.8,550,1640,1370,2200);
      const paletteChanged=old!==stage4eGround;

      // A mobile raster with fractional camera shift still draws every
      // on-screen tile and flower edge; the old lookahead-only paint is skipped.
      width=320;height=181;deviceScale=1;camera.zoom=1;camera.x=2100.35;camera.y=1160.4;
      cameraShake=16;stage4cLowFxMode=false;foxes=[];
      canvas.width=width;canvas.height=height;
      const flowerX=[camera.x,camera.x-164,camera.x-230];
      decorations=flowerX.map(x=>({x,y:camera.y,size:5,variant:.7}));
      context.setTransform(1,0,0,1,width/2+16-camera.x,height/2-16-camera.y);
      const nativeImage=context.drawImage,nativeArc=context.arc;
      let groundTiles=0;const paintedFlowers=[];
      context.drawImage=function(image,...args){
        if(stage4eGround?.strips.some(tile=>tile.image===image))groundTiles++;
        return nativeImage.call(this,image,...args);
      };
      context.arc=function(x,y,...args){
        if(y===camera.y&&flowerX.includes(x))paintedFlowers.push(flowerX.indexOf(x));
        return nativeArc.call(this,x,y,...args);
      };
      try{phase4jBackgroundBase();}
      finally{context.drawImage=nativeImage;context.arc=nativeArc;}
      return {groundTiles,paintedFlowers,atSmallBudget,warmedTwo,coldFoxes,warmedFoxes,neverWarmsDuringPlay,menu,active,paused,resized,resumed,frozen,sameRaster,paletteChanged,
        cacheReused:rebuilt,holes,maxDrift,maxPixels,merge,priorities,spriteFidelity,rotations,scales};
    });
    assert.deepEqual(errors,[]);
    assert.equal(report.atSmallBudget,0);
    assert.equal(report.warmedTwo,2);
    assert.ok(report.coldFoxes&&report.warmedFoxes);
    assert(report.neverWarmsDuringPlay);
    assert.equal(report.menu,4);
    assert.equal(report.active,5);
    assert.equal(report.paused,4);
    assert.equal(report.resized,1);
    assert.equal(report.resumed,1);
    assert(report.frozen&&report.sameRaster&&report.paletteChanged&&report.cacheReused);
    assert(report.spriteFidelity,'fractional actor/scenery raster and Canvas state must stay identical');
    assert.equal(report.rotations,4,'only the rotated actor may change the rotation');
    assert.equal(report.scales,4,'only the mirrored actor may change the scale');
    assert(report.merge&&report.priorities,'clumped sparks coalesce and never cost the danger or hatch cue');
    assert.equal(report.holes,0,'no seam cracks allowed at fractional camera offsets');
    assert(report.maxDrift<1,'ground should differ from the direct painter by <1 RGB level on average');
    assert(report.maxPixels<1300000,'bounded to one 96-unit strip at 2x');
    assert.equal(report.groundTiles,4,'do not issue ground draws for wholly offscreen tiles');
    assert.deepEqual(report.paintedFlowers,[0,1],'keep a flower that can enter the canvas during camera shake');
    console.log(JSON.stringify(report));
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
