'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try {
   for(const [width,height] of [[480,280],[320,568],[1366,768]]){
     const p=await b.newPage({offline:true,viewport:{width,height},hasTouch:width<900,isMobile:width<900});
     const errors=[],network=[];p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
     await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f)});
     await p.goto(pathToFileURL(resolve(process.argv[2])).href);
     const start=async()=>{await p.locator('#phase6Seed').fill('FARM-BASE-REPLAY');await p.locator('[data-weapon="spear"]').click();await p.locator('#startButton').click();};
     const win=async(secs,cold=false,denied=false)=>p.evaluate(({secs,cold,denied})=>{
       if(cold)player.phase10ColdPledge=true;
       const save=Storage.prototype.setItem;
       if(denied)Storage.prototype.setItem=function(key,v){if(key===PHASE6_STYLE_RECORDS)throw new DOMException('blocked','QuotaExceededError');return save.call(this,key,v);};
       try {elapsed=secs;phase5Victory();}
       finally {Storage.prototype.setItem=save;}
       return {rows:[...phase15BuildTimes.children].map(r=>[r.querySelector('dt').textContent,r.querySelector('dd').textContent,r.getAttribute('aria-current')]),headline:ui.resultBest.textContent,
       summary:phase15BuildSummary.textContent,replayVisible:!document.querySelector('#phase6Replay').classList.contains('hidden')};
     },{secs,cold,denied});
     await start();const base=await win(181);
     await p.locator('#phase6Replay').click();await start();const cold=await win(163,true);
     await p.locator('#phase6Replay').click();await start();const blocked=await win(150,false,true);
     await p.locator('#phase15BuildSummary').click();
     const widthOK=await p.evaluate(()=>phase15BuildCompare.scrollWidth<=phase15BuildCompare.clientWidth+1);
     const out={width,height,base,cold,blocked,widthOK};console.log(JSON.stringify(out));
       assert.deepEqual(base.rows[0],['未选分支','03:01','true']);
       assert.deepEqual(cold.rows[0],['未选分支','03:01',null]);
       assert.deepEqual(cold.rows[1],['冷兵器专精','02:43','true']);
       assert.deepEqual(blocked.rows[0],['未选分支','本局 02:30（未保存） · 最佳 03:01','true']);
       assert.match(base.summary,/同图换打法/);assert(widthOK);
       assert([base,cold,blocked].every(x=>x.replayVisible));
     assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
     await p.close();
   }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
