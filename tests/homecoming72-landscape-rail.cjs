'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[480,280],[568,320],[640,360],[844,390],[844,460],[390,844]]){
   const p=await b.newPage({offline:true,hasTouch:true,isMobile:true,viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
   const errors=[],network=[];p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f)});
   await p.goto(pathToFileURL(resolve(process.argv[2])).href);
   await p.fill('#phase6Seed','FARM-MEADOW');await p.locator('#startButton').click();
   const result=await p.evaluate(()=>{
    const home=phase5Coop(),egg=phase5.eggs.find(e=>e.route==='short');
    Object.assign(player,egg);updateCamera(0,true);update(1/60);updateHud(true);draw();
    // First real pickup invoked by the normal update pipeline.
    if(!phase5.carried)throw Error('fixture did not pick egg');
    const info=['#phase6Direction','#phase5Status','#phase6Legend','#waveNotice'];
    const rect=s=>{
     const el=document.querySelector(s),b=el.getBoundingClientRect(),style=getComputedStyle(el);
     if(b.width===0||b.height===0||style.visibility==='hidden'||style.display==='none')return null;
     return {sel:s,x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),text:el.textContent};
    };
    const cross=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
    const sample=()=>{
      const notes=info.map(rect).filter(Boolean),buttons=['#home72Tactic','#soundButton','#phase5Map'].map(rect).filter(Boolean);
      const overlap=[];for(let i=0;i<notes.length;i++){
        for(const x of [...notes.slice(i+1),...buttons])if(cross(notes[i],x)>0)overlap.push([notes[i].sel,x.sel,cross(notes[i],x)]);
      }
      for(let i=0;i<buttons.length;i++)for(const x of buttons.slice(i+1))if(cross(buttons[i],x)>0)overlap.push([buttons[i].sel,x.sel,cross(buttons[i],x)]);
      return {notes,buttons,overlap};
    };
    const first=sample();
    // Long late guidance uses the existing live iron-mask priority logic.
    phase5.deliveries=6;phase5.runs=7;
    let found=false;
    for(let r=510;r<1050&&!found;r+=55)for(let k=0;k<24;k++){
      const a=k*Math.PI/12;player.x=home.x+r*Math.cos(a);player.y=home.y+r*Math.sin(a);
      if(phase4jClear(player.x,player.y,player.radius)&&phase20MaskPlan()){found=true;break;}
    }
    if(!found)throw Error('no free fixed warning lane');
    elapsed+=1;phase20MaskStep();phase6UIFrame();updateHud(true);updateCamera(0,true);draw();
    if(!phase6Legend.textContent.includes('铁面狐'))throw Error('mask fixture missing live warning');
    const late=sample();
    return {first,late};
   });
   console.log(JSON.stringify({width,height,result}));
   if(width>height){
     for(const [k,sample] of Object.entries(result)){
       assert.deepEqual(sample.overlap,[],width+' '+k);
       for(const n of sample.notes)assert(n.x>=0&&n.y>=0&&n.x+n.w<=width+1&&n.y+n.h<=height+1,n.sel);
       assert(sample.buttons.some(x=>x.sel==='#home72Tactic'));
     }
   }
   await p.locator('#home72Tactic').tap();
   assert(await p.evaluate(()=>player.home72TacticAt>elapsed),'actual touch casts tactic');
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
