'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('[data-weapon=spear]').click();
  await p.locator('#startButton').click();
  const draft=await p.evaluate(()=>{
    activateGunWorldline();
    player.level=8;
    const stock=phase10GunKit().rounds;
    const cards=buildUpgradeChoices();
    const reroll=buildUpgradeChoices(new Set(cards.map(c=>c.id))).map(c=>c.id);
    showUpgradeChoices();
    return {stock,cards:cards.map(c=>c.id),reroll};
  });
  assert.equal(draft.stock,3);assert.ok(draft.cards.includes('rifle-anchor')&&!draft.reroll.includes('rifle-anchor'));
  const button=p.locator('[data-upgrade=rifle-anchor]');
  await button.click();
  const play=await p.evaluate(()=>{
    const charge=()=>stage4bGunShots.at(-1);
    const fox=(x,y)=>({x,y,radius:15,health:2000,maxHealth:2000,dead:false,type:'normal',stunnedFor:0,xp:0,knockResistance:1});
    const sx=1400,sy=1300;
    player.x=sx;player.y=sy;phase4j.solids=[];
    foxes=[fox(1572,1300)];elapsed=12;player.dashEvery=0;
    const initial=phase10GunKit().rounds;
    const shot1=performWeaponAttack(),after=player.phase10Ammo;
    elapsed+=1;
    const shot2=performWeaponAttack(),a=player.phase20Anchor;
    if(!a)throw Error('No actual empty-magazine anchor');
    player.x=sx;player.y=sy+115;
    phase4j.solids=[{kind:'rock',x:1502,y:1366,r:37},{kind:'rock',x:1680,y:1300,r:34}];
    const one=fox(1574,1300),two=fox(1614,1300),blocked=fox(1720,1300);
    foxes=[one,two,blocked];
    const cover=![one,two].some(f=>phase4jLineClear(player.x,player.y,f.x,f.y,5));
    elapsed=a.ready-.02;
    const before=performWeaponAttack();
    elapsed=a.ready+.02;
    updateHud(true);
    const label=ui.weaponName.textContent,settledWithoutTrigger=player.phase10Ammo===0&&phase20AnchorIndicator();
    const y=player.y;
    player.y=sy;const sameSpotUnmarked=!phase20AnchorIndicator();
    player.y=y;
    phase4lEffects=[];
    const hit=performWeaponAttack(),clear=!player.phase20Anchor,ammo=player.phase10Ammo;
    const trace=charge();
    const screenedCue=phase5RolePings.some(e=>e.label.includes('绕障命中'));
    const screenedReport=phase5Debrief(false);
    const snap={screenedCue,screenedReport,initial,shot1,after,shot2,cover,before,hit,clear,uses:player.phase20AnchorUses,
      contacts:player.phase20AnchorContacts,flanks:player.phase20AnchorFlanks,ammo,label,
      settledWithoutTrigger,sameSpotUnmarked,damage:[2000-one.health,2000-two.health,2000-blocked.health],
      trace:[trace.x1,trace.y1,trace.x2,trace.kind],
      fake:phase4lEffects.some(e=>!e.impact&&e.kind==='shot'&&Math.hypot(e.x-player.x,e.y-player.y)<42)};
    phase4j.solids=[];foxes=[fox(1560,sy+115)];
    elapsed+=1;performWeaponAttack();const fallbackAnchor=player.phase20Anchor;
    elapsed=fallbackAnchor.ready+.01;
    const sameSpot=performWeaponAttack()&&charge().kind==='rifle'&&!player.phase20Anchor;
    // The next genuine empty-magazine anchor is in open terrain, not a fake
    // counter. Its damage still counts, while hidden-angle hits do not increase.
    elapsed+=1;performWeaponAttack();const openAnchor=player.phase20Anchor;
    player.y+=115;foxes=[fox(openAnchor.x+146,openAnchor.y)];
    elapsed=openAnchor.ready+.02;phase5RolePings.length=0;
    const openShot=performWeaponAttack(),openCue=phase5RolePings.some(e=>e.label==='弹影 · 命中');
    const openReport=phase5Debrief(false),openTotals=[player.phase20AnchorUses,player.phase20AnchorContacts,player.phase20AnchorFlanks];
    resetGame();const reset=!phase20AnchorRifle()&&!player.phase20Anchor;
    return {...snap,sameSpot,reset,openShot,openCue,openReport,openTotals};
  });
  const {damage,trace,label}=play;
  assert.deepEqual([play.initial,play.after,play.ammo,play.uses,play.contacts,play.flanks],[2,1,1,1,2,2]);
  for(const k of ['shot1','shot2','cover','hit','clear','sameSpot','reset','settledWithoutTrigger','sameSpotUnmarked'])assert.ok(play[k],k);
  assert.ok(!play.before&&!play.fake);
  assert.ok(play.screenedCue&&play.openShot&&play.openCue);
  assert.match(play.screenedReport,/留影步枪：弹影命中 2 次 · 绕障 2 次/);
  assert.deepEqual(play.openTotals,[2,3,2]);
  assert.match(play.openReport,/留影步枪：弹影命中 3 次 · 绕障 2 次/);
  assert.match(label,/留影铳 · 2\/2 ◇/);
  assert.ok(damage[0]>damage[1]&&damage[1]>0&&damage[2]===0);
  assert.ok(trace[0]===1400&&trace[1]===1300&&trace[2]<1680&&trace[3]==='anchor');
  assert.deepEqual(errors,[]);
  console.log('Rifle anchor: native draft, real reload, less ammo, two behind-cover hits from alternate angle, no ghost muzzle, no shooting through solid',play);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
