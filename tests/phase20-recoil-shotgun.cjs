'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
   const page=await browser.newPage({viewport:{width:390,height:844},offline:true,isMobile:true,hasTouch:true});
   const faults=[];page.on('pageerror',e=>faults.push(e.message));
   await page.addInitScript(()=>{const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:r(f);});
   await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   await page.locator('[data-weapon=hammer]').tap();
   await page.locator('#startButton').tap();
   const deck=await page.evaluate(()=>{
     activateGunWorldline();player.level=8;
     const cards=buildUpgradeChoices();
     const reroll=buildUpgradeChoices(new Set(cards.map(c=>c.id)));
     showUpgradeChoices();
     return {stock:phase10GunKit().rounds,offered:cards.map(c=>c.id),reroll:reroll.map(c=>c.id)};
   });
   assert.equal(deck.stock,2);
   assert.ok(deck.offered.includes('shotgun-recoil')&&!deck.reroll.includes('shotgun-recoil'));
   await page.locator('[data-upgrade=shotgun-recoil]').tap();
   const outcome=await page.evaluate(()=>{
     const x=1400,y=1300;
     const f=(x,y)=>({x,y,radius:15,type:'normal',health:2000,maxHealth:2000,dead:false,stunnedFor:0,xp:0,knockResistance:1});
     const trial=(vx,vy,ammo,wall=false,mod=true)=>{
       elapsed+=3;
       Object.assign(player,{x,y,phase8Vx:vx,phase8Vy:vy,phase10Ammo:ammo,phase10ReloadAt:elapsed-1,phase20Recoil:mod,invulnerableFor:0});
       phase4j.solids=wall?[{x:x-40,y,r:19,kind:'rock'}]:[];phase4j.mud=[];phase4jInvalidateGeometry();
       const a=f(x+94,y),b=f(x+103,y+66);
       foxes=[a,b];phase4lEffects=[];updateCamera(0,true);updateHud(true);
       const before=ui.weaponName.textContent;
       const used=player.phase20RecoilUses||0,ok=performWeaponAttack();
       const ray=stage4bGunShots.at(-1),flare=phase4lEffects.find(e=>!e.impact&&e.kind==='shot');
       return {ok,before,p:[player.x,player.y],used:(player.phase20RecoilUses||0)-used,
         ammo:player.phase10Ammo,hit:[a.maxHealth-a.health,b.maxHealth-b.health],
         initialMuzzle:ray.x1===x&&flare?.x===x+23,
         untouchedProtection:player.invulnerableFor===0,
         collisionFree:phase4jClear(player.x,player.y,player.radius)};
     };
     const stock=trial(-160,0,2,false,false),back=trial(-160,0,2),side=trial(0,160,2),
       empty=trial(-160,0,0),second=trial(-160,0,1),wall=trial(-160,0,2,true);
     resetGame();const clean=!player.phase20Recoil&&!player.phase20RecoilOrigin;
     return {stock,back,side,empty,second,wall,clean};
   });
   const {stock,back,side,empty,second,wall}=outcome;
   assert.ok(outcome.clean);
   for(const trial of [stock,back,side,empty,second,wall])for(const k of ['ok','initialMuzzle','untouchedProtection','collisionFree'])assert.ok(trial[k],k);
   assert.deepEqual([back.used,empty.used,stock.used,side.used,second.used,wall.used],[1,1,0,0,0,0]);
   assert.deepEqual([back,empty,stock,side,second,wall].map(k=>Math.round(k.p[0])),[1351,1351,1400,1400,1400,1400]);
   assert.ok(back.hit[0]>0&&back.hit[0]<stock.hit[0]&&back.hit[1]===0&&stock.hit[1]>0);
   assert.equal(back.ammo,1);assert.equal(second.ammo,0);assert.equal(empty.ammo,1);
   assert.match(empty.before,/2\/2 ◇/);
   assert.deepEqual(faults,[]);
   console.log('Recoil shotgun: physical motion and real sidegrade draft, first-shell trade, normal second/side/bad wall, one clipped-origin muzzle, no immunity',outcome);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
