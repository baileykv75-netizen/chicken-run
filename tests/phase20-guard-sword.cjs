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
  await p.locator('[data-weapon=sword]').click();
  await p.locator('#startButton').click();
  const choices=await p.evaluate(()=>{
    player.phase10ColdPledge=true;player.level=8;foxes=[];
    showUpgradeChoices();
    return {cards:stage4bLastChoices,reroll:buildUpgradeChoices(new Set(stage4bLastChoices)).map(c=>c.id)};
  });
  assert.deepEqual(choices.cards,['tech-riposte','tech-escort','tech-guard-sword']);
  assert.ok(!choices.reroll.includes('tech-guard-sword'));
  await p.locator('[data-upgrade=tech-guard-sword]').click();
  const result=await p.evaluate(()=>{
    function run(opt={}){
      Object.assign(player,{x:1400,y:1300,attackRange:90,attackDamage:70,knockback:28,phase20GuardStill:0,phase11Uses:0,
        phase11ReadyAt:opt.cool?elapsed+1:0,invulnerableFor:0,swordRhythm:0});
      phase4j.solids=opt.wall?[{kind:'rock',x:1439,y:1300,r:13}]:[];phase4jInvalidateGeometry();
      const mk=(x,y)=>({x,y,radius:14,health:1000,maxHealth:1000,stunnedFor:0,type:'normal',dead:false,xp:0});
      const foe=mk(1476,1300),other=mk(1450,1328),nearThreat=mk(1476,1331);
      Object.assign(foe,{phase4gMode:opt.dash?'dash':opt.stalk?'stalkTell':'windup',phase4gKind:opt.stalk?'stalker':'charger',
        phase4gTelegraph:{dir:{x:opt.wrong?1:-1,y:0},length:120},phase4gChargeStart:{x:foe.x,y:foe.y},
        phase8PounceTarget:opt.chick?{x:1380,y:1300}:null});
      Object.assign(nearThreat,{phase4gMode:'windup',phase4gKind:'charger',
        phase4gTelegraph:{dir:{x:-.9,y:-.4},length:120},phase4gChargeStart:{x:nearThreat.x,y:nearThreat.y}});
      if(opt.brute){
        foe.type='brute';foe.phase4gKind=null;foe.phase4gMode=null;
        foe.phase8BruteTell={x:foe.x,y:foe.y,dx:-1,dy:0,left:.4};
      }
      foxes=opt.two?[foe,other,nearThreat]:[foe,other];
      for(let i=0;i<(opt.short?9:16);i++)phase20GuardStance({x:opt.moving?1:0,y:0},1/60);
      const selected=phase20GuardTarget()===foe;
      const early=phase20GuardCanAdvance(.12),outsideWindow=phase20GuardCanAdvance(.16);
      let swung;
      if(opt.early){
        attackTimer=.12;
        joystick.x=joystick.y=0;
        update(1/60);
        const after=foe.health;
        update(1/60);
        swung=after<1000&&after===foe.health&&attackTimer>player.attackInterval*.9;
      }else swung=performSwordAttack(!!opt.extra);
      return {selected,swung,early,outsideWindow,uses:player.phase11Uses,mode:foe.phase4gMode,otherHits:1000-other.health,
        foeHits:1000-foe.health,open:phase5Exposed(foe),invulnerable:player.invulnerableFor,brute:!!foe.phase8BruteTell,
        otherMode:nearThreat.phase4gMode,swordRhythm:player.swordRhythm,record:phase6Build()};
    }
    const baseTone=playTone,tones=[];
    playTone=(frequency,...rest)=>{tones.push(frequency);return baseTone(frequency,...rest);};
    try{
      return Object.fromEntries([['active',{two:true}],['earlyTiming',{two:true,early:true}],['brute',{brute:true}],['stalk',{stalk:true}],['chick',{stalk:true,chick:true}],
        ['dash',{dash:true}],['wrong',{wrong:true}],['covered',{wall:true}],['moving',{moving:true}],['short',{short:true}],
        ['cool',{cool:true}],['extra',{extra:true}]].map(([name,opt])=>{
          tones.length=0;
          return [name,{...run(opt),newCue:tones.filter(f=>f===710).length}];
        }));
    }finally{playTone=baseTone;}
  });
  for(const k of ['active','earlyTiming','brute','stalk']){
    const x=result[k];
    assert.ok(x.selected&&x.swung&&x.uses===1&&x.open&&x.foeHits>0&&x.foeHits<60);
    assert.equal(x.otherHits,0);assert.equal(x.invulnerable,0);assert.equal(x.brute,false);assert.equal(x.otherMode,'windup');
    assert.equal(x.record,'guard-sword');assert.equal(x.early,true);assert.equal(x.outsideWindow,false);assert.equal(x.newCue,1);
  }
  for(const k of ['chick','dash','wrong','covered','moving','short','cool','extra']){
    const x=result[k];assert.equal(x.uses,0,k);assert.equal(x.newCue,0,k);
    if(k!=='covered') assert.ok(x.swung&&x.otherHits>0,k);
  }
  assert.ok(result.moving.swordRhythm>0);
  assert.deepEqual(errors,[]);
  console.log('Guard sword: real draft, actual tell canceled, only primary target, direction/wall/chick/late/cooldown exclusions, base rhythm continues',JSON.stringify(result));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
