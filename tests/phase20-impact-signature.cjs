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
  await p.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);
  });
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#startButton').click();
  const info=await p.evaluate(()=>{
    phase4lEffects=[];
    const chick=chicks[0];chick.atCoop=false;
    const foe=(x,y)=>({x,y,radius:14,health:100,maxHealth:100,stunnedFor:0,phase5Ambush:false,xp:0,type:'normal'});
    const steel=foe(player.x+65,player.y+12);
    const ice=foe(player.x-65,player.y+12);
    phase10GearContext='rotary';phase5Deal(chick,steel,15,0,0);
    phase10GearContext='frost';phase5Deal(chick,ice,28,0,.35);
    phase10GearContext=null;
    damageFox(steel,13,{x:1,y:0},0);
    const guardian=phase4lEffects.at(-1);
    const before=phase4lEffects.length;damageFox(steel,0,{x:1,y:0},0);
    const harmless=phase4lEffects.length===before;
    const impact=phase4lEffects.map(e=>e.impact);
    const prior=phase4lEffects.length;
    phase4lEmit('shot',steel.x,steel.y,{angle:0});
    phase4lEmit('shot',steel.x,steel.y,{angle:0,impact:{family:'guardian',force:1,palette:'gun',shape:'edge'}});
    const separateMuzzle=phase4lEffects.length===prior+2;
    function sameTarget(order){
      phase4lEffects=[];
      const f=foe(player.x+42,player.y+34);
      for(const gear of order){
        const cold=gear==='frost';
        phase10GearContext=gear;
        phase5Deal(chick,f,cold?23:15,0,cold?.35:0,cold?{x:f.x,y:f.y+80}:{x:f.x-80,y:f.y});
      }
      phase10GearContext=null;
      return {health:f.health,stun:f.stunnedFor,
        marks:phase4lEffects.map(e=>[e.impact.palette,e.impact.shape,e.angle])};
    }
    const steelThenFrost=sameTarget(['rotary','frost']),frostThenSteel=sameTarget(['frost','rotary']);
    phase4lEffects=[];
    const dx=player.x+32,dy=player.y+18;
    const emit=(x,y,angle,radius,force,shape='edge')=>
      phase4lEmit('hit',x,y,{angle,radius,impact:{family:'escort',palette:'escortSteel',shape,force}});
    emit(dx,dy,.25,20,1);
    phase4lEffects[0].age=.012;const seed=phase4lEffects[0].seed;
    emit(dx+2,dy+2,.9,35,1.7);
    emit(dx+3,dy+4,-1,27,1.48);
    const rep=phase4lEffects[0];
    const duplicate={n:phase4lEffects.length,stableSeed:rep.seed===seed,
      representative:[rep.impact.force,rep.x-dx,rep.y-dy,rep.angle,rep.radius,rep.age]};
    emit(dx+2,dy+2,0,31,1,'point');
    const shapeSeparate=phase4lEffects.length===2;
    phase4lEffects=[];
    phase4lEmit('warning',player.x,player.y);
    phase4lEmit('hatch',player.x,player.y);
    const warning=phase4lEffects[0],hatch=phase4lEffects[1];
    const paintModel=Object.assign({},guardian,{age:.08});
    // Observe calls made by the real Canvas painter without changing capture,
    // HP, pixels, gameplay timing or the default stage effect queue.
    const saved=[context.stroke,context.fill];
    function paint(low){
      const previous=stage4e1LightRendering;
      stage4e1LightRendering=low;
      let strokes=0,fills=0;
      context.stroke=function(...args){strokes++;return saved[0].apply(this,args);};
      context.fill=function(...args){fills++;return saved[1].apply(this,args);};
      phase4lDrawEffect(paintModel);
      [context.stroke,context.fill]=saved;
      stage4e1LightRendering=previous;
      return [strokes,fills];
    }
    const normal=paint(false),light=paint(true);
    for(let i=0;i<150;i++)phase4lEmit('hit',player.x+(i%9)*22,player.y+55+Math.floor(i/9)*15,
      {impact:{family:'escort',force:1,palette:'escortSteel',shape:'point'}});
    return {impact,harmless,separateMuzzle,steelThenFrost,frostThenSteel,duplicate,shapeSeparate,normal,light,cap:phase4lQualityCap(),live:phase4lEffects.length,
       warnings:phase4lEffects[0]===warning&&phase4lEffects[1]===hatch,damage:[steel.health,ice.health]};
  });
  assert.deepEqual(info.impact.map(i=>[i.family,i.palette]),[['escort','escortSteel'],['escort','escortControl'],['guardian','hit']]);
  assert.deepEqual(info.damage,[72,72]);assert.equal(info.harmless,true);assert.equal(info.separateMuzzle,true);
  const steel=['escortSteel','edge',0],frost=['escortControl','clamp',-Math.PI/2];
  assert.deepEqual(info.steelThenFrost,{health:62,stun:.35,marks:[steel,frost]},'same-target rotary then damaging frost both read');
  assert.deepEqual(info.frostThenSteel,{health:62,stun:.35,marks:[frost,steel]},'same-target damaging frost then rotary both read');
  assert.deepEqual(info.duplicate,{n:1,stableSeed:true,representative:[1.7,2,2,.9,35,.012]});
  assert.equal(info.shapeSeparate,true);
  assert.ok(info.light[0]<info.normal[0]&&info.light[1]<info.normal[1]&&info.light[1]>0);
  assert.equal(info.cap,info.live);assert.equal(info.warnings,true);assert.deepEqual(errors,[]);
  console.log('Real hit routines distinguish chick steel, ice, guardian, no damage no contact, light/crowd limits preserve warnings',info);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
