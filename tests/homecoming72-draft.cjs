'use strict';
const a=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try {
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  const p=await b.newPage({offline:true,viewport,hasTouch:viewport.width<500,isMobile:viewport.width<500});
  const errors=[],network=[];
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await p.goto(pathToFileURL(resolve(process.argv[2])).href);
  await p.locator('#phase6Seed').fill('FARM-MEADOW');await p.locator('#startButton').click();
  await p.evaluate(()=>{
    const egg=phase5.eggs[0];
    Object.assign(player,{x:egg.x,y:egg.y});
    phase5.carried=egg;phase5TriggerAmbush();
    gainExperience(41);
    if(state!=='playing'||stage4e2PendingUpgrades<3)throw Error('carry should bank');
    stage4e2OpenNextUpgrade(true);
    if(state!=='playing')throw Error('explicit action cannot draft during carry');
    Object.assign(player,phase5Coop());phase5Deliver();homecoming72SyncDraft();
  });
  const draft=p.locator('#homecoming72Draft');await draft.waitFor({state:'visible'});
  const banked=await p.evaluate(()=>stage4e2PendingUpgrades);
  await draft.click();await p.locator('.upgrade-choice').first().click();
  a.equal(await p.evaluate(()=>state),'playing');
  a.equal(await p.evaluate(()=>stage4e2PendingUpgrades),banked-1);
  a.equal(await draft.isVisible(),true);
  a.equal(banked,5);
  const cards=p.locator('.upgrade-choice');
  const ids=()=>cards.evaluateAll(xs=>xs.map(x=>x.dataset.upgrade));
  const fork=['cold-mastery','end-cold-weapons'];
  for(let level=3;level<=6;level++){
    if(level===5)await p.evaluate(rescue=>{
      if(rescue){
        const escort=chicks.find(c=>!c.lost);
        foxes.push({dead:false,carrying:escort,x:player.x+100,y:player.y});
      }else player.health=player.maxHealth*.40;
    },viewport.width<500);
    await draft.click();
    const visible=await ids();
    a.equal(await p.evaluate(()=>player.level),6);
    if(level===5){
      a.ok(fork.every(id=>visible.includes(id)),'Lv.5 fork is available in coop despite distress and banked Lv.6');
      a.equal(visible[2],viewport.width<500?'speed':'health','Third choice retains emergency support');
      await p.locator('#rerollButton').click();
      const rolled=await ids();
      a.deepEqual(rolled.slice(0,2),visible.slice(0,2));
      await p.locator('[data-upgrade="end-cold-weapons"]').click();
      a.equal(await p.evaluate(()=>player.gunMode),true);
    }else{
      a.ok(fork.every(id=>!visible.includes(id)),'No duplicate or early weapon fork');
      await cards.first().click();
    }
  }
  a.equal(await draft.isVisible(),false);
  a.deepEqual(errors,[]);a.deepEqual(network,[]);
  await p.close();
 }
 console.log('Offline desktop + simulated touch: multi-level gain while carrying, deliberate coop draft, preserved Lv.5 weapon fork with rescue/low HP and reroll, no cascade.');
} finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
