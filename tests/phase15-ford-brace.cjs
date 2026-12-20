// A single optional risk-route counter. Actual shared hit path, no separate
// debug combat: front vs side, windup and regular route damage.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  const proof=await page.evaluate(()=>{
   document.querySelector('#startButton').click();elapsed=10;
   Object.assign(player,{x:1580,y:1300});phase4j.solids=[];phase4jInvalidateGeometry();
   phase5.runs=6;
   const order={first:true,role:'pincer',pack:0},risk={id:'test',route:'risk'};
   phase5.carried=risk;
   const foe=(type='brute')=>({x:1500,y:1300,type,health:1000,maxHealth:1000,speed:150,radius:18,stunnedFor:0,hitFlash:0,phase5Ambush:true,phase6Run:6,phase6Order:order,xp:1});
   const leader=foe(),other=foe(),ordinary=foe('normal'),old=foe();old.phase6Run=5;
   foxes=[leader];phase5.encounter={route:'risk'};
   const recover=(f)=>{f.health=1000;f.x=1500;f.y=1300;f.stunnedFor=0;};
   const hit=(f,source=player,stun=0)=>{recover(f);damageFox(f,40,{x:1,y:0},0,stun,source);return 1000-f.health;};
   const maybe=(f,progress,pressure)=>typeof phase15PrepBrace==='function'&&phase15PrepBrace(f,phase5.encounter,progress,pressure);
   const rejects=[maybe(leader,3,89),maybe(leader,5,65.9),maybe(ordinary,5,85),maybe(old,5,85)];
   const prep=maybe(leader,5,85),second=maybe(other,5,85);
   const front=hit(leader),frontControl=hit(leader,player,.65),stagger=leader.stunnedFor;
   const back=hit(leader,{x:1430,y:1300}),side=hit(leader,{x:1500,y:1375});
   recover(leader);Object.assign(player,{x:1430,y:1300});
   let turn=null;if(typeof phase15TurnBrace==='function'){phase15TurnBrace(leader,.5);turn=leader.phase15BraceYaw;}
   Object.assign(player,{x:1573,y:1300});
   leader.phase8BruteTell={x:1500,y:1300,dx:1,dy:0,left:.5,profile:PHASE12_BRUTE_HEAD};
   const tell=hit(leader);
   leader.phase8BruteTell=null;
   leader.phase8BruteReady=elapsed+.5;
   const after=hit(leader);
   leader.phase8BruteReady=0;
   phase5.carried=null;
   const afterBank=hit(leader);
   phase5.carried={route:'short'};phase5.encounter={route:'short'};
   const short=maybe(other,5,85),regular=hit(other);
   return {rejects,prep,second,front,frontControl,back,side,turn,tell,after,afterBank,short,regular,stagger};
  });
  console.log('Ford head counter',JSON.stringify(proof));
  assert.deepEqual(proof.rejects,[false,false,false,false]);
  assert.equal(proof.prep,true);assert.equal(proof.second,false);assert.equal(proof.short,false);
  assert.deepEqual([proof.front,proof.frontControl,proof.back,proof.side,proof.tell,proof.after,proof.afterBank,proof.regular],[26,26,40,40,40,40,40,40]);
  assert.ok(Math.abs(proof.turn-.675)<.0001);
  assert.ok(proof.stagger>=.65);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
