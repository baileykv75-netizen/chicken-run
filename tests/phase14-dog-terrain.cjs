'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true});
  await page.addInitScript(()=>{const f=requestAnimationFrame.bind(window);window.requestAnimationFrame=n=>n.name==='gameLoop'?0:f(n);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  await page.locator('#startButton').click();
  const results=await page.evaluate(()=>{
   function scene(obstacle,short=false,tier=1){
    resetGame();soundEnabled=false;elapsed=28;
    const x=1000,y=950,tx=short?x+21:x+145;
    Object.assign(player,{x:x-35,y});
    setSkillLevel('brucie',tier);player.brucieCooldown=20;
    const captive=chicks[0];
    Object.assign(captive,{atCoop:false,x:tx,y:y+14,health:0});
    const f={x:tx,y,radius:14,health:120,maxHealth:120,dead:false,carrying:captive,target:null,
      invulnerableFor:0,stunnedFor:0,hitFlash:0,xp:0,type:'normal'};
    captive.carriedBy=f;foxes=[f];
    phase4j.solids=obstacle?[obstacle]:[];phase4j.mud=[];phase4jInvalidateGeometry();
    const dog={x,y,radius:10,life:4,biteCooldown:0,target:f,phase:0};
    stage4bDogs=[dog];
    let crossed=false,enteredSolid=false,farSide=0,biteTime=null,biteGap=null;
    const initiallyBlocked=!phase4jLineClear(dog.x,dog.y,f.x,f.y,3);
    for(let i=0;i<180;i++){
     elapsed+=1/60;
     // The point-blank thin-log fixture begins at artificial fox clearance;
     // move the live carrier into clear ground after proving no ghost bite.
     if(short&&i===22){f.x=x+80;captive.x=f.x;}
     const prior={x:dog.x,y:dog.y};
     const legal=phase4jLineClear(dog.x,dog.y,f.x,f.y,3);
     updateBrucie(1/60);
     farSide=Math.max(farSide,Math.abs(dog.y-y));
     enteredSolid||=!phase4jClear(dog.x,dog.y,dog.radius);
     crossed||=!phase4jLineClear(prior.x,prior.y,dog.x,dog.y,dog.radius);
     if(f.health<120){biteTime=i;biteGap=Math.hypot(dog.x-f.x,dog.y-f.y);if(!legal)biteGap=-1;break;}
    }
    return {initiallyBlocked,crossed,enteredSolid,farSide,biteTime,biteGap,damage:120-f.health,
      freed:!captive.carriedBy&&!f.carrying,hp:captive.health,rescues:phase5RunStats.rescued,timer:dog.biteCooldown};
   }
   const x=1000,y=950;
   const log={kind:'log',ax:x+65,ay:y-65,bx:x+65,by:y+65,r:13};
   const thin={kind:'log',ax:x+10.5,ay:y-35,bx:x+10.5,by:y+35,r:.2};
   const rock={kind:'rock',x:x+73,y,r:27};
   return {empty:scene(null),log:scene(log),rock:scene(rock),thin:scene(thin,true),tier2:scene(null,false,2)};
  });
  console.log(JSON.stringify(results));
  for(const [key,row] of Object.entries(results)){
   assert.ok(row.biteTime!==null&&row.biteGap>=0,key);
   assert.deepEqual([row.crossed,row.enteredSolid,row.freed,row.hp,row.rescues,row.timer],
    [false,false,true,18,1,.48],key);
   assert.equal(row.damage,key==='tier2'?18:12);
   assert.equal(row.initiallyBlocked,!['empty','tier2'].includes(key));
  }
  assert.ok(results.log.farSide>65&&results.log.biteTime>results.empty.biteTime);
  assert.ok(results.rock.farSide>27&&results.rock.biteTime>results.empty.biteTime);
  assert.ok(results.thin.biteTime>=22);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
