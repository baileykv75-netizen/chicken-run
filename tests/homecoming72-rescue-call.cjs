// Test actual captured birds and audio output independently; no live speakers.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({viewport:{width:390,height:760},offline:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[],remote=[];page.on('pageerror',e=>errors.push(String(e)));
    page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
    await page.addInitScript(()=>{
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
    });
    await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    const result=await page.evaluate(async()=>{
      await stage4d2Sprites.chick.decode();
      soundEnabled=false;phase6Input.value='FARM-PR-02';
      document.querySelector('#startButton').click();
      const voice=playStage72RescueCall,misc=playTone,calls=[];
      playStage72RescueCall=()=>calls.push(elapsed);playTone=()=>{};
      phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
      player.x=1050;player.y=800;camera.x=1050;camera.y=800;camera.zoom=1;
      const ally=chicks[0];Object.assign(ally,{x:1010,y:800,atCoop:false,health:100});
      const captive={...ally,id:24};chicks.push(captive);
      function grab(x){
        Object.assign(captive,{x,y:800,health:0,invulnerableFor:0,carriedBy:null});
        phase5SpawnThreat('normal',false,{x,y:800});
        const fox=foxes.at(-1);Object.assign(fox,{x,y:800,xp:0,health:110});
        phase5TryAttackChick(fox,captive);
        if(fox.carrying!==captive)throw Error('capture setup');
        return fox;
      }
      soundEnabled=true;elapsed=5;
      let fox=grab(1100);
      phase5Deal(ally,fox,4,0,.1);
      const light={held:fox.carrying===captive,freed:captive.phase72FreedUntil??null,calls:calls.length};
      const credit=()=>phase13EscortCredits.get(ally)?.rescues??0;
      phase13MarkEscortSound('interrupt',fox);
      phase5Deal(ally,fox,5,0,.6);
      const heavy={alive:!fox.dead,freed:!fox.carrying&&!captive.carriedBy,credit:credit(),
        creditText:phase4i.notice.includes(phase72ChickName(ally))&&phase4i.notice.includes(phase72ChickName(captive)),
        priority:phase13EscortSound===null,calls:calls.splice(0),until:captive.phase72FreedUntil};
      const geom=[];
      const begin=context.moveTo;
      context.moveTo=function(x,y){geom.push([x-captive.x,y-captive.y]);return begin.call(this,x,y);};
      try{drawChick(captive);elapsed+=.16;drawChick(captive);elapsed+=.13;drawChick(captive);}
      finally{context.moveTo=begin;}
      const staticInReduced=geom.length===6&&geom.slice(0,2)
        .every((p,i)=>p.every((v,j)=>v===geom[i+2][j]&&v===geom[i+4][j]));
      const repeat=grab(1100);damageFox(repeat,5,{x:1,y:0},0,.8);
      const limited=calls.splice(0);
      elapsed=6;fox=grab(1100);damageFox(fox,180,{x:1,y:0},0,.1);
      defeatFox(fox);
      const lethal={dead:fox.dead,freed:!captive.carriedBy,credit:credit(),calls:calls.splice(0)};
      elapsed=7;fox=grab(1440);damageFox(fox,6,{x:1,y:0},0,.7);
      const remoteRelease={freed:!captive.carriedBy,calls:calls.splice(0)};
      elapsed=8;fox=grab(1100);soundEnabled=false;
      damageFox(fox,6,{x:1,y:0},0,.7);soundEnabled=true;
      const muted={freed:!captive.carriedBy,calls:calls.splice(0)};
      const amount=phase5RunStats.rescued;
      phase72ChickRelief(ally);
      const ordinaryRelief={hasStamp:!!ally.phase72FreedUntil,calls:calls.splice(0)};
      resetGame();
      const reset=phase72RescueCallReady===0;
      const saved={audioContext,stage4dMasterGain,stage4dCompressor,stage4dSoundPercent};
      async function wave(on,percent){
        const rate=24000,ctx=new OfflineAudioContext(1,rate*.30,rate);
        audioContext=ctx;stage4dMasterGain=null;stage4dCompressor=null;
        soundEnabled=on;stage4dSoundPercent=percent;
        voice();const pcm=(await ctx.startRendering()).getChannelData(0);
        const rms=(a,b)=>Math.sqrt(pcm.slice(a*rate,b*rate).reduce((sum,v)=>sum+v*v,0)/((b-a)*rate));
        return {first:rms(.015,.048),gap:rms(.075,.090),second:rms(.113,.145),tail:rms(.21,.29)};
      }
      let full,half,silence;
      try{full=await wave(true,100);half=await wave(true,50);silence=await wave(false,100);}
      finally{
        ({audioContext,stage4dMasterGain,stage4dCompressor,stage4dSoundPercent}=saved);
        playStage72RescueCall=voice;playTone=misc;
      }
      return {light,heavy,staticInReduced,limited,lethal,remoteRelease,muted,amount,ordinaryRelief,reset,full,half,silence};
    });
    assert.deepEqual(result.light,{held:true,freed:null,calls:0});
    assert.deepEqual(result.heavy,{alive:true,freed:true,credit:1,creditText:true,priority:true,calls:[5],until:5.68});
    assert(result.staticInReduced);
    assert.deepEqual(result.limited,[]);
    assert.deepEqual(result.lethal,{dead:true,freed:true,credit:1,calls:[6]});
    assert.deepEqual(result.remoteRelease,{freed:true,calls:[]});
    assert.deepEqual(result.muted,{freed:true,calls:[]});
    assert.equal(result.amount,5);
    assert.deepEqual(result.ordinaryRelief,{hasStamp:false,calls:[]});
    assert(result.reset);
    const {full,half,silence}=result;
    assert(full.first>.004&&full.second>full.first&&full.gap<full.first*.12&&full.tail<.00001,full);
    assert(Math.abs(half.second/full.second-.5)<.025);
    assert(Object.values(silence).every(v=>v===0));
    assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
    console.log('real release, nonlethal/kill, once-only cooldown, reduced-motion brackets and two-pulse PCM',result);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
