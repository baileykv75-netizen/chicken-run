'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [width,height,touch] of [[320,568,true],[390,844,true],[1366,768,false]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true});
   const errors=[],network=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);
   const press=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
   const action=key=>press('[data-action="'+key+'"]');
   const book=()=>press('#phase5ShopButton');
   await press('#startButton');
   await page.evaluate(()=>{Object.assign(player,phase5Coop());update(.016);});
   await book();
   assert.equal(await page.locator('.p5-reserve').count(),0,'no shortcut before an actual loss');
   await action('starter:armor');await action('deploy:0');await action('close');
   const initial=await page.evaluate(()=>{
    const [lost]=chicks;
    phase4jFinishCapture({carrying:lost,x:player.x,y:player.y});phase5RemoveLostGear();
    const add=(hp)=>{const c=phase4hCreateChick();Object.assign(c,{...phase5Coop(),atCoop:true,health:hp,maxHealth:100});chicks.push(c);return c;};
    const down=add(0),ready=add(73);add(100);
    phase5.gold=1;phase5Arsenal.selectedId=down.id;
    return {gearLost:phase5RunStats.gearLost,lost:lost.lost,removed:phase5ChickItems(lost).length,
      ready:ready.id,safe:phase5SafeCount(),armor:PHASE5_GEAR_BY_ID.armor.cost};
   });
   assert.ok(initial.lost&&initial.gearLost===1&&initial.removed===0);
   await book();
   const banner=page.locator('.p5-reserve');
   assert.equal(await banner.count(),1,'replacement choice after losing equipment');
   assert.match(await banner.innerText(),/按原价|补给/);
   assert.equal(await banner.locator('button:disabled').count(),3);
   const bounds=await banner.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&el.scrollWidth<=el.clientWidth+1;});
   assert.equal(bounds,true,'reserve card stays inside the viewport');
   await action('close');
   const bag=await page.evaluate(()=>({item:phase5AddItem('frost').uid,locked:phase5AddItem('hammer',3).uid}));
   await book();
   assert.match(await banner.innerText(),/不花金币/);
   assert.equal(await banner.locator('button').count(),1,'do not offer unusable purple gear');
   await action('reserve:equip:'+bag.item);
   assert.deepEqual(await page.evaluate(({id,uid})=>{
    const c=phase5ChickById(id);
    return [phase5.gold,c.atCoop,c.health,phase5FindItem(uid).ownerId,document.activeElement.dataset.action];
   },{id:initial.ready,uid:bag.item}),[1,true,73,initial.ready,'reserve:deploy:'+initial.ready]);
   await action('reserve:deploy:'+initial.ready);
   assert.equal(await banner.count(),0,'existing escort remains the priority');
   assert.equal(await page.evaluate(()=>phase5SafeCount()),initial.safe-1);
   await action('close');
   const pay=await page.evaluate(id=>{
    const c=phase5ChickById(id);
    phase4jFinishCapture({carrying:c,x:player.x,y:player.y});phase5RemoveLostGear();
    phase5.gold=100;
    return {safe:phase5SafeCount(),gold:phase5.gold,count:phase5Arsenal.items.length};
   },initial.ready);
   await book();await action('reserve:buy:armor');
   const bought=await page.evaluate(()=>{
    const c=phase5SelectedChick(), kit=phase5ChickItems(c)[0];
    return {id:c.id,kind:kit.id,level:kit.level,held:c.atCoop,gold:phase5.gold,count:phase5Arsenal.items.length,safe:phase5SafeCount()};
   });
   assert.deepEqual(bought,{id:bought.id,kind:'armor',level:1,held:true,gold:pay.gold-initial.armor,count:pay.count+1,safe:pay.safe});
   await action('close');
   await page.evaluate(()=>{
    const yard=phase5Coop();
    while(phase5SafeCount()<9){
     const c=phase4hCreateChick();Object.assign(c,{...yard,atCoop:true});chicks.push(c);
    }
   });
   await book();assert.equal(await banner.count(),0,'no recommendation to undo 9/10');
   assert.equal(await page.locator('[data-action="deploy:'+bought.id+'"]').isEnabled(),true,'manual choices still available');
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   console.log(width+'px: actual starter loss, no-credit denial, compatible bag, paid replacement, and no automatic or final-trip deployment');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
