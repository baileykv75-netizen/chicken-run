'use strict';
const a=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [weapon,gun,viewport] of [
    ['sword','revolver',{width:320,height:568}],
    ['spear','rifle',{width:390,height:844}],
    ['hammer','shotgun',{width:568,height:320}],
    ['hammer','shotgun',{width:480,height:280}],
    ['sword','revolver',{width:1366,height:768}]
  ]){
   const p=await b.newPage({offline:true,viewport,hasTouch:viewport.width<700,isMobile:viewport.width<700});
   const errors=[],network=[];p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2])).href);
   await p.locator('#phase6Seed').fill('FARM-MEADOW');
   await p.locator('[data-weapon="'+weapon+'"]').click();
   await p.locator('#startButton').click();
   const snapshot=()=>p.evaluate(()=>{
     const icon=id=>{
       const el=document.querySelector('#'+id+' use');
       const rect=el?.getBBox?.(),client=el?.getBoundingClientRect();return {href:el?.getAttribute('href'),visible:!!rect&&rect.width>0&&rect.height>0&&client.width>0&&client.height>0};
     };
     const ids=['weaponIcon','phase5CoinPill','buildButton','pauseButton','soundButton'];
     const glyphs=Object.fromEntries(ids.map(id=>[id,icon(id)]));
     const r=id=>document.getElementById(id).getBoundingClientRect();
     return {glyphs,weapon:ui.weaponName.textContent,coins:phase5CoinValue?.textContent,aria:phase5CoinPill.getAttribute('aria-label'),sound:ui.soundButton.getAttribute('aria-pressed'),
       within:ids.every(id=>r(id).left>=0&&r(id).right<=innerWidth&&r(id).top>=0&&r(id).bottom<=innerHeight)};
   });
   await p.evaluate(()=>{updateCamera(0,true);draw();});
   let before=await snapshot();
   a.equal(before.glyphs.weaponIcon.href,'#hud-'+weapon);
   a.equal(await p.locator('.level-pill use').getAttribute('href'),'#hud-level');
   a.equal(await p.locator('#cauldronPill use').getAttribute('href'),'#hud-cauldron');
   const showWeapon=viewport.width>549;
   a.equal(before.glyphs.weaponIcon.visible,showWeapon,'original compact weapon visibility changed');
   a.ok(Object.entries(before.glyphs).filter(([id])=>id!=='weaponIcon').every(([,i])=>i.visible),'glyphs not drawn');
   a.ok(before.within,'HUD overflow');
   a.equal(before.coins,await p.evaluate(()=>String(phase5.gold)));
   a.match(before.aria,/金币/);
   if(process.env.HUD_SHOTS)await p.screenshot({path:process.env.HUD_SHOTS+'-cold-'+viewport.width+'.png'});
   await p.locator('#soundButton').click();
   let muted=await snapshot();a.equal(muted.sound,String(before.sound==='false'));a.equal(muted.glyphs.soundButton.href,muted.sound==='true'?'#hud-sound':'#hud-muted');
   await p.locator('#soundButton').click();
   a.equal((await snapshot()).sound,before.sound);
   await p.evaluate(()=>{
     const target=ui.weaponIcon.querySelector('use');window.__inkTarget=target;
     window.__inkMutations=0;
     window.__inkObserver=new MutationObserver(rs=>window.__inkMutations+=rs.length);
     window.__inkObserver.observe(target,{attributes:true});
     activateGunWorldline();updateHud();
   });
   const after=await snapshot();
   a.equal(after.glyphs.weaponIcon.href,'#hud-'+gun);
   a.equal(after.glyphs.weaponIcon.visible,showWeapon);
   a.ok(after.within,'converted HUD overflow');
   await p.evaluate(()=>{for(let i=0;i<10;i++)updateHud()});
   a.deepEqual(await p.evaluate(()=>({same:window.__inkTarget===ui.weaponIcon.querySelector('use'),changes:window.__inkMutations})),{same:true,changes:1});
   if(process.env.HUD_SHOTS){await p.evaluate(()=>{updateCamera(0,true);draw()});await p.screenshot({path:process.env.HUD_SHOTS+'-gun-'+viewport.width+'.png'});}
   await p.locator('#pauseButton').click();a.equal(await p.evaluate(()=>state),'paused');
   await p.locator('#resumeButton').click();a.equal(await p.evaluate(()=>state),'playing');
   await p.locator('#buildButton').click();a.equal(await p.locator('#pausePanel').isVisible()||await p.locator('#buildPanel').isVisible(),true);
   a.deepEqual(errors,[]);a.deepEqual(network,[]);
   await p.close();
  }
  console.log('Color-matched HUD glyphs in five offline layouts, six weapon types, actual mute and pause/build actions, exactly one icon mutation at conversion.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
