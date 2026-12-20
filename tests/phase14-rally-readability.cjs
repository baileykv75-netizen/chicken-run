// The caller reveals a real open pack; never report haste on a fox whose AI
// ignores it. Observe the existing canvas renderer, not a parallel debug UI.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  const proof=await page.evaluate(()=>{
   document.querySelector('#startButton').click();
   Object.assign(player,{x:1245,y:1000});chicks[0].atCoop=true;
   phase4j.bushes=[];phase4j.mud=[];
   const foe=(x,y)=>({x,y,health:100,maxHealth:100,speed:160,hitFlash:0,radius:14,stunnedFor:0,xp:1,type:'normal',target:null,fatigue:0});
   const c=phase4gMakeElite(foe(1000,1000),'caller');c.phase4gCooldown=0;
   const hidden=foe(1000,1150),open=foe(1009,911);
   const elite=phase4gMakeElite(foe(1050,945),'charger');
   const grab=foe(1080,1020);grab.carrying=chicks[0];
   phase4j.solids=[{kind:'log',ax:938,ay:1080,bx:1060,by:1080,r:13}];phase4jInvalidateGeometry();
   foxes=[c,hidden,elite,grab];
   phase4gUpdateElite(c,.02);
   const noFalseTell=c.phase4gMode!=='callTell';
   Object.assign(c,{x:1000,y:1000,phase4gMode:'pursue',phase4gCooldown:0});
   foxes.push(open);phase4gUpdateElite(c,.02);
   const tell=c.phase4gMode==='callTell'&&!open.phase4gHasteFor;
   elapsed+=1;phase4gUpdateElite(c,.9);
   const rally={open:open.phase4gHasteFor||0,hidden:hidden.phase4gHasteFor||0,elite:elite.phase4gHasteFor||0,captive:grab.phase4gHasteFor||0};
   const original=context.stroke;
   let strokes=0;
   context.stroke=function(...args){if(this.strokeStyle==='#5b7f70'&&Math.abs(this.lineWidth-2.6)<.01)strokes++;return original.apply(this,args);};
   const markFor=(f)=>{const n=strokes;drawFox(f);return strokes-n;};
   const cue=[markFor(open),markFor(hidden),markFor(elite),markFor(grab)];
   // Real expiry is shared with the speed, not a separate animation timer.
   c.dead=true;elite.dead=true;grab.dead=true;hidden.dead=true;
   foxes=[open];updateFoxes(2.15);
   const expired=open.phase4gHasteFor===0&&markFor(open)===0&&open.speed===160;
   context.stroke=original;
   return {noFalseTell,tell,rally,cue,expired};
  });
  console.log('Caller cue',JSON.stringify(proof));
  assert.equal(proof.noFalseTell,true,'opaque log must not create a false rally tell');
  assert.equal(proof.tell,true);
  assert.deepEqual(proof.rally,{open:2.1,hidden:0,elite:0,captive:0});
  assert.deepEqual(proof.cue,[1,0,0,0]);
  assert.equal(proof.expired,true);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
