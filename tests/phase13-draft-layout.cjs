'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:320,height:640},{width:1366,height:768}]){
   const page=await browser.newPage({viewport,offline:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   await page.locator('#startButton').click();
   const probe=await page.evaluate(()=>{
    soundEnabled=false;
    const panel=ui.upgradePanel;
    const frame=requestAnimationFrame, focus=panel.focus;
    const scroll=Object.getOwnPropertyDescriptor(Element.prototype,'scrollTop');
    const callbacks=[],calls=[];
    window.requestAnimationFrame=fn=>{callbacks.push(fn);return callbacks.length;};
    panel.focus=function(...a){calls.push('focus');return focus.apply(this,a)};
    Object.defineProperty(panel,'scrollTop',{get:()=>scroll.get.call(panel),set(v){calls.push('scroll');scroll.set.call(panel,v);}});
    const step=()=>{for(const cb of callbacks.splice(0))cb(performance.now());};
    const hide=()=>{panel.classList.add('hidden');state='playing';document.activeElement.blur();};
    try{
      showUpgradeChoices();
      const immediate={calls:[...calls],state,shown:!panel.classList.contains('hidden'),choices:ui.upgradeChoices.children.length};
      step();const firstFrame=[...calls];step();
      const after={calls:[...calls],focused:document.activeElement===panel};
      hide();calls.length=0;
      showUpgradeChoices();
      const actual=ui.upgradeChoices.firstElementChild;
      actual.focus();step();step();
      const notStolen=document.activeElement===actual && !calls.includes('focus');
      hide();calls.length=0;
      showUpgradeChoices();hide();step();step();
      const afterClose=calls.length===0;
      return {immediate,firstFrame,after,notStolen,afterClose};
    }finally{
      window.requestAnimationFrame=frame;delete panel.focus;delete panel.scrollTop;
    }
   });
   assert.deepEqual(probe,{immediate:{calls:[],state:'upgrading',shown:true,choices:3},
     firstFrame:[],after:{calls:['scroll','focus'],focused:true},notStolen:true,afterClose:true});
   await page.evaluate(()=>showUpgradeChoices());
   await page.waitForFunction(()=>document.activeElement===ui.upgradePanel);
   await page.keyboard.press('Tab');
   assert.ok(await page.evaluate(()=>ui.upgradePanel.contains(document.activeElement)));
   await page.keyboard.press('Enter');
   assert.equal(await page.evaluate(()=>state),'playing');
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('The draft opens immediately; scroll/focus follow the first paint without stealing current focus. Keyboard remains functional.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
