'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,touch] of [[390,844,true],[1366,768,false]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true});
   const faults=[];p.on('pageerror',e=>faults.push(e.message));
   await p.addInitScript(()=>{const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:r(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   const press=selector=>touch?p.locator(selector).tap():p.locator(selector).click();
   await press('[data-weapon="spear"]');await press('#startButton');
   const result=await p.evaluate(()=>{
    const fresh=(gun,double)=>{
     resetGame();state='playing';soundEnabled=false;
     if(gun)activateGunWorldline();
     Object.assign(player,{x:1200,y:1200,moving:{x:0,y:-1},lastMoveDirection:{x:0,y:-1},facing:{x:1,y:0},dashEvery:3,doubleDash:double});
     foxes=[{x:1320,y:1200,radius:14,type:'normal',health:9000,maxHealth:9000,stunnedFor:0,speed:100,xp:0,dead:false,target:player}];
     phase4j.solids=[];phase4j.mud=[];phase4j.bushes=[];phase4jInvalidateGeometry();
    };
    const cue=()=>{
     const rotations=[];let marked=0,moves=0,chevrons=0;
     const old={rotate:context.rotate,stroke:context.stroke,beginPath:context.beginPath,moveTo:context.moveTo};
     context.rotate=function(a){rotations.push(a);return old.rotate.call(this,a);};
     context.beginPath=function(){moves=0;return old.beginPath.call(this);};
     context.moveTo=function(...a){moves++;return old.moveTo.apply(this,a);};
     context.stroke=function(...a){if(context.strokeStyle==='#f2d89b'){marked++;chevrons=moves;}return old.stroke.apply(this,a);};
     try{drawPlayer();}finally{Object.assign(context,old);}
     return {marked,chevrons,angle:rotations.at(-1)};
    };
    const strike=()=>{
     if(player.gunMode)assertShot(performGunAttack());
     else {spearShots=[];player.spearBusy=false;assertShot(performSpearAttack());}
    };
    const assertShot=fired=>{if(!fired)throw Error('fixture expected a fired shot');};
    fresh(false,false);
    const start=cue();
    strike();const first=cue();strike();const next=cue();
    const before=player.y;
    strike();const used=cue(),actual=player.y<before;
    fresh(true,true);
    strike();strike();const double=cue();
    player.moving={x:0,y:0};player.lastMoveDirection={x:-1,y:0};const idle=cue();
    player.phase10Ammo=0;player.phase10ReloadAt=elapsed+1;const reloading=cue();
    player.phase10ReloadAt=0;state='paused';const paused=cue();
    return {start,first,next,used,actual,double,idle,reloading,paused};
   });
   for(const k of ['start','first','used','reloading','paused'])assert.equal(result[k].marked,0,k);
   assert.equal(result.next.marked,1);assert.equal(result.next.chevrons,1);
   assert.ok(Math.abs(result.next.angle+Math.PI/2)<.01);
   assert.ok(result.actual);
   assert.equal(result.double.marked,1);assert.equal(result.double.chevrons,2);
   assert.ok(Math.abs(result.double.angle+Math.PI/2)<.01);
   assert.ok(Math.abs(Math.abs(result.idle.angle)-Math.PI)<.01);
   assert.deepEqual(faults,[]);
   console.log(width+'px: field cue follows actual movement direction, appears only before the next dash, and yields to reload.');
   if(process.env.QA_CUE){
    await p.evaluate(()=>{
     state='playing';player.gunMode=false;player.weapon='spear';player.spearThrows=player.dashEvery-1;
     player.moving={x:1,y:0};player.facing={x:1,y:0};player.doubleDash=true;
     Object.assign(camera,{x:player.x,y:player.y});draw();
    });
    await p.screenshot({path:process.env.QA_CUE+'-'+width+'.png'});
   }
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
