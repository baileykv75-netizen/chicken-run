'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:844,height:390},offline:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#startButton').click();
  const report=await p.evaluate(()=>{
    Object.assign(player,{x:1400,y:1300});
    Object.assign(camera,{x:1400,y:1300});
    phase4j.solids=[];phase4jInvalidateGeometry();
    const a={id:101,x:1420,y:1300,health:100,maxHealth:100,phase:1,radius:10},b={...a,id:102,y:1330};
    const foe=(x,y)=>({x,y,radius:14,type:'normal',health:200,maxHealth:200,stunnedFor:0,phase4gMode:'pursue',hitFlash:0,xp:0});
    chicks=[a,b]; foxes=[];
    const o=foe(1460,1300),e=foe(1460,1348);e.phase4gKind='charger';
    const recorded=[],base=stage4d2DrawImage;
    stage4d2DrawImage=(...args)=>{recorded.push(args);return true;};
    function render(){
      recorded.length=0;drawChick(a);drawChick(b);drawFox(o);drawFox(e);
      return recorded.slice();
    }
    const before=render();
    const touch=phase5Deal(a,o,22,0,0);
    damageFox(e,42,{x:1,y:0},0,0,player);
    const after=render();
    const layout={a:[a.x,a.y],b:[b.x,b.y],o:[o.x,o.y,o.health],e:[e.x,e.y,e.health]};
    elapsed+=.17;o.hitFlash=0;e.hitFlash=0;
    const recovered=render();
    const block=foe(1480,1330);
    phase4j.solids=[{kind:'rock',x:1449,y:1330,r:14}];phase4jInvalidateGeometry();
    const screened=phase5Deal(b,block,25,0,0),blocked=render();
    stage4d2DrawImage=base;
    return {touch,before,after,recovered,screened,blocked,blockHealth:block.health,layout,unusedPose:b.phase20FirePoseUntil||0};
  });
  assert.equal(report.touch,22);assert.equal(report.screened,0);
  assert.equal(report.blockHealth,200);assert.equal(report.unusedPose,0);
  assert.deepEqual(report.layout,{a:[1420,1300],b:[1420,1330],o:[1460,1300,178],e:[1460,1348,158]});
  for(const key of ['before','after','recovered','blocked'])assert.equal(report[key].length,4,'one sprite draw per actor '+key);
  assert.deepEqual(report.before,report.recovered);assert.deepEqual(report.before,report.blocked);
  assert.ok(report.after[0][1]<report.before[0][1]&&report.after[0][4]<report.before[0][4]);
  assert.deepEqual(report.after[1],report.before[1]);
  for(const idx of [2,3]){
    const x=report.after[idx],y=report.before[idx];
    assert.ok(x[1]>y[1]&&x[3]>y[3]&&x[4]<y[4]&&x[7]>=.82&&x[7]<1,JSON.stringify(report));
  }
  assert.deepEqual(errors,[]);
  console.log('Contact poses: only actual damage, guard & escort, direction, full recovery, same logic, one draw per actor',JSON.stringify(report));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
