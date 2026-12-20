'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[390,844],[1366,768]]){
   const page=await b.newPage({viewport:{width,height},offline:true});
   const faults=[];page.on('pageerror',e=>faults.push(e.message));
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
   await page.locator('#startButton').click();
   const observed=await page.evaluate(()=>{
    const home=phase5Coop(),point={x:home.x+46,y:home.y-27};
    const p={x:home.x+65,y:home.y-9,radius:13,type:'brute',health:97,maxHealth:100,xp:0,
      phase:0,phase5Ambush:true,phase6Run:0,phase6Order:{role:'flank',slot:2,pack:1},
      phase6BlindUntil:0,phase8BruteTell:{left:.25,dx:-1,dy:0,profile:PHASE8_BRUTE}};
    function prepare(){
      elapsed+=8;
      Object.assign(player,home);
      Object.assign(camera,home);
      phase5.carried={route:'cover',bonus:24};
      phase5TriggerAmbush();
      phase13AnnouncePack(phase5.encounter,point);
      p.phase6Run=phase5.runs;
      p.phase6Post={...point,until:elapsed+2.2,forest:false};
      p.phase6BlindUntil=elapsed+.9;
      foxes=[p];
    }
    function seen(){
      let ring=false,blind=false,live=false;
      const arc=context.arc,fillText=context.fillText;
      context.arc=function(x,y,r,...tail){
        if(x===point.x&&y===point.y&&r===14)ring=true;
        if(x===p.x&&y===p.y&&r===PHASE8_BRUTE.reach)live=true;
        return arc.call(this,x,y,r,...tail);
      };
      context.fillText=function(c,x,y,...tail){
        if(c==='?'&&x===p.x)blind=true;
        return fillText.call(this,c,x,y,...tail);
      };
      try{drawWorld();}finally{context.arc=arc;context.fillText=fillText;}
      return {ring,blind,live,banner:!ui.waveNotice.classList.contains('hidden')};
    }
    prepare();
    const active=seen();
    phase5Deliver();
    const homeAgain=seen();
    const preserved=foxes[0]===p&&p.health===97&&!!p.phase8BruteTell&&!p.dead;
    // A new route should not draw an old pack's claims even if both rounds
    // started before the previous fox's visual timer expired.
    prepare();p.phase6Run--;
    const prior=seen();p.phase6Run++;
    // The boss reuses the banner node; a route bank must not hide its news.
    ui.waveNotice.textContent='赤尾狐王来了！注意攻击预警';
    ui.waveNotice.classList.remove('hidden');
    phase5Deliver();
    const boss=!ui.waveNotice.classList.contains('hidden')&&ui.waveNotice.textContent.includes('狐王');
    return {active,homeAgain,preserved,prior,boss,safe:phase5SafeCount()};
   });
   console.log(width,observed);
   assert.deepEqual(observed.active,{ring:true,blind:true,live:true,banner:true});
   assert.deepEqual(observed.homeAgain,{ring:false,blind:false,live:true,banner:false});
   assert.deepEqual(observed.prior,{ring:false,blind:false,live:true,banner:true});
   assert.ok(observed.preserved&&observed.boss);
   assert.equal(observed.safe,3);
   assert.deepEqual(faults,[]);
   await page.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
