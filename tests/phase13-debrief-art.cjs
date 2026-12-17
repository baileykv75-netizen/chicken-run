'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
   const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:width<900});
   const errors=[],remote=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
     window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   await page.locator('#phase6Seed').fill('GOLDEN-MEADOW-LONG-RESULT-SEED');
   await page.locator('#startButton').click();
   const summarize=()=>page.evaluate(()=>{
     const box=document.querySelector('#resultPanel');
     const crest=document.querySelector('#resultEmoji');
     const rect=box.getBoundingClientRect();
     return {outcome:box.dataset.outcome,marks:box.querySelectorAll('#resultFlock span').length,
       saved:box.querySelectorAll('#resultFlock .is-home').length,
       art:getComputedStyle(crest,'::before').backgroundImage.startsWith('url("data:image/svg+xml;'),
       extra:getComputedStyle(crest,'::after').backgroundImage.startsWith('url("data:image/svg+xml;'),
       icon:crest.textContent,text:ui.resultText.textContent,
       x:Math.round(rect.left),right:Math.round(rect.right),
       inside:rect.top>=0&&rect.bottom<=innerHeight+1,
       horizontalOverflow:box.scrollWidth>box.clientWidth+1};
   });
   const verify=(result,outcome,count)=>{
     assert.equal(result.outcome,outcome);assert.equal(result.marks,10);assert.equal(result.saved,count);
     assert.equal(result.art,true);assert.equal(result.extra,true);assert.equal(result.icon,'');
     assert.match(result.text,new RegExp('归巢 '+count+'/10'));
     assert.ok(result.x>=0&&result.right<=width&&result.inside&&!result.horizontalOverflow,JSON.stringify(result));
   };
   await page.evaluate(()=>{
     phase5RunStats.routes={short:3,cover:4,risk:2};phase5RunStats.revives=3;
     phase5RunStats.brokenPacks=4;phase5RunStats.gearLost=2;foxesDefeated=202;
     Object.assign(phase5RoleStats,{guards:4,interrupts:2,kills:10,damage:280});
     const add=n=>{for(let i=0;i<n;i++)chicks.push({atCoop:true,lost:false});};add(9);
     elapsed=238;phase5Victory();
   });
   const win=await summarize();verify(win,'home',10);assert.match(win.text,/小队贡献|险滩节奏/);
   if(process.env.DEBRIEF_VISUAL&&width===390)await page.screenshot({path:process.env.DEBRIEF_VISUAL+'win-390.png'});
   await page.locator('#phase6Replay').click();await page.locator('#startButton').click();
   await page.evaluate(()=>{
     for(let i=0;i<2;i++)chicks.push({atCoop:true,lost:false});
     phase8RecordHit(16,'冲锋',{phase6Route:'risk'});
     finishGame();
   });
   const loss=await summarize();verify(loss,'field',3);assert.match(loss.text,/最后一击是冲锋/);
   if(process.env.DEBRIEF_VISUAL&&width===390)await page.screenshot({path:process.env.DEBRIEF_VISUAL+'loss-390.png'});
   await page.locator('#restartButton').click();assert.equal(await page.locator('#startPanel').isVisible(),true);
   assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
   console.log(width+'×'+height+': portrait/landscape art, 10/10 and 3/10, recap hints, replay and restart OK');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
