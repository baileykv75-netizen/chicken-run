// Browser fixture called by phase13-escort-audio. Uses an unmodified game world simulation.
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
module.exports=async function verifyWhiteFrostAudio(browser,artifact){
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,offline:true});
 try{
  const errors=[],network=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await p.goto(pathToFileURL(resolve(artifact)).href);
  await p.locator('#startButton').tap();
  const result=await p.evaluate(async()=>{
    const audio=playStage4dEscortCue,cues=[];
    playStage4dEscortCue=k=>cues.push(k);
    const cleared=()=>{
      phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
    };
    const stock=(chick,id)=>{
      const item=phase5AddItem(id),was=chick.atCoop;chick.atCoop=true;
      if(!phase5EquipItem(chick,item.uid))throw Error('equip '+id);
      chick.atCoop=was;return item;
    };
    const spawn=(x,y)=>{
      phase5SpawnThreat('normal',false,{x,y});
      const f=foxes.at(-1);Object.assign(f,{x,y,health:200,maxHealth:200,target:player});return f;
    };
    const start=()=>{
      soundEnabled=false;resetGame();state='playing';elapsed=10;cleared();
      const chick=chicks[0],frost=stock(chick,'frost');
      if(!phase5DispatchChick(chick))throw Error('real dispatch required');
      Object.assign(chick,{x:1100,y:1120});Object.assign(player,{x:1170,y:1200});
      foxes.length=0;updateCamera(0,true);soundEnabled=true;return {chick,frost};
    };
    const next=(time=.033)=>{elapsed+=time;phase5UpdateGearCombat(.033);return cues.splice(0);};
    const samples={};
    let {chick,frost}=start(),f=spawn(1140,1120);
    const sound=next();samples.trueFreeze={hp:f.health,stun:f.stunnedFor,
      visuals:phase4lEffects.filter(e=>e.kind==='controlContact').length,cues:sound};
    frost.cooldown=0;
    samples.sameFreeze={cues:next(),hp:f.health};
    foxes.length=0;frost.cooldown=0;f=spawn(1140,1118);
    samples.secondFreeze={cues:next(),hp:f.health,stun:f.stunnedFor};
    stock(chick,'armor');
    foxes.length=0;const bully=spawn(1202,1200);
    samples.guardAfter={cues:next(),guards:phase5RoleStats.guards,moved:bully.x>1202};
    ({chick,frost}=start());stock(chick,'armor');
    f=spawn(1140,1120);spawn(1202,1200);
    samples.concurrent={cues:next(),stun:f.stunnedFor,guards:phase5RoleStats.guards};
    for(const name of ['muted','wall','far']){
      ({chick,frost}=start());f=spawn(1140,1120);
      if(name==='muted')soundEnabled=false;
      if(name==='wall'){
        phase4j.solids=[{kind:'rock',x:1120,y:1120,r:12}];phase4jInvalidateGeometry();
      }
      if(name==='far'){player.x=1640;updateCamera(0,true);}
      const out=next();
      samples[name]={hp:f.health,stun:f.stunnedFor||0,cues:out};
      soundEnabled=true;samples[name].stale=next();
    }
    const original={audioContext,stage4dMasterGain,stage4dCompressor};
    const render=async enabled=>{
      const ctx=new OfflineAudioContext(1,6000,24000);
      audioContext=ctx;stage4dMasterGain=null;stage4dCompressor=null;soundEnabled=enabled;
      audio('frost-bind');
      const wave=(await ctx.startRendering()).getChannelData(0);
      let peak=0,last=0;
      for(let i=0;i<wave.length;i++){
        peak=Math.max(peak,Math.abs(wave[i]));
        if(Math.abs(wave[i])>.0003)last=i/24000;
      }
      return {peak,last};
    };
    try{samples.audio=[await render(true),await render(false)];}
    finally{({audioContext,stage4dMasterGain,stage4dCompressor}=original);playStage4dEscortCue=audio;}
    return samples;
  });
  console.log('White frost actual contact and audio',JSON.stringify(result));
  assert.equal(result.trueFreeze.hp,200);assert(result.trueFreeze.stun>.3);
  assert.equal(result.trueFreeze.visuals,1);
  assert.deepEqual(result.trueFreeze.cues,['frost-bind'],'real nearby fresh frost bind is audible');
  assert.deepEqual(result.sameFreeze,{cues:[],hp:200});
  assert.equal(result.secondFreeze.hp,200);assert(result.secondFreeze.stun>.3);
  assert.deepEqual(result.secondFreeze.cues,[]);
  assert.deepEqual(result.guardAfter,{cues:['guard'],guards:1,moved:true});
  assert.deepEqual(result.concurrent.cues,['guard']);assert(result.concurrent.stun>.3);assert.equal(result.concurrent.guards,1);
  for(const k of ['muted','wall','far']){
    assert.equal(result[k].hp,200);assert.deepEqual(result[k].cues,[]);assert.deepEqual(result[k].stale,[]);
    assert(k==='wall'?result[k].stun===0:result[k].stun>.3);
  }
  assert(result.audio[0].peak>.003&&result.audio[0].peak<.05);
  assert(result.audio[0].last>.02&&result.audio[0].last<.10);
  assert.deepEqual(result.audio[1],{peak:0,last:0});
  assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
 }finally{await p.close();}
};
