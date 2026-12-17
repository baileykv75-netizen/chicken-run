// Run from game root or pass a source/offline HTML. Labels report browser emulation.
// Approach/foes are seeded stress fixtures. Actual gameplay advances with ordinary
// steering and movement at fixed 1/60 ticks; no health, path or damage overrides.
'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const seed=process.env.PERF_SEED||'FARM-BENCH-31';
const n=Number(process.env.PERF_FRAMES||180);
const slow=Number(process.env.CPU_RATE||1);
const views=(process.env.PERF_VIEWS||'desktop,mobile').split(',');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    for(const view of views){
      const page=await browser.newPage(view==='mobile'
        ? {viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}
        : {viewport:{width:1366,height:768},deviceScaleFactor:view==='retina'?2:1});
      const errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      const cdp=await page.context().newCDPSession(page);
      if(slow>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:slow});
      await page.addInitScript(()=>{
        const frame=window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:frame(fn);
      });
      await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
      const kinds=await page.evaluate(async seed=>{
        phase6Input.value=seed;soundEnabled=false;
        document.querySelector('#startButton').click();
        await Promise.all([...Object.values(stage4eSceneImages),...Object.values(stage4d2Sprites)].map(im=>im.decode()));
        return phase8Landmarks().map(a=>a.kind);
      },seed);
      for(const kind of kinds){
        const sample=await page.evaluate(async({seed,kind,n})=>{
          const dist=a=>{
            const b=[...a].sort((x,y)=>x-y);
            const round=x=>Math.round(x*1000)/1000;
            const pct=q=>round(b[Math.floor((a.length-1)*q)]);
            return b.length?{avg:round(b.reduce((x,y)=>x+y,0)/b.length),p90:pct(.9),max:round(b.at(-1))}:null;
          };
          Math.random=ChickRoutes.rng(seed+':walk:'+kind);
          phase6Input.value=seed;
          document.querySelector('#startButton').click();
          const a=phase8Landmarks().find(site=>site.kind===kind);
          const point=(x,y)=>phase8LandmarkPoint(a,x,y);
          const start=kind==='stone'?point(0,180):point(-176,0);
          const goal=kind==='stone'?point(0,-34):point(176,0);
          const chick=chicks[0];
          for(const id of ['rotary','frost','armor','radar'])phase5EquipItem(chick,phase5AddItem(id).uid);
          phase5DispatchChick(chick);
          phase5.deliveries=6;
          Object.assign(player,start);Object.assign(chick,start);updateCamera(0,true);
          for(let i=0;i<18;i++){
            const angle=i*2.39996,d=316+((i*29)%282);
            const p=point(Math.cos(angle)*d,Math.sin(angle)*d);
            const q=phase4jFindObjective(clamp(p.x,60,world.width-60),clamp(p.y,60,world.height-60),26);
            phase5SpawnThreat(i%5===0?'brute':'normal',false,q);
          }
          const plans=[],slots={},deltas=[],tick=[],updates=[],draws=[],lengths=[];
          let steer=0,peak=0,last=0,walked=0,minDist=1e5,peakCalls=0;
          const oldPlan=phase8PlanTravel,oldSteer=phase4jSteer;
          phase8PlanTravel=function(...args){
            const j=Math.floor(elapsed*25);
            slots[j]=(slots[j]||0)+1;
            const t=performance.now(),path=oldPlan(...args);
            plans.push(performance.now()-t);
            lengths.push(path?.length||0);
            return path;
          };
          phase4jSteer=function(...args){steer++;return oldSteer(...args)};
          for(let i=0;i<n;i++){
            const t=await new Promise(r=>requestAnimationFrame(r));
            if(state==='upgrading')document.querySelector('#upgradeChoices button')?.click();
            if(state!=='playing')break;
            const x=player.x,y=player.y,dx=goal.x-x,dy=goal.y-y,d=Math.hypot(dx,dy);
            minDist=Math.min(minDist,d);
            joystick.x=d<5?0:.76*dx/d;joystick.y=d<5?0:.76*dy/d;
            const count=plans.length;
            const t0=performance.now();
            update(1/60);
            const t1=performance.now();
            draw();
            const t2=performance.now();
            peakCalls=Math.max(peakCalls,plans.length-count);
            peak=Math.max(peak,foxes.length);walked+=Math.hypot(player.x-x,player.y-y);
            tick.push(t2-t0);updates.push(t1-t0);draws.push(t2-t1);
            if(last)deltas.push(t-last);
            last=t;
          }
          phase8PlanTravel=oldPlan;phase4jSteer=oldSteer;
          return {label:a.label,kind,frames:tick.length,peak,walked:Math.round(walked),closest:Math.round(minDist),
            state,steer,plans:plans.length,peakCalls,per40:Math.max(0,...Object.values(slots)),
            found:lengths.filter(v=>v>0).length,planMs:dist(plans),stepMs:dist(tick),
            updateMs:dist(updates),drawMs:dist(draws),interval:dist(deltas),late:deltas.filter(v=>v>=25).length};
        },{seed,kind,n});
        console.log(JSON.stringify({seed,view,slow,...sample}));
        assert(sample.frames>0&&sample.walked>0&&sample.per40<=2);
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
