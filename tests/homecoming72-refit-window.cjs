'use strict';
const a=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try {
  for(const [weapon,refit,condition,viewport] of [
    ['sword','revolver-cover','healthy',{width:1280,height:800}],
    ['spear','rifle-anchor','hurt',{width:390,height:844}],
    ['hammer','shotgun-recoil','rescue',{width:568,height:320}],
  ]){
   const p=await b.newPage({offline:true,viewport,hasTouch:viewport.width<700,isMobile:viewport.width<700});
   const errors=[],network=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2])).href);
   await p.locator('#phase6Seed').fill('FARM-MEADOW');
   await p.locator('[data-weapon="'+weapon+'"]').click();
   await p.locator('#startButton').click();
   const before=await p.evaluate(({condition,refit})=>{
    Object.assign(player,phase5Coop(),{level:10});activateGunWorldline();
    stage4e2PendingUpgrades=4; // Lv.7,8,9,10 are queued at the actual coop.
    if(condition==='hurt')player.health=player.maxHealth*.4;
    if(condition==='rescue')foxes.push({dead:false,carrying:chicks[0],x:player.x+100,y:player.y});
    homecoming72SyncDraft();
    return {ordinary:weaponUpgrades().some(c=>c.id===refit),visible:state==='playing'};
   },{condition,refit});
   a.equal(before.visible,true);
   if(condition!=='healthy')a.equal(before.ordinary,false,'non-explicit emergency policy must remain unchanged');
   await p.locator('#homecoming72Draft').click();
   a.ok(!(await p.locator('.upgrade-choice').evaluateAll(xs=>xs.map(x=>x.dataset.upgrade))).includes(refit),'refit should not surface on queued Lv.7');
   await p.locator('.upgrade-choice').first().click();
   // A Lv.7 health pick can heal; independently exercise distress at Lv.8.
   if(condition==='hurt')await p.evaluate(()=>player.health=player.maxHealth*.4);
   await p.locator('#homecoming72Draft').click();
   const cards=await p.locator('.upgrade-choice').evaluateAll(xs=>xs.map(x=>x.dataset.upgrade));
   a.equal(cards.length,3);
   a.ok(cards.includes(refit),condition+' queue skipped Lv.8 '+refit+': '+cards);
   if(condition==='hurt')a.ok(cards.includes('health'),'urgent heal displaced');
   if(condition==='rescue')a.ok(cards.includes('brucie')||cards.includes('speed'),'urgent rescue option displaced');
   await p.locator('[data-upgrade="'+refit+'"]').click();
   a.deepEqual(await p.evaluate(()=>({state,pending:stage4e2PendingUpgrades,style:phase6Build()})),{state:'playing',pending:2,style:{'sword':'cover-pistol','spear':'anchor-rifle','hammer':'recoil-shotgun'}[weapon]});
   await p.locator('#homecoming72Draft').click();
   a.ok(!(await p.locator('.upgrade-choice').evaluateAll(xs=>xs.map(x=>x.dataset.upgrade))).includes(refit),'already installed refit offered again');
   a.deepEqual(errors,[]);a.deepEqual(network,[]);
   await p.close();
  }
  console.log('No early Lv.7 refit; held Lv.8 refits appeared on explicit coop claim at actual Lv.10 for sword/rifle/shotgun. Wounded/rescue options remained selectable, and ordinary emergency drafts were unchanged.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
