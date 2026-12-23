// Real-time keyboard play. Runtime positions are read to select keystrokes;
// the test does not alter game positions, health, XP, speed, timers or rewards.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const source=process.argv[2]?pathToFileURL(resolve(process.argv[2])).href:
 (process.env.GAME_URL||'http://127.0.0.1:8765');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:800},offline:source.startsWith('file:')});
  const errors=[],network=[];page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{if(source.startsWith('file:')&&/^https?:/.test(r.url()))network.push(r.url())});
  await page.addInitScript(()=>{
    window.trustedCoopClicks=0;
    window.addEventListener('click',e=>{if(e.isTrusted&&e.target.closest?.('#phase5ShopButton'))trustedCoopClicks++;},true);
  });
  await page.goto(source);
  await page.fill('#phase6Seed','FARM-PR-02');
  await page.click('[data-weapon="hammer"]');
  await page.click('#startButton');
  await page.click('#phase5ShopButton');
  if(await page.locator('[data-action="starter:armor"]').count()){
   await page.click('[data-action="starter:armor"]');
   await page.locator('[data-action^="deploy:"]').first().click();
  }
  await page.click('[data-action="close"]');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>state),'paused');
  const paused=await page.evaluate(()=>elapsed);
  await new Promise(r=>setTimeout(r,180));
  assert.equal(await page.evaluate(()=>elapsed),paused);
  await page.keyboard.press('Escape');
  const down=new Set();
  const direction=(x,y)=>[...(x<-.27?['a']:x>.27?['d']:[]),...(y<-.27?['w']:y>.27?['s']:[])];
  let summary={};
  for(let attempt=0;attempt<350;attempt++){
   summary=await page.evaluate(()=>{
    const base={status:state,safe:phase5SafeCount(),deliveries:phase5.deliveries,time:elapsed,hp:player.health,runs:phase5.runs,warn:!!phase5.encounter?.warning};
    if(state!=='playing'||phase5.deliveries>=1)return base;
    const goal=phase5.dropped||(phase5.carried?phase5Coop():phase5.eggs.find(e=>e.route==='short'));
    const travel=window.realTimeRoute ||= {radius:player.radius};
    Object.assign(travel,{x:player.x,y:player.y});
    const v=phase4jSteer(travel,goal.x,goal.y);
    return {...base,x:v.x,y:v.y};
   });
   if(summary.deliveries>=1||summary.status==='result')break;
   const wanted=new Set(direction(summary.x,summary.y));
   for(const old of down)if(!wanted.has(old)){await page.keyboard.up(old);down.delete(old);}
   if(summary.status==='upgrading'){
    await page.locator('#upgradeChoices button').first().click();
   }else{
    for(const next of wanted)if(!down.has(next)){await page.keyboard.down(next);down.add(next);}
   }
   await new Promise(r=>setTimeout(r,65));
  }
  for(const key of down)await page.keyboard.up(key);
  down.clear();
  console.log('Real controls:',summary);
  assert.equal(summary.status,'playing');assert.equal(summary.deliveries,1);assert.equal(summary.runs,1);
  // Egg banking is detected at the outer yard. A live pursuing fox can
  // knock the player back out before the shop click auto-waits for stability.
  let ready=null;const priorClicks=await page.evaluate(()=>trustedCoopClicks);
  for(let tries=0;tries<65;tries++){
   ready=await page.evaluate(()=>{
    const home=phase5Coop(),chick=chicks[0];
    const dx=home.x-player.x,dy=home.y-player.y;
    const d=Math.hypot(dx,dy);
    return {state,dx,dy,d,inYard:phase5NearCoop(),chickGap:Math.hypot(chick.x-player.x,chick.y-player.y),
      escortReady:!chick.lost&&!chick.carriedBy&&phase5WithinRecallRange(chick),shopOpen:phase5Arsenal.shopOpen};
   });
   if(ready.shopOpen)break;
   const wanted=new Set(ready.state==='playing'&&ready.d>65?direction(ready.dx/ready.d,ready.dy/ready.d):[]);
   for(const old of [...down])if(!wanted.has(old)){await page.keyboard.up(old);down.delete(old);}
   for(const next of wanted)if(!down.has(next)){await page.keyboard.down(next);down.add(next);}
   if(ready.state==='upgrading')await page.locator('#upgradeChoices button').first().click();
   if(ready.state==='playing'&&ready.d<83&&ready.inYard&&ready.escortReady){
    // The short locator stability timeout is not a player action. A
    // slow headless frame can consume all 350 ms while the fixed button
    // is already visible and unobstructed (reproduced on the parent).
    // Hit-test its live center, then send a genuine browser mouse click.
    // The game itself still checks proximity and playing state.
    const point=await page.evaluate(()=>{
      const b=phase5ShopButton,r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      if(!r.width||!r.height||!b.contains(document.elementFromPoint(x,y)))return null;
      return {x,y};
    });
    if(point)await page.mouse.click(point.x,point.y);
   }
   if(ready.state==='result')break;
   await new Promise(r=>setTimeout(r,60));
  }
  for(const key of down)await page.keyboard.up(key);
  assert(await page.evaluate(()=>phase5Arsenal.shopOpen),'yard is physically reachable '+JSON.stringify(ready));
  assert(await page.evaluate(before=>trustedCoopClicks>before,priorClicks),'return shop must be opened by a real trusted click');
  await page.locator('[data-action^="recall:"]:enabled').first().click();
  await page.click('[data-action="close"]');
  assert.equal(await page.evaluate(()=>phase5SafeCount()),2);
  assert.ok(summary.time>8);assert.ok(summary.hp>0);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
