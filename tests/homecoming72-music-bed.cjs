// Decode the actual original stems, observe the playhead and lifecycle, and
// confirm the optional toggle/transport don't change gameplay state.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,touch] of [[1366,768,false],[568,320,true],[480,280,true],[390,844,true],[320,568,true]]){
   const p=await b.newPage({viewport:{width,height},offline:true,isMobile:touch,hasTouch:touch});
   const errors=[],remote=[];p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2])).href);
   await p.locator('#startButton').click();
   await p.waitForFunction(()=>audioContext?.state==='running');
   await p.evaluate(()=>stage72MusicTick());
   await p.waitForFunction(()=>stage72MusicLive&&stage72MusicLive.sources.length===2,{},{timeout:15000});
   const first=await p.evaluate(()=>{
     const l=stage72MusicLive;window.musicTestSources=l.sources;
     const snap={duration:l.duration,offset:l.offset,mode:l.mode,gains:l.gains.map(g=>g.gain.value),loop:l.sources.every(s=>s.loop&&Math.abs(s.loopEnd-l.duration)<1e-7),bus:l.bus.gain.value};
     for(let i=0;i<20;i++)stage72MusicTick();
     snap.same=window.musicTestSources===stage72MusicLive.sources;
     return snap;
   });
   assert(first.duration>23.9&&first.duration<24.1&&first.loop&&first.same);
   assert.equal(first.offset,0);assert.equal(first.mode,'pasture');assert.deepEqual(first.gains,[1,0]);
   assert(first.bus<.25&&first.bus>0);
   // A carried and dropped egg share the pursuit mood; the bank returns calm.
   const signature=await p.evaluate(()=>{
      const before=JSON.stringify([player.x,player.y,player.health,phase5.gold,phase5SafeCount(),phase5.runs]);
      const egg=phase5.eggs[0];phase5.carried=egg;stage72MusicTick();
      if(stage72MusicLive.mode!=='pursuit')throw Error('pickup did not change mood');
      phase5.dropped=egg;phase5.carried=null;stage72MusicTick();
      if(stage72MusicLive.mode!=='pursuit')throw Error('drop hid the chase mood');
      return before===JSON.stringify([player.x,player.y,player.health,phase5.gold,phase5SafeCount(),phase5.runs]);
   });
   assert(signature);
   await p.waitForTimeout(1050);
   const chase=await p.evaluate(()=>({gains:stage72MusicLive.gains.map(g=>g.gain.value),same:window.musicTestSources===stage72MusicLive.sources}));
   assert(chase.same&&chase.gains[0]<.07&&chase.gains[1]>.93,JSON.stringify(chase));
   await p.evaluate(()=>{phase5.dropped=null;stage72MusicTick();});
   await p.waitForTimeout(1000);
   assert(await p.evaluate(()=>stage72MusicLive.mode==='pasture'&&stage72MusicLive.gains[0].gain.value>.93));
   await p.locator('#pauseButton').click();await p.evaluate(()=>stage72MusicTick());
   const paused=await p.evaluate(()=>({stopped:!stage72MusicLive,offset:stage72MusicOffset,mode:state,enabled:stage72MusicToggle.checked}));
   assert(paused.stopped&&paused.offset>0&&paused.mode==='paused'&&paused.enabled);
   const layout=await p.evaluate(()=>{
     const panel=document.querySelector('#pausePanel'),r=panel.getBoundingClientRect();
     return ['pastureMusic','resumeButton','restartFromPauseButton'].every(id=>{
       const q=document.getElementById(id).getBoundingClientRect();
       return q.height>0&&q.top>=r.top&&q.bottom<=r.bottom&&q.bottom<=innerHeight+1;
     });
   });assert(layout,'pause controls must remain visible');
   await p.locator('#resumeButton').click();await p.evaluate(()=>stage72MusicTick());
   await p.waitForFunction(()=>stage72MusicLive);
   assert(await p.evaluate(()=>Math.abs(stage72MusicLive.offset-stage72MusicOffset)<.00001&&stage72MusicLive.sources!==window.musicTestSources));
   await p.locator('#soundButton').click();assert(await p.evaluate(()=>!stage72MusicLive&&!soundEnabled));
   await p.locator('#soundButton').click();await p.evaluate(()=>stage72MusicTick());await p.waitForFunction(()=>stage72MusicLive);
   await p.locator('#pauseButton').click();await p.evaluate(()=>stage72MusicTick());
   await p.locator('#pastureMusic').uncheck();assert(await p.evaluate(()=>!stage72MusicEnabled&&soundEnabled&&!stage72MusicLive));
   await p.locator('#resumeButton').click();await p.evaluate(()=>stage72MusicTick());assert(await p.evaluate(()=>!stage72MusicLive));
   await p.reload();assert.equal(await p.locator('#pastureMusic').isChecked(),false);
   await p.locator('#startButton').click();await p.locator('#pauseButton').click();await p.locator('#pastureMusic').check();await p.locator('#resumeButton').click();await p.evaluate(()=>stage72MusicTick());await p.waitForFunction(()=>stage72MusicLive);
   await p.locator('#pauseButton').click();await p.evaluate(()=>stage72MusicTick());await p.locator('#restartFromPauseButton').click();await p.evaluate(()=>stage72MusicTick());await p.waitForFunction(()=>stage72MusicLive);
   assert.equal(await p.evaluate(()=>stage72MusicLive.offset),0);
   await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
   assert(await p.evaluate(()=>state==='paused'&&!stage72MusicLive));
   await p.evaluate(()=>{delete document.hidden;});
   await p.locator('#resumeButton').click();await p.evaluate(()=>stage72MusicTick());await p.waitForFunction(()=>stage72MusicLive);
   await p.evaluate(()=>{player.health=0;finishGame();stage72MusicTick();});
   assert(await p.evaluate(()=>!stage72MusicLive));assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
   console.log(width,height,JSON.stringify({first,chase,paused,layout}));
   await p.close();
  }
  // A blocked/unsupported audio decode never blocks the game or spins requests.
  const failure=await b.newPage({offline:true});
  await failure.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);
    window.failedScoreRequests=0;
    const fetchBase=window.fetch.bind(window);window.fetch=(url,...args)=>{
      if(String(url).startsWith('data:audio/')){failedScoreRequests++;return Promise.reject(Error('fixture blocked soundtrack'));}
      return fetchBase(url,...args);
    };
  });
  const faults=[];failure.on('pageerror',e=>faults.push(String(e)));
  await failure.goto(pathToFileURL(resolve(process.argv[2])).href);await failure.locator('#startButton').click();await failure.waitForFunction(()=>audioContext?.state==='running');
  await failure.evaluate(()=>stage72MusicTick());await failure.waitForFunction(()=>stage72MusicUnavailable.has(audioContext));
  const blocked=await failure.evaluate(()=>{for(let i=0;i<60;i++){update(1/60);stage72MusicTick();}return {requests:failedScoreRequests,state,live:!!stage72MusicLive,elapsed};});
  assert.equal(blocked.requests,2);assert.equal(blocked.state,'playing');assert(!blocked.live&&blocked.elapsed>=.999);assert.deepEqual(faults,[]);await failure.close();
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
