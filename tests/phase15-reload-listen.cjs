// Exact product audio hooks: reload readiness uses simulation time only.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
  const issues=[];page.on('pageerror',error=>issues.push(error.message));
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  const proof=await page.evaluate(()=>{
   const tones=[];playTone=(hz,duration,volume,type)=>tones.push([hz,duration,volume,type]);
   const tick=()=>{if(typeof phase15ReloadSettle==='function')phase15ReloadSettle();};
   const mark=()=>tones.filter(t=>t[0]===468&&t[3]==='triangle').length;
   const start=(w,short=false)=>{
    document.querySelector('#restartButton').click();
    document.querySelector('[data-weapon='+w+']').click();
    document.querySelector('#startButton').click();soundEnabled=true;
    Object.assign(player,{x:1500,y:1300});phase4j.solids=[];phase4jInvalidateGeometry();
    activateGunWorldline();player.phase14CoverPistol=short;
    const fox={x:1585,y:1300,maxHealth:3000,health:3000,type:'normal',radius:14,speed:0,xp:1,stunnedFor:0,hitFlash:0};
    foxes=[fox];player.phase10Ammo=1;
    if(!performGunAttack()||player.phase10Ammo!==0)throw Error('real last round did not arm reload');
    return player.phase10ReloadAt;
   };
   const all=[];
   for(const [w,short] of [['sword',false],['sword',true],['spear',false],['hammer',false]]){
    const zero=start(w,short),base=mark();
    elapsed=zero-.01;tick();const early=mark()-base;
    state='paused';elapsed=zero+.01;tick();const paused=mark()-base;
    state='playing';tick();tick();const first=mark()-base;
    const empty=player.phase10Ammo===0&&!player.phase14CoverReady;
    // No tone repeated for the same completion after mute is changed.
    soundEnabled=false;tick();soundEnabled=true;tick();
    all.push({w,short,early,paused,first,empty,repeat:mark()-base});
   }
   let zero=start('sword'),base=mark();
   elapsed=zero+.01;
   if(!performGunAttack())throw Error('ready shot should win audio priority');
   tick();tick();
   const withShot=mark()-base,spent=player.phase10Ammo===3;
   zero=start('hammer');base=mark();
   elapsed=zero+.01;soundEnabled=false;tick();soundEnabled=true;tick();
   const muted=mark()-base;
   return {all,withShot,spent,muted};
  });
  console.log('Field reload ready',JSON.stringify(proof));
  for(const r of proof.all)assert.deepEqual({...r,w:null,short:null},{w:null,short:null,early:0,paused:0,first:1,empty:true,repeat:1});
  assert.deepEqual([proof.withShot,proof.spent,proof.muted],[0,true,0]);
  assert.deepEqual(issues,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
