'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true});
  await page.addInitScript(()=>{const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:r(f);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  await page.locator('#phase6Seed').fill('FARM-MEADOW');
  await page.locator('#startButton').click();
  const report=await page.evaluate(()=>{
   const original=phase5ChickItems;
   let reads=0,filters=0;
   phase5ChickItems=function(chick){reads++;return original(chick);};
   Math.random=ChickRoutes.rng('escort-alloc-fix');
   elapsed=27;
   const loaded=chicks[0], empty=phase4hCreateChick(), invalid=phase4hCreateChick(), stored=phase4hCreateChick(), lost=phase4hCreateChick();
   const it=phase5AddItem('armor');
   if(!phase5EquipItem(loaded,it.uid)||!phase5DispatchChick(loaded))throw Error('setup');
   const expected=()=>[loaded,empty,invalid].map(c=>[+c.x.toFixed(6),+c.y.toFixed(6),+c.health.toFixed(6)]);
   for(const [i,c] of [loaded,empty,invalid,stored,lost].entries())
      Object.assign(c,{x:1000,y:900+i*35,atCoop:i>=3,lost:i===4,equipment:i===0?[it.uid]:i===2?[90000]:[],wanderAngle:.5});
   chicks=[loaded,empty,invalid,stored,lost];
   chicks.filter=function(...args){filters++;return Array.prototype.filter.call(this,...args);};
   foxes=[];phase4j.solids=[];phase4j.mud=[];phase4jInvalidateGeometry();
   Object.assign(player,{x:1280,y:940});
   const frame=()=>{elapsed+=1/60;updateChicks(1/60);};
   frame();const first=reads, roster=filters;reads=0;
   const tracking=[];
   let num=0;
   for(let i=0;i<90;i++){
    Object.assign(player,{x:1280+(i%30)*2,y:940+21*Math.sin(i/12)});
    frame();num+=phase5SafeCount();if(i%9===0)tracking.push(expected());
   }
   const movementReads=reads,countFilters=filters-roster-90; // base movement roster filter remains
   // Inventory addition, in-place slot edits, replacement, and emptied bag.
   const guns=phase5AddItem('rotary');
   loaded.equipment.push(guns.uid);
   const warmed=phase8CombatLoadout(loaded).slots.length;
   loaded.equipment[0]=90001;
   const count=()=>original(loaded).length;
   const expectedLive=[count()];frame();
   phase5Arsenal.items=phase5Arsenal.items.filter(p=>p.uid!==guns.uid);
   expectedLive.push(count());frame();
   loaded.equipment.length=0;expectedLive.push(count());frame();
   const current=phase8CombatLoadout(loaded).count;
   return {first,movementReads,countFilters,num,tracking,warmed,expectedLive,current,storedStill:stored.x===1000&&stored.y===1005};
  });
  console.log(JSON.stringify(report));
  assert.equal(report.num,90);
  assert.deepEqual([report.warmed,report.expectedLive,report.storedStill],[2,[1,0,0],true]);
  assert.equal(report.movementReads,0,'movement must not rebuild an equipment array every tick');
  assert.equal(report.countFilters,0,'home count must not allocate a roster clone');
  assert.equal(report.current,0);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
