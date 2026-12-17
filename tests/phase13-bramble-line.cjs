'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const faults=[];page.on('pageerror',e=>faults.push(e.message));
  await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await page.locator('#phase6Seed').fill('RESCUE-TRAIL');
  await page.locator('#startButton').tap();
  const result=await page.evaluate(()=>{
   phase4j.solids=[];phase4j.mud=[];elapsed=20;
   const escort=chicks[0],a=phase5AddItem('bramble-line',1),b=phase5AddItem('bramble-line',1);
   const equipped=phase5EquipItem(escort,a.uid)&&phase5EquipItem(escort,b.uid)&&phase5DispatchChick(escort);
   Object.assign(escort,{x:1000,y:700});
   Object.assign(player,{x:990,y:710});
   const victim={id:1001,x:1120,y:700,health:0,atCoop:false,downedFor:0,invulnerableFor:0};
   chicks.push(victim);
   const start=1120;
   const f={x:start,y:700,radius:14,speed:100,type:'normal',health:200,maxHealth:200,stunnedFor:0,hitFlash:0,dead:false};
   foxes=[f];
   phase5UpdateGearCombat(.016);
   const savesCooldown=a.cooldown===0&&b.cooldown===0&&phase5RoleStats.snares===0;
   phase5TryAttackChick(f,victim);
   phase5UpdateGearCombat(.016);
   const waitsDuringPickup=f.carrying===victim&&a.cooldown===0&&b.cooldown===0;
   // Certified open straight lane, still using the production capture mover.
   f.phase4jEscape={target:{x:1550,y:700},path:[{x:1550,y:700}],stuckFor:0};
   f.phase4jPickupFor=0;
   phase4j.solids=[{kind:'rock',x:1060,y:700,r:21}];
   phase5UpdateGearCombat(.016);
   const blocked=a.cooldown===0&&b.cooldown===0;
   phase4j.solids=[];
   player.x=700;
   phase5UpdateGearCombat(.016);
   const guardianMustBeNear=a.cooldown===0&&b.cooldown===0;
   player.x=990;escort.atCoop=true;
   phase5UpdateGearCombat(.016);
   const requiresDeployment=a.cooldown===0&&b.cooldown===0;
   escort.atCoop=false;f.phase4gKind='boss';
   phase5UpdateGearCombat(.016);
   const noBoss=a.cooldown===0&&b.cooldown===0;
   f.phase4gKind=null;
   phase5UpdateGearCombat(.016);
   const fired=a.cooldown===8&&b.cooldown===0&&phase5RoleStats.snares===1&&phase5RoleStats.damage===0&&
    phase10SquadSignals.get(escort)?.item==='bramble-line'&&f.health===200&&f.stunnedFor===0;
   for(let i=0;i<60;i++){elapsed+=1/60;phase4jUpdateCarryingFox(f,1/60);}
   const slowed=Math.round((f.x-start)*100)/100;
   const stillCarried=f.carrying===victim&&victim.carriedBy===f&&phase5RunStats.rescued===0;
   // The unused duplicate cannot reset the timer, even after it wears off.
   elapsed=22;phase5UpdateGearCombat(.016);
   const noStack=b.cooldown===0&&phase5RoleStats.snares===1;
   const before=f.x;phase4jUpdateCarryingFox(f,.25);
   const resumed=Math.round((f.x-before)*100)/100;
   player.x=f.x-30;
   drawWorld();
   const receipts=phase10BankSquadTrip()==='截逃 1'&&phase10BankSquadTrip()==='';
   damageFox(f,30,{x:1,y:0},12,.7);
   const rescued=victim.health===18&&!victim.carriedBy&&!f.carrying&&f.health===170&&phase5RunStats.rescued===1;
   victim.health=0;victim.invulnerableFor=0;
   phase5TryAttackChick(f,victim);
   const resetForNewCapture=f.carrying===victim&&f.phase13SnareUntil===0;
   escort.x=player.x;
   f.phase4jPickupFor=0;
   phase5UpdateGearCombat(.016);
   const freshSnare=b.cooldown===8&&phase5RoleStats.snares===2;
   const shopOnly=!PHASE5_LOOT_GEAR.some(item=>item.id==='bramble-line')&&PHASE5_LOOT_GEAR.length===26;
   return {shopOnly,equipped,savesCooldown,waitsDuringPickup,blocked,guardianMustBeNear,requiresDeployment,noBoss,fired,
     slowed,stillCarried,noStack,resumed,receipts,rescued,resetForNewCapture,freshSnare};
  });
  assert.deepEqual(result,{
   shopOnly:true,equipped:true,savesCooldown:true,waitsDuringPickup:true,blocked:true,guardianMustBeNear:true,
   requiresDeployment:true,noBoss:true,fired:true,slowed:48.6,stillCarried:true,noStack:true,resumed:27,
   receipts:true,rescued:true,resetForNewCapture:true,freshSnare:true
  });
  assert.deepEqual(faults,[]);
  console.log('Bramble line: actual capture movement, LOS, deployment, slot stacking, expiry, rescue and receipt passed',result);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
