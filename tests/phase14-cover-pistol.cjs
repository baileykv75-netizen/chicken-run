'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 const page=await b.newPage({offline:true,viewport:{width:390,height:844}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
 await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
 await page.locator('#startButton').click();
 const report=await page.evaluate(()=>{
   const need=(v,s)=>{if(!v)throw Error(s);};
   soundEnabled=false;Object.assign(player,{x:1400,y:1300,level:8});elapsed=31;
   phase4j.solids=[];phase4jInvalidateGeometry();activateGunWorldline();
   const make=(dx,dy,extra={})=>({x:player.x+dx,y:player.y+dy,radius:12,speed:0,health:10000,maxHealth:10000,
     stunnedFor:0,hitFlash:0,type:'normal',xp:1,dead:false,carrying:null,...extra});
   const charge=(dx,dy,extra={})=>{
     const f=make(dx,dy,{phase4gKind:'charger',phase4gMode:'windup',...extra});
     f.phase4gChargeStart={x:f.x,y:f.y};
     f.phase4gTelegraph={dir:normalized(player.x-f.x,player.y-f.y),length:180};
     return f;
   };
   const tones=[];const tone=playTone;
   playTone=(hz,...details)=>{tones.push([hz,...details]);return tone(hz,...details);};
   const standard={range:phase14RevolverRange(),rounds:phase10GunKit().rounds};
   const before=charge(155,0);foxes=[before];need(performGunAttack()&&before.phase4gMode==='windup','stock gun changed');
   const stockSound=tones.filter(t=>t[0]===760||t[0]===1010).map(t=>t[0]);
   player.phase10Ammo=0;player.phase10ReloadAt=elapsed+1.35;
   const first=player.phase10ReloadAt;
   const listed=()=>weaponUpgrades().some(x=>x.id==='revolver-cover');
   player.level=7;need(!listed(),'refit appeared before level 8');
   player.level=8;player.health=40;need(!listed(),'refit displaced an urgent heal');player.health=100;
   const prey=make(200,0,{carrying:{id:12}});foxes=[prey];
   need(!listed(),'refit displaced an urgent rescue');foxes=[before];
   const rendered=buildUpgradeChoices();
   need(rendered.length===3&&rendered.some(c=>c.id==='revolver-cover'),'refit never surfaced in the live draft');
   const card=weaponUpgrades().find(x=>x.id==='revolver-cover');
   need(card,'missing optional pistol upgrade');
   const word=stage4bCardInfo(card);
   card.apply();
   need(player.phase10Ammo===0&&player.phase10ReloadAt===first&&!performGunAttack(),'upgrade bypassed existing reload');
   const laterFan=stage4bCardInfo(weaponUpgrades().find(x=>x.id==='revolver-fan'));
   const adv={range:phase14RevolverRange(),rounds:phase10GunKit().rounds,slots:phase14RevolverSlots(),
     capOffer:weaponUpgrades().filter(stage4bCanImprove).some(c=>c.id==='revolver-chamber'),name:stage4dWeaponSummary()};
   elapsed=first+.01;
   const filler=[make(49,0),make(60,20),make(85,0),make(100,0)];
   const aimed=charge(155,0),sibling=charge(162,0),dashing=charge(119,55,{phase4gMode:'dash'}),
     sidestepped=charge(140,-100),far=charge(207,0);
   sidestepped.phase4gTelegraph.dir={x:0,y:-1};
   foxes=[...filler,aimed,sibling,dashing,sidestepped,far];
   tones.length=0;need(performGunAttack(),'first shot after reload did not fire');
   const coverSound=tones.filter(t=>t[0]===760||t[0]===1010).map(t=>t[0]);
   const spent={ammo:player.phase10Ammo,aim:aimed.phase4gMode,others:[sibling.phase4gMode,dashing.phase4gMode,sidestepped.phase4gMode,far.phase4gMode],
      hits:[...filler,aimed,sibling,dashing,sidestepped,far].filter(f=>f.health<10000).length,
      made:player.phase14CoverUses,cues:phase13TeamRelays,squad:phase5RoleStats.interrupts};
   tones.length=0;foxes=[sibling];need(performGunAttack(),'ordinary second shot did not fire');
   const routineSound=tones.filter(t=>t[0]===760||t[0]===1010).map(t=>t[0]);
   const next=sibling.phase4gMode;
   need(performGunAttack(),'last round should still fire');
   const deadline=player.phase10ReloadAt;
   elapsed=deadline+.01;foxes=[];need(!performGunAttack(),'empty field should not fire');
   const noTargets={ammo:player.phase10Ammo,ready:player.phase14CoverReady};
   foxes=[make(57,20)];need(performGunAttack(),'ordinary fire before the real tell');
   const keepsCover={ammo:player.phase10Ammo,ready:player.phase14CoverReady};
   const block=charge(145,0),wrong=charge(115,-71),run=charge(-144,40,{phase4gMode:'dash'}),clear=charge(155,81);
   wrong.phase4gTelegraph.dir={x:0,y:-1};
   foxes=[block,wrong,run,clear];
   phase4j.solids=[{kind:'rock',x:player.x+70,y:player.y,r:20}];phase4jInvalidateGeometry();
   need(performGunAttack(),'first-shot timing lost on empty aim');
   const obstacle={blocked: block.phase4gMode,escaped:wrong.phase4gMode,dash:run.phase4gMode,
     clear:clear.phase4gMode,blockedHP:block.health,clearHP:clear.health,uses:player.phase14CoverUses};
   player.phase10Ammo=0;elapsed=player.phase10ReloadAt+.01;
   const c=chicks[0];phase5DispatchChick(c);c.equipment=[41];c.x=player.x;c.y=player.y+85;
   const hunter=charge(110,85,{phase4gKind:'stalker',phase4gMode:'stalkTell'});
   hunter.phase4gTelegraph.dir={x:-1,y:0};hunter.phase8PounceTarget=c;
   phase4j.solids=[];phase4jInvalidateGeometry();foxes=[hunter];
   need(performGunAttack(),'escort cover round did not fire');
   const ward={mode:hunter.phase4gMode,who:hunter.phase8PounceTarget,uses:player.phase14CoverUses};
   const after=buildUpgradeChoices().some(card=>card.id==='revolver-cover');
   phase5.carried={route:'risk'};
   const captor=make(240,0,{carrying:c});c.carriedBy=captor;
   const head=make(70,0,{type:'brute',phase5Ambush:true,phase6Run:phase5.runs,
     phase6Order:{first:true,role:'pincer'},phase8BruteTell:{x:player.x+70,y:player.y,dx:-1,dy:0,left:.4}});
   foxes=[captor,head];phase6Tactic('头狐蓄力 · 横移躲开扇面',1,true);
   phase6UIFrame();const windupFirst=/头狐蓄力/.test(phase6Legend.textContent);
   player.phase14CoverReady=true;player.phase10Ammo=2;
   need(performGunAttack()&&!head.phase8BruteTell,'the real brute windup should be stopped');
   phase6UIFrame();const captureAfter=/打倒狐狸救援，或先送蛋/.test(phase6Legend.textContent);
   return {standard,adv,stockSound,coverSound,routineSound,spent,next,noTargets,keepsCover,obstacle,ward,after,windupFirst,captureAfter,card:word.text,laterFan};
 });
 assert.equal(report.standard.rounds,4); assert.equal(report.adv.rounds,3);assert.equal(report.adv.slots,3);
 assert(report.adv.range<report.standard.range);assert.match(report.adv.name,/护航手铳/);
 assert.equal(report.adv.capOffer,false);
 assert.equal(report.card,'索敌 '+Math.round(report.standard.range)+' → '+Math.round(report.adv.range)+' 步 · 3 轮 / 匣');
 assert.match(report.laterFan.effect,/最多锁定 3 只，截招距离不变/);
 assert.deepEqual([report.stockSound,report.coverSound,report.routineSound],[[760],[1010],[760]]);
 assert.deepEqual(report.spent,{ammo:2,aim:'recover',others:['windup','dash','windup','windup'],hits:3,made:1,cues:0,squad:0});
 assert.equal(report.next,'windup');
 assert.deepEqual(report.noTargets,{ammo:3,ready:true});
 assert.deepEqual(report.keepsCover,{ammo:2,ready:true});
 assert.equal(report.obstacle.blocked,'windup');
 assert.equal(report.obstacle.escaped,'windup');
 assert.equal(report.obstacle.dash,'dash');
 assert.equal(report.obstacle.clear,'recover');
 assert.equal(report.obstacle.blockedHP,10000);assert(report.obstacle.clearHP<10000);
 assert.equal(report.obstacle.uses,2);
 assert.equal(report.after,false);
 assert(report.windupFirst&&report.captureAfter,'only the live attack can override a nearby capture; a completed intercept cannot');
 assert.deepEqual(report.ward,{mode:'recover',who:null,uses:3});
 assert.equal(errors.length,0);
 console.log('Controlled cover pistol: true tradeoff, one cover chance per reload, skips obstacles/missed charge/active dash; no false chick credit.',report);
}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
