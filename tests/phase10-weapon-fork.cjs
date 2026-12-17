'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:1024,height:768}});
  const faults=[];p.on('pageerror',e=>faults.push(e.message));
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#phase6Seed').fill('WEAPON-FORK');
  await p.locator('#startButton').click();
  await p.evaluate(()=>{player.level=5;showUpgradeChoices();});
  const cards=p.locator('.upgrade-choice');
  const ids=()=>cards.evaluateAll(xs=>xs.map(x=>x.dataset.upgrade));
  const initial=await ids();
  assert.equal(initial[0],'cold-mastery');assert.equal(initial[1],'end-cold-weapons');
  await p.locator('#rerollButton').click();
  const rolled=await ids();
  assert.deepEqual(rolled.slice(0,2),initial.slice(0,2));
  assert.notEqual(rolled[2],initial[2]);
  await p.locator('[data-upgrade="cold-mastery"]').click();
  const report=await p.evaluate(()=>{
    const sword={pledged:player.phase10ColdPledge,inGame:state==='playing',rank:skillLevel('cold-mastery')};
    activateGunWorldline();sword.blocksGun=!player.gunMode;
    const fresh=weapon=>{
      selectedWeapon=weapon;resetGame();state='playing';elapsed=10;
      Object.assign(player,{x:1100,y:1100});phase4j.solids=[];foxes=[];player.level=5;
    };
    const at=(x,y)=>({x:player.x+x,y:player.y+y,radius:12,speed:0,health:10000,maxHealth:10000,
        stunnedFor:0,hitFlash:0,type:'normal',xp:1,dead:false,carrying:null});
    function captureReload(){
      const colors=[];
      const round=roundedRectangle;
      roundedRectangle=(x,y,w,h,r,color)=>{
        if(x>player.x-24&&x<player.x+24&&y>=Math.round(player.y)+37&&y<Math.round(player.y)+43)colors.push([w,color]);
        round(x,y,w,h,r,color);
      };
      try{drawPlayer();}finally{roundedRectangle=round;}
      return colors;
    }
    const notGun=captureReload();
    const guns=[];
    for(const weapon of ['sword','spear','hammer']){
      fresh(weapon);activateGunWorldline();
      const kit=phase10GunKit(),empty=performGunAttack();
      assertBrowser(player.phase10Ammo===kit.rounds,'empty fire used ammo');
      const target=at(55,0);foxes=[target];
      for(let i=0;i<kit.rounds;i++)assertBrowser(performGunAttack(),'first magazine');
      const after=target.health,locked=performGunAttack();
      const starting=phase13ReloadProgress();
      const startMark=captureReload();
      elapsed+=kit.reload*.5;
      const halfway=phase13ReloadProgress();
      const halfMark=captureReload();
      assertBrowser(player.phase10Ammo===0&&target.health===after,'draw changes combat');
      const stillLocked=!performGunAttack();
      const stillEmpty=player.phase10Ammo===0;
      const hud=phase10GunDisplay(kit);
      elapsed=player.phase10ReloadAt+.01;
      const ready=phase13ReloadProgress();
      const readyMark=captureReload();
      Object.assign(target,{x:player.x+55,y:player.y});
      const resumed=performGunAttack(), damageAfter=target.health<after;
      guns.push({weapon,empty,locked,hud,resumed,damageAfter,starting,startMark,halfway,halfMark,stillLocked,stillEmpty,ready,readyMark,left:player.phase10Ammo,gone:!availableMechanismSkills().some(c=>c.id==='cold-mastery')});
    }
    fresh('spear');activateGunWorldline();
    const bull=at(62,0);foxes=[bull];player.spearCount=1;performRifleAttack();
    const one=10000-bull.health;
    const near=at(62,0);foxes=[near];player.spearCount=5;performRifleAttack();
    const five=10000-near.health;
    fresh('sword');activateGunWorldline();
    const blocked=at(75,0),visible=at(0,135);
    phase4j.solids=[{kind:'rock',x:player.x+37,y:player.y,r:16}];
    foxes=[blocked,visible];
    const saw=phase10GunTarget(200)===visible;
    return {sword,guns,one,five,saw,notGun};
    function assertBrowser(ok,why){if(!ok)throw Error(why);}
  });
  assert.deepEqual(report.notGun,[]);
  assert.deepEqual(report.sword,{pledged:true,inGame:true,rank:1,blocksGun:true});
  for(const [i,gun] of report.guns.entries()){
    assert.equal(gun.empty,false);
    assert.equal(gun.locked,false);
    assert.equal(gun.hud,'装填中');
    assert(gun.starting<1e-9&&Math.abs(gun.halfway-.5)<1e-9);
    assert.equal(gun.ready,null);assert.deepEqual(gun.readyMark,[]);
    assert.equal(gun.startMark[0][0],38);
    assert.equal(gun.halfMark.length,2);
    assert(Math.abs(gun.halfMark[1][0]-18)<1e-9);
    assert(gun.stillLocked&&gun.stillEmpty);
    assert(gun.resumed&&gun.damageAfter&&gun.gone);
    assert.equal(gun.left,3-i);
  }
  assert.equal(report.one,report.five,'a bigger rifle spread cannot stack on one fox');
  assert(report.saw,'a fox behind cover cannot preempt auto-aim');
  assert.deepEqual(faults,[]);
  console.log(report);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
