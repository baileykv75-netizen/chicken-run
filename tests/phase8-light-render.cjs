// The preference changes raster/ambient FX only; use actual menu controls.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,isMobile:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const url=process.env.GAME_URL||pathToFileURL(resolve('index.html')).href;
  await page.goto(url);
  await page.locator('#startButton').tap();
  await page.locator('#pauseButton').tap();
  await page.waitForFunction(()=>state==='paused'&&!document.getElementById('pausePanel').classList.contains('hidden'));
  const data=()=>page.evaluate(()=>({pixels:canvas.width,cssWidth:width,elapsed,seed:phase6.seed,
    chicks:chicks.map(c=>[c.id,c.atCoop,c.health]),eggs:phase5.eggs.map(e=>[e.id,e.x,e.y]),foes:foxes.length,
    physics:{x:player.x,y:player.y,health:player.health}}));
  const normal=await data();
  assert.equal(normal.pixels,Math.round(normal.cssWidth*1.5));
  const toggle=page.locator('#lightEffects');
  await toggle.check();
  assert.deepEqual(await data(),{...normal,pixels:normal.cssWidth});
  assert.equal(await toggle.isChecked(),true);
  const target=await page.locator('#resumeButton').boundingBox();
  assert.ok(target&&target.height>=24&&target.y>=0);
  await toggle.press('Escape');
  assert.equal(await page.evaluate(()=>state),'playing');
  await page.reload();
  assert.equal(await toggle.isChecked(),true);
  await page.locator('#startButton').tap();
  await page.locator('#pauseButton').tap();
  await toggle.uncheck();
  assert.equal((await data()).pixels,Math.round(normal.cssWidth*1.5));
  const adaptive=await page.evaluate(()=>{
    const menuPref=()=>localStorage.getItem(stage4e1VisualKey);
    const sim=()=>JSON.stringify({width,height,world, camera,elapsed,
      player:[player.x,player.y,player.health],chicks:chicks.map(c=>[c.id,c.health]),
      eggs:phase5.eggs.map(e=>[e.id,e.x,e.y]),foes:foxes.length});
    const before=sim(), pref=menuPref();
    const feed=(count,ms,active=true)=>{for(let i=0;i<count;i++)stage4e1ObserveFrame(ms,active)};
    feed(100,33);
    const steady=deviceScale;
    feed(18,55);
    const first=deviceScale;
    feed(100,55,false);
    const paused=deviceScale;
    feed(17,55);
    feed(1,2000);
    feed(18,55);
    const resumed=deviceScale;
    feed(18,55);
    const down=deviceScale;
    feed(295,16);
    const remains=deviceScale;
    feed(65,16);
    const recovers=deviceScale;
    feed(1,335);
    feed(70,16);
    const isolatedLong=deviceScale;
    stage4e1ResetFrameWindows();
    for(let i=0;i<8;i++)feed(1,i%2?335:195);
    const oneSevereWindow=deviceScale;
    for(let i=0;i<8;i++)feed(1,i%2?335:195);
    const severe=deviceScale;
    feed(355,16);
    const afterSevere=deviceScale;
    const fixed=before===sim()&&pref===menuPref();
    return {steady,first,paused,resumed,down,remains,recovers,isolatedLong,oneSevereWindow,severe,afterSevere,fixed};
  });
  assert.deepEqual(adaptive,{steady:1.5,first:1.5,paused:1.5,resumed:1.5,down:1,remains:1,recovers:1.5,isolatedLong:1.5,oneSevereWindow:1.5,severe:1,afterSevere:1.5,fixed:true});
  const fx=await page.evaluate(()=>{
    const original=Math.random;
    let gameplayRolls=0;
    Math.random=()=>{gameplayRolls++;return .5;};
    try{
      stage4e1LightRendering=false;particles.length=0;
      addParticles(player.x,player.y,'✦',10);const full=particles.length;
      stage4e1LightRendering=true;particles.length=0;
      addParticles(player.x,player.y,'✦',10);const light=particles.length;
      cameraShake=4;draw();draw();
      return {full,light,gameplayRolls};
    }finally{Math.random=original;}
  });
  assert.ok(fx.full>fx.light);
  assert.equal(fx.gameplayRolls,0);
  assert.deepEqual(errors,[]);
  console.log('Light settings: saved on reload, 585 → 390 px width, unchanged state while paused.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
