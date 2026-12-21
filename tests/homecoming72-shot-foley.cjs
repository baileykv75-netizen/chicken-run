'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const p=await browser.newPage({offline:true});
    const faults=[],http=[];
    p.on('pageerror',e=>faults.push(String(e)));
    p.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url());});
    await p.addInitScript(()=>{
      const frame=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:frame(fn);
    });
    await p.goto(pathToFileURL(resolve(process.argv[2])).href);
    await p.locator('#startButton').click();
    const actual=await p.evaluate(async()=>{
      const profiles={};
      for(const kind of Object.keys(stage72ShotProfiles)){
        const sr=24000,ctx=new OfflineAudioContext(1,sr*.3,sr);
        stage72ShotVoice(ctx,ctx.destination,0,kind);
        const pcm=(await ctx.startRendering()).getChannelData(0);
        let peak=0,tail=0,body=0,edge=0;
        for(let i=1;i<pcm.length;i++){
          const s=Math.abs(pcm[i]);
          peak=Math.max(peak,s);
          if(i>sr*.095)tail+=s*s;
          if(i<sr*.045){body+=s*s;edge+=(pcm[i]-pcm[i-1])**2;}
        }
        profiles[kind]={peak,tail,body,texture:edge/body};
      }
      let renders=0,sameBus=true;
      const synth=stage72ShotVoice;
      stage72ShotVoice=(ctx,bus)=>{renders++;sameBus&&=ctx===audioContext&&bus===stage4dCompressor;};
      soundEnabled=false;playStage72ShotCue('rifle');
      const muted=renders===0;
      soundEnabled=true;playStage72ShotCue('rifle');
      const live=renders===1;
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      playStage72ShotCue('shotgun');
      const hidden=renders===1;
      delete document.hidden;stage72ShotVoice=synth;

      const audio=[];playStage72ShotCue=kind=>audio.push(kind);
      const shots=[];
      phase4j.solids=[];phase4jInvalidateGeometry();
      const make=(dx,dy)=>({x:1400+dx,y:1300+dy,radius:12,speed:0,health:10000,maxHealth:10000,
        stunnedFor:0,hitFlash:0,type:'normal',xp:1,dead:false,carrying:null});
      for(const [i,[weapon,kind]] of [['sword','revolver'],['spear','rifle'],['hammer','shotgun']].entries()){
        elapsed=31+i*9;
        Object.assign(player,{x:1400,y:1300,level:8,weapon,gunMode:false,facing:{x:1,y:0}});
        activateGunWorldline();
        const first=make(110,0),second=make(125,11);foxes=[first,second];
        const rounds=phase10GunKit().rounds;
        const from=audio.length;
        const hit=performGunAttack(),remaining=player.phase10Ammo,damaged=first.health<10000;
        foxes=[];const miss=performGunAttack(),afterMiss=player.phase10Ammo;
        player.phase10Ammo=0;player.phase10ReloadAt=elapsed+1;
        foxes=[make(100,0)];const reload=performGunAttack();
        shots.push({kind,hit,miss,reload,damaged,remaining,afterMiss,rounds,cues:audio.slice(from)});
      }
      return {profiles,muted,live,hidden,sameBus,shots};
    });
    assert.deepEqual(faults,[]);
    assert.deepEqual(http,[]);
    for(const {kind,hit,miss,reload,damaged,remaining,afterMiss,rounds,cues} of actual.shots){
      assert(hit&&damaged&&!miss&&!reload,kind);
      assert.equal(remaining,rounds-1);
      assert.equal(afterMiss,remaining);
      assert.deepEqual(cues,[kind]);
    }
    assert(actual.muted&&actual.live&&actual.hidden&&actual.sameBus);
    for(const [kind,a] of Object.entries(actual.profiles))assert(a.peak>.055&&a.peak<.48,kind+' peak '+a.peak);
    const {revolver,cover,rifle,shotgun}=actual.profiles;
    assert(shotgun.tail>revolver.tail+.00005&&shotgun.tail>rifle.tail+.00005,'shotgun should have a real body tail');
    assert(revolver.texture>shotgun.texture*1.3&&cover.texture>shotgun.texture*1.5,'a sharper snap for pistol than shell');
    console.log('Successful firearm attacks each play one cue; no cue on empty field or reload; distinct captured envelopes through shared bus.',actual);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
