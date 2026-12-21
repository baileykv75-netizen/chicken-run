'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({viewport:{width:420,height:780},offline:true,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
    await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    await page.locator('[data-weapon="spear"]').click();
    await page.locator('#startButton').click();
    const report=await page.evaluate(()=>{
      const outline=(shot)=>{
        context.save();
        context.setTransform(1,0,0,1,0,0);
        context.globalAlpha=1;
        context.clearRect(0,0,180,120);
        drawSpearShot({x:90,y:60,direction:{x:1,y:0},distance:180,progress:.5,...shot});
        const pixel=(x,y)=>[...context.getImageData(x,y,1,1).data];
        const out={left:pixel(64,60),farLeft:pixel(43,60),right:pixel(117,60),farRight:pixel(137,60)};
        context.restore();
        return out;
      };
      const fixture=()=>{
        foxes=[{x:player.x+75,y:player.y,radius:14,health:100,dead:false}];
        spearShots.length=0;player.spearBusy=false;phase4j.solids=[];
        const fired=performSpearAttack();
        return {fired,count:spearShots.length,sun:spearShots.every(s=>s.sunFlight)};
      };
      const regular=fixture();
      stage4cApplyOverlimit('spear-sun');
      const sun=fixture();
      return {regular,sun,out: outline({}),back:outline({returning:true}),turn:outline({returning:true,progress:1}),late:outline({sunFlight:true}),lateBack:outline({sunFlight:true,returning:true})};
    });
    const {regular,sun,out,back,turn,late,lateBack}=report;
    assert.deepEqual(errors,[]);
    assert.deepEqual(regular,{fired:true,count:1,sun:false});
    assert.ok(sun.fired&&sun.count>regular.count&&sun.sun);
    assert.ok(out.left[3]>0&&out.left[0]>out.left[1]&&out.right[3]===0&&out.farLeft[3]===0);
    assert.ok(back.right[3]>0&&back.right[1]>back.right[0]&&back.left[3]===0&&back.farRight[3]===0);
    assert.equal(turn.right[3],0);
    assert.ok(late.farLeft[3]>0&&lateBack.farRight[3]>0);
    console.log('Spear pixels and real throw:',JSON.stringify(report));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
