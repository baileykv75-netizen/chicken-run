'use strict';
const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
   for(const [width,height,touch] of [[390,844,true],[1280,720,false]]){
     const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch});
     const faults=[];page.on('pageerror',e=>faults.push(e.message));
     await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
     await page.locator('#phase6Seed').fill('FARM-PR-02');
     await page.locator('#startButton').click();
     await page.waitForFunction(()=>state==='playing'&&phase5.eggs.length===3);
     const out=await page.evaluate(()=>{
       const bank=route=>{
         const egg=phase5.eggs.find(e=>e.route===route);
         Object.assign(player,phase5Coop());
         phase5.eggs.splice(phase5.eggs.indexOf(egg),1);
         phase5.carried=egg;
         phase5Deliver();
       };
       window.trailBank=bank;
       const before=phase20TrailLevel('short');
       bank('short');const once=phase20TrailLevel('short');
       bank('short');const twice=phase20TrailLevel('short');
       phase5Deliver();
       return {before,once,twice,duplicate:phase20TrailLevel('short'),other:phase20TrailLevel('cover')};
     });
     assert.deepEqual(out,{before:0,once:1,twice:2,duplicate:2,other:0});
     await page.waitForFunction(()=>document.querySelector('[data-route="short"]').title.includes('认出足迹'));
     if(touch)await page.locator('[data-route="short"]').tap();else await page.keyboard.press('1');
     await page.waitForFunction(()=>phase6Legend.textContent.includes('认出足迹'));
     const p=await page.evaluate(()=>{
       const egg=phase5.eggs.find(e=>e.route==='short');
       Object.assign(player,{x:egg.x,y:egg.y});
       return [egg.x,egg.y];
     });
     await page.waitForFunction(()=>phase5.carried?.route==='short'&&phase5.encounter.warning);
     const w=await page.evaluate(()=>{
       const q=phase5.encounter;
       return {gap:q.warning.ready-q.realClock,read:q.plan.spawns[0].readTrail,origin:q.warning.point,spawns:q.next,
         text:ui.waveNotice.textContent};
     });
     assert.ok(w.gap>.80 && w.gap<=.95);assert.equal(w.read,true);assert.equal(w.spawns,0);assert.match(w.text,/循足迹封路/);
     assert.ok(Math.hypot(w.origin.x-p[0],w.origin.y-p[1])>=320);
     await page.waitForFunction(()=>phase5.encounter?.next>0);
     const bankAndSwitch=await page.evaluate(()=>{
       Object.assign(player,phase5Coop());phase5Deliver();
       const hot=phase20TrailLevel('short');
       const last=foxes.filter(f=>f.phase5Ambush&&!f.dead);
       window.trailBank('cover');
       return {hot,after:phase20TrailLevel('short'),cover:phase20TrailLevel('cover'),
         stillThere:last.length>0&&last.every(f=>foxes.includes(f)),canHeal:phase10RouteSupply('short')===16};
     });
     assert.deepEqual(bankAndSwitch,{hot:3,after:1,cover:1,stillThere:true,canHeal:true});
     await page.waitForFunction(()=>!document.querySelector('[data-route="short"]').title.includes('足迹'));
     await page.locator('#pauseButton').click();await page.locator('#restartFromPauseButton').click();
     assert.equal(await page.evaluate(()=>phase20TrailLevel('short')),0);
     assert.deepEqual(faults,[]);
     console.log(width+': actual route pin and warning, fixed warning duration, real wave, bank & switch, existing foxes persist; reset clean');
     await page.close();
   }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
