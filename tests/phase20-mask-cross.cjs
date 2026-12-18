'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
   const p=await b.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   await p.locator('#phase6Seed').fill('FARM-PR-02');
   await p.locator('#startButton').click();
   const result=await p.evaluate(()=>{
     const h=phase5Coop(),m=PHASE20_MASK,speed=205,origin=h.x+650,r=player.radius||18;
     phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
     player.x=origin;player.y=h.y;player.phase8Vx=-speed;player.phase8Vy=0;
     phase5.deliveries=5;phase5.runs=6;phase5.carried={route:'short'};elapsed=60;
     phase5.trails.short=1;
     const ordinary=phase20MaskPlan();
     phase5.trails.short=3;
     phase20MaskStep();
     const attack=phase20Mask.attack;
     if(!attack?.cross)throw Error('missing read-trail cross tell');
     const fixed=[attack.x,attack.y,attack.vx,attack.vy,attack.length];
     const warned=phase6.tacticMessage.includes('横切归路');
     const safeGate=pointSegmentDistance(h.x,h.y,attack.x,attack.y,
      attack.x+attack.vx*attack.length,attack.y+attack.vy*attack.length)>PHASE4I.deliveryRadius+r+25;
     function walk(a,dodge){
       const before=player.health;
       let earlyHit=false;
       for(let tick=1;tick<=110;tick++){
        const dt=.019,age=tick*dt;
        // Never mutate the hit resolver or targets. This is the same terrain
        // movement primitive used by real input for a straight or braking return.
        const delta=dodge&&age>=.55?0:speed*dt;
        phase4jMoveEntity(player,player.x-delta,player.y,r);
        elapsed=a.at+age;phase20MaskStep();
        if(age<m.tell&&player.health<before)earlyHit=true;
       }
       return {hp:before-player.health,earlyHit,body:a.body,unchanged:[a.x,a.y,a.vx,a.vy,a.length].join('/')===fixed.join('/')};
     }
     const straight=walk(attack,false);
     player.x=origin;player.y=h.y;player.phase8Vx=-speed;player.phase8Vy=0;player.invulnerableFor=0;
     phase5.runs=8;elapsed+=15;phase20MaskStep();const next=phase20Mask.attack;
     if(!next?.cross)throw Error('no next legitimate lane');
     const avoid=walk(next,true);
     return {plain:!ordinary?.cross,cross:attack.cross,warned,safeGate,
       length:attack.length,stationaryLine:straight.unchanged,
       straight,avoid,hits:phase20Mask.crossHits,tells:phase20Mask.crossTells,
       oldFoxesUnaffected:foxes.every(f=>!f.cross)};
   });
   for(const k of ['plain','cross','warned','safeGate','stationaryLine','oldFoxesUnaffected'])assert.ok(result[k],k);
   assert.ok(result.straight.hp>=7&&result.straight.hp<=32);
   assert.equal(result.avoid.hp,0);
   assert.ok(!result.straight.earlyHit&&!result.avoid.earlyHit);
   assert.deepEqual([result.hits,result.tells],[1,2]);
   assert.deepEqual(errors,[]);
   console.log('Hot shortcut cross: fixed forecast, plain shortcut unchanged, safely outside yard, straight path hit and braking avoids',result);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
