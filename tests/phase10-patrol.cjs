'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const p=await browser.newPage();const faults=[];p.on('pageerror',e=>faults.push(e.message));
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#phase6Seed').fill('PATROL-CHECK');
  await p.locator('#startButton').click();
  const report=await p.evaluate(()=>{
   phase4j.solids=[];phase4j.mud=[];foxes=[];elapsed=10;
   Object.assign(player,{x:1730,y:1000,health:100,invulnerableFor:0});
   const egg={id:'test:2:short',x:2230,y:1000,route:'short',bonus:14};
   phase5.eggs=[egg];phase4f.pressure=66;
   phase10UpdatePatrol();
   const quiet=!phase5.patrol&&!foxes.length;
   phase5.deliveries=2;phase10UpdatePatrol();
   const warning=!!phase5.patrol&&ui.waveNotice.textContent.includes('巡哨');
   elapsed+=.85;phase10UpdatePatrol();const noSurprise=!foxes.length;
   elapsed+=.25;phase10UpdatePatrol();
   const scout=foxes[0],single=foxes.length===1&&scout.phase10Patrol&&scout.phase4gKind==='charger';
   const outside=distanceSquared(scout,player)>290**2;
   const advance=(fox,steps)=>{for(let i=0;i<steps;i++){elapsed+=.025;phase4gUpdateElite(fox,.025);}};
   const original={x:player.x,y:player.y};
   const setCharge=()=>{
     Object.assign(scout,{x:1730,y:1000,phase4gMode:'pursue',phase4gCooldown:0,stunnedFor:0});
     Object.assign(player,{x:1890,y:1000,health:100,invulnerableFor:0,phase8Vx:0,phase8Vy:0});
     advance(scout,1);
   };
   setCharge();const tell=scout.phase4gMode==='windup'&&scout.phase4gTelegraph.length>120;
   advance(scout,65);const hit=player.health<100;
   setCharge();player.y+=135;advance(scout,65);
   const sidestep=player.health===100;
   const stays=scout.phase4gMode==='recover';
   Object.assign(player,original);
   foxes=[];elapsed+=10;phase10UpdatePatrol();
   const noRepeat=!phase5.patrol&&egg.phase10Patrolled;
   const c=chicks[0],item=phase5AddItem('frost',1);
   phase5EquipItem(c,item.uid);phase5DispatchChick(c);
   const common={x:c.x+76,y:c.y,health:100,type:'normal'};
   foxes=[{...common,target:c},{...common,target:c}];
   const spare={...common};
   const split=nearestAvailableChick(spare)===null;
   const hunts=nearestAvailableChick({...common,type:'swift'})===c;
   player.x-=360;
   const isolated=nearestAvailableChick({...common})===c;
   return {quiet,warning,noSurprise,single,outside,tell,hit,sidestep,stays,noRepeat,split,hunts,isolated};
  });
  assert.deepEqual(report,Object.fromEntries(Object.keys(report).map(k=>[k,true])));
  assert.deepEqual(faults,[]);
  console.log(report);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
