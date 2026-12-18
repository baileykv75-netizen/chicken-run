'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
   const p=await b.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   await p.locator('#startButton').click();
   const r=await p.evaluate(()=>{
     elapsed=11;phase4j.solids=[];
     const chick=chicks[0],x=player.x,y=player.y;
     const armor=phase5AddItem('armor');
     if(!phase5EquipItem(chick,armor.uid)||!phase5DispatchChick(chick))throw Error('Real gear and dispatch required');
     chick.x=x-52;chick.y=y+8;const hp=player.health;
     const foe={x:x+40,y,radius:14,health:100,maxHealth:100,type:'normal',target:player,stunnedFor:0};
     foxes=[foe];
     const plain=phase5BreakCharge(foe,true,chick),noFake=phase4lEffects.length===0;
     phase5ArmorGuard(chick,armor);
     phase5ArmorGuard(chick,armor);
     const did=phase4lEffects.find(e=>e.kind==='guardContact');
     const strike={x:x-57,y:y+34,radius:14,health:100,maxHealth:100,type:'normal',target:player,phase4gKind:'charger',phase4gMode:'windup',stunnedFor:0};
     foxes.push(strike);
     const real=phase5BreakCharge(strike,true,chick);
     phase5BreakCharge(strike,true,chick);
     const snap=phase4lEffects.find(e=>e.kind==='breakContact');
     const observe=(e,lean)=>{
       stage4e1LightRendering=lean;
       let n=0,s=0;
       const S=context.stroke,F=context.fill;
       context.stroke=function(){n++;return S.apply(this,arguments);};
       context.fill=function(){s++;return F.apply(this,arguments);};
       try{phase4lDrawEffect(e);}finally{context.stroke=S;context.fill=F;}
       return[n,s];
     };
     const normal=observe(did,false),light=observe(snap,true);
     const distinct=phase4lEffects.map(e=>e.kind);
     phase4lEffects=[];
     for(let i=0;i<phase4lQualityCap();i++)phase4lEmit('warning',x,y,{radius:16});
     const cap=phase4lQualityCap();
     const denied=!phase4lEmit('guardContact',x,y,{radius:24})&&phase4lEffects.length===cap&&
       phase4lEffects.every(e=>e.kind==='warning');
     return {plain,noFake,real,distinct,guardPosition:[did.x-x,did.y-y,did.angle],normal,light,denied,
       hpSame:player.health===hp&&foe.health===100&&strike.health===100,
       received:[phase5RoleStats.guards,phase5RoleStats.interrupts],recover:strike.phase4gMode};
   });
   assert.ok(!r.plain&&r.noFake&&r.real&&r.denied&&r.hpSame);
   assert.deepEqual(r.distinct,['guardContact','breakContact']);
   assert.deepEqual(r.guardPosition,[13,-3,0]);
   assert.deepEqual(r.normal,[5,0]);
   assert.deepEqual(r.light,[1,0]);
   assert.deepEqual(r.received,[1,1]);assert.equal(r.recover,'recover');
   assert.deepEqual(errors,[]);
   console.log('Chick defense: one true directional guard plate, one true canceled charge bracket, lean strokes, no danger cue displaced',r);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
