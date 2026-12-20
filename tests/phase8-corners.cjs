// CHROMIUM_PATH=... node tests/phase8-corners.cjs [index.html or offline HTML]
// Steering isolation, not combat: 24 simultaneous followers target the opposite
// rim of each landmark. Keep the real turn, mud, collision and route budget.
'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.addInitScript(()=>{
      const frame=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:frame(fn);
    });
    await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    const result=await page.evaluate(()=>{
      const plan=phase8PlanTravel;
      const missed=[];
      let attempts=0,totalSearches=0,maxPerSlot=0;
      for(let seed=0;seed<24;seed++){
        phase6Input.value='FARM-RANCH-'+seed;
        resetGame();state='playing';
        for(const site of phase8Landmarks()){
          const batch=[],calls=new Map();
          for(let i=0;i<24;i++){
            const radius=[10,14,17,20][i%4],angle=i*Math.PI/12;
            const onRim=t=>{
              const p=phase8LandmarkPoint(site,234*Math.cos(t),234*Math.sin(t));
              return phase4jFindObjective(p.x,p.y,radius+3);
            };
            batch.push({actor:{...onRim(angle),radius},goal:onRim(angle+Math.PI),i});
          }
          attempts+=batch.length;
          phase8PlanTravel=function(...args){
            const slot=Math.floor(elapsed*25);
            calls.set(slot,(calls.get(slot)||0)+1);
            totalSearches++;
            maxPerSlot=Math.max(maxPerSlot,calls.get(slot));
            return plan(...args);
          };
          elapsed=0;
          for(let frame=0;frame<280;frame++){
            elapsed+=1/30;
            for(const item of batch){
              if(item.done)continue;
              const {actor,goal}=item;
              if(Math.hypot(goal.x-actor.x,goal.y-actor.y)<24){item.done=true;continue;}
              const dir=phase4jSteer(actor,goal.x,goal.y);
              phase4jMoveEntity(actor,actor.x+4.6*dir.x,actor.y+4.6*dir.y,actor.radius);
              if(!phase4jClear(actor.x,actor.y,actor.radius))throw Error('entered solid');
            }
          }
          phase8PlanTravel=plan;
          for(const t of batch)if(!t.done)missed.push([seed,site.kind,t.i]);
        }
      }
      return {attempts,totalSearches,maxPerSlot,missed};
    });
    console.log(result);
    assert.deepEqual(errors,[]);
    assert.equal(result.attempts,2304);
    assert(result.totalSearches>0&&result.maxPerSlot<=2);
    assert.deepEqual(result.missed,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

