// Reproducible browser CPU diagnostic, not a real handset or human session.
// CHROMIUM_PATH=... node tests/phase8-profile.cjs [file-or-URL]
// Optional CPU_RATE=4, PERF_FRAMES=240, PERF_SEED=FARM-BENCH-31, PERF_VIEWS=desktop,mobile,retina.
// FULL_ROSTER=1 adds eight trained escorts with 32 equipped pieces to the rush fixture.
// PERF_AUTO=1 feeds measured frame intervals to the adaptive raster observer.
'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const url=process.argv[2]||'index.html';
const source=/^(file|https?):/.test(url)?url:pathToFileURL(resolve(url)).href;
const seed=process.env.PERF_SEED||'FARM-BENCH-31';
const n=Number(process.env.PERF_FRAMES||180);
const slow=Number(process.env.CPU_RATE||1);
const full=process.env.FULL_ROSTER==='1';
const adapt=process.env.PERF_AUTO==='1';
const views=(process.env.PERF_VIEWS||'desktop,mobile').split(',');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 try {
  for(const view of views){
    const page=await browser.newPage(view==='mobile'
     ? {viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3}
     : {viewport:{width:1366,height:768},deviceScaleFactor:view==='retina'?2:1});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    const cdp=await page.context().newCDPSession(page);
    if(slow>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:slow});
    // Hold only the app loop while the driver executes fixed 1/60-second simulation ticks.
    await page.addInitScript(()=>{
      const frame=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:frame(fn);
    });
    await page.goto(source);
    const result=await page.evaluate(async ({n,seed,full,adapt})=>{
      const before=Math.random;
      Math.random=ChickRoutes.rng(seed+':session');
      const read=v=>Math.round(v*100)/100;
      const sum=values=>values.reduce((m,k)=>m+k,0);
      const dist=values=>{
        const sorted=values.slice().sort((a,b)=>a-b);
        const pct=p=>sorted[Math.floor((sorted.length-1)*p)];
        return {mean:read(sum(sorted)/sorted.length),p50:read(pct(.5)),p90:read(pct(.9)),p95:read(pct(.95)),max:read(sorted.at(-1))};
      };
      const start=()=>{phase6Input.value=seed;document.querySelector('#startButton').click()};
      // Warm code and decoders. Exclude initial page load from all timings.
      soundEnabled=false;
      start();
      await Promise.all([...Object.values(stage4eSceneImages),...Object.values(stage4d2Sprites),...document.images].map(im=>im.decode().catch(()=>{})));
      const init=[],escape=[];
      for(let i=0;i<12;i++){
        const a=performance.now();resetGame();init.push(performance.now()-a);
        const b=performance.now();
        phase4jPlanEscape({x:player.x,y:player.y,radius:14});
        escape.push(performance.now()-b);
      }
      // The line-of-sight sample exercises common diagonals and far-away approaches.
      const lines=[];let visible=0;
      const rng=ChickRoutes.rng(seed+':rays');
      for(let j=0;j<12;j++){
        const a=performance.now();
        for(let i=0;i<100;i++){
          const x=20+rng()*(world.width-40),y=20+rng()*(world.height-40);
          if(phase4jLineClear(x,y,player.x,player.y,16))visible++;
        }
        lines.push(performance.now()-a);
      }
      const frames=async(stress)=>{
        Math.random=ChickRoutes.rng(seed+':scene');start();
        if(stress){
          // Stress the actual director and normal gear/steering/attack wrappers.
          // Use a late round with an initial pack at measured distances, not invulnerability.
          phase5.deliveries=6;
          const chick=chicks[0];
          for(const id of ['rotary','frost','armor','radar'])phase5EquipItem(chick,phase5AddItem(id).uid);
          phase5DispatchChick(chick);
          const egg=phase5.eggs.find(x=>x.route==='risk');
          player.x=egg.x;player.y=egg.y;chick.x=player.x;chick.y=player.y;
          if(full){
            phase5DispatchChick(chick);
            for(let i=1;i<=7;i++){
              const member=phase4hCreateChick();member.atCoop=false;member.trainingLevel=3;
              member.health=member.maxHealth=240;member.radius=11;
              const angle=i*Math.PI*2/7;
              const pos=phase4jNearestFree(player.x+Math.cos(angle)*49,player.y+Math.sin(angle)*49,15);
              Object.assign(member,pos);
              const kit=[i%2?'rotary':'storm-spear',i%2?'frost':'pulse',i%3?'armor':'banner',i%4?'heal':'overdrive'];
              member.equipment=kit.map(id=>{const item=phase5AddItem(id,2);item.ownerId=member.id;return item.uid;});
              chicks.push(member);
            }
          }
          updateCamera(0,true);update(1/60);
          for(let i=0;i<18;i++){
            const a=i*2.39996,d=300+32*i;
            const q=phase4jFindObjective(
              clamp(player.x+Math.cos(a)*d,60,world.width-60),
              clamp(player.y+Math.sin(a)*d,60,world.height-60),28);
            phase5SpawnThreat(i%5===0?'brute':'normal',false,q);
          }
        }
        const mutations={};
        const collect=entries=>{for(const e of entries){
          const tag=(e.target.id||e.target.className||e.target.nodeName)+':'+(e.attributeName||'text');
          mutations[tag]=(mutations[tag]||0)+1;
        }};
        const obs=new MutationObserver(collect);
        obs.observe(document.querySelector('#app'),{subtree:true,childList:true,attributes:true,characterData:true});
        const updateMs=[],drawMs=[],hudMs=[],frames=[],ticks=[];
        let fx=0,foes=0, hud=0;
        const oldHud=updateHud;
        updateHud=function(...args){
          const a=performance.now();
          const r=oldHud(...args);hud+=performance.now()-a;return r;
        };
        let last=0;
        const raster=[];
        if(adapt&&typeof stage4e1ResetFrameWindows==='function')stage4e1ResetFrameWindows();
        for(let i=0;i<n+20;i++){
          const now=await new Promise(r=>requestAnimationFrame(r));
          if(state==='upgrading')document.querySelector('#upgradeChoices button,#upgradeChoices [role=button]')?.click();
          if(state!=='playing')break;
          joystick.x=Math.cos(i/36);joystick.y=Math.sin(i/36);
          hud=0;
          const start=performance.now();
          if(adapt&&typeof stage4e1ObserveFrame==='function')stage4e1ObserveFrame(now-last,i>0);
          if(raster.at(-1)?.scale!==deviceScale)raster.push({frame:i,scale:deviceScale});
          update(1/60);
          const mid=performance.now();
          draw();
          const end=performance.now();
          if(i>=20){
            updateMs.push(mid-start);drawMs.push(end-mid);hudMs.push(hud);
            frames.push(now-last);ticks.push(end-start);
            foes=Math.max(foes,foxes.length);fx=Math.max(fx,particles.length);
          }
          last=now;
        }
        collect(obs.takeRecords());obs.disconnect();
        updateHud=oldHud;
        const total=sum(Object.values(mutations));
        const hot=Object.entries(mutations).sort((a,b)=>b[1]-a[1]).slice(0,8);
        return {frames:frames.length,peakFox:foes,peakParticles:fx,raster,
          updateMs:dist(updateMs),drawMs:dist(drawMs),hudMs:dist(hudMs),tickJsMs:dist(ticks),
          frameIntervalMs:dist(frames),lateFrames:frames.filter(v=>v>=25).length,
          domWrites:total,hotDom:hot,
          signature:[state,Math.round(player.x),Math.round(player.y),Math.round(player.health),
            foxesDefeated,phase5.runs,chicks.length]};
      };
      const calm=await frames(false),rush=await frames(true);
      Math.random=before;
      return {resetMs:dist(init.slice(2)),escapeMs:dist(escape.slice(2)),
        lineOfSight100Ms:dist(lines.slice(2)),visible,calm,rush};
    },{n,seed,full,adapt});
    assert.deepEqual(errors,[]);
    assert(result.calm.frames>0&&result.rush.frames>0);
    console.log(JSON.stringify({seed,view,slow,full,...result}));
    await page.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
