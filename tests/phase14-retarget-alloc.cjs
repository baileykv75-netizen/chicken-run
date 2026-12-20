'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const name of [process.argv[2]||'chicken-run-offline.html']){
   const page=await browser.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true});
   try{
    await page.addInitScript(()=>{const f=requestAnimationFrame.bind(window);window.requestAnimationFrame=n=>n.name==='gameLoop'?0:f(n);});
    await page.goto(pathToFileURL(resolve(name)).href);
    await page.locator('#startButton').tap();
    const result=await page.evaluate(()=>{
     elapsed=40;
     Object.assign(player,{x:100,y:100});
     const make=(id,x,ex={})=>({id,x,y:0,health:100,maxHealth:100,equipment:[],...ex});
     const valid=make(1,90,{equipment:[999]}),down=make(2,80,{health:0}),decoy=make(3,50,{phase5Dummy:true});
     const inactive=[make(4,10,{atCoop:true}),make(5,12,{lost:true}),make(6,14,{carriedBy:{}}),make(7,16,{protectedFor:1})];
     const guard=()=>({x:0,y:0,type:'normal',health:10,target:null});
     const farOccupy=()=>({...guard(),x:620,y:620,target:valid});
     const occupy=()=>({...guard(),target:valid});
     const fmt=f=>f?.id||0;
     let set=[...inactive,valid];
     chicks=set;
     const originalArray=chicks;
     const validID=fmt(nearestAvailableChick({...guard(),type:'swift'}));
     const sourceUnchanged=chicks===originalArray&&chicks.length===5;
     const ordinary=guard();
     foxes=[ordinary,occupy(),occupy(),farOccupy()];
     const splitID=fmt(nearestAvailableChick(ordinary));
     const hold=ordinary.phase10GuardTargetUntil;
     const swiftID=fmt(nearestAvailableChick({...guard(),type:'swift'}));
     const elitesID=fmt(nearestAvailableChick({...guard(),phase4gKind:'stalker'}));
     foxes=[ordinary,occupy(),farOccupy()];
     const stillHolding=fmt(nearestAvailableChick(ordinary));elapsed=hold+0.01;
     const resumed=fmt(nearestAvailableChick(ordinary));
     chicks=[...inactive,valid,down];
     const downed=fmt(nearestAvailableChick(guard()));
     chicks=[...inactive,valid,down,decoy];
     const decoyID=fmt(nearestAvailableChick(guard()));
     chicks=[...inactive];
     const none=fmt(nearestAvailableChick(guard()));
     foxes=Array.from({length:96},(_,i)=>({x:i%8*15,y:0,type:'swift',health:10}));
     const roster=Array.from({length:10},(_,i)=>make(i+1,i*15,{atCoop:i<9}));
     chicks=roster;
     let sum=0,filters=0;
     const oldFilter=chicks.filter;
     chicks.filter=function(...args){filters++;return oldFilter.call(this,...args)};
     for(let i=0;i<2;i++)for(const f of foxes)sum+=fmt(nearestAvailableChick(f));
     return {matrix:[validID,sourceUnchanged,splitID,hold,swiftID,elitesID,stillHolding,resumed,downed,decoyID,none],sum,filters};
    });
    assert.deepEqual(result.matrix,[1,true,0,40.5,1,1,0,1,2,3,0]);
    assert.equal(result.sum,2*96*10);
    assert.equal(result.filters,0,'fox retarget must not clone a coop-filtered roster');
    console.log(name,JSON.stringify(result));
   }finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
