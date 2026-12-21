// Actual browser input on the offline opening panel; never scroll before testing first-view visibility.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
 for(const [width,height] of [[320,568],[480,280],[568,320],[640,360],[844,390],[1280,720]]){
  const touch=width<1000,p=await b.newPage({offline:true,reducedMotion:'reduce',hasTouch:touch,isMobile:touch,viewport:{width,height}});
  const errors=[],net=[];
  p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url());});
  const act=id=>p.locator(id)[touch?'tap':'click']({timeout:4000});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href,{waitUntil:'domcontentloaded'});
  const measure=sel=>p.locator(sel).evaluate(el=>{let r=el.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),left:Math.round(r.left),right:Math.round(r.right),viewport:[innerWidth,innerHeight]}});
  const start=await measure('#startButton');
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  assert.equal(overflow,false);
  const firstTap=await p.locator('#startButton').evaluate(el=>{
   const r=el.getBoundingClientRect();
   return r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));
  });
  assert.ok(firstTap,`Start must be visible and tappable before scrolling at ${width}×${height}`);
  if(touch){
   for(const weapon of ['sword','spear','hammer']){
    await act('[data-weapon="'+weapon+'"]');
    assert.equal(await p.evaluate(()=>selectedWeapon),weapon);
   }
   await act('#phase6Daily');
   assert.match(await p.inputValue('#phase6Seed'),/^DAY-/);
   await p.locator('#phase20Mode').selectOption('hunt');
   await act('#codexButton');
   await p.waitForFunction(()=>!ui.buildPanel.classList.contains('hidden'));
   await act('#closeBuildButton');
   assert.equal(await p.inputValue('#phase20Mode'),'hunt');
  }
  await act('#startButton');
  await p.waitForFunction(()=>state==='playing'&&elapsed>.15);
  const pause=await measure('#pauseButton');
  assert.ok(pause.top>=0&&pause.bottom<=height&&pause.left>=0&&pause.right<=width);
  const tactic=await measure('#home72Tactic');
  assert.ok(tactic.top>=0&&tactic.bottom<=height&&tactic.left>=0&&tactic.right<=width&&tactic.bottom>tactic.top);
  const tacticPoint=await p.locator('#home72Tactic').evaluate(el=>{let r=el.getBoundingClientRect();return el.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));});
  assert.ok(tacticPoint,'Tactical button center is obscured');
  await act('#pauseButton');
  await p.waitForFunction(()=>state==='paused');
  await act('#resumeButton');
  await p.waitForFunction(()=>state==='playing');
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  console.log(JSON.stringify({width,height,start,pause,tactic,networkCount:net.length}));
  await p.close();
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
