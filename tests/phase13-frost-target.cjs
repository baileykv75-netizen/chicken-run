'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  const got=await page.evaluate(()=>{
   phase6Input.value='FARM-PR-02';document.querySelector('#startButton').click();soundEnabled=false;
   elapsed=12;phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
   const c=chicks[0];c.trainingLevel=2;
   const frost=phase5AddItem('frost');
   if(!phase5EquipItem(c,frost.uid)||!phase5DispatchChick(c))throw Error('fixture gear');
   Object.assign(c,{x:1100,y:1300});Object.assign(player,{x:1120,y:1300});
   const foe=(d,extra={})=>({x:c.x+d,y:c.y,radius:14,type:'normal',health:200,maxHealth:200,
    stunnedFor:0,speed:100,xp:1,dead:false,...extra});
   const prior=()=>foe(42,{stunnedFor:.43,phase5OpeningUntil:elapsed+.98});
   function cast(list,{reset=true}={}){
    if(reset)frost.cooldown=0;
    const before=phase5RoleStats.interrupts;foxes=list;
    phase5UpdateGearCombat(.016);
    return {cooldown:Math.round(frost.cooldown*100),interrupts:phase5RoleStats.interrupts-before,
     foxes:list.map(f=>[Math.round(f.stunnedFor*100),!!(f.phase5OpeningUntil>elapsed),f.health,f.phase4gMode??null])};
   }
   const pounce=()=>foe(-110,{phase4gKind:'stalker',phase4gMode:'pounce'});
   const spent=cast([prior(),pounce()]);
   const arc=cast([prior(),foe(-110)]);
   const timeslow=cast([foe(48,{stunnedFor:.54}),foe(-43)]);
   const tell=cast([foe(54,{stunnedFor:.40,phase5OpeningUntil:elapsed+.9,phase4gKind:'charger',phase4gMode:'windup'})]);
   const inFlight=cast([foe(54,{phase4gKind:'stalker',phase4gMode:'pounce'})]);
   const same=foe(62);
   const initial=cast([same]);
   elapsed+=.41;same.stunnedFor=0;
   const gap=cast([same]);
   elapsed+=.24;same.stunnedFor=0;
   const afterGap=cast([same]);
   frost.level=2;
   const upgraded=cast([prior(),pounce()]);
   return {spent,arc,timeslow,tell,inFlight,initial,gap,afterGap,upgraded};
  });
  assert.deepEqual(got.spent,{cooldown:0,interrupts:0,foxes:[[43,true,200,null],[0,false,200,'pounce']]},'white gear must not spend cooldown on wholly redundant effect');
  assert.deepEqual(got.arc,{cooldown:220,interrupts:0,foxes:[[43,true,200,null],[39,true,200,null]]});
  assert.deepEqual(got.timeslow,{cooldown:220,interrupts:0,foxes:[[54,true,200,null],[39,true,200,null]]},'adding an opening still counts');
  assert.deepEqual(got.tell,{cooldown:220,interrupts:1,foxes:[[40,true,200,'recover']]});
  assert.deepEqual(got.inFlight,{cooldown:0,interrupts:0,foxes:[[0,false,200,'pounce']]});
  assert.equal(got.initial.cooldown,220);assert.equal(got.gap.cooldown,0);assert.equal(got.afterGap.cooldown,220);
  assert.deepEqual(got.upgraded,{cooldown:194,interrupts:0,foxes:[[47,true,188,null],[0,false,200,'pounce']]},'green gear retains damage and original freeze');
  assert.deepEqual(errors,[]);
  console.log('White frost retargets a live lane, skips redundant cooldown, keeps genuine openings, and allows a recovery window',got);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
