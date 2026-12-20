// Real touch drag and viewport rotation on the exact product file. No simulation state writes.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,offline:true});
  const cdp=await page.context().newCDPSession(page);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const call=window.matchMedia.bind(window);
   let count=0;
   window.matchMedia=query=>{if(query==='(pointer: coarse)')count++;return call(query);};
   Object.defineProperty(window,'testCoarseQueryCount',{value:()=>count});
  });
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:false});
  await page.waitForFunction(()=>!isTouchDevice());
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await page.waitForFunction(()=>isTouchDevice()&&isPortraitTouchLayout());
  await page.locator('#phase6Seed').fill('FARM-PR-02');
  await page.locator('#startButton').tap();
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const start=(x,y)=>touch('touchStart',{x,y,id:1});
  const move=(x,y)=>touch('touchMove',{x,y,id:1});
  const state=()=>page.evaluate(()=>{
   const box=ui.joystick.getBoundingClientRect();
   return {state,seed:phase6.seed,elapsed,js:[joystick.active,joystick.pointerId,joystick.x,joystick.y],
    bounds:[box.top,box.bottom,innerHeight],x:player.x,y:player.y,health:player.health,home:phase5SafeCount(),gold:phase5.gold,
    world:[world.width,world.height],pin:phase7SelectedEgg()?.route,coop:[phase5Coop().x,phase5Coop().y]};
  });
  await page.locator('#pauseButton').tap();
  await page.locator('#resumeButton').tap();
  await page.waitForFunction(()=>state==='playing');
  await start(180,630);
  await move(240,630);
  await page.waitForFunction(()=>joystick.x===1);
  const a=await state();
  await page.setViewportSize({width:390,height:798});
  await page.waitForFunction(()=>height===798);
  const b=await state();
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>height===390);
  const c=await state();
  await page.waitForTimeout(200);
  const d=await state();
  console.log('Natural rotate while touch held',JSON.stringify({a,b,c,d}));
  assert.deepEqual(a.js,b.js,'small same-orientation resize should not consume the touch');
  assert.deepEqual(d.js,[false,null,0,0],'orientation change left the old thumb active');
  assert.equal(d.x,c.x,'unintended position drift after rotating');
  assert.equal(d.y,c.y);
  assert.equal(d.state,'playing');
  for(const k of ['seed','health','home','gold','world','pin','coop'])assert.deepEqual(d[k],a[k],k);
  // Old finger cancellation must not contaminate the next gesture.
  await touch('touchEnd');
  await start(460,220);
  await move(460,160);
  await page.waitForFunction(()=>joystick.y===-1);
  const e=await state();
  assert.equal(e.js[2],0);
  assert.ok(e.bounds[0]>=0&&e.bounds[1]<=390);
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>height===844);
  assert.deepEqual((await state()).js,[false,null,0,0],'reverse rotation neutralizes the stick');
  // A late up on the old touch should be harmless.
  await touch('touchEnd');
  await start(180,620);await move(120,620);
  await page.waitForFunction(()=>joystick.x===-1);
  await touch('touchCancel');
  assert.deepEqual((await state()).js,[false,null,0,0]);
  assert.equal(await page.evaluate(()=>window.testCoarseQueryCount()),1,'new query objects requested during real input and RAF');
  assert.deepEqual(errors,[]);
  console.log('Rotate held touch, landscape restart, portrait restart, cancel, world continuity passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
