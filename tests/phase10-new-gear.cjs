'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage();
  const faults=[];p.on('pageerror',e=>faults.push(e.message));
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#phase6Seed').fill('GEAR-PATH');
  await p.locator('#startButton').click();
  const report=await p.evaluate(()=>{
   phase4j.solids=[];phase4j.mud=[];foxes=[];elapsed=20;
   const c=chicks[0];phase5DispatchChick(c);c.x=1100;c.y=1100;
   const at=(x,y=0,extra={})=>({x:c.x+x,y:c.y+y,radius:13,speed:0,health:200,maxHealth:200,
     stunnedFor:0,type:'normal',hitFlash:0,dead:false,...extra});
   const g1={id:'hookbow',level:1},g2={id:'return-scythe',level:1};
   const f=at(140);
   foxes=[f];const holds=!phase5GearActive(c,g1);
   f.phase5OpeningUntil=elapsed+1;
   const initial=f.x,pulled=phase5GearActive(c,g1)&&initial-f.x===72&&f.health===200;
   const found=phase5RolePings.at(-1)?.label.includes('牵索弩');
   const carrier=at(120,0,{carrying:{},phase5OpeningUntil:elapsed+1}),
         attacker=at(110,25,{phase4gKind:'charger',phase4gMode:'windup',phase5OpeningUntil:elapsed+1});
   foxes=[carrier,attacker];const safe=!phase5GearActive(c,g1);
   const wall=at(142,0,{phase5OpeningUntil:elapsed+1});
   phase4j.solids=[{kind:'rock',x:c.x+65,y:c.y,r:22}];
   foxes=[wall];const blocked=!phase5GearActive(c,g1);
   phase4j.solids=[];
   const direct=at(142), off=at(120,88);foxes=[direct,off];
   const cast=phase5GearActive(c,g2);
   const first=direct.health<200&&off.health===200&&phase10Scythes.length===1;
   // Directly inspect the real World paint, not a static icon or screenshot.
   // Trace only the softly dashed path to the moving owner.
   Object.assign(player,{x:1150,y:1180});
   updateCamera(0,true);
   const capture=()=>{
    let active=false,from=null,lanes=[];
    const ctx=context,methods=['setLineDash','moveTo','lineTo','restore'],ds=methods.map(key=>ctx[key]);
    ctx.setLineDash=function(v){if(v.length===2&&v[0]===5&&v[1]===7)active=true;else active=false;return ds[0].call(this,v);};
    ctx.moveTo=function(x,y){if(active)from=[x,y];return ds[1].call(this,x,y);};
    ctx.lineTo=function(x,y){if(active&&from)lanes.push([from,[x,y]]);return ds[2].call(this,x,y);};
    ctx.restore=function(){active=false;return ds[3].call(this);};
    try{drawWorld();}finally{methods.forEach((key,i)=>ctx[key]=ds[i]);}
    return lanes;
   };
   const point=phase10Scythes[0].point;
   const originLane=capture();
   c.y+=175;
   const turnedLane=capture();
   const guide=JSON.stringify(originLane)===JSON.stringify([[[point.x,point.y],[c.x,c.y-175]]])&&
     JSON.stringify(turnedLane)===JSON.stringify([[[point.x,point.y],[c.x,c.y]]]);
   phase4j.solids=[{kind:'rock',x:(point.x+c.x)/2,y:(point.y+c.y)/2,r:25}];
   const noFalsePreview=capture().length===0;
   phase4j.solids=[];c.atCoop=true;
   const noStowedPreview=capture().length===0;
   c.atCoop=false;elapsed+=.5;phase5UpdateGearCombat(.03);
   const turn=off.health<200&&phase10Scythes.length===0;
   c.y-=175;foxes=[at(110)];phase5GearActive(c,g2);
   const health=foxes[0].health;c.atCoop=true;
   elapsed+=.5;phase5UpdateGearCombat(.03);
   const stowed=foxes[0].health===health&&phase10Scythes.length===0;
   return {holds,pulled,found,safe,blocked,cast,first,guide,noFalsePreview,noStowedPreview,turn,stowed};
  });
  assert.deepEqual(report,Object.fromEntries(Object.keys(report).map(k=>[k,true])));
  assert.deepEqual(faults,[]);
  console.log(report);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
