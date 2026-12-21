'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await b.newPage({offline:true,viewport:{width:810,height:620}});
  const errors=[],net=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url());});
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  await page.locator('[data-weapon=hammer]').click();
  await page.locator('#startButton').click();
  await page.waitForFunction(()=>stage4d2Ready('guardian')&&stage4d2Ready('hammer'));
  const measure=await page.evaluate(async()=>{
    const pcm={};
    for(const [label,kind,hit] of [['wind','wind',0],['land','land',1],['air','land',0]]){
      const ctx=new OfflineAudioContext(1,16000,48000);
      stage72HammerVoice(ctx,ctx.destination,.02,kind,hit);
      const cache=stage72FoleyNoise.get(ctx);
      if(!cache)throw Error('missing voice grit');
      stage72HammerVoice(ctx,ctx.destination,.55,kind,hit);
      if(cache!==stage72FoleyNoise.get(ctx))throw Error('grit regenerated');
      const values=(await ctx.startRendering()).getChannelData(0);
      const energy=(a,b)=>{
        let sum=0;for(let i=a;i<b;i++)sum+=values[i]*values[i];return Math.sqrt(sum/(b-a));
      };
      pcm[label]={
        lead:energy(1000,1600),weight:energy(2000,3600),silence:energy(12000,15999),
        peak:values.reduce((a,b)=>Math.max(a,Math.abs(b)),0),
      };
    }
    return pcm;
  });
  assert.ok(measure.land.lead>measure.wind.lead*2.5);
  assert.ok(measure.land.weight>measure.air.weight*1.4);
  for(const m of Object.values(measure)){
    assert.ok(m.peak>.02&&m.peak<.40,m.peak);
    assert.ok(m.silence<.00001,m.silence);
  }
  const observed=await page.evaluate(()=>{
    const at={x:1500,y:1400};
    Object.assign(camera,at);
    const fox=(x,y)=>({x,y,health:240,maxHealth:240,type:'normal',radius:14,xp:0,hitFlash:0,stunnedFor:0});
    Object.assign(player,at,{hammerWindup:0,genericAttackWait:999,facing:{x:1,y:0}});
    phase4j.solids=[];phase4j.mud=[];phase4jInvalidateGeometry();cameraShake=0;
    const enemy=fox(at.x+65,at.y),distant=fox(at.x+800,at.y);
    foxes=[enemy,distant];
    // Wrap only in this test to verify real call paths and global mute. The
    // production voice itself was rendered above with OfflineAudioContext.
    const events=[],voice=stage72HammerVoice;
    stage72HammerVoice=(ctx,bus,now,kind,n)=>events.push({kind,n,applied:bus===stage4dCompressor});
    soundEnabled=true;
    try{
      if(!beginHammerWindup())throw Error('no basic windup');
      const wind=phase72HammerVisual(player);
      player.hammerWindup=0;
      resolveHammerAttack();
      const hit=player.phase72HammerPose,hitVisual=phase72HammerVisual(player),shake=cameraShake;
      const targetMoved=enemy.x>at.x+65&&enemy.health<enemy.maxHealth;
      const farUntouched=distant.health===distant.maxHealth;
      const impact=phase4lEffects.at(-1)?.kind;
      const moveWithoutPoseChange=player.x===at.x&&player.y===at.y&&elapsed===hit.at;
      const reduce=phase72HammerVisual(player,false,true)===null;
      stage4e1LightRendering=true;
      const low=phase72HammerVisual(player)===null;
      stage4e1LightRendering=false;
      elapsed+=.24;const recovered=phase72HammerVisual(player)===null;
      foxes=[distant];cameraShake=0;
      resolveHammerAttack();
      const miss=player.phase72HammerPose.contacts,missShake=cameraShake;
      const prev=events.length;
      soundEnabled=false;playStage72HammerCue('wind');
      const mute=events.length===prev;
      return {wind,hit,hitVisual,shake,targetMoved,farUntouched,impact,moveWithoutPoseChange,reduce,low,recovered,miss,missShake,mute,events};
    }finally{stage72HammerVoice=voice;}
  });
  assert.ok(observed.wind.swing<0&&observed.hitVisual.swing>0);
  assert.equal(observed.hit.contacts,1);
  assert.equal(observed.miss,0);assert.equal(observed.missShake,0);
  assert.ok(observed.shake>0);assert.equal(observed.impact,'slam');
  for(const k of ['targetMoved','farUntouched','moveWithoutPoseChange','reduce','low','recovered','mute'])assert.equal(observed[k],true,k);
  assert.deepEqual(observed.events,[{kind:'wind',n:0,applied:true},{kind:'land',n:1,applied:true},{kind:'land',n:0,applied:true}]);
  // Check that a real Q in reduced-motion keeps the gameplay telegraph and
  // stun, without the new body swing or the camera impulse.
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{player.home72TacticAt=0;cameraShake=0;});
  await page.keyboard.press('q');
  const tactic=await page.evaluate(()=>{
    const time=player.home72TacticCharge?.finish;
    const bodyQuiet=phase72HammerVisual(player)===null;
    const foe={x:player.x+65,y:player.y,health:240,maxHealth:240,type:'normal',radius:15,xp:0,stunnedFor:0};
    foxes=[foe];elapsed=time+.002;
    home72TacticLand();
    return {start:Number.isFinite(time),bodyQuiet,noShake:cameraShake===0,stun:foe.stunnedFor>=.56,
      recoil:foe.phase20PoseX>.95,contacts:player.phase72HammerPose.contacts};
  });
  assert.deepEqual(tactic,{start:true,bodyQuiet:true,noShake:true,stun:true,recoil:true,contacts:1});
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  console.log('Hammer wind/impact/recovery, layered audio envelope, reduced-motion and mute:',measure,observed.events,tactic);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
