// Read actual local record keys and replay existing seed; no extra progress.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,weapon] of [[320,568,'sword'],[568,320,'sword'],[844,390,'spear'],[1366,768,'hammer']]){
   const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:width<900,isMobile:width<900});
   const faults=[],requests=[];
   page.on('pageerror',err=>faults.push(err.message));
   page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
   await page.locator('#phase6Seed').fill('FARM-PLANS');
   await page.locator('[data-weapon='+weapon+']').click();
   await page.locator('#startButton').click();
   await page.evaluate(({weapon})=>{
     phase6SaveBest(PHASE6_STYLE_RECORDS,'FARM-PLANS:'+weapon+':gun',194);
     phase6SaveBest(PHASE6_STYLE_RECORDS,'FARM-OTHER:'+weapon+':cold',1);
     phase6SaveBest(PHASE6_STYLE_RECORDS,'FARM-PLANS:'+({sword:'spear',spear:'hammer',hammer:'sword'}[weapon])+':cold',2);
     phase6SaveBest(PHASE6_STYLE_RECORDS,'FARM-OTHER:'+weapon+':cover-pistol',3);
     const backup=phase6ReadRecords(PHASE6_LEGACY_RECORDS);
     if(Object.keys(backup).length)throw Error('records should start empty');
     player.phase10ColdPledge=true;
     elapsed=221;phase5Victory();
   },{weapon});
   const compare=page.locator('#phase15BuildCompare'),summary=compare.locator('summary');
   assert.equal(await compare.isVisible(),true);
   assert.equal(await compare.getAttribute('open'),null);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'resultTitle');
   assert.equal(await summary.innerText(),weapon==='sword'?'同图换打法：试试护航手铳':'查看本图各流派纪录');
   for(const id of ['phase6Replay','restartButton','phase15BuildSummary']){
     await page.keyboard.press('Tab');
     assert.equal(await page.evaluate(()=>document.activeElement.id),id);
   }
   await page.keyboard.press('Enter');
   assert.notEqual(await compare.getAttribute('open'),null);
   const data=await compare.locator('dl div').evaluateAll(rows=>rows.map(r=>[r.querySelector('dt').textContent,r.querySelector('dd').textContent,r.getAttribute('aria-current')]));
   assert.deepEqual(data,[['冷兵器专精','03:41','true'],['转枪','03:14',null],...(weapon==='sword'?[['护航手铳','尚未通关',null]]:[])]);
   const end=await page.evaluate(()=>({overflow:document.querySelector('#phase15BuildCompare').scrollWidth>document.querySelector('#phase15BuildCompare').clientWidth+1,legacy:phase6ReadRecords(PHASE6_LEGACY_RECORDS)}));
   assert.deepEqual(end,{overflow:false,legacy:{['FARM-PLANS:'+weapon]:221}});
   await page.locator('#phase6Replay').click();
   assert.equal(await page.evaluate(()=>state),'menu');
   assert.equal(await page.locator('#phase6Seed').inputValue(),'FARM-PLANS');
   assert.equal(await compare.isVisible(),false);
   await page.locator('#startButton').click();
   await page.evaluate(()=>{player.health=0;finishGame();});
   assert.equal(await compare.isVisible(),false);
   assert.deepEqual(faults,[]);assert.deepEqual(requests,[]);
   console.log('Same-map builds',width,weapon,JSON.stringify(data));
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
