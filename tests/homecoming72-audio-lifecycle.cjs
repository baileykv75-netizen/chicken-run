// Check timers, not speaker audibility. Use production start/reset/mute UI.
'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const p=await b.newPage({offline:true});
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  const faults=[];p.on('pageerror',e=>faults.push(e.message));
  await p.goto(pathToFileURL(resolve(process.argv[2])).href);
  const seen=await p.evaluate(async()=>{
   const events=[];const base=playTone;const delay=ms=>new Promise(r=>setTimeout(r,ms));
   playTone=function(f,...args){if([520,700,980].includes(f))events.push(f);return base(f,...args);};
   ui.startButton.click();
   if(!soundEnabled)ui.soundButton.click();
   const steady=async()=>{events.length=0;playStage4dSound('combo');await delay(220);return [...events];};
   const normal=await steady();
   events.length=0;
   playStage4dSound('combo');
   pauseGame();ui.restartFromPauseButton.click();
   await delay(220);
   const restarted=[...events];
   events.length=0;
   playStage4dSound('combo');
   ui.soundButton.click();ui.soundButton.click();
   await delay(220);
   const remuted=[...events],fresh=await steady();
   return {normal,restarted,remuted,fresh,state,soundEnabled};
  });
  console.log(JSON.stringify(seen));a.deepEqual(seen,{normal:[520,700,980],restarted:[],remuted:[],fresh:[520,700,980],state:'playing',soundEnabled:true});
  a.deepEqual(faults,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
