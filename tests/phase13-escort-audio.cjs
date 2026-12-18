// Verify actual equipment triggers and the Web Audio waveform separately.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
  });
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  const result=await page.evaluate(async()=>{
    const actual=playStage4dEscortCue, cues=[];
    playStage4dEscortCue=kind=>cues.push(kind);
    function start(ids){
      soundEnabled=false;phase6Input.value='FARM-PR-02';
      document.querySelector('#startButton').click();
      phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
      const chick=chicks[0];
      foxes.length=0;elapsed=2;
      for(const id of ids)if(!phase5EquipItem(chick,phase5AddItem(id).uid))throw Error('Equip: '+id);
      if(!phase5DispatchChick(chick))throw Error('Dispatch');
      Object.assign(player,{x:1100,y:1100});Object.assign(chick,{x:1040,y:1100});
      updateCamera(0,true);soundEnabled=true;
      return chick;
    }
    const enemy=(x,y)=>{
      phase5SpawnThreat('normal',false,{x,y});return foxes.at(-1);
    };
    let chick=start(['armor','frost','rotary']);
    const paw=enemy(1132,1100);
    let charger=enemy(1230,1100);
    phase4gMakeElite(charger,'charger');
    charger.phase4gMode='windup';charger.phase4gClock=.4;
    const starter=phase5Arsenal.items.find(i=>i.id==='rotary');
    phase5UpdateGearCombat(1/60);
    const both={guard:phase5RoleStats.guards,break:phase5RoleStats.interrupts,cues:cues.splice(0),
      shot:starter.cooldown>0,guarded:paw.x>1132,broken:charger.phase4gMode==='recover'};
    chick.phase5GuardReady=0;
    foxes.length=0;enemy(1132,1100);
    elapsed+=.35;phase5UpdateGearCombat(1/60);
    const cool={guard:phase5RoleStats.guards,cues:cues.splice(0)};
    chick.phase5GuardReady=0;
    foxes.length=0;enemy(1132,1100);
    elapsed+=.4;phase5UpdateGearCombat(1/60);
    const elapsedCue=cues.splice(0);

    chick=start(['frost']);
    charger=enemy(1290,1100);
    phase4gMakeElite(charger,'charger');charger.phase4gMode='windup';charger.phase4gClock=.4;
    camera.zoom=1.5;
    phase5UpdateGearCombat(1/60);
    const offscreen={break:phase5RoleStats.interrupts,cues:cues.splice(0)};

    chick=start(['armor']);enemy(1132,1100);
    soundEnabled=false;
    phase5UpdateGearCombat(1/60);
    const muted={guard:phase5RoleStats.guards,cues:cues.splice(0)};
    soundEnabled=true;
    phase5UpdateGearCombat(1/60);
    const noDelayed=cues.splice(0);

    chick=start(['bramble-line']);
    const thief=enemy(1150,1100);
    const captive={...chick,equipment:[],health:0,carriedBy:thief};
    thief.carrying=captive;thief.phase4jPickupFor=.3;
    phase5UpdateGearCombat(1/60);
    const pickup=cues.splice(0);
    thief.phase4jPickupFor=0;
    phase5UpdateGearCombat(1/60);
    const snare={cues:cues.splice(0),actual:thief.phase13SnareUntil>elapsed};

    chick=start(['rotary']);const target=enemy(1132,1100),before=target.health;
    phase5UpdateGearCombat(1/60);
    const ordinary={cues:cues.splice(0),actual:target.health<before};

    // Render through the project's existing shared compressor. Check
    // duration and dominant bands without relying on a host audio output.
    const sampleRate=24000;
    const original={audioContext,stage4dMasterGain,stage4dCompressor};
    async function sample(kind,enabled){
      const ctx=new OfflineAudioContext(1,sampleRate/4,sampleRate);
      audioContext=ctx;stage4dMasterGain=null;stage4dCompressor=null;soundEnabled=enabled;
      actual(kind);
      const wave=(await ctx.startRendering()).getChannelData(0);
      let peak=0,last=0;
      for(let i=0;i<wave.length;i++){
        peak=Math.max(peak,Math.abs(wave[i]));
        if(Math.abs(wave[i])>.0003)last=i/sampleRate;
      }
      const powers=[438,555,1120].map(f=>{
        let re=0,im=0;
        for(let i=128;i<1088;i++){
          const w=wave[i]*(.5-.5*Math.cos(Math.PI*(i-128)/480));
          const theta=2*Math.PI*f*i/sampleRate;
          re+=w*Math.cos(theta);im+=w*Math.sin(theta);
        }
        return re**2+im**2;
      });
      return {peak,last,dominant:powers.indexOf(Math.max(...powers))};
    }
    const audio=[];
    try{
      for(const kind of ['guard','interrupt','snare'])audio.push(await sample(kind,true));
      audio.push(await sample('snare',false));
    }finally{
      ({audioContext,stage4dMasterGain,stage4dCompressor}=original);
      playStage4dEscortCue=actual;
    }
    return {both,cool,elapsedCue,offscreen,muted,noDelayed,pickup,snare,ordinary,audio};
  });
  assert.deepEqual(result.both,{guard:1,break:1,cues:['interrupt'],shot:true,guarded:true,broken:true});
  assert.deepEqual(result.cool,{guard:2,cues:[]});
  assert.deepEqual(result.elapsedCue,['guard']);
  assert.deepEqual(result.offscreen,{break:1,cues:[]});
  assert.deepEqual(result.muted,{guard:1,cues:[]});
  assert.deepEqual(result.noDelayed,[]);
  assert.deepEqual(result.pickup,[]);
  assert.deepEqual(result.snare,{cues:['snare'],actual:true});
  assert.deepEqual(result.ordinary,{cues:[],actual:true});
  for(const [i,band] of [0,2,1].entries()){
    assert(result.audio[i].peak>.009&&result.audio[i].peak<.085,JSON.stringify(result.audio));
    assert(result.audio[i].last>.025&&result.audio[i].last<.105,JSON.stringify(result.audio));
    assert.equal(result.audio[i].dominant,band);
  }
  assert.deepEqual(result.audio[3],{peak:0,last:0,dominant:0});
  assert.deepEqual(errors,[]);
  console.log('Escort audio: real combat hooks, visual range, mute, one cue per beat and distinct short waveforms',result);
  await page.close();
  await require('./phase20-frost-bind-audio.fixture.cjs')(browser,process.argv[2]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
