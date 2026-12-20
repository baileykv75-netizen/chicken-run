// The arrow represents movement the hook already caused, never a planned pull.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const width of [390,1366]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390,offline:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
   const result=await page.evaluate(()=>{
     document.querySelector('#startButton').click();elapsed=8;
     phase4j.bushes=[];phase4j.solids=[];phase4j.mud=[];phase4jInvalidateGeometry();
     Object.assign(camera,{x:1100,y:1100,zoom:1});
     Object.assign(player,{x:1060,y:1155});
     const c=chicks[0];Object.assign(c,{x:1000,y:1100});
     const item=phase5AddItem('hookbow');phase5EquipItem(c,item.uid);phase5DispatchChick(c);Object.assign(c,{x:1000,y:1100});
     const target=(x=1166,y=1100)=>({x,y,type:'normal',health:200,maxHealth:200,speed:130,radius:14,
       phase5OpeningUntil:elapsed+1,stunnedFor:.18,hitFlash:0,dead:false});
     let f=target();foxes=[f];
     const raw={begin:context.beginPath,move:context.moveTo,line:context.lineTo,stroke:context.stroke};
     const arrows=[];let path=[];
     context.beginPath=function(){path=[];return raw.begin.apply(this,arguments)};
     context.moveTo=function(x,y){path.push([x,y,'move']);return raw.move.apply(this,arguments)};
     context.lineTo=function(x,y){path.push([x,y,'line']);return raw.line.apply(this,arguments)};
     context.stroke=function(){if(this.strokeStyle==='#456b60'&&Math.abs(this.lineWidth-3.6)<.01)arrows.push(path.slice());return raw.stroke.apply(this,arguments)};
     phase10SquadAction(c,f,'frost',false,c,true);
     const actions=phase5GearActive(c,item);
     const cue=phase10SquadSignals.get(c);
     draw();
     const path1=arrows[0];
     const preview={actions,x:f.x,hp:f.health,item:cue.item,first:cue.hookTrail?.slice(0,2),
       last:cue.hookTrail?.slice(-2),steps:cue.hookTrail?.length/2,arrow:arrows.length,
       tip:path1?.slice(-2,-1)[0],back:path1?.at(-1).map(n=>typeof n==='number'?Math.round(n):n)};
     elapsed=8.46;draw();const expires=arrows.length===1;
     phase10SquadSignals.delete(c);f=target();foxes=[f];
     phase4j.solids=[{kind:'rock',x:1082,y:1100,r:13}];phase4jInvalidateGeometry();
     const blocked=!phase5GearActive(c,item)&&!phase10SquadSignals.has(c)&&f.x===1166;
     phase4j.solids=[];phase4jInvalidateGeometry();f=target();foxes=[f];
     phase10SquadAction(c,f,'bramble-line',false,c,true);
     const other=phase5GearActive(c,item)&&phase10SquadSignals.get(c).item==='bramble-line';
     elapsed+=.5;phase5RolePings.length=0;const f2=target();foxes=[f2];phase5GearActive(c,item);
     camera.x=3000;camera.y=2400;const before=arrows.length;draw();const culled=arrows.length===before;
     camera.x=1100;camera.y=1100;draw();
     return {...preview,expires,blocked,other,culled};
   });
   console.log('Hook follows resolved pull',width,JSON.stringify(result));
   assert.deepEqual(errors,[]);
   assert.deepEqual(result,{actions:true,x:1094,hp:200,item:'hookbow',first:[1166,1100],last:[1094,1100],steps:13,
     arrow:1,tip:[1130,1096,'line'],back:[1139,1101,'line'],expires:true,blocked:true,other:true,culled:true});
   if(process.env.HOOK_PREVIEW)await page.screenshot({path:process.env.HOOK_PREVIEW+width+'.png'});
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
