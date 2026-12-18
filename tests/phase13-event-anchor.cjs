'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try {
  for(const [width,height,touch] of [[390,844,true],[1366,768,false]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true});
   const faults=[],network=[];
   page.on('pageerror',e=>faults.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   await page.locator('#phase6Seed').fill('ROUTE-PAY');
   if(touch)await page.locator('#startButton').tap();else await page.locator('#startButton').click();
   const outcome=await page.evaluate(()=>{
    const pick=id=>{phase4h.bag=[PHASE4H_TYPES.find(t=>t.id===id)];phase4hSpawn();return phase4h.event;};
    const painted=e=>{
     const stamp=[];const translate=context.translate, fillText=context.fillText;
     context.translate=function(x,y){stamp.push([x,y]);return translate.call(this,x,y);};
     const positions=[];
     context.fillText=function(label,...args){
      if(label===e.name)positions.push(stamp.at(-1));return fillText.call(this,label,...args);
     };
     try{drawWorld();}finally{context.translate=translate;context.fillText=fillText;}
     return positions.at(-1);
    };
    const e=pick('thief');
    if(!e||e.id!=='thief'||!e.target)throw Error('No actual thief spawned');
    Object.assign(player,{x:2000,y:1450,experienceNeeded:1000});
    Object.assign(e,{x:2180,y:1450});
    Object.assign(e.target,{x:1570,y:1450});
    Object.assign(camera,{x:1740,y:1450,zoom:.76});
    updateHud(true);
    const chase={hud:phase4hHud.textContent,notice:phase4h.notice,paint:painted(e),sameOrigin:e.x===2180};
    Object.assign(camera,{x:3000,y:1450});
    updateHud(true);
    const offscreen={hud:phase4hHud.textContent,paint:painted(e)||null,active:phase4hActive()};
    Object.assign(camera,{x:2000,y:1450});
    defeatFox(e.target);
    const resolved={active:phase4hActive(),success:phase4h.stats.success};
    const chest=pick('chest');
    Object.assign(chest,{x:2090,y:1450});
    updateHud(true);
    const site={hud:phase4hHud.textContent,paint:painted(chest),pins:[...document.querySelectorAll('#phase7MapChoices [data-route]')].length};
    return {chase,offscreen,resolved,site};
   });
   assert.match(outcome.chase.hud,/盗宝贼 ← 430步/);
   assert.match(outcome.chase.notice,/事件提示的方向/);
   assert.deepEqual(outcome.chase.paint,[1570,1450]);assert.equal(outcome.chase.sameOrigin,true);
   assert.deepEqual(outcome.offscreen,{hud:outcome.chase.hud,paint:null,active:true});
   assert.deepEqual(outcome.resolved,{active:false,success:1});
   assert.match(outcome.site.hud,/宝箱 → 90步/);
   assert.deepEqual(outcome.site.paint,[2090,1450]);assert.equal(outcome.site.pins,3);
   await page.evaluate(()=>{Object.assign(player,{x:phase4h.event.x,y:phase4h.event.y});updateHud(true);});
   const safe=page.locator('.phase4h-choices [data-choice="safe"]');
   if(touch)await safe.tap();else await safe.click();
   assert.deepEqual(await page.evaluate(()=>[phase4hActive(),phase4h.stats.success,phase5Arsenal.items.length]),[false,2,1]);
   assert.deepEqual(faults,[]);assert.deepEqual(network,[]);
   console.log(width+'px: thief arrow and painted tag both follow the moving fox, an offscreen tag skips paint but keeps HUD; chest stays hidden on minimap, both rewards resolve normally.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
