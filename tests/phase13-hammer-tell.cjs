'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const width of [390,1366]){
   const p=await b.newPage({viewport:{width,height:780},offline:true,hasTouch:width===390});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
   await p.goto(pathToFileURL(resolve(process.argv[2])).href);
   const got=await p.evaluate(()=>{
    phase6Input.value='FARM-PR-02';
    document.querySelector('[data-weapon=hammer]').click();
    document.querySelector('#startButton').click();
    soundEnabled=false;
    phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
    Object.assign(player,{x:680,y:650,hammerWindup:0,facing:{x:1,y:0}});
    updateCamera(0,true);
    const fox=(x,y)=>({x,y,health:300,maxHealth:300,type:'normal',radius:14,
      stunnedFor:0,speed:0,xp:1,dead:false,hitFlash:0});
    const target=fox(736,650);foxes=[target];
    function measure(){
      const arcs=[],original=context.arc,alpha=context.globalAlpha;
      context.arc=function(...args){
        if(this.strokeStyle==='#45563a'||this.strokeStyle==='#fff1c1')arcs.push(args);
        return original.apply(this,args);
      };
      try{phase13DrawHammerTell();}finally{delete context.arc;}
      return {arcs,clean:context.globalAlpha===alpha&&context.getLineDash().length===0};
    }
    const idle=measure().arcs.length;
    const started=beginHammerWindup();
    const first=measure();
    const dir=player.hammerDirection;
    // Move north while aiming north after the target has gone west.
    player.y-=33;player.facing={x:0,y:-1};target.x-=145;
    player.hammerWindup=player.hammerWindupBase*.4;
    const center={x:player.x+Math.min(44,player.attackRange*.38),y:player.y};
    const contested=measure();
    const afterDraw=player.hammerWindup;
    const oldState=state;state='paused';const paused=measure().arcs.length;
    state=oldState;
    const radius=player.slamRadius+20;
    const hit=fox(center.x+radius-1,center.y),miss=fox(center.x+radius+1,center.y);
    foxes=[hit,miss];
    player.secondarySlam=true;
    player.hammerWindup=0;
    resolveHammerAttack();
    const impact=hammerSlams.at(-1),echo=stage4cDelayedSlams.at(-1);
    const afterImpact=measure().arcs.length;
    player.hammerWindup=player.hammerWindupBase;
    activateGunWorldline();
    const afterGun=measure().arcs.length;
    resetGame();
    const reset=measure().arcs.length;
    return {idle,started,first,dir,center,contested,afterDraw,paused,afterImpact,afterGun,reset,
      realX:impact.x,realY:impact.y,echoX:echo.x,echoY:echo.y,radius,
      hit:hit.health<300,miss:miss.health===300};
   });
   assert.deepEqual([got.idle,got.paused,got.afterImpact,got.afterGun,got.reset],[0,0,0,0,0]);
   assert.ok(got.started&&got.first.clean&&got.contested.clean);
   assert.deepEqual(got.dir,{x:1,y:0});
   const {x,y}=got.center;
   assert.deepEqual(got.contested.arcs[0].slice(0,3),[x,y,got.radius]);
   assert.deepEqual([got.realX,got.realY,got.echoX,got.echoY],[x,y,x,y]);
   assert.equal(got.contested.arcs.length,2);
   assert.ok(Math.abs(got.contested.arcs[1][4]-(-Math.PI/2+Math.PI*1.2))<.00001);
   assert.ok(Math.abs(got.afterDraw-.112)<.00001);
   assert.ok(got.hit&&got.miss,JSON.stringify(got));
   assert.deepEqual(errors,[]);
   console.log(width+'px: real hammer trigger, locked landing follows movement, hit/echo agree, no stray cues',got.center);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
