// Actual safe roster, not eggs found, and compact terrain overlays.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    for(const [width,height,touch] of [[320,568,true],[390,844,true],[844,390,true],[1366,768,false]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,offline:true});
      const errors=[],requests=[];
      page.on('pageerror',e=>errors.push(String(e)));
      page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
      await page.addInitScript(()=>{
        const raf=requestAnimationFrame.bind(window);
        window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
      });
      await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
      await page.locator('#startButton').click();
      const sample=await page.evaluate(()=>{
        function book(){
          const number=Number(document.querySelector('#chicksAlive').textContent);
          return [number,document.querySelectorAll('.home72-ledger-marks .settled').length];
        }
        const initial=book(),home=phase5Coop();
        for(let i=0;i<6;i++){
          const chick=phase4hCreateChick();
          Object.assign(chick,{...home,atCoop:true,health:80,maxHealth:100});
          chicks.push(chick);
        }
        phase5.deliveries=13;updateHud(true);
        const settled=book();
        const chick=chicks.find(c=>c.atCoop&&c.health>0);
        if(!phase5DispatchChick(chick))throw Error('could not deploy test chick');
        updateHud(true);
        const dispatched=book();
        const chapter=phase5Status.textContent;
        drawWorld();
        state='playing';updateHud(true);
        const el=q=>document.querySelector(q);
        const box=q=>el(q).getBoundingClientRect().toJSON();
        return {initial,settled,dispatched,chapter,count:document.querySelectorAll('.home72-ledger-marks i').length,
          bounds:Object.fromEntries(['.home72-ledger','#timer','#buildButton','#pauseButton'].map(q=>[q,box(q)])),
          hidden:[el('.fox-count-pill'),el('.danger-pill')].every(e=>getComputedStyle(e).display==='none'),
          scroll:document.documentElement.scrollWidth};
      });
      assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
      assert.deepEqual(sample.initial,[1,1]);
      assert.deepEqual(sample.settled,[7,7]);
      assert.deepEqual(sample.dispatched,[6,6]);
      assert.equal(sample.count,10);
      assert.equal(sample.chapter,'并肩突围 · 地图选蛋');
      assert(sample.hidden);
      const [ledger,timer,build,pause]=Object.values(sample.bounds);
      assert(ledger.right<=timer.left&&timer.right<=build.left&&build.right<=pause.left,width);
      assert(pause.right<=width&&sample.scroll<=width,width);
      if(process.env.LEDGER_SHOTS)await page.screenshot({path:resolve(process.env.LEDGER_SHOTS,`ledger-${width}.png`)});
      console.log(width,'safe ledger',sample.dispatched,'no overlap',Math.round(pause.right));
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
