'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const p=await browser.newPage({offline:true});
    p.on('pageerror',error=>{throw error});
    await p.addInitScript(()=>{
      const frame=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:frame(fn);
    });
    await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    await p.locator('#startButton').click();
    const result=await p.evaluate(async()=>{
      const cue=playStage72HomeCue;
      const calls=[];
      playStage72HomeCue=(victory=false)=>calls.push(victory);
      const home=phase5Coop();
      const giveEgg=()=>{
        Object.assign(player,home);
        phase5.carried=phase5.eggs.shift();
        phase5Deliver();
      };
      giveEgg();phase5Deliver();
      // Supply the remaining arrivals for the real victory transaction.
      while(phase5SafeCount()<9){
        const c=phase4hCreateChick();c.atCoop=true;chicks.push(c);
      }
      giveEgg();phase5Victory();
      const game={calls:[...calls],state,safe:phase5SafeCount()};
      playStage72HomeCue=cue;
      soundEnabled=false;playStage72HomeCue(true);
      const muted=!stage72HomeCueBus;
      async function sample(win){
        const sampleRate=24000,ctx=new OfflineAudioContext(1,sampleRate*2,sampleRate);
        stage72HomeVoice(ctx,ctx.destination,0,win);
        const data=(await ctx.startRendering()).getChannelData(0);
        let peak=0;
        for(const x of data)peak=Math.max(peak,Math.abs(x));
        function rms(start,end){
          const range=data.subarray(start*sampleRate,end*sampleRate);
          let sum=0;for(const x of range)sum+=x*x;
          return Math.sqrt(sum/range.length);
        }
        return {peak,early:rms(0,.30),middle:rms(.85,1.25),late:rms(1.54,1.9)};
      }
      const simple=await sample(false),theme=await sample(true);
      soundEnabled=true;playStage72HomeCue(true);
      const scheduled=!!stage72HomeCueBus;
      resetGame();const cleared=!stage72HomeCueBus;
      return {game,muted,scheduled,cleared,simple,theme};
    });
    assert.deepEqual(result.game,{calls:[false,true],state:'result',safe:10});
    assert(result.muted&&result.scheduled&&result.cleared);
    assert(result.simple.early>.004&&result.simple.middle<.0001);
    assert(result.theme.early>.004&&result.theme.middle>.004);
    for(const sound of [result.simple,result.theme])assert(sound.peak<.22&&sound.late<.0001);
    console.log('Hatch and victory each trigger once; different waveforms, mute and restart respected.',result);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
