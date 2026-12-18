// Existing cauldron fork copy uses actual hammer/shotgun behavior; fixture sets a ready draft.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [width,height,touch] of [[320,568,true],[844,390,true],[1366,768,false]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   const press=s=>touch?page.locator(s).tap():page.locator(s).click();
   await press('[data-weapon="hammer"]'); await press('#startButton');
   for(const [shotgun,pick] of [[false,'hammer-sky'],[false,'hammer-control'],[true,'hammer-sky'],[true,'hammer-control']]){
    const info=await page.evaluate(shotgun=>{
     resetGame();state='playing';soundEnabled=false;
     if(shotgun)activateGunWorldline();
     player.cauldronReady=true;player.cauldronEnergy=20;
     const preview=Object.fromEntries(stage4cOverlimitDefinitions().map(d=>[d.id,d.description()]));
     showUpgradeChoices();
     return {preview,guard:player.stunDuration*(shotgun ? .55 : 1),damage:player.attackDamage};
    },shotgun);
    const sky=page.locator('[data-upgrade="hammer-sky"]');
    const control=page.locator('[data-upgrade="hammer-control"]');
    assert.match(await sky.innerText(),shotgun?/霰弹在前方留下余爆/:/落锤处留下第二次震波/);
    assert.match(info.preview['hammer-sky'],shotgun?/霰弹在前方留下余爆/:/落锤处留下第二次震波/);
    assert.match(await sky.innerText(),/伤害 \+12%/);
    const round=n=>Math.round(n*100)/100;
    const promise='眩晕 '+round(info.guard)+' → '+round(info.guard+(shotgun ? .55 : 1)*.42)+' 秒';
    assert.ok((await control.innerText()).includes(promise));
    assert.ok(info.preview['hammer-control'].includes(promise));
    for(const card of [sky,control]){
     const b=await card.boundingBox();
     assert.ok(b.x>=0&&b.x+b.width<=width+1&&b.width>0);
     assert.ok(await card.evaluate(b=>b.scrollWidth<=b.clientWidth+1),'choice overflows');
    }
    await press('[data-upgrade="'+pick+'"]');
    const applied=await page.evaluate(()=>({shotgun:player.gunArchetype==='shotgun',route:player.overlimitRoute,
     wave:!!player.secondarySlam,stun:player.stunDuration*(player.gunArchetype==='shotgun' ? .55 : 1),damage:player.attackDamage}));
    assert.equal(applied.route,pick);assert.equal(applied.shotgun,shotgun);
    assert.equal(applied.wave,pick==='hammer-sky');
    assert.equal(round(applied.stun),round(info.guard+(pick==='hammer-control'?(shotgun ? .55 : 1)*.42:0)));
    assert.ok(Math.abs(applied.damage-info.damage*(pick==='hammer-sky'?1.12:1))<1e-7);
   }
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(width+'px hammer/shotgun fork wording matches native choices and exact stat changes.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
