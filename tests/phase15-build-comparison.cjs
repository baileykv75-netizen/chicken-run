// Read actual local record keys and replay existing seed; no extra progress.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const choices={sword:[['护航手铳','cover-pistol'],['守锋截斩','guard-sword']],spear:[['留影步枪','anchor-rifle'],['牵线回枪','angle-spear']],
    hammer:[['侧步横锤','cross-hammer'],['退蹬霰弹','recoil-shotgun']]};
  for(const [width,height,weapon] of [[320,568,'sword'],[568,320,'sword'],[844,390,'spear'],[1366,768,'hammer']]){
   const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:width<900,isMobile:width<900});
   const faults=[],requests=[];
   page.on('pageerror',err=>faults.push(err.message));
   page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
   await page.locator('#phase6Seed').fill('FARM-PLANS');
   await page.locator('[data-weapon='+weapon+']').click();
   await page.locator('#startButton').click();
   await page.evaluate(({weapon})=>{
     phase6SaveBest(PHASE6_STYLE_RECORDS,'FARM-PLANS:'+weapon+':gun',194);
     phase6SaveBest(PHASE6_STYLE_RECORDS,'FARM-OTHER:'+weapon+':cold',1);
     phase6SaveBest(PHASE6_STYLE_RECORDS,'FARM-PLANS:'+({sword:'spear',spear:'hammer',hammer:'sword'}[weapon])+':cold',2);
     phase6SaveBest(PHASE6_STYLE_RECORDS,'FARM-OTHER:'+weapon+':cover-pistol',3);
     const backup=phase6ReadRecords(PHASE6_LEGACY_RECORDS);
     if(Object.keys(backup).length)throw Error('records should start empty');
     player.phase10ColdPledge=true;
     elapsed=221;phase5Victory();
   },{weapon});
   const compare=page.locator('#phase15BuildCompare'),summary=compare.locator('summary');
   assert.equal(await compare.isVisible(),true);
   assert.equal(await compare.getAttribute('open'),null);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'resultTitle');
   const signatures={sword:{cold:'守锋截斩',gun:'护航手铳'},spear:{cold:'牵线回枪',gun:'留影步枪'},
      hammer:{cold:'侧步横锤',gun:'退蹬霰弹'}}[weapon];
   assert.equal(await summary.innerText(),'同图换打法：试试'+signatures.gun);
   for(const id of ['phase6Replay','restartButton','phase15BuildSummary']){
     await page.keyboard.press('Tab');
     assert.equal(await page.evaluate(()=>document.activeElement.id),id);
   }
   await page.keyboard.press('Enter');
   assert.notEqual(await compare.getAttribute('open'),null);
   const data=await compare.locator('dl div').evaluateAll(rows=>rows.map(r=>[r.querySelector('dt').textContent,r.querySelector('dd').textContent,r.getAttribute('aria-current')]));
   assert.deepEqual(data,[['冷兵器专精','03:41','true'],['转枪','03:14',null],...choices[weapon].map(([title])=>[title,'尚未通关',null])]);
   const end=await page.evaluate(()=>({overflow:document.querySelector('#phase15BuildCompare').scrollWidth>document.querySelector('#phase15BuildCompare').clientWidth+1,legacy:phase6ReadRecords(PHASE6_LEGACY_RECORDS)}));
   assert.deepEqual(end,{overflow:false,legacy:{['FARM-PLANS:'+weapon]:221}});
   await page.locator('#phase6Replay').click();
   assert.equal(await page.evaluate(()=>state),'menu');
   assert.equal(await page.locator('#phase6Seed').inputValue(),'FARM-PLANS');
   assert.equal(await compare.isVisible(),false);
   await page.locator('#startButton').click();
   await page.evaluate(()=>{phase8RecordHit(27,'铁面封路',{phase6Route:'risk'});player.health=0;finishGame();});
   assert.equal(await compare.isVisible(),false);
   assert.match(await page.locator('#resultText').innerText(),/铁面狐封路.+横着跑出虚线/);
   await page.locator('#restartButton').click();
   await page.locator('#startButton').click();
   for(const [label,id] of choices[weapon]){
     const preview=await page.evaluate(key=>{
       if(['cross-hammer','guard-sword','angle-spear'].includes(key)){
          player.phase10ColdPledge=true;player.phase11Technique='tech-'+key;
       }else{
          activateGunWorldline();
          if(key==='anchor-rifle')phase20AnchorCard().apply();
          if(key==='recoil-shotgun')phase20RecoilCard().apply();
          if(key==='cover-pistol')player.phase14CoverPistol=true;
       }
       const name=stage4dWeaponSummary();
       elapsed=183;phase5Victory();
       return name;
     },id);
     assert.match(preview,new RegExp(label));
     assert.match(await page.locator('#resultBest').innerText(),new RegExp(label+' · 用时 03:03'));
     const twin=choices[weapon].find(([,key])=>key!==id);
     const twinSeen=await page.evaluate(key=>Number.isFinite(phase6ReadRecords(PHASE6_STYLE_RECORDS)['FARM-PLANS:'+phase6.weapon+':'+key]),twin[1]);
     assert.equal(await summary.innerText(),twinSeen?'查看本图各流派纪录':'同图换打法：试试'+twin[0]);
     await summary.click();
     assert.equal(await compare.locator('[aria-current=true] dt').innerText(),label);
     const bests=await page.evaluate(()=>phase6ReadRecords(PHASE6_STYLE_RECORDS));
     assert.equal(bests['FARM-PLANS:'+weapon+':'+id],183);
     assert.equal(bests['FARM-PLANS:'+weapon+':cold'],221);
     assert.equal(bests['FARM-PLANS:'+weapon+':gun'],194);
     console.log('Independent build record',weapon,id,183);
     await page.locator('#phase6Replay').click();
     await page.locator('#startButton').click();
   }
   assert.deepEqual(faults,[]);assert.deepEqual(requests,[]);
   console.log('Same-map builds',width,weapon,JSON.stringify(data));
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
