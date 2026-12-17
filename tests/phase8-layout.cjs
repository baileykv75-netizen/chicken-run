// Browser geometry audit for the farm HUD and true-width phone layouts.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const source=process.argv[2]?pathToFileURL(resolve(process.argv[2])).href:
 (process.env.GAME_URL||'http://127.0.0.1:8765');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[568,320],[720,360],[844,390],[1366,768]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:width<900,
    hasTouch:width<900,deviceScaleFactor:width<900?2:1,offline:source.startsWith('file:')});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto(source);
   await page.locator('#phase6Seed').fill('FARM-PR-02');
   await page.locator('#startButton').click();
   await page.keyboard.press('3');
   const cue=page.locator('#phase6Direction');
   await cue.waitFor({state:'visible'});
   assert.match(await cue.innerText(),/险滩/);
   const measures=await page.evaluate(()=>{
    const rect=selector=>document.querySelector(selector).getBoundingClientRect();
    const a=rect('#phase6Direction'),b=rect('#phase5Map'),xp=rect('.xp-track'),
      hud=[...document.querySelectorAll('#hud .pill,#hud .icon-button,#hud .timer')].map(el=>el.getBoundingClientRect()).filter(r=>r.width>0);
    const touch=(l,r)=>l.x<r.right&&l.right>r.x&&l.y<r.bottom&&l.bottom>r.y;
    const status=rect('#phase5Status'),hint=rect('#phase6Legend');
    const mapOverlap=[a,status,hint,xp,...hud].some(r=>touch(b,r));
    const hudOverlap=[xp,...hud,status,hint].some(r=>touch(a,r))||touch(status,hint);
    return {mapOverlap,hudOverlap,overflow:a.left<0||a.right>innerWidth,outside:document.documentElement.scrollWidth>innerWidth};
   });
   console.log(width+'×'+height,measures);
   assert.deepEqual(measures,{mapOverlap:false,hudOverlap:false,overflow:false,outside:false});
   await page.evaluate(()=>{
    const far=phase5.eggs.find(e=>e.route==='risk');
    Object.assign(player,{x:far.x,y:far.y});
    phase5.carried=far;phase5.eggs=phase5.eggs.filter(e=>e!==far);updateCamera(0,true);
   });
   await page.waitForFunction(()=>document.querySelector('#phase6Direction').textContent.includes('回鸡棚'));
   if(width===320){
    const field=await page.evaluate(()=>{
     const map=phase5Map.getBoundingClientRect();
     const cover=phase6Legend.getBoundingClientRect();
     const fox={
       x:camera.x+(map.left+45-width/2)/camera.zoom,
       y:camera.y+(map.bottom-25-height/2)/camera.zoom,
       phase4gKind:'charger',phase4gMode:'windup'
     };
     const before=getComputedStyle(phase5Map).opacity;
     foxes.push(fox);
     phase5.carried={...phase5.carried};phase7DrawMap();
     const during=getComputedStyle(phase5Map).opacity;
     foxes.pop();
     phase5.carried={...phase5.carried};phase7DrawMap();
     return {clear:cover.bottom<height/2-50,before,during:Number(during),after:getComputedStyle(phase5Map).opacity};
    });
    assert.ok(field.clear&&field.before==='1'&&field.during<.4&&field.after==='1',JSON.stringify(field));
   }
   await page.evaluate(()=>{phase6.direction=1.1;phase6.directionUntil=elapsed+2;});
   await page.waitForFunction(()=>document.querySelector('#phase6Direction').textContent.includes('来袭方向'));
   await page.evaluate(()=>{
    phase6.directionUntil=0;
    phase5.dropped={...phase5.carried,x:phase5Coop().x,y:phase5Coop().y};
    phase5.carried=null;
   });
   await page.waitForFunction(()=>document.querySelector('#phase6Direction').textContent.includes('遗落的蛋'));
   await page.evaluate(()=>{
    phase5.dropped=null;
    const chick=chicks[0];
    chick.atCoop=false;
    chick.carriedBy={...phase5Coop(),dead:false};
   });
   await page.waitForFunction(()=>document.querySelector('#phase6Direction').textContent.includes('救援 1号'));
   await page.keyboard.press('Escape');
   await cue.waitFor({state:'hidden'});
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
