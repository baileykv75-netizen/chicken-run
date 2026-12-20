'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  const scenario=await page.evaluate(()=>{
   phase6Input.value='FARM-PR-01';
   document.querySelector('#startButton').click();
   elapsed=8;phase5.gold=25;
   phase4j.solids=[];phase4j.mud=[];phase4j.bushes=[];phase4jInvalidateGeometry();
   foxes=[];const yard=phase5Coop();
   Object.assign(player,yard);
   const recruit=(dx,hp,gear=false)=>{
    const c=phase4hCreateChick();
    Object.assign(c,{x:yard.x+dx,y:yard.y,health:hp,maxHealth:100,atCoop:true,carriedBy:null});
    chicks.push(c);let uid=null;
    if(gear){uid=phase5AddItem('armor').uid;if(!phase5EquipItem(c,uid))throw Error('gear');}
    c.atCoop=false;c.phase5Departing=false;
    return {c,uid};
   };
   const left=recruit(208,0).c,healthy=recruit(192,60).c,inside=recruit(58,0);
   const gear=recruit(194,0,true);
   const gold=phase5.gold;
   phase5Deliver();
   const inField={unarmed:!left.atCoop,healthy:healthy.atCoop,inside:inside.c.atCoop,
    insideHP:inside.c.health,armed:!gear.c.atCoop,hp:gear.c.health};
   const awayHint=phase6FinalEscortHint();
   const ox=gear.c.x;gear.c.x=yard.x+65;
   const insideHint=phase6FinalEscortHint();gear.c.x=ox;
   const beforeAbort=phase5RecallChick(gear.c);
   return {inField,beforeAbort,awayHint,insideHint,ids:{left:left.id,gear:gear.c.id,inside:inside.c.id},gear:gear.uid,gold};
  });
  assert.deepEqual(scenario.inField,{unarmed:true,healthy:true,inside:true,insideHP:0,armed:true,hp:0});
  assert.equal(scenario.beforeAbort,false);
  assert.match(scenario.awayHint,/扶起它/);assert.match(scenario.insideHint,/接回鸡棚/);
  await page.evaluate(()=>phase5ShopButton.click());
  const noRecall=page.locator('[data-action="recall:'+scenario.ids.gear+'"]');
  assert.equal(await noRecall.isDisabled(),true);
  assert.equal(await noRecall.textContent(),'待扶起');
  await page.locator('[data-action="select:'+scenario.ids.inside+'"]').tap();
  const deploy=page.locator('[data-action="deploy:'+scenario.ids.inside+'"]');
  assert.equal(await deploy.isDisabled(),true);
  await page.locator('[data-action="heal"]').tap();
  assert.equal(await deploy.isEnabled(),true);
  assert.equal(await page.evaluate(()=>phase5.gold),scenario.gold-20);
  await page.locator('[data-action="close"]').tap();
  const after=await page.evaluate(({gear,id})=>{
    const chick=phase5ChickById(id);
    Object.assign(player,{x:chick.x-25,y:chick.y});
    for(let i=0;i<31;i++)updateChicks(.05);
    const revived=chick.health;
    Object.assign(player,phase5Coop());
    const recalled=phase5RecallChick(chick);
    return {revived,recalled,atCoop:chick.atCoop,hp:chick.health,gear:phase5ChickHas(chick,'armor')[0]?.uid===gear};
  },{gear:scenario.gear,id:scenario.ids.gear});
  assert.deepEqual(after,{revived:15,recalled:true,atCoop:true,hp:15,gear:true});
  assert.deepEqual(errors,[]);
  console.log('The coop only auto-banks a fallen chick already inside its yard. Rescue, paid treatment and equipped recall remain distinct.',scenario.inField,after);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
