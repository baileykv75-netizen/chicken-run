'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({offline:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn)});
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  await page.locator('#startButton').click();
  const report=await page.evaluate(()=>{
    const a=chicks[0],b={id:a.id+100,x:a.x,y:a.y,health:100};
    chicks.push(b);
    const hold={}, history=[];
    let allocation=0;
    const NativeSet=window.Set;
    window.Set=class extends NativeSet{constructor(...args){super(...args);allocation++;}};
    const take=(count)=>{
      for(let i=0;i<count;i++)phase4fCaptureChicks();
      history.push([phase4f.grabs,phase4f.lost,[...phase4f.priorCarried],[...phase4f.priorLost]]);
    };
    try{
      take(200);
      a.carriedBy=hold;take(200);
      a.carriedBy=null;take(200);
      a.carriedBy=hold;b.carriedBy=hold;take(200);
      a.carriedBy=null;b.carriedBy=null;b.lost=true;take(200);
      // A pressure sample clears the counts, but in-flight states remain
      // known and should not be counted again in the following sample.
      Object.assign(player,{x:phase5Coop().x+200,y:phase5Coop().y});
      phase5AdjustPressure();take(200);
      const grade=phase4f.pressure;
      b.lost=false;take(200);
      chicks.splice(chicks.indexOf(b),1);take(200);
      b.carriedBy=hold;chicks.push(b);take(200);
      a.carriedBy=hold;take(200);
      return {allocation,history,grade,aid:a.id,bid:b.id};
    }finally{window.Set=NativeSet;}
  });
  const {aid:a,bid:b}=report;
  assert.deepEqual(report.history,[
    [0,0,[],[]],[1,0,[a],[]],[1,0,[],[]],[3,0,[a,b],[]],[3,1,[],[b]],
    [0,0,[],[b]],[0,0,[],[]],[0,0,[],[]],[1,0,[b],[]],[2,0,[a,b],[]]
  ]);
  assert.deepEqual(errors,[]);
  console.log('Capture ledger before allocation assertion',JSON.stringify(report));
  assert.equal(report.allocation,0,'the per-frame capture ledger must not allocate fresh Sets');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
