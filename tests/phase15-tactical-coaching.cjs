'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [width,height] of [[320,568],[844,390],[1366,768]]){
   const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:width<900});
   const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn)});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   await page.locator('#startButton').click();
   await page.evaluate(()=>{
    phase5.gold=150;
    const chick=chicks[0];
    Object.assign(player,phase5Coop());
    phase5Arsenal.selectedId=chick.id;phase5ShopButton.click();
   });
   await page.evaluate(()=>{const item=phase5AddItem('bramble-line');phase5EquipItem(chicks[0],item.uid);phase5ShopRender()});
   const guidance=page.locator('.p5-advice');
   assert.match(await guidance.innerText(),/铁壁装甲.*追上去救/);
   await page.evaluate(()=>{const armor=phase5AddItem('armor');phase5EquipItem(chicks[0],armor.uid);phase5ShopRender()});
   assert.match(await guidance.innerText(),/装甲保住护卫.*藤索.*追上去救/);
   assert.doesNotMatch(await guidance.innerText(),/藤索能自动救|强化藤索/);
   assert.equal(await guidance.evaluate(n=>n.scrollWidth>n.clientWidth+1),false);
   await page.evaluate(()=>{
     phase5ShopClose();
     const victim={atCoop:true,lost:false};chicks.push(victim,{atCoop:true,lost:false});
     const risk=phase5.eggs.find(egg=>egg.route==='risk');
     if(!risk)throw Error('no ford egg');
     // Actual stock-revolver loss: an ordinary fox landed the final hit
     // while the player still had the ford egg; the fox had no route tag.
     phase5.carried=risk;phase8RecordHit(26,'近身',{});finishGame(false);
   });
   const result=page.locator('#resultText');
   assert.match(await result.innerText(),/险滩被贴身打倒.*林隙.*护卫/);
   assert.equal(await page.locator('#resultPanel').evaluate(n=>n.scrollWidth>n.clientWidth+1),false);
   await page.locator('#restartButton').click();await page.locator('#startButton').click();
   await page.evaluate(()=>{
     chicks.push({atCoop:true,lost:false},{atCoop:true,lost:false});
     phase8RecordHit(26,'近身',{phase6Route:'risk'});phase5RoleStats.guards=1;
     finishGame(false);
   });
   assert.match(await result.innerText(),/险滩被贴身打倒.*林隙/);
   assert.doesNotMatch((await result.innerText()).split('\n').at(-1),/带上.*护卫/);
   await page.locator('#restartButton').click();await page.locator('#startButton').click();
   await page.evaluate(()=>{
     chicks.push({atCoop:true,lost:false},{atCoop:true,lost:false});
     phase8RecordHit(26,'近身',{phase6Route:'cover'});finishGame(false);
   });
   assert.match(await result.innerText(),/最后一击是近身/);
   assert.doesNotMatch(await result.innerText(),/险滩被贴身打倒/);
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   console.log(width+'×'+height+': actual loadout advice, risk contact adjustment only, no stale recommendation or overflow');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
