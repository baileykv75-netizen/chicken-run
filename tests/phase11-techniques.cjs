'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const faults=[];p.on('pageerror',e=>faults.push(e.message));
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#startButton').tap();
  await p.evaluate(()=>{
   player.phase10ColdPledge=true;player.level=8;
   showUpgradeChoices();
  });
  const ids=()=>p.locator('#upgradeChoices .upgrade-choice').evaluateAll(xs=>xs.map(x=>x.dataset.upgrade));
  const cards=await ids();
  assert.deepEqual(cards.slice(0,2),['tech-riposte','tech-escort']);
  assert.equal(cards.length,3);
  await p.locator('#rerollButton').tap();
  const next=await ids();
  assert.deepEqual(next.slice(0,2),cards.slice(0,2));
  assert.notEqual(next[2],cards[2]);
  await p.locator('[data-upgrade="tech-escort"]').tap();
  assert.equal(await p.evaluate(()=>player.phase11Technique),'tech-escort');
  const report=await p.evaluate(()=>{
    const fresh=(weapon,tech)=>{
      selectedWeapon=weapon;resetGame();state='playing';elapsed=10;
      Object.assign(player,{x:1100,y:1100,level:8,phase10ColdPledge:true,phase11Technique:tech});
      phase4j.solids=[];phase4jInvalidateGeometry();foxes=[];
    };
    const at=(x,y=0,extra={})=>({x:player.x+x,y:player.y+y,radius:12,speed:0,
      health:200,maxHealth:200,stunnedFor:0,hitFlash:0,type:'normal',xp:1,dead:false,...extra});
    const exposed=(x=75,y=0)=>at(x,y,{phase5OpeningUntil:elapsed+2});
    const hit=(foe,source=player)=>damageFox(foe,12,{x:1,y:0},0,0,source);
    const outcome={};
    for(const weapon of ['sword','spear','hammer']){
      fresh(weapon,'tech-riposte');
      let f=at(75), other=weapon==='spear'?at(234):weapon==='hammer'?at(90,69):at(152,19);
      const wrong=at(-80,20);foxes=[f,other,wrong];hit(f);
      outcome[weapon+'NeedsOpening']=other.health===200&&!player.phase11ReadyAt;
      f.phase5OpeningUntil=elapsed+1;hit(f);
      outcome[weapon+'Counters']=other.health<200&&wrong.health===200&&player.phase11ReadyAt===elapsed+4;
      const hp=other.health;hit(f);
      outcome[weapon+'Cooldown']=other.health===hp&&player.phase11Uses===1;
    }
    fresh('sword','tech-riposte');
    const f=exposed(),other=at(159);foxes=[f,other];
    phase4j.solids=[{kind:'rock',x:player.x+116,y:player.y,r:18}];phase4jInvalidateGeometry();hit(f);
    outcome.cover=other.health===200&&!player.phase11ReadyAt;
    phase4j.solids=[];phase4jInvalidateGeometry();hit(f,{x:player.x,y:player.y});
    outcome.noAllyProc=other.health===200&&!player.phase11ReadyAt;
    fresh('spear','tech-escort');
    let starter=chicks[0],biter=at(164,42),edge=exposed(74),otherRunner=at(133,36,{target:player});
    foxes=[biter,otherRunner,edge];hit(edge);
    outcome.noWard=foxes[0].health===200&&!player.phase11ReadyAt;
    Object.assign(starter,{x:player.x+125,y:player.y+35,atCoop:false,health:46});
    biter.target=starter;
    hit(edge);
    outcome.ward=biter.health<200&&biter.stunnedFor>.3&&starter.health===46&&otherRunner.health===200&&player.phase11ReadyAt===elapsed+6;
    outcome.debrief=phase5Debrief(true).includes('替队友断后 1 次');
    fresh('spear','tech-escort');
    starter=chicks[0];Object.assign(starter,{x:player.x+125,y:player.y+35,atCoop:false,health:46});
    edge=exposed(74);
    const decoyHunter=at(132,35,{target:{phase5Dummy:true,x:player.x+140,y:player.y}});
    const missed=at(166,35,{phase4gKind:'stalker',phase4gMode:'recover',phase8PounceTarget:starter});
    const patrol=at(156,39,{phase4gKind:'charger',phase4gMode:'pursue',phase10Patrol:true});
    foxes=[decoyHunter,patrol,missed,edge];hit(edge);
    outcome.waitForRealThreat=[decoyHunter,patrol,missed].every(x=>x.health===200)&&!player.phase11ReadyAt;
    missed.phase4gMode='stalkTell';missed.phase4gTelegraph={dir:{x:-1,y:0},length:90};missed.phase4gClock=.31;
    const hunter=at(127,36,{target:starter});
    foxes.push(hunter);
    hit(edge);
    outcome.lockedPounce=missed.health<200&&missed.stunnedFor>.3&&hunter.health===200&&
      decoyHunter.health===200&&patrol.health===200&&player.phase11ReadyAt===elapsed+6;
    outcome.cancelsLunge=missed.phase4gMode==='recover'&&missed.phase4gClock===0&&
      !missed.phase8PounceTarget&&!missed.phase4gTelegraph;
    fresh('sword',undefined);player.health=22;
    outcome.healBeforeTechnique=!buildUpgradeChoices().some(c=>c.id.startsWith('tech-'));
    player.health=100;player.cauldronReady=true;
    outcome.oldOverlimitFirst=buildUpgradeChoices().slice(0,2).every(c=>!c.id.startsWith('tech-'));
    fresh('hammer',undefined);player.phase10ColdPledge=false;activateGunWorldline();
    outcome.gunsUnchanged=player.gunMode&&!buildUpgradeChoices().some(c=>c.id.startsWith('tech-'));
    return outcome;
  });
  assert.deepEqual(report,Object.fromEntries(Object.keys(report).map(k=>[k,true])));
  assert.deepEqual(faults,[]);
  console.log('Cold technique choices:',report);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
