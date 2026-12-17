'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try {
  for(const [width,height,touch] of [[320,568,true],[1366,768,false]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true});
   const faults=[];page.on('pageerror',e=>faults.push(e.message));
   await page.addInitScript(()=>{const f=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:f(fn);});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   const press=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
   await press('#startButton');
   for(const [mode,expected,beat] of [['base',/每 3 击环斩/,3],['cold',/每 2 击环斩/,2],['gun',/锁定 6 → 7 只/,3],['gun-cap',/锁定已满/,3]]){
    const codex=await page.evaluate(mode=>{
     resetGame();state='playing';soundEnabled=false;
     player.level=9;player.experienceNeeded=1000;
     if(mode==='cold')availableMechanismSkills().find(s=>s.id==='cold-mastery').apply();
     if(mode.startsWith('gun')){activateGunWorldline();player.revolverTargets=mode==='gun'?6:7;}
     player.cauldronReady=true;player.cauldronEnergy=20;
     const definition=stage4cOverlimitDefinitions().find(x=>x.id==='sword-ring');
     showUpgradeChoices();
     return definition.description();
    },mode);
    const ring=page.locator('[data-upgrade="sword-ring"]');
    assert.match(await ring.textContent(),expected);assert.match(codex,expected);
    if(mode==='cold'){assert.doesNotMatch(await ring.textContent(),/左轮/);assert.doesNotMatch(codex,/左轮/);}
    if(mode.startsWith('gun'))assert.match(await ring.textContent(),/每 3 轮/);
    const bounds=await ring.boundingBox();
    assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width,'narrow card overflow');
    await press('[data-upgrade="sword-ring"]');
    const test=await page.evaluate(()=>{
     phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
     Object.assign(player,{x:1200,y:1200,facing:{x:1,y:0}});
     const mk=(x,y)=>({x,y,radius:13,type:'normal',health:1000,maxHealth:1000,stunnedFor:0,speed:100,xp:0,dead:false,target:player});
     foxes=[mk(1240,1200)];
     const arcs=[];
     for(let i=0;i<3;i++){
      if(player.gunMode)performRevolverAttack();else performSwordAttack();
      arcs.push(hammerSlams.length);
     }
     return {arcs,route:player.overlimitRoute,locks:player.revolverTargets};
    });
    assert.equal(test.route,'sword-ring');assert.deepEqual(test.arcs,beat===2?[0,1,1]:[0,0,1]);
    if(mode.startsWith('gun'))assert.equal(test.locks,7);
   }
   assert.deepEqual(faults,[]);
   console.log(width+'px: ring card, catalog and actual attacks agree on 2/3 impacts and 7-target revolver cap.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
