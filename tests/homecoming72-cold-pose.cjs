'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[568,320],[1366,768]]){
   const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:width<900});
   const errors=[],requests=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f)});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);await page.locator('#startButton').click();
   const out=await page.evaluate(async()=>{
    await Promise.all(['guardian','spear','sword'].map(k=>stage4d2Sprites[k].decode()));
    const healthy=(x,y)=>({x,y,radius:14,health:1000,maxHealth:1000,stunnedFor:0,type:'normal',dead:false,xp:0,hitFlash:0});
    phase4j.solids=[];phase4j.mud=[];phase4jInvalidateGeometry();
    Object.assign(player,{x:1400,y:1300,weapon:'sword',gunMode:false,attackRange:90,attackDamage:70,knockback:0,lastMoveDirection:{x:1,y:0}});
    elapsed=20;foxes=[];const miss=performSwordAttack(),empty=phase72ColdVisual(player,false,false);
    const fox=healthy(1460,1300);foxes=[fox];const slash=performSwordAttack();const first=phase72ColdVisual(player,false,false);
    const before=fox.health;
    elapsed+=.09;const middle=phase72ColdVisual(player,false,false),bodyStable=[player.x,player.y,fox.health];
    const quiet=phase72ColdVisual(player,true,false)===null&&phase72ColdVisual(player,false,true)===null;
    elapsed+=.10;const finished=phase72ColdVisual(player,false,false);
    // Genuine interception, not a normal strike falsely credited.
    player.phase10ColdPledge=true;player.phase11Technique='tech-guard-sword';player.phase11ReadyAt=0;player.phase20GuardStill=0;
    const guard=healthy(1476,1300);Object.assign(guard,{phase4gKind:'charger',phase4gMode:'windup',phase4gTelegraph:{dir:{x:-1,y:0},length:120},phase4gChargeStart:{x:guard.x,y:guard.y}});foxes=[guard];
    for(let i=0;i<16;i++)phase20GuardStance({x:0,y:0},1/60);
    const intercepted=performSwordAttack(),guardPose=phase72ColdVisual(player,false,false),guardMode=guard.phase4gMode;
    elapsed+=1;foxes=[];player.home72TacticAt=0;const sweep=home72TacticCast(),tacticPose=phase72ColdVisual(player,false,false);
    elapsed+=1;
    Object.assign(player,{weapon:'spear',phase11Technique:null,phase10ColdPledge:false,spearBusy:false,spearThrows:0,spearCount:1,projectileSpeed:600,damageOut:35,damageBack:32,attackRange:220,maxPierce:4,home72TacticAt:0,dashEvery:0});
    spearShots=[];foxes=[healthy(1400,1370)];
    const thrown=performSpearAttack(),throwPose=phase72ColdVisual(player,false,false),shotCount=spearShots.length;
    const hiding=!phase72SpearInHand(player,throwPose,false,false),light=phase72SpearInHand(player,throwPose,true,false);
    // Observe actual canvas draws (cache sources), not just pose constants.
    const drawImage=context.drawImage.bind(context),spearRaster=stage4d2Raster(stage4d2Sprites.spear);
    let heldDraws=0;context.drawImage=(img,...rest)=>{if(img===spearRaster)heldDraws++;return drawImage(img,...rest)};
    drawPlayer();const thrownHeld=heldDraws;const busy=performSpearAttack();
    elapsed+=.21;const waiting=phase72ColdVisual(player,false,false),waitHidden=!phase72SpearInHand(player,waiting,false,false);
    heldDraws=0;drawPlayer();const waitingHeld=heldDraws;
    const thrust=home72TacticCast(),thrustPose=phase72ColdVisual(player,false,false),thrustHeld=phase72SpearInHand(player,thrustPose,false,false);
    heldDraws=0;drawPlayer();const thrustDraw=heldDraws;
    for(let i=0;i<200&&spearShots.length;i++){elapsed+=1/60;updateSpearShots(1/60);}
    const returned=!player.spearBusy&&spearShots.length===0&&phase72SpearInHand(player,phase72ColdVisual(player,false,false),false,false);
    heldDraws=0;drawPlayer();const returnedDraw=heldDraws;context.drawImage=drawImage;
    // A physically blocked Q never registers a new pose or consumes cooldown.
    elapsed+=20;player.home72TacticAt=0;player.lastMoveDirection={x:1,y:0};
    phase4j.solids=[{kind:'rock',x:player.x+28,y:player.y,r:18}];phase4jInvalidateGeometry();const blocked=home72TacticCast(),blockedPose=phase72ColdVisual(player,false,false);
    const old=player.phase72ColdPose;player.gunMode=true;const converted=phase72ColdVisual(player,false,false);
    const result={miss,empty,slash,first,middle,before,bodyStable,quiet,finished,intercepted,guardPose,guardMode,sweep,tacticPose,thrown,throwPose,shotCount,hiding,light,thrownHeld,busy,waiting,waitHidden,waitingHeld,thrust,thrustPose,thrustHeld,thrustDraw,returned,returnedDraw,blocked,blockedPose,converted,sameStamp:old===player.phase72ColdPose};
    return result;
   });
   assert(!out.miss&&!out.empty&&out.slash&&out.first.kind==='slash'&&out.first.angle===0&&out.before<1000);
   assert(Math.abs(out.middle.swing)>.6&&out.bodyStable[0]===1400&&out.bodyStable[1]===1300&&out.bodyStable[2]===out.before);
   assert(out.quiet&&!out.finished&&out.intercepted&&out.guardPose.kind==='intercept'&&out.guardMode==='recover'&&out.sweep&&out.tacticPose.kind==='sweep');
   assert(out.thrown&&out.throwPose.kind==='throw'&&Math.abs(out.throwPose.angle-Math.PI/2)<1e-9&&out.shotCount===1&&out.hiding&&out.light);
   assert(out.thrownHeld===0&&!out.busy&&!out.waiting&&out.waitHidden&&out.waitingHeld===0);
   assert(out.thrust&&out.thrustPose.kind==='thrust'&&out.thrustHeld&&out.thrustDraw===1&&out.returned&&out.returnedDraw===1);
   assert(!out.blocked&&!out.blockedPose&&!out.converted&&out.sameStamp);
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log(width,height,JSON.stringify(out));await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
