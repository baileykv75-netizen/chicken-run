'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},offline:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('[data-weapon=spear]').click();
  await p.locator('#startButton').click();
  const choices=await p.evaluate(()=>{
    player.phase10ColdPledge=true;player.level=8;foxes=[];
    showUpgradeChoices();
    return {cards:stage4bLastChoices,reroll:buildUpgradeChoices(new Set(stage4bLastChoices)).map(c=>c.id)};
  });
  assert.deepEqual(choices.cards,['tech-riposte','tech-escort','tech-angle-spear']);
  assert.ok(!choices.reroll.includes('tech-angle-spear'));
  await p.locator('[data-upgrade=tech-angle-spear]').click();
  const result=await p.evaluate(()=>{
    function run(shift,wall=false,volley=1,tech='tech-angle-spear'){
      Object.assign(player,{x:1400,y:1300,attackRange:306,projectileSpeed:620,spearBusy:false,spearCount:volley,
        spearThrows:0,dashEvery:0,phase11Technique:tech,phase11Uses:0,phase10ColdPledge:true,maxPierce:5});
      phase4j.solids=[];phase4jInvalidateGeometry();
      const mk=(x,y)=>({x,y,radius:12,health:1000,maxHealth:1000,stunnedFor:0,type:'normal',dead:false,xp:0});
      const aim=mk(1630,1300);
      const bend=[mk(1660,1320),mk(1606,1337),mk(1510,1377)];
      const fallback=mk(1520,1300);
      spearShots=[];foxes=[aim];const threw=performSpearAttack();
      if(wall){phase4j.solids=[{kind:'rock',x:1550,y:1352,r:15}];phase4jInvalidateGeometry();}
      const central=spearShots[0];const wing=spearShots[1];
      foxes=[];
      const dt=1/60;
      for(let i=0;i<30;i++){
        elapsed+=dt;player.y=1300+shift*(i+1)/30;
        updateSpearShots(dt);
      }
      const saved=central.angleReturn;
      const firstEnd=saved?[saved.x,saved.y]:null;
      foxes=[...bend,fallback];
      for(let i=0;i<90&&player.spearBusy;i++){
        elapsed+=dt;player.y=(i===0?1300-shift:1300+shift);
        updateSpearShots(dt);
      }
      return {threw,firstEnd,unchanged:saved?firstEnd[0]===saved.x&&firstEnd[1]===saved.y:true,wing:!!wing?.angleReturn,
        credit:player.phase11Uses,counts:bend.map(x=>1000-x.health),normal:1000-fallback.health,
        resolved:!player.spearBusy&&spearShots.length===0,centerHits:central.pierceBack};
    }
    const active=run(112),still=run(0),small=run(42),blocked=run(112,true),mirror=run(-112),volley=run(112,false,3),defaultSpear=run(112,false,1,'tech-riposte');
    const record=phase6Build();
    return {active,still,small,blocked,mirror,volley,defaultSpear,record};
  });
  for(const fixture of Object.values(result).filter(x=>typeof x==='object'))assert.ok(fixture.threw&&fixture.resolved,JSON.stringify(result));
  assert.deepEqual(result.active.firstEnd,[1400,1412]);
  assert.deepEqual(result.mirror.firstEnd,[1400,1188]);
  assert.ok(result.active.unchanged&&result.active.credit===1&&result.active.centerHits===2&&result.active.normal===0,JSON.stringify(result));
  assert.ok(result.active.counts[0]>0&&result.active.counts[1]>0&&result.active.counts[2]===0,JSON.stringify(result));
  for(const k of ['still','small','blocked','defaultSpear'])assert.equal(result[k].firstEnd,null,JSON.stringify(result));
  assert.ok(result.still.normal>0&&result.still.credit===0&&!result.volley.wing);
  assert.equal(result.record,'cold');
  assert.deepEqual(errors,[]);
  console.log('Angle spear: real draft, positional split, mirrored fixed return, capacity two, wall and legacy fallback',JSON.stringify(result));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
