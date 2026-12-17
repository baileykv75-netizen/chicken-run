// The card attributes real gear damage (including a lost teammate), not gear in the bag.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
   const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:width<=844});
   const faults=[],requests=[];
   page.on('pageerror',error=>faults.push(error.message));
   page.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url());});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
     window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   await page.locator('#phase6Seed').fill('FARM-FLOCK');
   await page.locator('#startButton').click();
   const report=page.locator('#phase15FlockReceipt');
   assert.equal(await report.isVisible(),false);
   const expected=await page.evaluate(()=>{
     // Run normal damage and counter paths, using known actors/safe terrain
     // only; never write report counters or render HTML from the test.
     const point={x:phase5Coop().x+30,y:phase5Coop().y+30};
     const first=chicks[0],second={...first,id:99,equipment:[]},idle={...first,id:98,equipment:[]};
     for(const c of [first,second,idle])Object.assign(c,point,{atCoop:false,health:100,lost:false});
     chicks.push(second,idle);
     const hit=(chick,damage,xp)=>{
       if(!phase5SpawnThreat('normal',false,{x:point.x+40,y:point.y}))throw Error('spawn failed');
       const fox=foxes.at(-1);fox.health=fox.maxHealth=xp;
       return phase5Deal(chick,fox,damage,0);
     };
     const a=hit(first,35,22),b=hit(second,17,60);
     first.lost=true;
     elapsed=161;phase5Victory();
     return [a,b];
   });
   assert.deepEqual(expected,[22,17]);
   await report.waitFor({state:'visible'});
   assert.equal(await report.getAttribute('open'),null);
   assert.equal(await report.locator('summary').innerText(),'查看小鸡战报 · 2 只提供支援');
   for(const id of ['phase6Replay','restartButton','phase15BuildSummary','phase15FlockSummary']){
     await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),id);
   }
   await page.keyboard.press('Enter');
   assert.notEqual(await report.getAttribute('open'),null);
   const rows=await report.locator('dl > div').evaluateAll(q=>q.map(n=>[
     n.querySelector('dt').childNodes[0].textContent,n.querySelector('small')?.textContent||null,
     n.querySelector('dd').textContent]));
   assert.deepEqual(rows,[['1号小鸡','失散','击退 1 · 伤害 22'],['2号小鸡',null,'伤害 17']]);
   assert.equal(await report.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   if(process.env.QA_FLOCK_SCREEN_PREFIX)await page.screenshot({path:process.env.QA_FLOCK_SCREEN_PREFIX+width+'.png'});
   await page.locator('#restartButton').click();
   assert.equal(await report.isVisible(),false);
   assert.equal(await report.locator('dl > div').count(),0);
   await page.locator('#startButton').click();
   await page.evaluate(()=>{player.health=0;finishGame();});
   assert.equal(await report.isVisible(),false);
   assert.deepEqual(faults,[]);assert.deepEqual(requests,[]);
   console.log(width,'Flock credited damage, lost contributor retained, idle ignored, no overflow, focus and new run passed.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
