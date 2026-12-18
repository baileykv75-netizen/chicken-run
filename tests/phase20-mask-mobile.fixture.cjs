'use strict';
const assert=require('node:assert/strict');
module.exports=async function verifyTouchMaskBanner(b,url){
  const rows=[];
  for(const [width,height,touch,shared] of [[320,740,true,true],[390,844,true,true],[844,390,true,true],[1366,768,false,false]]){
   const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await p.goto(url);
   await p.locator('#phase6Seed').fill('FARM-MEADOW');await p.locator('#startButton').click();
   const proof=await p.evaluate(({shared,width})=>{
    const home=phase5Coop(),kit=PHASE20_MASK;
    let spot=null;
    phase5.deliveries=5;phase5.runs=6;phase5.carried={route:'short',hint:'回鸡棚'};
    for(let i=0;i<36&&!spot;i++){
     const angle=i*Math.PI/18;
     player.x=home.x+570*Math.cos(angle);player.y=home.y+570*Math.sin(angle);
     if(phase4jClear(player.x,player.y,player.radius)&&phase20MaskPlan())spot=[player.x,player.y];
    }
    if(!spot)throw Error('No source-valid iron-mask lane');
    const read=()=>{
     const a=getComputedStyle(phase6Legend),w=getComputedStyle(ui.waveNotice),r=phase6Legend.getBoundingClientRect();
     return {legend:phase6Legend.textContent,shown:a.visibility==='visible'&&a.display!=='none',opacity:+a.opacity,
       wave:ui.waveNotice.textContent,waveShown:w.visibility==='visible'&&w.display!=='none',
       fits:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight};
    };
    phase5TriggerAmbush();
    const copy=ui.waveNotice.textContent, originalTimer=waveNoticeTimer;
    if(!copy.includes('狐狸潮')||originalTimer!==3.8)throw Error('Real pickup banner failed');
    phase6UIFrame();const before=read();
    phase20MaskStep();const lane=phase20Mask.attack;if(!lane)throw Error('Inactive actual iron-mask attack');
    const hp=player.health, original=[lane.x,lane.y,lane.vx,lane.vy,lane.length];
    const normal=()=>{phase6UIFrame();return read();};
    const during=normal();
    // A simultaneous regular threat can dim the rail. Iron-mask text itself
    // still needs contrast when it becomes the warning in this shared slot.
    if(width<=430)phase6Legend.classList.add('under-attack');
    const dimmed=normal();
    phase5.carried=null;phase5.dropped={x:spot[0],y:spot[1],route:'short'};const dropped=normal();
    player.x=lane.x+lane.vx*132-lane.vy*78;player.y=lane.y+lane.vy*132+lane.vx*78;
    elapsed=lane.at+kit.tell+kit.dash+.025;phase20MaskStep();
    phase6Legend.classList.remove('under-attack');const after=normal();
    const intact=player.health===hp&&lane.body===lane.length&&!lane.hit&&ui.waveNotice.textContent===copy&&waveNoticeTimer===originalTimer&&
     original.every((n,i)=>n===[lane.x,lane.y,lane.vx,lane.vy,lane.length][i]);
    return {shared,width,before,during,dimmed,dropped,after,intact};
   },{shared,width});
   assert.deepEqual(errors,[]);
   rows.push(proof);await p.close();
  }
  console.log(JSON.stringify(rows));
  for(const r of rows){
   assert.ok(r.intact,'unchanged lane/dodge/timer');
   assert.equal(r.before.shown,!r.shared);assert.ok(r.before.waveShown,'original shared banner wins ordinary captions');
   for(const f of ['during','dimmed','dropped']){
    const d=r[f];assert.match(d.legend,/铁面狐/);assert.ok(d.fits);
    assert.equal(d.shown,true,r.width+' visible mask caption while route banner shares slot');
    assert.ok(d.opacity>=.8,r.width+' readable mask caption even when rail dims');
    assert.equal(d.waveShown,!r.shared,r.width+' only suppress the overlapping banner while mask is live');
   }
   assert.doesNotMatch(r.after.legend,/铁面狐/);assert.equal(r.after.shown,!r.shared);assert.ok(r.after.waveShown);
  }
  console.log('MASK_MOBILE_PRIORITY_EXIT=0');
};
