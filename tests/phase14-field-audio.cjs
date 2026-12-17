'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const path=pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[320,640],[390,844],[568,320],[844,390],[1366,768]]){
   const touch=height>width;
   const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:touch});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const go=()=>page.goto(path);
   const press=target=>touch?target.tap():target.click();
   const slider=page.getByRole('slider',{name:'音效音量'});
   const mute=page.locator('#soundButton'),pause=page.locator('#pauseButton');
   const resume=page.locator('#resumeButton');
   const proof=()=>page.evaluate(()=>({
     setting:stage4dSoundPercent,gain:stage4dMasterGain?.gain.value??null,sound:soundEnabled,state,
     label:stage4dSoundLevel.getAttribute('aria-valuetext'),saved:localStorage.getItem(stage4dSoundKey),
     W:stage4dSoundLevel.closest('label').getBoundingClientRect().right
   }));
   await go();await press(page.locator('#startButton'));await press(pause);
   assert.equal(await slider.inputValue({timeout:2000}),'100');
   if(touch){
    const box=await slider.boundingBox();
    await page.touchscreen.tap(box.x+box.width*.33,box.y+box.height/2);
    const actual=Number(await slider.inputValue());
    assert.ok(actual>=30&&actual<=50,actual);
   }else{
    await slider.focus();await page.keyboard.press('Home');
    for(let i=0;i<5;i++)await page.keyboard.press('ArrowRight');
    assert.equal(await slider.inputValue(),'35');
   }
   const before=await proof();
   assert.equal(before.saved,String(before.setting));
   assert.equal(before.label,before.setting+'%');
   assert.equal(before.state,'paused');
   assert.ok(before.W>0&&before.W<=width);
   await slider.focus();await page.keyboard.press('Escape');
   assert.equal((await proof()).state,'playing');
   // Toggle twice after the user gesture. Value and mute state are independent
   // and changing either must adjust the actual shared audio gain.
   await press(mute);
   const off=await proof();
   assert.equal(off.sound,false);assert.match(off.label,/已静音/);
   if(off.gain!==null)assert.equal(off.gain,0);
   await press(mute);
   const on=await proof();
   assert.ok(on.sound);
   assert.ok(Math.abs(on.gain-.92*before.setting/100)<.0001,JSON.stringify(on));
   await press(mute);
   await page.reload();
   await press(page.locator('#startButton'));await press(pause);
   assert.equal(await slider.inputValue(),String(before.setting));
   assert.equal((await proof()).sound,false);
   assert.equal(await resume.isVisible(),true);
   if(width>height){
    const rects=await page.evaluate(()=>['#soundLevel','#pauseCodexButton','#resumeButton','#restartFromPauseButton'].map(s=>{
      const r=document.querySelector(s).getBoundingClientRect();
      const p=document.querySelector('#pausePanel').getBoundingClientRect();
      return r.top>=p.top&&r.bottom<=p.bottom&&r.left>=p.left&&r.right<=p.right;
    }));
    assert.ok(rects.every(Boolean),JSON.stringify({width,height,rects}));
   }
   assert.deepEqual(errors,[]);
   if(process.env.QA_VOLUME_PREVIEW)await page.screenshot({path:process.env.QA_VOLUME_PREVIEW+'-'+width+'.png'});
   await page.close();
   console.log(width,height,{setting:before.setting,on:on.gain,off:off.gain,persisted:true});
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
