// A short landscape fixture proves the checked route is indicated before
// its first ground print fits the camera. No encounter balance is modified.
'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[480,280],[568,320],[390,844]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,offline:true});
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(resolve(process.argv[2])).href);
   const out=await p.evaluate(()=>{
    document.getElementById('phase6Seed').value='FARM-PR-01';document.getElementById('startButton').click();
    const home=phase5Coop();
    let from,plan;
    for(let i=0;i<32;i++){
     const a=i*Math.PI/16;
     const p={x:home.x+Math.cos(a)*810,y:home.y+Math.sin(a)*810};
     if(!phase4jReachable(p.x,p.y,18))continue;
     const f=homecoming72FinalePlan(home,p,phase4jReachable,homecoming72LaneClear,player.speed);
     if(!f)continue;
     Object.assign(player,p);updateCamera(1/60,true);
     if(Array.from({length:5},(_,j)=>j/4).some(t=>phase4jVisible({x:f.entry.x+(f.flank.x-f.entry.x)*t,y:f.entry.y+(f.flank.y-f.entry.y)*t},0)))continue;
     from=p;plan=f;break;
    }
    if(!plan)throw Error('no offscreen approach');
    for(let i=0;i<8;i++){const c=phase4hCreateChick();Object.assign(c,home,{atCoop:true});chicks.push(c);}
    if(phase5SafeCount()!==9)throw Error('invalid final roster');
    phase5.carried=phase5.eggs.shift();
    homecoming72StepFinale();
    const act=homecoming72Finale;
    if(!act?.entry)throw Error('no live final trail');
    if(typeof homecoming72EntryBearing!=='function')return {present:false};
    const near=homecoming72EntryBearing(act);
    const toward=near&&Math.abs(Math.atan2(act.entry.y-from.y,act.entry.x-from.x)-near.angle)<1e-8;
    const bounds=near&&phase4jVisible(near,-26/camera.zoom);
    const kept=homecoming72LaneClear(from,act.entry,22)&&homecoming72LaneClear(act.entry,act.flank,23);
    const count=()=>{
     let n=0;const old=homecoming72Footprint;
     homecoming72Footprint=(...args)=>{n++;return old(...args);};
     try{drawWorld();}finally{homecoming72Footprint=old;}
     return n;
    };
    const marks=count();
    const e=phase5.carried;
    phase5.carried=null;phase5.dropped=e;
    const noDrop=!homecoming72EntryBearing(act)&&count()===0;
    phase5.dropped=null;phase5.carried=phase5.eggs[0];
    const noOther=count()===0;
    phase5.carried=e;Object.assign(player,act.entry);updateCamera(1/60,true);
    const handsOff=!homecoming72EntryBearing(act)&&count()>=1;
    return {present:true,toward,bounds,kept,marks,noDrop,noOther,handsOff};
   });
   console.log(width,height,JSON.stringify(out));
   a.deepEqual(out,{present:true,toward:true,bounds:true,kept:true,marks:2,noDrop:true,noOther:true,handsOff:true});
   a.deepEqual(errors,[]);await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
