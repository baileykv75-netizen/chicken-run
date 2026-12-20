// Verifies a real game launched from its delivered file:// entry point, fully offline.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {readFileSync}=require('node:fs');
const path=resolve(process.argv[2]||'chicken-run-offline.html');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const page=await browser.newPage({offline:true,viewport:{width:1366,height:800}});
    const errors=[],net=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
    await page.goto(pathToFileURL(path).href);
    // The independently shared HTML must retain the full upstream notice,
    // without adding visible UI, navigation, or external fetches.
    const notice=await page.evaluate(()=>{
      const node=document.querySelector('#offlineThirdPartyNotices');
      return node instanceof HTMLTemplateElement&&!node.getClientRects().length
        ? node.content.textContent : null;
    });
    const expectedNotice=readFileSync(resolve(__dirname,'../THIRD_PARTY_NOTICES.md'),'utf8').replace(/\r\n/g,'\n');
    assert.equal(notice,expectedNotice,'standalone HTML must embed the original notice verbatim');
    await page.fill('#phase6Seed','FARM-PR-01');
    await page.click('#startButton');
    await page.waitForFunction(()=>state==='playing'&&elapsed>.15);
    const before=await page.evaluate(()=>({x:player.x,safe:phase5SafeCount(),eggs:phase5.eggs.length}));
    assert.equal(before.safe,1);assert.equal(before.eggs,3);
    await page.keyboard.down('d');
    await page.waitForFunction(x=>player.x>x+12,before.x);
    await page.keyboard.up('d');
    const warning=await page.evaluate(()=>{
      // Pin the camera on a reachable egg to exercise the scenario; not a balance test.
      const egg=phase5.eggs.find(e=>e.route==='short');
      player.x=egg.x;player.y=egg.y;update(.016);
      const start=elapsed, count=foxes.filter(f=>f.phase5Ambush).length;
      let announcement=false, earlySpawn=false, example=null;
      for(let i=0;i<95;i++){
        elapsed+=.016;updateDirector(.016);
        if(phase5.encounter?.warning){
          announcement=true;
          if(elapsed-start<.80&&foxes.filter(f=>f.phase5Ambush).length>count)earlySpawn=true;
        }
        example=foxes.find(f=>f.phase5Ambush)||example;
      }
      return {announcement,earlySpawn,role:example?.phase6Order?.role};
    });
    assert.deepEqual(warning,{announcement:true,earlySpawn:false,role:'block'});
    await page.evaluate(()=>{player.health=0;update(.016)});
    await page.locator('#resultPanel').waitFor({state:'visible'});
    assert.match(await page.textContent('#resultText'),/路线完成.*近径/);
    await page.click('#restartButton');
    await page.locator('#startPanel').waitFor({state:'visible'});
    assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
    console.log('Offline file launch passed: keyboard, per-pack early notice, debrief, restart, no network requests.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
