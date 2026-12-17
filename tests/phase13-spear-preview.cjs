'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [width,height,touch] of [[320,568,true],[1366,768,false]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{const old=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:old(f);});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   const click=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
   await click('[data-weapon="spear"]');await click('#startButton');
   for(const [gun,id,special,label] of [
    [false,'spear-sun',false,/投枪 5 → 6.*穿透 \+8/],
    [true,'spear-sun',false,/弹道 5 → 6.*穿透 \+3/],
    [true,'spear-sun',true,/弹道已满 6/],
    [false,'spear-dragon',false,/每 4 → 3 次投枪.*两段位移/],
    [true,'spear-dragon',false,/每 4 → 3 轮射击.*两段位移/],
    [true,'spear-dragon',true,/仍每 3 轮射击.*两段位移/],
   ]){
    const description=await page.evaluate(([gun,id,special])=>{
     resetGame();state='playing';soundEnabled=false;
     if(gun)activateGunWorldline();
     else availableMechanismSkills().find(s=>s.id==='cold-mastery')?.apply();
     Object.assign(player,{level:8,experienceNeeded:1000,spearCount:id==='spear-sun'?(special?6:5):1, dashEvery:id==='spear-dragon'&&special?3:4,cauldronReady:true,cauldronEnergy:20});
     const definition=stage4cOverlimitDefinitions().find(x=>x.id===id);
     showUpgradeChoices();
     return definition.description();
    },[gun,id,special]);
    const locator=page.locator('[data-upgrade="'+id+'"]');
    assert.match(await locator.textContent(),label);assert.match(description,label);
    if(!gun)assert.doesNotMatch(description,/步枪/);
    const bounds=await locator.boundingBox();
    assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width);
    await click('[data-upgrade="'+id+'"]');
    const result=await page.evaluate(id=>{
     phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
     Object.assign(player,{x:1200,y:1200,moving:{x:0,y:-1},facing:{x:1,y:0}});
     foxes=[{x:1320,y:1200,radius:14,type:'normal',health:99999,stunnedFor:0,speed:100,xp:0,dead:false,target:player}];
     const values=[];
     for(let i=0;i<(id==='spear-sun'?1:3);i++){
      spearShots=[];player.spearBusy=false;const before=stage4bGunShots.length;
      if(player.gunMode)performRifleAttack();else performSpearAttack();
      values.push([player.y,player.gunMode?stage4bGunShots.length-before:spearShots.length,dashTrails.length]);
     }
     return {values,route:player.overlimitRoute,doubleDash:player.doubleDash,pierce:player.maxPierce};
    },id);
    assert.equal(result.route,id);
    if(id==='spear-sun'){assert.equal(result.values[0][1],6);}
    else{
     assert.deepEqual(result.values.slice(0,2).map(v=>v[0]),[1200,1200]);
     assert.ok(result.doubleDash&&result.values[2][0]<1200&&result.values[2][2]>=2,JSON.stringify(result));
    }
   }
   assert.deepEqual(errors,[]);
   console.log(width+'px: cold spear and rifle choices match actual capped volleys and third-action double movement.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
