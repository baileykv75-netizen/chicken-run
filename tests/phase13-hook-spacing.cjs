'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:390,height:740},offline:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
  await p.goto(pathToFileURL(resolve(process.argv[2])).href);
  const got=await p.evaluate(()=>{
    phase6Input.value='FARM-PR-02';
    document.querySelector('[data-weapon=hammer]').click();
    document.querySelector('#startButton').click();
    soundEnabled=false;elapsed=3;
    phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
    const c=chicks[0];
    const item=phase5AddItem('hookbow');
    if(!phase5EquipItem(c,item.uid)||!phase5DispatchChick(c))throw Error('gear arrangement');
    const worker=(x,y,extra={})=>({x,y,health:240,maxHealth:240,type:'normal',radius:14,
      phase5OpeningUntil:elapsed+1,stunnedFor:0,speed:100,xp:1,dead:false,hitFlash:0,...extra});
    const field=(px=1098,py=1100)=>{
      Object.assign(c,{x:1000,y:1100});
      Object.assign(player,{x:px,y:py});
      const f=worker(1160,1100);
      foxes=[f];item.cooldown=0;
      return f;
    };
    const first=field();
    phase5UpdateGearCombat(1/60);
    const guardian={moved:1160-first.x,range:first.x-player.x,damage:240-first.health,
      controls:phase5RoleStats.controls,cd:item.cooldown,to:phase10SquadSignals.get(c)?.toX};
    const second=field(1090,1220);phase5UpdateGearCombat(1/60);
    const open={moved:1160-second.x,controls:phase5RoleStats.controls};
    const third=field(1128,1100);phase5UpdateGearCombat(1/60);
    const noSpend={moved:1160-third.x,cd:item.cooldown,controls:phase5RoleStats.controls};
    const fourth=field(1166,1100);phase5UpdateGearCombat(1/60);
    const pulledAway={moved:1160-fourth.x,gap:Math.abs(fourth.x-player.x)};
    const ward={...c,id:10,x:1098,y:1100,health:0,atCoop:false,equipment:[]};
    chicks.push(ward);
    const fifth=field(1000,1130);phase5UpdateGearCombat(1/60);
    const downed={moved:1160-fifth.x,range:Math.abs(fifth.x-ward.x)};
    ward.atCoop=true;
    const sixth=field(1000,1130);phase5UpdateGearCombat(1/60);
    const atHome={moved:1160-sixth.x};
    const guarded=field(1128,1100), alternate=worker(1000,1265);
    foxes.push(alternate);phase5UpdateGearCombat(1/60);
    const fallback={guarded:guarded.x,alternate:alternate.y,cd:item.cooldown};
    return {guardian,open,noSpend,pulledAway,downed,atHome,fallback,body:player.radius+first.radius+2};
  });
  assert.ok(got.guardian.moved>=12&&got.guardian.moved<72&&got.guardian.range>got.body,JSON.stringify(got));
  assert.equal(got.guardian.damage,0);assert.equal(got.guardian.controls,1);
  assert.equal(got.guardian.cd,3.1);assert.equal(got.guardian.to,1160-got.guardian.moved);
  assert.deepEqual(got.open,{moved:72,controls:2});
  assert.deepEqual(got.noSpend,{moved:0,cd:0,controls:2});
  assert.deepEqual(got.pulledAway,{moved:72,gap:78});
  assert.ok(got.downed.moved>=12&&got.downed.moved<72&&got.downed.range>24);
  assert.deepEqual(got.atHome,{moved:72});
  assert.deepEqual(got.fallback,{guarded:1160,alternate:1193,cd:3.1});
  assert.deepEqual(errors,[]);
  console.log('Hookbow preserves retaliation range without dragging foxes onto the rescue line',got);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
