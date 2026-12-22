// Attribute actual captures to the ambush fox's origin, not the current egg.
// No extra damage, reward, spawn or pressure rule is introduced.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,touch] of [[320,568,true],[568,320,true],[1366,768,false]]){
   const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch});
   const errors=[],remote=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   await page.locator('#phase6Seed').fill('FARM-MEADOW');
   await page.locator('#startButton').click({timeout:15000});
   const actual=await page.evaluate(()=>{
    soundEnabled=false;
    const home=phase5Coop();Object.assign(player,home);
    phase5.deliveries=5;phase5.trails.short=3;phase5.trails.cover=0;
    const copy=()=>({...phase5RunStats.routeCaptures});
    const cleanTip=phase20CoopRouteTip();
    const c=chicks[0];Object.assign(c,{atCoop:false,health:100,maxHealth:100,invulnerableFor:0,downedFor:0,x:home.x+40,y:home.y});
    phase5.carried=phase5.eggs.find(e=>e.route==='short');phase5TriggerAmbush();
    phase5SpawnThreat('normal',true,{x:c.x,y:c.y});
    const short=foxes.at(-1);
    // A mere contact and a different current objective must not forge a route count.
    phase5TryAttackChick(short,c);const before=copy();
    phase5.carried=phase5.eggs.find(e=>e.route==='cover');phase5TriggerAmbush();
    Object.assign(c,{health:0,downedFor:0,invulnerableFor:0});
    phase5TryAttackChick(short,c);phase5TryAttackChick(short,c);
    const one=copy(),shortHeld=short.carrying===c&&c.carriedBy===short;
    // Use the existing capture release, then let another returning-route fox
    // really recapture this bird. One bird can contribute multiple incidents.
    damageFox(short,200,{x:1,y:0},0,.6);defeatFox(short);
    phase5SpawnThreat('normal',true,{x:c.x,y:c.y});
    const cover=foxes.at(-1);Object.assign(c,{health:0,downedFor:0,invulnerableFor:0});
    phase5TryAttackChick(cover,c);const two=copy();
    damageFox(cover,200,{x:1,y:0},0,.6);defeatFox(cover);
    phase5SpawnThreat('normal',false,{x:c.x,y:c.y});
    const wanderer=foxes.at(-1);
    Object.assign(c,{health:0,downedFor:0,invulnerableFor:0});phase5TryAttackChick(wanderer,c);
    damageFox(wanderer,200,{x:1,y:0},0,.6);defeatFox(wanderer);elapsed+=4;
    phase5.carried=null;phase5.encounter=null;Object.assign(player,home);
    const total=copy(),tip=phase20CoopRouteTip();phase6UIFrame();updateHud(true);
    const shown=phase6Legend.textContent;const bounds=phase6Legend.getBoundingClientRect();
    const fits=bounds.left>=0&&bounds.right<=innerWidth&&phase6Legend.scrollWidth<=phase6Legend.clientWidth+1;
    player.health=0;finishGame();const receipt=ui.resultText.textContent;
    return {cleanTip,before,one,two,total,shortHeld,origin:short.phase6Route,coverOrigin:cover.phase6Route,
     fieldOrigin:wanderer.phase6Route,tip,shown,fits,receipt};
   });
   assert.match(actual.cleanTip,/近径足迹暴露/);
   assert.deepEqual(actual.before,{short:0,cover:0,risk:0,field:0});
   assert.deepEqual(actual.one,{short:1,cover:0,risk:0,field:0});
   assert.deepEqual(actual.two,{short:1,cover:1,risk:0,field:0});
   assert.deepEqual(actual.total,{short:1,cover:1,risk:0,field:1});
   assert.equal(actual.shortHeld,true);assert.equal(actual.origin,'short');assert.equal(actual.coverOrigin,'cover');assert.equal(actual.fieldOrigin,null);
   assert.match(actual.tip,/近径追兵已叼鸡 1 次 · ②林隙/);
   assert.equal(actual.shown,actual.tip);assert.equal(actual.fits,true);assert.match(actual.receipt,/追兵叼鸡：近径 1 次 · 林隙 1 次 · 野地 1 次/);
   await page.locator('#phase6Replay').click({timeout:15000});await page.locator('#startButton').click({timeout:15000});
   assert.deepEqual(await page.evaluate(()=>phase5RunStats.routeCaptures),{short:0,cover:0,risk:0,field:0});
   assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
   console.log(width,height,JSON.stringify(actual));await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
