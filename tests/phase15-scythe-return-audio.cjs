'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,offline:true});
  const errors=[],network=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
     window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
  await p.goto(pathToFileURL(resolve(process.argv[2])).href);
  const result=await p.evaluate(async()=>{
   const actual=playStage4dEscortCue,cues=[];
   playStage4dEscortCue=kind=>cues.push(kind);
   const clearTerrain=()=>{
     phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
   };
   const start=()=>{
     soundEnabled=false;resetGame();state='playing';elapsed=10;clearTerrain();
     const chick=chicks[0];phase5DispatchChick(chick);
     Object.assign(chick,{x:1100,y:1100});Object.assign(player,{x:1150,y:1180});
     foxes.length=0;updateCamera(0,true);soundEnabled=true;return chick;
   };
   const enemy=(x,y)=>{
     phase5SpawnThreat('normal',false,{x,y});
     const f=foxes.at(-1);f.health=f.maxHealth=200;return f;
   };
   const item={id:'return-scythe',level:1};
   const cast=chick=>{
     const target=enemy(1240,1100),list=cues.splice(0);
     if(!phase5GearActive(chick,item))throw Error('cast');
     const hp=target.health;
     return {target,hp,list};
   };
   const samples={};
   let chick=start(),a=cast(chick);
   elapsed+=.3;phase5UpdateGearCombat(.03);
   samples.out={hurt:a.hp<200,quiet:cues.splice(0)};
   elapsed+=.2;phase5UpdateGearCombat(.03);
   samples.returned={hurt:a.target.health<a.hp, cues:cues.splice(0)};
   // A nearby critical guard can still sound immediately in the next tick.
   const armor=phase5AddItem('armor');
   chick.atCoop=true;if(!phase5EquipItem(chick,armor.uid))throw Error('equip armor');chick.atCoop=false;
   foxes.length=0;const menace=enemy(1180,1180);
   elapsed+=.03;phase5UpdateGearCombat(.03);
   samples.nextGuard={guard:phase5RoleStats.guards,cues:cues.splice(0),moved:menace.x>1180};
   chick=start();a=cast(chick);
   chick.atCoop=true;
   if(!phase5EquipItem(chick,phase5AddItem('armor').uid))throw Error('equip simultaneous guard');
   chick.atCoop=false;
   enemy(1180,1180);
   elapsed+=.5;phase5UpdateGearCombat(.03);
   samples.sameTick={hurt:a.target.health<a.hp,guard:phase5RoleStats.guards,cues:cues.splice(0)};
   const probe=kind=>{
     chick=start();a=cast(chick);
     if(kind==='hidden'){player.x=1650;player.y=1170;updateCamera(0,true);}
     if(kind==='blocked'){phase4j.solids=[{kind:'rock',x:1266,y:1100,r:13}];phase4jInvalidateGeometry();}
     if(kind==='recall')chick.atCoop=true;
     if(kind==='muted')soundEnabled=false;
     if(kind==='miss')a.target.y+=100;
     elapsed+=.5;phase5UpdateGearCombat(.03);
     const out={hurt:a.target.health<a.hp,cues:cues.splice(0)};
     soundEnabled=true;elapsed+=.05;phase5UpdateGearCombat(.03);
     out.stale=cues.splice(0);return out;
   };
   for(const kind of ['hidden','blocked','recall','muted','miss'])samples[kind]=probe(kind);
   // Another feather throws a return in the same neighborhood; this contact
   // still works during the sound cooldown, but does not repeat the cue.
   chick=start();a=cast(chick);
   elapsed+=.5;phase5UpdateGearCombat(.03);
   const first=cues.splice(0);
   foxes.length=0;a=cast(chick);
   elapsed+=.5;phase5UpdateGearCombat(.03);
   samples.cooldown={first,hurt:a.target.health<a.hp,second:cues.splice(0)};
   const original={audioContext,stage4dMasterGain,stage4dCompressor};
   const render=async enabled=>{
     const ctx=new OfflineAudioContext(1,6000,24000);
     audioContext=ctx;stage4dMasterGain=null;stage4dCompressor=null;soundEnabled=enabled;
     actual('scythe-return');
     const wave=(await ctx.startRendering()).getChannelData(0);
     let peak=0,last=0;
     for(let i=0;i<wave.length;i++){
       peak=Math.max(peak,Math.abs(wave[i]));
       if(Math.abs(wave[i])>.0003)last=i/24000;
     }
     return {peak,last};
   };
   try{samples.audio=[await render(true),await render(false)];}
   finally{({audioContext,stage4dMasterGain,stage4dCompressor}=original);playStage4dEscortCue=actual;}
   return samples;
  });
  console.log('Scythe contact audio',JSON.stringify(result));
  assert.deepEqual(result.out,{hurt:true,quiet:[]});
  assert.deepEqual(result.returned,{hurt:true,cues:['scythe-return']});
  assert.deepEqual(result.nextGuard,{guard:1,cues:['guard'],moved:true});
  assert.deepEqual(result.sameTick,{hurt:true,guard:1,cues:['guard']});
  for(const k of ['hidden','muted'])assert.deepEqual(result[k],{hurt:true,cues:[],stale:[]});
  for(const k of ['recall','blocked','miss'])assert.deepEqual(result[k],{hurt:false,cues:[],stale:[]});
  assert.deepEqual(result.cooldown,{first:['scythe-return'],hurt:true,second:[]});
  assert(result.audio[0].peak>.005&&result.audio[0].peak<.06);
  assert(result.audio[0].last>.024&&result.audio[0].last<.100);
  assert.deepEqual(result.audio[1],{peak:0,last:0});
  assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
