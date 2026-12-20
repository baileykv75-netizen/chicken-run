// Cross-engine portable-file smoke. Optional BROWSERS=chromium,firefox,webkit.
'use strict';
const assert=require('node:assert/strict');
const pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const source=pathToFileURL(resolve(process.argv[2]||'index.html')).href;
 for(const name of (process.env.BROWSERS||'chromium').split(',')){
  const engine=pw[name];
  const opts={headless:true,timeout:12000,executablePath:name==='chromium'?process.env.CHROMIUM_PATH||undefined:undefined};
  const browser=await engine.launch(opts);
  try{
   const page=await browser.newPage({viewport:{width:1024,height:720},offline:true,deviceScaleFactor:1});
   const errors=[],network=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('request',req=>{if(/^https?:/.test(req.url()))network.push(req.url());});
   await page.goto(source);
   const version=await page.locator('meta[name="game-release"]').getAttribute('content');
   await page.locator('#codexButton').click();
   await page.keyboard.press('Tab');
   assert.equal(await page.evaluate(()=>document.activeElement.matches('#farmGuide summary')),true);
   await page.keyboard.press('Enter');
   assert.equal(await page.locator('#farmGuide').evaluate(e=>e.open),true);
   await page.keyboard.press('Escape');
   assert.equal(await page.evaluate(()=>state),'menu');
   await page.locator('#phase6Seed').fill('FARM-PORTABLE');
   await page.locator('#startButton').click();
   await page.waitForFunction(()=>elapsed>.15);
   assert.equal(await page.evaluate(()=>phase5.eggs.length),3);
   await page.keyboard.press('3');
   assert.equal(await page.evaluate(()=>phase7SelectedEgg().route),'risk');
   await page.locator('#phase5ShopButton').click();
   await page.locator('[data-action="starter:frost"]').click();
   await page.locator('[data-action="tab:buy"]').press('Space');
   await page.locator('[data-action="preview:rotary"]').press('Space');
   assert.equal(await page.locator('.p5-tier-effect').count(),3);
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('.p5-detail').count(),0);
   await page.keyboard.press('Escape');
   assert.equal(await page.evaluate(()=>state),'playing');
   await page.locator('#pauseButton').click();
   await page.locator('#lightEffects').check();
   const frozenClock=await page.evaluate(()=>elapsed);
   await page.waitForTimeout(100);
   assert.equal(await page.evaluate(()=>elapsed),frozenClock);
   await page.locator('#lightEffects').press('Escape');
   assert.equal(await page.evaluate(()=>state),'playing');
   for(let i=0;i<5;i++)await page.keyboard.down('Escape');
   assert.equal(await page.evaluate(()=>state),'paused');
   await page.keyboard.up('Escape');
   await page.keyboard.press('Escape');
   assert.equal(await page.evaluate(()=>state),'playing');
   assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
   console.log(name+' '+browser.version()+' · '+version+' portable menu, map, keyboard shop, pause and 0 HTTP requests');
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
