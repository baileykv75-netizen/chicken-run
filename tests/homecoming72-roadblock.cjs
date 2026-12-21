// Test the real timed pack director and checked detour on the exact build.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({viewport:{width:390,height:760},offline:true,hasTouch:true});
    const errors=[],remote=[];page.on('pageerror',e=>errors.push(String(e)));
    page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
    await page.addInitScript(()=>{
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
    });
    await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    const r=await page.evaluate(()=>{
      soundEnabled=false;phase6Input.value='FARM-PR-02';document.querySelector('#startButton').click();
      const home=phase5Coop(), clock=()=>{elapsed+=.02;updateDirector(.02);};
      const guard=(x=900,y=0)=>{player.x=home.x+x;player.y=home.y+y;};
      function safe(n){
        const chick=chicks[0];chicks.splice(1);
        for(let k=1;k<n;k++)chicks.push({...chick,id:k+10,atCoop:true});
        phase5.deliveries=n-1;
      }
      function prepare(n,route='short',hp=100){
        safe(n);foxes.length=0;phase5.roadblockUsed=false;
        phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
        elapsed=5;guard();spawnTimer=1000;
        player.health=player.maxHealth*hp/100;
        phase5.carried={id:'mid-fixture',route};phase5.dropped=null;phase5TriggerAmbush();
        return phase5.encounter;
      }
      const brief=(n,route,hp)=>{const e=prepare(n,route,hp);clock();return !!e.warning?.road;};
      const gates=[brief(2),brief(3),brief(5),brief(6),brief(9,'risk'),brief(4,'cover'),brief(3,'short',36)];
      // On an open real return, the lead must have time to take its post
      // even when the player walks straight home through the advertised tell.
      const moving=prepare(4);
      clock();
      const visual=moving.warning?.road;
      const expectedLead=visual?.lead;
      const mob=player.speed;
      for(let i=0;i<51;i++){player.x-=mob*.02;clock();}
      const leadWhileMoving=foxes.find(f=>f.phase6Post?.x===expectedLead?.x&&f.phase6Post?.y===expectedLead?.y);
      const straight={warned:!!visual,spawned:!!leadWhileMoving,gap:expectedLead?Math.round(Math.hypot(player.x-expectedLead.x,player.y-expectedLead.y)):0};
      const e=prepare(3),original=e.plan.spawns.length;
      const base=ChickRoutes.encounter({seed:phase6.seed,round:phase5.deliveries,route:'short',
        distance:900,speed:player.speed,pressure:phase4f.pressure,trail:phase20TrailLevel('short')});
      clock();
      const warned=e.warning.road,banner=ui.waveNotice.textContent;
      const before=JSON.stringify(e.warning.point);
      const expiry=e.warning.ready;
      for(let i=0;i<44;i++)clock();
      const prior={foxes:foxes.length,same:before===JSON.stringify(e.warning.point),time:e.realClock};
      clock();clock();clock();clock();
      const head=foxes[0],fixed=head?.x===warned.lead.x&&head?.y===warned.lead.y;
      for(let i=0;e.next<2&&i<120;i++)clock();
      const wing=foxes[1],retained=e.road===warned&&phase5.roadblockUsed;
      const hold=head.phase6Post?.until>elapsed&&wing?.phase6Post?.until===head.phase6Post.until;
      const stays=phase4jSteer(head,player.x,player.y);
      const markers=[];
      const line=context.lineTo;
      context.lineTo=function(x,y){markers.push([x,y]);return line.call(this,x,y);};
      camera.x=warned.bend.x;camera.y=warned.bend.y;camera.zoom=1;
      try{drawWorld();}finally{context.lineTo=line;}
      const visible=markers.some(([x,y])=>x===1&&y===0);
      const stageDrop=phase5.carried;phase5.carried=null;phase5.dropped=stageDrop;
      clock();
      const dropSame=phase5.encounter===e&&phase5.roadblockUsed&&e.road===warned;
      phase5.carried=stageDrop;phase5.dropped=null;
      const hp=head.health;guard(0);phase5Deliver();
      const bank={closed:!phase5.encounter,live:foxes.includes(head)&&!head.dead&&head.health===hp};
      guard();
      phase5.carried={id:'next-short',route:'short'};phase5TriggerAmbush();clock();
      const noRepeat=!phase5.encounter.warning.road;
      resetGame();
      const reset=!phase5.roadblockUsed;
      // At real seed locations, check the forward and side geometry. A
      // narrow route is allowed to fall back rather than force a shortcut.
      let attempts=0,usable=0,broken=0;
      for(let i=0;i<40;i++){
        phase6Input.value='ROAD-QA-'+i;resetGame();
        const goal=phase5.eggs.find(x=>x.route==='short');
        if(!goal)continue;
        attempts++;
        const home=phase5Coop(),start={x:goal.x,y:goal.y};
        const clear=(a,b,r)=>phase4jLineClear(a.x,a.y,b.x,b.y,r);
        const road=phase72RoadPlan(start,home,phase4jReachable,clear);
        if(!road)continue;usable++;
        const way=[start,road.entry,road.bend,road.exit,home];
        if(!way.every((p,i)=>!i||clear(way[i-1],p,24)))broken++;
      }
      const unsafe=phase72RoadPlan({x:900,y:0},{x:0,y:0},()=>true,()=>false)===null;
      return {gates,straight,original,sameBudget:JSON.stringify(base.spawns)===JSON.stringify(e.plan.spawns),
        banner,expiry,prior,fixed,wing:!!wing,retained,hold,stays,visible,dropSame,bank,noRepeat,reset,
        attempts,usable,broken,unsafe};
    });
    assert.deepEqual(r.gates,[false,true,true,false,false,false,false]);
    assert(r.sameBudget&&r.original>0);
    assert(r.straight.warned&&r.straight.spawned,JSON.stringify(r.straight));
    assert.match(r.banner,/近径列阵/);
    assert(r.prior.foxes===0&&r.prior.same&&r.expiry>r.prior.time);
    assert(r.fixed&&r.wing&&r.retained&&r.hold&&r.visible&&r.dropSame&&r.noRepeat&&r.reset,r);
    assert.deepEqual(r.stays,{x:0,y:0});
    assert.deepEqual(r.bank,{closed:true,live:true});
    assert(r.unsafe&&r.broken===0&&r.attempts===40&&r.usable>=16,r);
    assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
    console.log(r);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
