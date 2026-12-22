'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[568,320],[1366,768]]){
   const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:width<900});
   const errors=[],requests=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   const get=()=>page.evaluate(()=>Array.from(phase72ReadBadges()).sort());
   const start=async(hunt=false)=>{await page.locator('#phase6Seed').fill('BADGE-TEST');await page.locator('#phase20Mode').selectOption(hunt?'hunt':'standard');await page.locator('#startButton').click();};
   const guide=async(n)=>{await page.locator('#codexButton').click();await page.locator('#phase72BadgeSummary').click();assert.equal(await page.locator('#phase72BadgeSummary').textContent(),'牧场纪念册 · '+n+'/12');assert.equal(await page.locator('#phase72BadgeList>div.is-earned').count(),n);assert(await page.locator('#phase72BadgeList').evaluate(x=>x.scrollWidth<=x.clientWidth+1));await page.locator('#phase72BadgeSummary').click();await page.locator('#closeBuildButton').click();};
   await guide(0);await start();
   // No achievement for an incomplete run, even if the victory UI is invoked.
   await page.evaluate(()=>{phase5Victory()});assert.deepEqual(await get(),[]);
   await page.locator('#phase6Replay').click();await start();
   // Controlled fixture: actual release, recall, route payout, and completed bank.
   await page.evaluate(()=>{
     const bird=chicks[0];Object.assign(bird,{x:1010,y:800,atCoop:false,health:0,invulnerableFor:0,carriedBy:null});
     phase5SpawnThreat('normal',false,{x:1010,y:800});const fox=foxes.at(-1);Object.assign(fox,{x:1010,y:800,health:100});
     elapsed=5;phase5TryAttackChick(fox,bird);if(fox.carrying!==bird)throw Error('capture fixture');
     damageFox(fox,180,{x:1,y:0},0,.1);defeatFox(fox);if(bird.carriedBy||!phase72ReleasedBirds.has(bird))throw Error('real release fixture');
     const home=phase5Coop();Object.assign(player,home);Object.assign(bird,home);if(!phase5RecallChick(bird))throw Error('recall');
     player.phase10ColdPledge=true;player.phase11Technique='tech-guard-sword';
     for(let i=0;i<9;i++){
       const route=['short','cover','risk'][i%3];phase5.carried={route,bonus:0,phase10Bounty:route==='risk'};phase5Deliver();
     }
     if(phase5SafeCount()!==10||state!=='result'||!phase5.fordSignalUnlocked||phase5RunStats.routes.risk!==3)throw Error('bank fixture');
   });
   const expected=['ford','guard-sword','home','no-loss','rescue','three-routes'].sort();assert.deepEqual(await get(),expected);
   assert.equal(await page.locator('#phase72BadgeReceiptSummary').textContent(),'新获纪念勋章 6 枚 · 6/12');
   await page.locator('#phase72BadgeReceiptSummary').click();assert(await page.locator('#phase72BadgeReceipt').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
   if(process.env.BADGE_SHOTS)await page.screenshot({path:process.env.BADGE_SHOTS+'-result-'+width+'.png'});
   await page.locator('#phase6Replay').click();await guide(6);
   await start(true);
   await page.evaluate(()=>{
    if(phase72ReleasedBirds.size)throw Error('stale rescue');
    // Do not qualify the second run until there are ten actual safe birds.
    const home=phase5Coop();Object.assign(player,home);
    player.phase10ColdPledge=true;player.phase11Technique='tech-angle-spear';
    for(let i=0;i<9;i++){phase5.carried={route:'short',bonus:0};phase5Deliver();}
   });
   const eight=[...expected,'angle-spear','hunt'].sort();assert.deepEqual(await get(),eight);
   assert.equal(await page.locator('#phase72BadgeReceiptSummary').textContent(),'新获纪念勋章 2 枚 · 8/12');
   await page.reload();await guide(8);await start();await page.evaluate(()=>{player.health=0;finishGame();});
   assert.deepEqual(await get(),eight);assert.equal(await page.locator('#phase72BadgeReceipt').isVisible(),false);
   await page.locator('#phase6Replay').click();await start();
   // Denied storage must leave previous stamps intact and label unsaved marks.
   await page.evaluate(()=>{
     const save=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===PHASE72_BADGE_STORAGE)throw new Error('blocked');return save.call(this,k,v);};
     try{player.phase10ColdPledge=true;player.phase11Technique='tech-cross-hammer';Object.assign(player,phase5Coop());for(let i=0;i<9;i++){phase5.carried={route:'short',bonus:0};phase5Deliver();}}
     finally{Storage.prototype.setItem=save;}
   });
   assert.deepEqual(await get(),eight);assert.match(await page.locator('#phase72BadgeReceiptSummary').textContent(),/浏览器未保存/);
   await page.locator('#phase6Replay').click();await guide(8);await start();
   // Repeating an old qualifying run pays no new marks. No player stats are affected by saved progress.
   await page.evaluate(()=>{player.phase10ColdPledge=true;player.phase11Technique='tech-guard-sword';Object.assign(player,phase5Coop());for(let i=0;i<9;i++){phase5.carried={route:'short',bonus:0};phase5Deliver();}});
   assert.deepEqual(await get(),eight);assert.equal(await page.locator('#phase72BadgeReceipt').isVisible(),false);
   await page.locator('#phase6Replay').click();await page.evaluate(()=>{localStorage.setItem(PHASE72_BADGE_STORAGE,JSON.stringify({home:true,hunt:1,evil:true}));});assert.deepEqual(await get(),['home']);await guide(1);
   await start();await page.evaluate(()=>{
     localStorage.removeItem(PHASE72_BADGE_STORAGE);
     const bird=chicks[0];const capture=()=>{
       Object.assign(bird,{x:1010,y:800,atCoop:false,health:0,invulnerableFor:0,carriedBy:null});
       phase5SpawnThreat('normal',false,{x:1010,y:800});const fox=foxes.at(-1);Object.assign(fox,{x:1010,y:800,health:100});
       phase5TryAttackChick(fox,bird);if(fox.carrying!==bird)throw Error('capture fixture');return fox;
     };
     elapsed=5;const first=capture();damageFox(first,180,{x:1,y:0},0,.1);defeatFox(first);
     if(!phase72ReleasedBirds.has(bird))throw Error('release');
     const second=capture();phase4jFinishCapture(second);if(!bird.lost)throw Error('loss');
     Object.assign(player,phase5Coop());for(let i=0;i<10;i++){phase5.carried={route:'short',bonus:0};phase5Deliver();}
     if(state!=='result'||phase5SafeCount()!==10)throw Error('replacement win fixture');
   });
   assert.deepEqual(await get(),['home'],'lost rescued chick must not earn rescue or no-loss badge');
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log(width,height,'actual capture / banks / guide / repeat / persistence / blocked storage PASS');await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
