'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const url=pathToFileURL(resolve(process.argv[2])).href;
 const errors=[],external=[];
 const init=async(name,phone=false)=>{
   const p=await b.newPage({offline:true,hasTouch:phone,isMobile:phone,viewport:phone?{width:320,height:640}:{width:1200,height:780}});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
   await p.addInitScript(()=>{const nativeRaf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='gameLoop'?1:nativeRaf(cb);});
   await p.goto(url);
   await p.locator('[data-weapon='+name+']').click();
   await p.locator('#startButton').click();
   await p.evaluate(()=>{
     const h=phase5Coop();
     Object.assign(player,{x:h.x,y:h.y,lastMoveDirection:{x:1,y:0}});
     foxes=[];elapsed=20;
     phase4j.solids=[];phase4j.mud=[];phase4jInvalidateGeometry();
     window.makeTacticFox=(dx,dy,extra={})=>{
       const fox={x:player.x+dx,y:player.y+dy,radius:13,health:100,maxHealth:100,stunnedFor:0,type:'normal',...extra};
       foxes.push(fox);return fox;
     };
     window.addTacticWall=(dx,r=18)=>{
       phase4j.solids.push({kind:'rock',x:player.x+dx,y:player.y,r});phase4jInvalidateGeometry();
     };
     home72TacticSay();
   });
   return p;
 };
 try {
   const sword=await init('sword');
   await sword.evaluate(()=>{
     window.pushable=makeTacticFox(56,0);
     window.behind=makeTacticFox(-50,0);
   });
   await sword.keyboard.press('Escape');
   await sword.keyboard.press('q');
   assert.equal(await sword.evaluate(()=>pushable.health),100,'paused: no tactic behind the overlay');
   await sword.keyboard.press('Escape');
   await sword.keyboard.press('e');
   assert.equal(await sword.evaluate(()=>phase5Arsenal.shopOpen),true,'coop shop open for keyboard trap');
   await sword.keyboard.press('q');
   assert.equal(await sword.evaluate(()=>pushable.health),100,'shop: no tactic behind the overlay');
   await sword.keyboard.press('Escape');
   await sword.keyboard.down('q');
   const one=await sword.evaluate(()=>({hp:pushable.health,behind:behind.health,push:pushable.x-player.x,at:player.home72TacticAt}));
   assert.equal(one.hp,84);assert.equal(one.behind,100);assert.ok(one.push>80);assert.equal(one.at,27);
   await sword.keyboard.down('q');await sword.keyboard.up('q');
   await sword.keyboard.press('q');
   assert.equal(await sword.evaluate(()=>pushable.health),one.hp,'repeat and cooldown cannot deal double damage');
   await sword.evaluate(()=>{
     elapsed=28;state='upgrading';window.dispatchEvent(new KeyboardEvent('keydown',{key:'q'}));
   });
   assert.equal(await sword.evaluate(()=>player.home72TacticAt),27,'draft blocks tactic even when ready');
   await sword.evaluate(()=>{
     state='playing';window.dispatchEvent(new KeyboardEvent('keydown',{key:'q',repeat:true}));
   });
   assert.equal(await sword.evaluate(()=>player.home72TacticAt),27,'repeat is ignored even while ready');
   await sword.close();

   const spear=await init('spear');
   await spear.evaluate(()=>{
     window.spearStart=player.x;window.beforeWall=makeTacticFox(25,0);
     window.pastWall=makeTacticFox(117,0);addTacticWall(86);
     phase5.carried=phase5.eggs[0];
   });
   await spear.keyboard.press('q');
   const line=await spear.evaluate(()=>({dx:player.x-spearStart,before:beforeWall.health,past:pastWall.health,carried:!!phase5.carried,safe:phase4jClear(player.x,player.y,player.radius),immune:player.invulnerableFor}));
   assert.ok(line.dx>=24&&line.dx<66);assert.equal(line.before,86);assert.equal(line.past,100);
   assert.ok(line.carried&&line.safe);assert.equal(line.immune,0);
   await spear.evaluate(()=>{elapsed=30;addTacticWall(37);window.blockedStart=player.x;});
   await spear.keyboard.press('q');
   assert.deepEqual(await spear.evaluate(()=>[player.x===blockedStart,player.home72TacticAt]),[true,28],'solid stops near-wall dash without consuming its cooldown');
   await spear.close();

   const hammer=await init('hammer',true);
   const tactic=hammer.locator('#home72Tactic');
   const box=await tactic.boundingBox();
   assert.ok(box.width>=44&&box.height>=44&&box.x+box.width<=320&&box.y+box.height<=640);
   await hammer.evaluate(()=>{
     window.tell=makeTacticFox(65,0,{phase4gKind:'charger',phase4gMode:'windup',phase4gCooldown:0});
     window.king=makeTacticFox(-85,0,{phase4gKind:'boss',phase4gMode:'chargeTell'});
     window.hiddenFox=makeTacticFox(0,100);
     phase4j.solids.push({kind:'rock',x:player.x,y:player.y+50,r:20});phase4jInvalidateGeometry();
   });
   await tactic.tap();
   assert.equal(await hammer.evaluate(()=>tell.health),100,'hammer has a telegraph, not an instant hit');
   assert.equal(await hammer.evaluate(()=>!!player.home72TacticCharge),true);
   await hammer.evaluate(()=>{elapsed=20.20;home72TacticLand();});
   assert.equal(await hammer.evaluate(()=>tell.health),100);
   await hammer.evaluate(()=>{elapsed=20.36;home72TacticLand();home72TacticSay();});
   assert.deepEqual(await hammer.evaluate(()=>[tell.health,tell.phase4gMode,king.phase4gMode,hiddenFox.health,!!player.home72TacticCharge]),[81,'recover','chargeTell',100,false]);
   assert.equal(await tactic.isDisabled(),true);
   await hammer.close();

   const gun=await init('sword');
   await gun.evaluate(()=>{
     player.gunMode=true;player.gunArchetype='revolver';player.phase10Ammo=0;player.phase10ReloadAt=24;
     window.tell=makeTacticFox(180,0,{phase4gKind:'charger',phase4gMode:'windup',phase4gCooldown:0});
     window.regular=makeTacticFox(70,0);
     home72TacticSay();
   });
   const cover=gun.locator('#home72Tactic');
   assert.equal(await cover.locator('small').textContent(),'装填中');
   assert.equal(await cover.isDisabled(),true);
   await gun.keyboard.press('q');
   assert.equal(await gun.evaluate(()=>tell.phase4gMode),'windup','empty magazine cannot interrupt during reload');
   await gun.evaluate(()=>{elapsed=player.phase10ReloadAt;home72TacticSay();});
   assert.equal(await cover.locator('small').textContent(),'就绪');
   assert.equal(await cover.isDisabled(),false);
   assert.equal(await gun.evaluate(()=>player.phase10Ammo),0,'the display never completes the reload itself');
   await gun.evaluate(()=>{player.phase10Ammo=1;});
   await gun.keyboard.press('q');
   assert.deepEqual(await gun.evaluate(()=>[tell.phase4gMode,tell.health,regular.health,player.phase10Ammo,player.phase10ReloadAt>elapsed]),['recover',100,100,0,true]);
   assert.equal(await cover.locator('small').textContent(),'10 秒');
   assert.equal(await cover.isDisabled(),true);
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log('Homecoming tactic: key, touch, direction, windup, ammo, overlays, blocked paths, and zero offline requests.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
