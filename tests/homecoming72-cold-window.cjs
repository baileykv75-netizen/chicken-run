'use strict';
const a=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [weapon,unique,condition,viewport] of [
   ['sword','tech-guard-sword','healthy',{width:1280,height:800}],
   ['spear','tech-angle-spear','hurt',{width:390,height:844}],
   ['hammer','tech-cross-hammer','rescue',{width:568,height:320}],
   ['sword','tech-guard-sword','both',{width:1280,height:800}]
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
   await p.evaluate(()=>{
     Object.assign(player,phase5Coop(),{level:10,phase10ColdPledge:true});
     stage4e2PendingUpgrades=4;homecoming72SyncDraft();
   });
   const cards=()=>p.locator('.upgrade-choice').evaluateAll(xs=>xs.map(x=>x.dataset.upgrade));
   await p.locator('#homecoming72Draft').click();
   a.ok(!(await cards()).some(id=>id.startsWith('tech-')),'queued Lv.7 too early');
   await p.locator('.upgrade-choice').first().click();
   await p.evaluate(condition=>{
     if(condition==='hurt'||condition==='both')player.health=player.maxHealth*.40;
     if(condition==='rescue'||condition==='both')foxes.push({dead:false,carrying:chicks[0],x:player.x+100,y:player.y});
   },condition);
   if(condition!=='healthy')a.equal(await p.evaluate(()=>buildUpgradeChoices().some(c=>c.id.startsWith('tech-'))),false,'non-explicit triage changed');
   await p.locator('#homecoming72Draft').click();
   const visible=await cards();
   a.equal(visible.length,3);a.ok(visible.includes(unique),condition+' skipped Lv.8 '+visible);
   if(condition==='hurt'||condition==='both')a.ok(visible.includes('health'),'heal displaced');
   if(condition==='rescue'||condition==='both')a.ok(visible.includes('brucie')||visible.includes('speed'),'rescue displaced');
   if(condition==='healthy'){
    a.deepEqual(visible.slice(0,2),['tech-riposte','tech-escort']);
    await p.locator('#rerollButton').click();
    const rolled=await cards();a.deepEqual(rolled.slice(0,2),visible.slice(0,2));a.ok(!rolled.includes(unique));
    await p.locator('[data-upgrade="tech-escort"]').click();
    a.equal(await p.evaluate(()=>player.phase11Technique),'tech-escort');
   }else if(condition==='both'){
    await p.locator('#rerollButton').click();
    const rolled=await cards();
    a.equal(rolled.length,3);
    a.ok(!rolled.includes(unique)&&rolled.includes('health')&&(rolled.includes('brucie')||rolled.includes('speed')));
    a.ok(rolled.includes('tech-escort'));
    await p.locator('[data-upgrade="tech-escort"]').click();
    a.equal(await p.evaluate(()=>player.phase11Technique),'tech-escort');
   }else{
    await p.locator('[data-upgrade="'+unique+'"]').click();
    a.equal(await p.evaluate(()=>player.phase11Technique),unique);
   }
   a.equal(await p.evaluate(()=>state),'playing');
   a.equal(await p.evaluate(()=>stage4e2PendingUpgrades),2);
   await p.locator('#homecoming72Draft').click();
   a.ok(!(await cards()).some(id=>id.startsWith('tech-')),'installed technique returned');
   a.deepEqual(errors,[]);a.deepEqual(network,[]);
   await p.close();
  }
  console.log('Queued Lv.8 cold techniques available at actual Lv.10: three weapons, healthy/hurt/rescue/both, no early repeat, original emergency cards, healthy reroll stable.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
