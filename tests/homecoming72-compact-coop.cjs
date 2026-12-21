'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[480,280],[568,320],[640,360],[844,390],[390,844],[1280,720]]){
   const touch=width<900;
   const page=await browser.newPage({offline:true,hasTouch:touch,isMobile:touch,viewport:{width,height},reducedMotion:'reduce'});
   const errors=[],network=[];
   page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await page.addInitScript(()=>{const native=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:native(f)});
   const act=async s=>page.locator(s).first()[touch?'tap':'click']({timeout:6000});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   await act('#startButton');await page.evaluate(()=>{update(1/60);updateHud(true)});
   await act('#phase5ShopButton');
   const cut=()=>page.evaluate(()=>{
    const panel=document.querySelector('.p5-shop-panel');
    const body=panel.querySelector('.p5-body');
    const r=el=>{const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
      return {h:Math.round(b.height),y:Math.round(b.top),end:Math.round(b.bottom),visible:el.contains(document.elementFromPoint(x,y))}};
    const a=s=>{const el=panel.querySelector(s);return el?r(el):null};
    return {body:r(body),close:a('.p5-close'),deploy:a('[data-action^="deploy:"]'),
      starter:[...panel.querySelectorAll('[data-action^="starter:"]')].map(r),top:a('.p5-top'),overview:a('.p5-summary'),
      tabs:a('.p5-tabs'),overflows:[...panel.querySelectorAll('.p5-pages,.p5-body,.p5-tabs,.p5-chick-card')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className)};
   });
   const opened=await cut();
   assert.deepEqual(opened.overflows,[]);
   assert(opened.close.visible&&opened.deploy.visible);
   assert.equal(opened.starter.length,3);
   if(touch&&width<=700&&width>height){
    for(const card of opened.starter){
     assert(card.visible&&card.y>=opened.body.y&&card.end<=opened.body.end&&card.h>=44,
      width+'×'+height+' starter kit must be fully visible and tappable on first open');
    }
   }
   await act('[data-action="starter:armor"]');await act('[data-action^="deploy:"]');
   assert.deepEqual(await page.evaluate(()=>({gold:phase5.gold,kit:phase5ChickItems(chicks[0]).map(i=>i.id),atCoop:chicks[0].atCoop})),
    {gold:0,kit:['armor'],atCoop:false});
   await act('[data-action="tab:buy"]');await act('[data-action="preview:rotary"]');
   assert.equal(await page.locator('.p5-detail .p5-tier-effect').count(),3);
   await act('[data-action="detail:none"]');await act('[data-action="close"]');
   assert.equal(await page.evaluate(()=>state), 'playing');
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   console.log(JSON.stringify({width,height,opened}));
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
