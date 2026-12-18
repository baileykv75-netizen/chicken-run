'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try {
  async function checked(file){
   const page=await browser.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    const next=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f.name==='gameLoop'?0:next(f);
   });
   await page.goto(pathToFileURL(resolve(file)).href);
   await page.locator('#startButton').click();
   const result=await page.evaluate(()=>{
    phase4lEffects.length=0;
    const chick=chicks[0];chick.atCoop=false;
    const fx=(x,y)=>({x,y,radius:14,health:100,maxHealth:100,stunnedFor:0,phase5Ambush:false,xp:0,type:'normal'});
    const types=['rotary','frost','hammer','guardian'];
    const hits={};
    for(let i=0;i<types.length;i++){
     const type=types[i],fox=fx(player.x-45+i*33,player.y-55+i*27);
     if(type==='guardian'){phase10GearContext=null;damageFox(fox,19,{x:1,y:0},0);}
     else {phase10GearContext=type;phase5Deal(chick,fox,19,0,.28);}
     const e=phase4lEffects.at(-1),data=e.impact;
     const prior=phase4lEffects.length;
     damageFox(fox,0,{x:1,y:0},0);
     hits[type]={hp:fox.health,stun:fox.stunnedFor,force:data.force,
                 palette:data.palette,shape:data.shape,
                 emptyUnchanged:prior===phase4lEffects.length,native:e};
    }
    phase10GearContext=null;
    const measure=(e,lean)=>{
     const before=stage4e1LightRendering;stage4e1LightRendering=lean;
     const names=['stroke','fill','closePath','rotate'];
     const old=names.map(k=>context[k]);
     const counts={};
     names.forEach((k,i)=>{
      counts[k]=0;
      context[k]=function(...a){counts[k]++;return old[i].apply(this,a);};
     });
     try{phase4lDrawEffect({...e,age:.075});return counts;}
     finally{names.forEach((k,i)=>context[k]=old[i]);stage4e1LightRendering=before;}
    };
    for(const hit of Object.values(hits)){
     hit.normal=measure(hit.native,false);hit.lean=measure(hit.native,true);
     delete hit.native;
    }
    phase4lEffects.length=0;
    const fixed=[[52,3],[66,20]].map(([dx,dy])=>fx(player.x+dx,player.y+dy));
    foxes=fixed;
    chick.x=player.x;chick.y=player.y;
    const frost={id:'frost',level:1};
    const heldBefore=phase5RoleStats.controls,damageBefore=phase5RoleStats.damage;
    const whiteCast=phase5GearActive(chick,frost);
    const contours=phase4lEffects.filter(e=>e.kind==='controlContact');
    const white={cast:whiteCast,hp:fixed.map(f=>f.health),stun:fixed.map(f=>f.stunnedFor),
      change:phase5RoleStats.controls-heldBefore,damage:phase5RoleStats.damage-damageBefore,
      markers:contours.map(e=>e.impact.shape),normal:contours[0]?measure(contours[0],false):null,
      lean:contours[0]?measure(contours[0],true):null};
    phase5GearActive(chick,frost);
    white.repeat=phase4lEffects.filter(e=>e.kind==='controlContact').length;
    phase4lEffects.length=0;
    const cap=phase4lQualityCap();
    for(let i=0;i<cap;i++)phase4lEffects.push({kind:'warning',age:0});
    const protectedFox=fx(player.x+52,player.y+3);
    foxes=[protectedFox];phase5GearActive(chick,frost);
    white.protected=phase4lEffects.length===cap&&phase4lEffects.every(e=>e.kind==='warning');
    white.stillFreezes=protectedFox.health===100&&protectedFox.stunnedFor>.3;
    return {hits,white};
   });
   await page.close();assert.deepEqual(errors,[]);return result;
  }
  const {hits:main,white}=await checked(process.argv[2]||'index.html');
  const prior=process.argv[3]?await checked(process.argv[3]):null;
  const baseline=prior?.hits||null;
  assert.ok(white.cast);
  assert.deepEqual(white.hp,[100,100],'white frost does not fake damage');
  assert.ok(white.stun.every(v=>v>.30));assert.equal(white.change,2);assert.equal(white.damage,0);
  assert.deepEqual(white.markers,['clamp'],'one confirmation for two real freezes per activation');
  assert.deepEqual(white.normal,{stroke:0,fill:2,closePath:4,rotate:1});
  assert.deepEqual(white.lean,{stroke:0,fill:1,closePath:2,rotate:1});
  assert.equal(white.repeat,1,'no cue for refreshing the same opening');
  assert.ok(white.protected&&white.stillFreezes,'danger rings keep their slots and the real control remains');
  if(prior)assert.deepEqual(white.hp,prior.white.hp);
  assert.deepEqual(Object.fromEntries(Object.entries(main).map(([k,v])=>[k,v.shape])),
    {rotary:'edge',frost:'clamp',hammer:'crush',guardian:'point'});
  assert.deepEqual(Object.values(main).map(x=>x.palette),['escortSteel','escortControl','escortHeavy','hit']);
  assert.equal(main.frost.normal.closePath,4,'two jaws per silhouette fill');
  assert.equal(main.frost.lean.closePath,2,'two jaws survive lightweight rendering');
  for(const kind of ['rotary','frost','hammer']){
    assert.equal(main[kind].lean.stroke,0,kind+' needs only its real silhouette in crowd/flow mode');
    assert.ok(main[kind].normal.stroke>0,kind+' keeps contact fragments in ordinary rendering');
  }
  for(const [k,v] of Object.entries(main)){
   assert.equal(v.hp,81);assert.equal(v.emptyUnchanged,true);
   assert.equal(v.normal.fill,2);assert.equal(v.lean.fill,1);
   assert.equal(v.normal.rotate,1);assert.equal(v.lean.rotate,1);
   if(!baseline)continue;
   const a=baseline[k];
   for(const stat of ['hp','stun','force','palette'])
     assert.equal(v[stat],a[stat],k+' '+stat);
   for(const mode of ['normal','lean'])
     for(const call of ['stroke','fill','rotate'])assert.ok(v[mode][call]<=a[mode][call],k+' '+mode+' '+call);
  }
  if(baseline)assert.equal(main.frost.normal.stroke,
    baseline.frost.normal.stroke-(baseline.frost.shape==='clamp'?0:2));
  console.log('Role contour real-hit comparison',JSON.stringify({main,baseline,white}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
