'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
   const page=await b.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true,isMobile:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
     const raf=requestAnimationFrame.bind(window);
     window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
   });
   await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   await page.locator('#phase6Seed').fill('FARM-PR-02');
   await page.locator('#startButton').tap();
   const r=await page.evaluate(()=>{
     const field=phase4j;
     const brush=field.bushes.find(o=>Math.hypot(o.x-phase5Coop().x,o.y-phase5Coop().y)>420);
     const cover=phase5.eggs.find(e=>e.route==='cover');
     const move=(point)=>Object.assign(player,{x:point.x,y:point.y});
     move(brush);
     phase5.carried=cover;phase5TriggerAmbush();
     const outing=phase5.encounter;
     const f=(i,target=null)=>({x:player.x+i*22,y:player.y+127,radius:14,target,health:100,maxHealth:100,
       phase5Ambush:true,phase6Run:phase5.runs,phase6Order:{role:'flank',slot:i,gapSide:1}});
     const steer=fox=>phase4jSteer(fox,player.x,player.y);
     const wrong=f(1,{x:player.x,y:player.y}),a=f(2),b=f(3),c=f(4);
     steer(wrong);const wrongCredited=!!outing.woodlandWitness;
     steer(a);steer(a);const one=!!outing.woodlandUsed;
     steer(b);const awarded=outing.woodlandQuiet;
     const copy=phase6.tacticMessage;
     // Keep an already announced event intact and charged against real time.
     // Test a fixed synthetic warning, then check an actual queued pause.
     outing.warning={ready:999,redirected:false,point:{x:player.x+400,y:player.y}};
     const clock=outing.clock,now=outing.realClock;
     updateDirector(.1);
     const pending={stays:!!outing.warning,real:outing.realClock-now,move:outing.clock-clock,quiet:outing.woodlandQuiet};
     outing.warning=null;
     const start=outing.clock;
     updateDirector(.25);
     const pause={clock:outing.clock-start,real:outing.realClock,quiet:outing.woodlandQuiet,next:outing.next};
     steer(c);
     const once=outing.woodlandQuiet;
     // This bench uses director dt, not natural play; check .two full sec only.
     for(let i=0;i<7;i++)updateDirector(.25);
     const expired=Math.abs(outing.woodlandQuiet)<.0001;
     updateDirector(.05);
     const resumed=outing.clock>start;
     // Same combat path also recognizes a real nearby equipped chick
     // that rounds the same bush. Verify negatives before joint escape.
     phase5TriggerAmbush();
     const pair=phase5.encounter;
     const bird=chicks[0];
     Object.assign(bird,{x:brush.x+2,y:brush.y,health:50,atCoop:false,scouting:false});
     const holds=[];
     function follow(target){
       const fox=f(2,target);
       return phase4jSteer(fox,target.x,target.y);
     }
     bird.equipment=[];
     follow(bird);holds.push(!!pair.woodlandWitness);
     bird.equipment=[123];
     bird.atCoop=true;follow(bird);holds.push(!!pair.woodlandWitness);bird.atCoop=false;
     player.x=bird.x+106;follow(bird);holds.push(!!pair.woodlandWitness);
     move(brush);
     const watched=follow(bird);
     const earnedAlone=pair.woodlandUsed===true;
     steer(f(5));
     const earnedTogether=pair.woodlandQuiet===2;
     const pairCopy=phase6.tacticMessage;
     // Let two ordinary foxes acquire the only field chick themselves.
     // They must lose that same real target through updateFoxes, not
     // receive a scripted stun, target or contribution from the test.
     phase5TriggerAmbush();
     const ai=phase5.encounter,own=[f(6),f(7)];
     for(const hunter of own)Object.assign(hunter,{target:null,speed:125,hitFlash:0,stunnedFor:0,type:'normal'});
     foxes=own.slice();
     updateFoxes(.02);
     const live={targeted:own.every(h=>h.target===bird),quiet:ai.woodlandQuiet};
     return {brush:!!brush,wrongCredited,one,awarded,copy,pending,pause,once,expired,resumed,
       pair:{holds,watched,earnedAlone,earnedTogether,copy:pairCopy,live}};
   });
   assert.ok(r.brush);
   assert.equal(r.wrongCredited,false);assert.equal(r.one,false);assert.equal(r.awarded,2);
   assert.match(r.copy,/甩掉两只追兵/);
   assert.equal(r.pending.stays,true);assert.equal(r.pending.real,.1);assert.ok(r.pending.move>0);
   assert.equal(r.pending.quiet,2);assert.equal(r.pause.clock,0);
   assert.equal(r.pause.quiet,1.75);assert.equal(r.pause.next,0);
   assert.equal(r.once,1.75);assert.equal(r.expired,true);assert.equal(r.resumed,true);
   assert.deepEqual(r.pair.holds,[false,false,false]);assert.equal(r.pair.earnedAlone,false);
   assert.deepEqual(r.pair.watched,{x:0,y:0});assert.equal(r.pair.earnedTogether,true);
   assert.match(r.pair.copy,/小队甩掉两只追兵/);
   assert.deepEqual(r.pair.live,{targeted:true,quiet:2});
   assert.deepEqual(errors,[]);
   console.log('Woodland window follows two actual scripted-policy sight breaks; announced pack unaffected, only reinforcements 2s, one reward/egg',r);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
