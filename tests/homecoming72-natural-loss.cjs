'use strict';
// Real browser key/tap controls, accelerated with ordinary 60 Hz game ticks.
// Read state to navigate; don't set game stats, entity positions or result.
const { chromium }=require('playwright'), assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const seed='FARM-PR-02';
async function verify(touch){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({offline:true,viewport:touch?{width:568,height:320}:{width:1280,height:720},
  isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1});
 const errors=[],http=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url());});
 await page.addInitScript(()=>{
 const raf=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
 let s=715211;
 Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)|0)>>>0)/4294967296;
 window.trustedInputs=0;
 window.addEventListener('pointerdown',e=>{if(e.isTrusted)trustedInputs++});
 window.addEventListener('keydown',e=>{if(e.isTrusted)trustedInputs++});
 });
 const cdp=touch?await page.context().newCDPSession(page):null;
 let active=false,keys=new Set();
 const release=async()=>{if(active){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});active=false;}
 for(const k of keys){await page.keyboard.up(k);keys.delete(k);}};
 const drive=async(v)=>{
 if(touch){
   const p={x:272,y:199,id:1};
   if(!active){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});active=true;}
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,x:p.x+v.x*56,y:p.y+v.y*56}]});return;
 }
 const next=new Set([v.x>.28?'d':v.x<-.28?'a':null,v.y>.28?'s':v.y<-.28?'w':null].filter(Boolean));
 for(const k of keys)if(!next.has(k)){await page.keyboard.up(k);keys.delete(k);}
 for(const k of next)if(!keys.has(k)){await page.keyboard.down(k);keys.add(k);}
 };
 const click=sel=>page.locator(sel).first()[touch?'tap':'click']({timeout:3500});
 const tick=frames=>page.evaluate(frames=>{for(let i=0;i<frames&&state==='playing';i++)update(1/60);},frames);
 const summary=()=>page.evaluate(()=>({
  state,time:Math.round(elapsed*10)/10,hp:player?.health,carried:!!phase5.carried,delivered:phase5.deliveries,
  safe:phase5SafeCount(),foxes:foxes.length,seed:phase6.seed,mode:phase6.hunt?'hunt':'standard',trusted:trustedInputs,
  impact:phase5RunStats.lastImpact?.pattern,title:ui.resultTitle.textContent,note:ui.resultText.textContent,best:ui.resultBest.textContent,
  focus:document.activeElement?.id,records:{...phase6ReadRecords()}
 }));
 await page.goto(pathToFileURL(path.resolve(process.argv[2])).href);
 await page.locator('#phase6Seed').fill(seed);
 await click('[data-weapon="sword"]');
 await page.locator('#phase20Mode').selectOption('hunt');
 await click('#startButton');
 await tick(2);
 let run={};
 for(let i=0;i<650;i++){
  run=await summary();
  if(run.carried||run.state!=='playing')break;
  const v=await page.evaluate(()=>{
    const d=e=>(e.x-player.x)**2+(e.y-player.y)**2;
    const first=phase5.eggs.slice().sort((a,b)=>d(a)-d(b))[0];
    if(!first)return {x:0,y:0};
    const nav=window._testerNav??={radius:player.radius};Object.assign(nav,{x:player.x,y:player.y});
    return phase4jSteer(nav,first.x,first.y);
  });
  await drive(v);await tick(6);
 }
 await release();
 console.log('PICKUP',JSON.stringify(run));
 assert.equal(run.carried,true,'never picked up an egg');
 const records=run.records;
 let defeat;
 for(let i=0;i<360;i++){await tick(30);defeat=await summary();if(defeat.state!=='playing')break;}
 console.log('DEFEAT',JSON.stringify(defeat));
 assert.equal(defeat.state,'result');
 assert(defeat.hp<=0,'must be a normal defeat, not a forced result');
 assert.equal(defeat.title,'这次没能归巢');
 assert.equal(defeat.focus,'resultTitle');
 assert.equal(defeat.delivered,0);
 {
  assert.equal(defeat.impact,'近身');
  const lead=defeat.note.split('\n')[0];
  assert.match(lead,/背蛋后先往鸡棚走.*战术技开路/);
  const fits=await page.locator('#resultText').evaluate(el=>{
   const range=new Range();range.setStart(el.firstChild,0);range.setEnd(el.firstChild,el.textContent.indexOf('\n'));
   const rect=range.getBoundingClientRect();
   const panel=el.closest('#resultPanel').getBoundingClientRect();
   return rect.top>=0&&rect.bottom<=Math.min(innerHeight,panel.bottom);
  });
  assert.equal(fits,true,'the opening tip is below the first screen');
  if(touch){
   const compact=await page.locator('#resultPanel').evaluate(panel=>{
    const r=panel.getBoundingClientRect();
    const inside=id=>{const e=document.getElementById(id),b=e.getBoundingClientRect();
      return b.top>=r.top && b.bottom<=Math.min(innerHeight,r.bottom);};
    return {report:inside('resultText'),seed:inside('resultBest'),replay:inside('phase6Replay'),restart:inside('restartButton')};
   });
   assert.deepEqual(compact,{report:true,seed:true,replay:true,restart:true},'early defeat report and both retry controls should fit one short screen');
  }
 }
 assert.deepEqual(defeat.records,records);
 assert(await page.locator('#phase6Replay').isVisible());assert(await page.locator('#restartButton').isVisible());
 await click('#phase6Replay');
 assert.equal(await page.locator('#phase6Seed').inputValue(),seed);
 assert.equal(await page.locator('#phase20Mode').inputValue(),'hunt');
 assert.equal(await page.locator('#phase6Replay').isVisible(),false);
 await click('#startButton');await tick(2);
 const again=await summary();
 console.log('RETRY',JSON.stringify(again));
 assert.equal(again.state,'playing');assert.equal(again.seed,seed);assert.equal(again.mode,'hunt');
 assert.equal(again.delivered,0);assert.equal(again.carried,false);assert.equal(again.safe,1);
 assert(again.hp>0&&again.trusted>=4);assert.deepEqual(again.records,records);
 assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
 }finally{await browser.close();}
}
(async()=>{for(const touch of [false,true])await verify(touch);})().catch(e=>{console.error(e);process.exitCode=1;});
