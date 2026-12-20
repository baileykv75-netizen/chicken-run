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
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await p.goto(pathToFileURL(resolve(process.argv[2])).href);
  await p.locator('#phase6Seed').fill('FARM-MEADOW');await p.locator('#startButton').click();
  await p.evaluate(()=>{
    const egg=phase5.eggs[0];
    Object.assign(player,{x:egg.x,y:egg.y});
    phase5.carried=egg;phase5TriggerAmbush();
    gainExperience(64);
    if(state!=='playing'||stage4e2PendingUpgrades<3)throw Error('carry should bank');
    stage4e2OpenNextUpgrade(true);
    if(state!=='playing')throw Error('explicit action cannot draft during carry');
    Object.assign(player,phase5Coop());phase5Deliver();
  });
  const draft=p.locator('#homecoming72Draft');await draft.waitFor({state:'visible'});
  const banked=await p.evaluate(()=>stage4e2PendingUpgrades);
  await draft.click();await p.locator('.upgrade-choice').first().click();
  a.equal(await p.evaluate(()=>state),'playing');
  a.equal(await p.evaluate(()=>stage4e2PendingUpgrades),banked-1);
  a.equal(await draft.isVisible(),true);
  a.deepEqual(errors,[]);a.deepEqual(network,[]);
  await p.close();
 }
 console.log('Offline desktop + simulated touch: multi-level gain while carrying, deliberate coop draft, no cascade.');
} finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
