'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true,isMobile:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const native=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:native(f);});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#startButton').click();
  const results=await p.evaluate(()=>{
   const egg=route=>phase5.eggs.find(e=>e.route===route);
   const bank=route=>{
    player.health=30;Object.assign(player,phase5Coop());
    const e=egg(route),offer=phase10RouteOffer(e),before=phase5.gold;
    phase5.carried=e;phase5.eggs.splice(phase5.eggs.indexOf(e),1);phase5Deliver();
    return {healed:player.health-30,offer,gold:phase5.gold-before};
   };
   const outputs=['short','short','short','short','short','cover','short','short','short'].map(bank);
   resetGame();
   return {outputs,fresh:phase10RouteSupply('short')};
  });
  assert.deepEqual(results.outputs.map(x=>x.healed),[20,20,16,16,8,12,16,12,8]);
  assert.match(results.outputs[4].offer,/最多回 8 HP · 近径补给告急/);
  assert.doesNotMatch(results.outputs[6].offer,/补给告急/);
  assert.match(results.outputs[7].offer,/最多回 12 HP · 近径补给告急/);
  assert.deepEqual(results.outputs.map(x=>x.gold),[14,14,14,14,14,24,14,14,14]);
  assert.equal(results.fresh,20);
  assert.deepEqual(errors,[]);
  console.log('Supply recovers after changing route; early care and all gold payouts unchanged',JSON.stringify(results));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
