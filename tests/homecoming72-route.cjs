// A stale/casual hit can't forge a ford break; a paid-for pause cannot move a
// marked pack. Real DOM and director in offline Chromium, controlled fields.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:390,height:800},hasTouch:true});
  const faults=[],network=[];
  p.on('pageerror',e=>faults.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await p.goto(pathToFileURL(resolve(process.argv[2])).href);
  await p.locator('#phase6Seed').fill('FARM-MEADOW');
  await p.locator('#startButton').tap();
  const actual=await p.evaluate(()=>{
    const woods=phase5.eggs.find(e=>e.route==='cover'),ford=phase5.eggs.find(e=>e.route==='risk');
    phase5.trails.cover=3;player.health=player.maxHealth*.69;
    const coopTip=phase20CoopRouteTip(),mapTip=phase10RouteOffer(woods);
    player.health=player.maxHealth;
    Object.assign(player,{x:woods.x,y:woods.y});
    phase5.carried=woods;phase5TriggerAmbush();
    const hot=phase5.encounter,tail=hot.plan.spawns.find(e=>e.cutback);
    hot.next=hot.plan.spawns.indexOf(tail);hot.clock=tail.at+.01;spawnTimer=10;
    updateDirector(.02);
    const hotTell=ui.waveNotice.textContent,hotWait=hot.warning?.ready-hot.realClock;
    const walks=hot.next===hot.plan.spawns.indexOf(tail)&&!!hot.warning;
    Object.assign(player,{x:ford.x,y:ford.y});
    phase5.carried=ford;phase5TriggerAmbush();
    const outing=phase5.encounter,point={x:player.x-330,y:player.y};
    const leader=(run,pack=0)=>({x:player.x-25,y:player.y,health:90,maxHealth:90,xp:1,dead:false,
      phase6Run:run,phase6Order:{role:'pincer',first:true,pack},type:'normal'});
    const member=(pack)=>({x:player.x-30,y:player.y,health:90,maxHealth:90,radius:14,speed:120,
      phase6Run:phase5.runs,phase6Order:{role:'pincer',pack,first:false},type:'normal'});
    phase4j.solids=[];phase4j.mud=[];phase4jInvalidateGeometry();
    const ally=member(0),outside=member(3);
    foxes=[ally,outside];spawnTimer=10;
    damageFox(leader(phase5.runs),2,{x:1,y:0},0,.4);
    const didNotBuyByHit=!outing.fordQuiet&&!ford.phase10Bounty;
    defeatFox(leader(phase5.runs-1));
    const noStale=!outing.fordQuiet&&!ford.phase10Bounty;
    phase13AnnouncePack(outing,point);
    const warning=outing.warning;
    defeatFox(leader(phase5.runs));
    const earned=outing.fordQuiet,copy=phase6.tacticMessage;
    updateDirector(.25);
    const kept=outing.warning===warning&&outing.warning.point===point&&outing.fordQuiet===earned&&outing.clock>0;
    const living=ally.health===90&&outside.health===90&&foxes.includes(ally)&&foxes.includes(outside);
    const stunned=ally.stunnedFor>=1.6&&!outside.stunnedFor;
    outing.warning=null;
    const start=outing.clock;
    updateDirector(.25);
    const waiting=outing.clock===start&&outing.fordQuiet===1.25;
    defeatFox(leader(phase5.runs,1));
    const noStack=outing.fordQuiet===1.25;
    for(let i=0;i<5;i++)updateDirector(.25);
    const expired=outing.fordQuiet===0&&outing.clock===start;
    updateDirector(.05);
    const resumed=outing.clock>start;
    return {coopTip,mapTip,hotTell,hotWait,walks,didNotBuyByHit,noStale,earned,copy,kept,living,stunned,waiting,noStack,expired,resumed,marked:ford.phase10Bounty};
  });
  assert.match(actual.coopTip,/林隙末队会换侧.*近径/);
  assert.match(actual.mapTip,/末队会换侧截路/);
  assert.match(actual.hotTell,/林隙末队换侧/);
  assert.equal(actual.hotWait,.95);
  assert.equal(actual.earned,1.5);
  assert.match(actual.copy,/未预警援军晚 1.5 秒/);
  for(const key of ['walks','didNotBuyByHit','noStale','kept','living','stunned','waiting','noStack','expired','resumed','marked'])assert.equal(actual[key],true,key);
  assert.deepEqual(network,[]);assert.deepEqual(faults,[]);
  console.log('Woodland reverse tell and ford earned gap:',actual);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
