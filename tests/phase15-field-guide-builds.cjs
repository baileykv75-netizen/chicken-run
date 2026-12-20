'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [width,height,touch] of [[320,568,true],[844,390,true],[1366,768,false]]){
   const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:touch});
   const errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',x=>{if(/^https?:/.test(x.url()))network.push(x.url());});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   const activate=el=>touch?el.tap():el.click();
   await activate(page.locator('#startButton'));
   await activate(page.locator('#pauseButton'));
   await page.waitForFunction(()=>state==='paused');
   const snapshot=()=>page.evaluate(()=>[state,elapsed,player.health,phase5.gold,phase5.deliveries]);
   const frozen=await snapshot();
   await activate(page.locator('#pauseCodexButton'));
   const guide=page.locator('#farmGuide');
   if(!await guide.evaluate(x=>x.open)){
     if(touch)await activate(guide.locator('summary'));
     else{
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>document.activeElement.matches('#farmGuide summary')),true);
      await page.keyboard.press('Enter');
     }
   }
   const text=await guide.innerText();
   assert.match(text,/冷兵器专精.*✧.*反打/);
   assert.match(text,/普通转枪.*装填.*拉开/);
   assert.match(text,/牵索弩.*扑空.*回镰.*横移/);
   assert.match(text,/铁壁装甲.*拦逃藤索.*追上去救/);
   assert.match(text,/交蛋只停止这波增援.*不会消失/);
   assert.equal(await page.locator('#buildPanel').evaluate(n=>n.scrollWidth>n.clientWidth+1),false);
   const header=await page.locator('.build-panel-header h2').evaluate(title=>{
     const text=document.createRange();text.selectNodeContents(title);
     return {lines:text.getClientRects().length, closeWidth:Math.round(document.querySelector('#closeBuildButton').getBoundingClientRect().width)};
   });
   assert.equal(header.lines,1,'codex title must fit one line');
   assert.ok(header.closeWidth>=40);

   await activate(page.locator('#closeBuildButton'));
   assert.deepEqual(await snapshot(),frozen);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'pauseCodexButton');
   await activate(page.locator('#resumeButton'));
   await page.waitForFunction(()=>state==='playing');
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   console.log(width+'×'+height+' guide: tactics and squad roles readable, pause/codex round trip preserves time and state');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
