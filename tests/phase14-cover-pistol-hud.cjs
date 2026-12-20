'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const viewport of [{width:320,height:650},{width:390,height:844},{width:844,height:390},{width:1366,height:768}]){
  const page=await browser.newPage({viewport,offline:true});
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  await page.locator('#startButton').click();
  await page.evaluate(()=>{
   activateGunWorldline();player.level=8;
   resetJoystick();soundEnabled=false;
   showUpgradeChoices();
  });
  const draft=page.locator('[data-upgrade="revolver-cover"]');
  const choice=await draft.evaluate(e=>{
   const delta=e.querySelector('.upgrade-delta');
   return {name:e.querySelector('.upgrade-name').textContent,delta:delta.textContent,
     widthOK:e.scrollWidth<=e.clientWidth+1&&delta.scrollWidth<=delta.clientWidth+1,
     losable:e.textContent.includes('本局不可撤销')};
  });
  assert.match(choice.name,/护航手铳/);
  assert.match(choice.delta,new RegExp('索敌 [0-9]+ → [0-9]+ 步 · 3 轮 / 匣'));
  assert.equal(choice.widthOK,true);
  assert.equal(choice.losable,true);
  if(viewport.width===390&&process.env.QA_DRAFT)await page.screenshot({path:process.env.QA_DRAFT});
  await draft.click();
  await page.evaluate(()=>{
   player.phase14CoverReady=true;
   draw(0);updateHud(true);
  });
  const proof=await page.evaluate(()=>{
   const ox=context.fill;let gold=0;
   context.fill=function(...args){if(context.fillStyle==='#e4d19a')gold++;return ox.apply(context,args);};
   try{drawPlayer();}finally{context.fill=ox;}
   const e=ui.weaponName,b=e.getBoundingClientRect(),view={w:window.innerWidth,h:window.innerHeight};
   return {gold,visible:e.getClientRects().length>0,text:e.textContent,clipped:e.scrollWidth>e.clientWidth+1,
      off:b.left < -1||b.right>view.w+1||b.top<0||b.bottom>view.h,
      width:document.documentElement.scrollWidth,available:view.w};
  });
  console.log(viewport,proof);
  assert.match(proof.text,/护航铳.*3\/3.*◇/);
  assert.equal(proof.gold,1);
  assert.equal(proof.clipped,false);
  assert.equal(proof.off,false);
  assert(proof.width<=proof.available);
  if(viewport.width===390&&process.env.QA_SNAPSHOT)await page.screenshot({path:process.env.QA_SNAPSHOT});
  await page.close();
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
