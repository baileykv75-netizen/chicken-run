'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [width,height] of [[320,568],[1366,768]]){
   const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:width===320});
   const faults=[];
   page.on('pageerror',e=>faults.push(e.message));
   await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
   });
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   const observed=await page.evaluate(()=>{
    const seed='LONG-CHALLENGE-SEED-0138';
    function win(path,secs,seeded,start='spear',otherSeed=seed){
      let remaining=[];
      phase6Input.value=seeded?otherSeed:'';
      document.querySelector('[data-weapon='+start+']').click();
      document.querySelector('#startButton').click();
      if(!seeded)phase6.seed=otherSeed; // Represent a generated seed known to the fixture.
      if(path==='cold'||path==='gun'||path==='cover-pistol'){
        const skill=currentSkillDefinitions().find(s=>s.id===(path==='cold'?'cold-mastery':'end-cold-weapons'));
        skill.apply();
        if(path==='cover-pistol'){
          player.level=8;
          weaponUpgrades().find(s=>s.id==='revolver-cover').apply();
          remaining=weaponUpgrades().filter(stage4bCanImprove).map(({id,name,description})=>({id,name,description}));
        }
      }
      elapsed=secs;phase5Victory();
      const result=ui.resultBest.textContent;
      const panel=ui.resultPanel.getBoundingClientRect(), replay=document.querySelector('#phase6Replay');
      const widthOK=panel.left>=0&&panel.right<=innerWidth+1&&
        ui.resultPanel.scrollWidth<=ui.resultPanel.clientWidth+1;
      const replayAvailable=!replay.classList.contains('hidden')&&replay.offsetWidth>0;
      replay.click();
      return {result,widthOK,replayAvailable,replaySeed:phase6Input.value,remaining};
    }
    localStorage.setItem(PHASE6_LEGACY_RECORDS,JSON.stringify({'normal:hammer':97}));
    const first=win('cold',142,false),gun=win('gun',131,true),again=win('cold',145,true);
    const faster=win('cold',139,true),base=win('base',170,true);
    const otherWeapon=win('cold',136,true,'sword'),otherSeed=win('cold',151,true,'spear','OTHER-FARM');
    const left=win('gun',108,true,'sword'),refit=win('cover-pistol',117,true,'sword');
    const leftAgain=win('gun',111,true,'sword'),refitFaster=win('cover-pistol',109,true,'sword');
    const original=phase6ReadRecords(),specific=phase6ReadRecords(PHASE6_STYLE_RECORDS);
    const oldText=ui.bestText.textContent;
    for(let i=0;i<80;i++)phase6SaveBest(PHASE6_STYLE_RECORDS,'EXTRA-'+i+':spear:base',200+i);
    const capped=phase6ReadRecords(PHASE6_STYLE_RECORDS);
    localStorage.setItem(PHASE6_STYLE_RECORDS,'{bad[');
    const corrupt=win('cold',146,true);
    const oldSet=Storage.prototype.setItem;
    let denied;
    try{
      Storage.prototype.setItem=function(key,value){
        if(key===PHASE6_STYLE_RECORDS)throw new DOMException('Storage unavailable','QuotaExceededError');
        return oldSet.call(this,key,value);
      };
      denied=win('cold',141,true);
    }finally{Storage.prototype.setItem=oldSet;}
    phase6Input.value=seed;
    document.querySelector('[data-weapon=spear]').click();
    document.querySelector('#startButton').click();
    currentSkillDefinitions().find(s=>s.id==='cold-mastery').apply();
    player.phase11Technique='tech-riposte';player.phase11Uses=9;
    phase5RunStats.routes={short:4,cover:4,risk:2};phase5RunStats.revives=3;
    phase5RunStats.rescued=4;phase5RunStats.brokenPacks=7;phase5RunStats.ralliedPacks=4;
    phase5RunStats.eggDrops=2;phase5RunStats.gearLost=1;
    Object.assign(phase5RoleStats,{interrupts:3,guards:4,damage:1200,kills:16,controls:43,punishes:11,healed:12});
    for(let i=0;i<9;i++)chicks.push({...chicks[0],id:10+i});
    foxesDefeated=75;elapsed=151;phase5Victory();
    const panel=ui.resultPanel.getBoundingClientRect();
    const controlsFit=['#phase6Replay','#restartButton'].every(id=>{
      const r=document.querySelector(id).getBoundingClientRect();
      return r.height>=44&&r.top>panel.top&&r.bottom<panel.bottom&&r.bottom<innerHeight;
    });
    return {seed,first,gun,again,faster,base,otherWeapon,otherSeed,left,refit,leftAgain,refitFaster,original,specific,oldText,
      cap:Object.keys(capped).length,oldRetained:Object.hasOwn(capped,'EXTRA-0:spear:base'),
      newest:capped['EXTRA-79:spear:base'],corrupt,denied,controlsFit};
   });
   const {seed,original,specific}=observed;
   assert.match(observed.first.result,/冷兵器专精 · 用时 02:22 · 同地图新纪录/);
   assert.match(observed.gun.result,/转枪 · 用时 02:11 · 同地图新纪录/);
   assert.match(observed.again.result,/冷兵器专精 · 用时 02:25 · 同地图最佳 02:22/);
   assert.match(observed.faster.result,/用时 02:19 · 同地图新纪录/);
   assert.match(observed.otherWeapon.result,/用时 02:16 · 同地图新纪录/);
   assert.match(observed.otherSeed.result,/用时 02:31 · 同地图新纪录/);
   assert.match(observed.base.result,/未选分支 · 用时 02:50 · 同地图新纪录/);
   assert.equal(observed.again.replaySeed,seed);
   assert.equal(observed.otherSeed.replaySeed,'OTHER-FARM');
   assert.equal(original['normal:hammer'],97);
   assert.ok(!observed.refit.remaining.some(s=>s.id==='revolver-chamber'));
   assert.match(observed.refit.remaining.find(s=>s.id==='revolver-fan').description,/仍最多锁定 3 只/);
   assert.match(observed.left.result,/转枪 · 用时 01:48 · 同地图新纪录/);
   assert.match(observed.refit.result,/护航手铳 · 用时 01:57 · 同地图新纪录/);
   assert.match(observed.leftAgain.result,/转枪 · 用时 01:51 · 同地图最佳 01:48/);
   assert.match(observed.refitFaster.result,/护航手铳 · 用时 01:49 · 同地图新纪录/);
   assert.deepEqual([specific[seed+':sword:gun'],specific[seed+':sword:cover-pistol'],original[seed+':sword']],[108,109,108]);
   assert.ok([observed.refit,observed.refitFaster].every(r=>r.widthOK&&r.replayAvailable&&r.replaySeed===seed));
   assert.equal(original['normal:spear'],142);
   assert.equal(original[seed+':spear'],131);
   assert.match(observed.oldText,/最快普通归巢 01:37/);
   assert.deepEqual([specific[seed+':spear:cold'],specific[seed+':spear:gun'],specific[seed+':spear:base']],[139,131,170]);
   assert.deepEqual([observed.cap,observed.oldRetained,observed.newest],[72,false,279]);
   assert.match(observed.corrupt.result,/02:26 · 同地图新纪录/);
   assert.match(observed.denied.result,/02:21 · 本局纪录未保存/);
   assert.ok([observed.first,observed.again,observed.denied].every(r=>r.widthOK&&r.replayAvailable));
   assert.equal(observed.controlsFit,true);
   assert.deepEqual(faults,[]);
   console.log(width+'px: random/replay compatible, build records independent, old fastest retained, storage fallbacks OK',
     observed.again.result,observed.denied.result);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
