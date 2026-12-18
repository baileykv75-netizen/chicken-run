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
    return {impact,harmless,separateMuzzle,normal,light,cap:phase4lQualityCap(),live:phase4lEffects.length,
       warnings:phase4lEffects[0]===warning&&phase4lEffects[1]===hatch,damage:[steel.health,ice.health]};
  });
  assert.deepEqual(info.impact.map(i=>[i.family,i.palette]),[['escort','escortSteel'],['escort','escortControl'],['guardian','hit']]);
  assert.deepEqual(info.damage,[72,72]);assert.equal(info.harmless,true);assert.equal(info.separateMuzzle,true);
  assert.ok(info.light[0]<info.normal[0]&&info.light[1]<info.normal[1]&&info.light[1]>0);
  assert.equal(info.cap,info.live);assert.equal(info.warnings,true);assert.deepEqual(errors,[]);
  console.log('Real hit routines distinguish chick steel, ice, guardian, no damage no contact, light/crowd limits preserve warnings',info);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
