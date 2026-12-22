'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[480,280],[568,320],[390,844],[844,390],[1366,768]]){
   const touch=width<900;
   const p=await b.newPage({offline:true,hasTouch:touch,isMobile:touch,viewport:{width,height},reducedMotion:'reduce'});
   const errors=[],network=[];p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f)});
   await p.goto(pathToFileURL(resolve(process.argv[2])).href);
   await p.locator('#startButton').click();
   await p.evaluate(()=>{
      update(1/60);updateHud(true);const home=phase5Coop();
      // A seeded shop state is a layout fixture; not a playthrough or reward test.
      const gunner=chicks[0];
      Object.assign(player,home);
      phase5EquipItem(gunner,phase5AddItem('rotary').uid);phase5DispatchChick(gunner);
      phase5.deliveries=7;phase5.gold=80;phase6.starter=true;
      for(let i=0;i<6;i++){const c=phase4hCreateChick();Object.assign(c,home,{atCoop:true,health:100,maxHealth:100});chicks.push(c);}
      updateHud(true);
   });
   await p.locator('#phase5ShopButton').click();
   const cut=()=>p.evaluate(()=>{
     const el=document.querySelector('.p5-squad-hint'),body=document.querySelector('.p5-body'),r=el.getBoundingClientRect(),b=body.getBoundingClientRect();
     return {height:Math.round(r.height),top:Math.round(r.top),bottom:Math.round(r.bottom),clip:[Math.round(b.top),Math.round(b.bottom)],bodyScroll:body.scrollTop,visible:r.top>=b.top&&r.bottom<=b.bottom&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),text:el.textContent,overflows:body.scrollWidth>body.clientWidth+1};
   });
   const opened=await cut();console.log(JSON.stringify({width,height,opened}));
     assert(opened.visible&&!opened.overflows,'late readiness must be readable before scrolling');
     assert.match(opened.text,/购买装备.*控制.*冰霜/);
     await p.locator('[data-action="tab:buy"]').click();
     await p.locator('[data-action="category:控制"]').click();
     await p.locator('[data-action="buy:frost"]:enabled').click();
     await p.locator('[data-action="tab:equip"]').click();
     const id=await p.evaluate(()=>chicks.find(c=>c.atCoop).id);
     await p.locator('[data-action="select:'+id+'"]').click();
     const uid=await p.evaluate(()=>phase5Arsenal.items.find(i=>i.id==='frost').uid);
     await p.locator('[data-action="equip:'+uid+'"]:enabled').click();
     await p.locator('[data-action="deploy:'+id+'"]:enabled').click();
     const ready=await cut();
     assert.match(ready.text,/双鸡已就位/);
     assert.deepEqual(await p.evaluate(()=>({gold:phase5.gold,roles:chicks.filter(c=>!c.atCoop).map(c=>phase5ChickItems(c).map(i=>i.id))})),{gold:54,roles:[['rotary'],['frost']]});
     await p.locator('[data-action="close"]').click();
     assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
