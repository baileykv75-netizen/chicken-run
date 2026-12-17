'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  await page.locator('#phase6Seed').fill('FARM-PR-02');
  await page.locator('#startButton').tap();
  const scenarios=await page.evaluate(()=>{
   const ward={x:1100,y:1300}, gunPos={x:1104,y:1328}, supportPos={x:1104,y:1277};
   function play(support,firstSupport,condition){
    resetGame();soundEnabled=false;elapsed=12;
    phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
    const c=chicks[0],other=phase4hCreateChick();
    Object.assign(other,{...phase5Coop(),atCoop:true,health:100,maxHealth:100});chicks.push(other);
    const gunner=firstSupport?other:c, opener=support==='same'?gunner:firstSupport?c:other;
    const gun=phase5AddItem('rotary'), tool=phase5AddItem(support==='same'?'frost':support);
    if(!phase5EquipItem(gunner,gun.uid)||!phase5EquipItem(opener,tool.uid)||
       !phase5DispatchChick(gunner)||opener!==gunner&&!phase5DispatchChick(opener))throw Error('loadout');
    Object.assign(player,ward);Object.assign(gunner,gunPos);
    if(opener!==gunner)Object.assign(opener,supportPos);
    if(condition==='down')opener.health=0;
    if(condition==='delayed')tool.cooldown=.08;
    if(condition==='far')opener.x-=490;
    if(condition==='held')opener.carriedBy={};
    const f={x:1134,y:1300,radius:14,type:'normal',health:200,maxHealth:200,stunnedFor:0,speed:100,xp:1,dead:false,target:player};
    if(support==='pulse')Object.assign(f,{phase4gKind:'charger',phase4gMode:'windup'});
    foxes=[f];phase5UpdateGearCombat(.016);
    const relaysBefore=typeof phase13TeamRelays==='undefined'?0:phase13TeamRelays;
    const label=phase5RolePings.at(-1)?.label||'';
    const report=phase5Debrief(false);
    const sample={health:f.health,shots:phase5RoleStats.damage,follow:phase13EscortCredits.get(gunner)?.punishes||0,team:phase5RoleStats.punishes,gunCd:Math.round(gun.cooldown*1000),supportCd:Math.round((tool.cooldown||0)*1000)};
    gun.cooldown=0;phase5UpdateGearCombat(.016);
    const relaysAfter=typeof phase13TeamRelays==='undefined'?0:phase13TeamRelays;
    return {relaysBefore,relaysAfter,label,report,penalty:!!(f.phase5OpeningUntil>elapsed),...sample,interrupt:phase5RoleStats.interrupts,
     freeze:Math.round(f.stunnedFor*100)};
   }
   return {gunFirst:play('frost',false),supportFirst:play('frost',true),same:play('same',false),
    armor:play('armor',false),armorFirst:play('armor',true),pulse:play('pulse',false),pulseFirst:play('pulse',true),
    down:play('frost',false,'down'),delayed:play('frost',false,'delayed'),far:play('frost',false,'far'),held:play('frost',false,'held')};
  });
  for(const key of ['gunFirst','supportFirst','same','armor','armorFirst','pulse','pulseFirst']){
   assert.equal(scenarios[key].team,1,key+JSON.stringify(scenarios[key]));
   assert.equal(scenarios[key].follow,1,'pursuit credited to actual gunner');
  }
  assert.deepEqual(scenarios.gunFirst,scenarios.supportFirst);
  const combat=({relaysBefore,relaysAfter,label,report,...rest})=>rest;
  assert.deepEqual(combat(scenarios.gunFirst),combat(scenarios.same));
  for(const key of ['gunFirst','supportFirst','armor','armorFirst','pulse','pulseFirst']){
   const value=scenarios[key];
   assert.equal(value.relaysBefore,1,'one real cross-chick relay');
   assert.equal(value.relaysAfter,1,'no duplicate relay on same opening');
   assert.match(value.label,/接力追击/);
   assert.match(value.report,/小鸡接力 1/);
  }
  assert.match(scenarios.gunFirst.report,/最近：冰霜法器 → 连发机铳/);
  assert.match(scenarios.armor.report,/最近：铁壁装甲 → 连发机铳/);
  assert.match(scenarios.pulse.report,/最近：雷电脉冲 → 连发机铳/);
  assert.equal(scenarios.same.relaysBefore,0);
  assert.doesNotMatch(scenarios.same.report,/小鸡接力/);
  assert.deepEqual(scenarios.armor,scenarios.armorFirst);
  assert.deepEqual(scenarios.pulse,scenarios.pulseFirst);
  assert.equal(scenarios.pulse.interrupt,1);
  for(const key of ['down','delayed','far','held']){
   assert.equal(scenarios[key].team,0,key);assert.equal(scenarios[key].health,187,key);
   assert.equal(scenarios[key].gunCd,scenarios.gunFirst.gunCd,'no free cooldown or extra bullet');
   assert.doesNotMatch(scenarios[key].report,/最近：|小鸡接力/);
  }
  assert.equal(scenarios.delayed.supportCd,64,'support cooldown ages once per tick');
  assert.deepEqual(errors,[]);
  console.log('Armor/frost/pulse feed rotary between equally positioned escorts regardless of arrival order. No duplicate actions or magical disabled support.',scenarios);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
