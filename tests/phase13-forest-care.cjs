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
   await page.locator('#phase6Seed').fill('ROUTE-PAY');
   await press('#startButton');
   await page.evaluate(()=>{Object.assign(player,phase5Coop());update(.016);});
   await book();await action('starter:armor');await action('deploy:0');await action('close');
   const seed=await page.evaluate(()=>{
    const chick=chicks[0],home=phase5Coop(),cap=chick.maxHealth;
    Object.assign(chick,{...home,health:cap-60,phase5Departing:false});
    const deliver=(route,back)=>{const egg=phase5.eggs.find(e=>e.route===route);
     phase5.eggs.splice(phase5.eggs.indexOf(egg),1);phase5.carried=egg;
     if(back===false)chick.x=home.x+PHASE4I.deliveryRadius+140;
     phase5Deliver();return !!chick.phase13Herbs;
    };
    const first=deliver('cover',true),short=deliver('short',true),atGate=deliver('cover',false);
    updateHud();draw();
    return {cap,first,short,atGate,owned:phase5Arsenal.items.length};
   });
   assert.deepEqual(seed,{cap:seed.cap,first:false,short:false,atGate:false,owned:2});
   if(touch)await press('[data-route="cover"]:visible');else await page.keyboard.press('2');
   await page.evaluate(()=>phase6UIFrame());
   assert.match(await page.locator('#phase6Legend').textContent(),/护伤鸡/);
   assert.match(await page.locator('[data-route="cover"]').getAttribute('aria-label'),/可领草药/);
   const mapOffer=page.locator('[data-route="cover"]');
   const tickMap=async increase=>{
    await page.waitForTimeout(80);
    await page.evaluate(wound=>{
     const c=chicks[0];c.health=c.maxHealth-(wound?60:0);
     elapsed+=.25;draw();
    },increase);
   };
   await tickMap(false);
   assert.doesNotMatch(await mapOffer.getAttribute('aria-label'),/草药/,'heal changes live offer without selecting or moving');
   await tickMap(true);
   assert.match(await mapOffer.getAttribute('aria-label'),/草药/,'damage refreshes live offer with unchanged map and pin');
   const wrap=await page.locator('#phase6Legend').boundingBox();assert.ok(wrap.x>=0&&wrap.x+wrap.width<=width);
   const grant=await page.evaluate(()=>{
    const home=phase5Coop(),chick=chicks[0],egg=phase5.eggs.find(e=>e.route==='cover');
    const put=(c,h)=>Object.assign(c,{x:home.x+20,y:home.y,health:h,atCoop:false,phase5Departing:false});
    put(chick,chick.maxHealth-60);chick.x=home.x+PHASE4I.deliveryRadius+42;
    const other=phase4hCreateChick();chicks.push(other);
    other.atCoop=true;const kit=phase5AddItem('frost');phase5EquipItem(other,kit.uid);
    put(other,other.maxHealth-23);
    const bank=()=>{
     phase5.eggs.splice(phase5.eggs.indexOf(egg),1);phase5.carried=egg;phase5Deliver();
    };
    bank();
    const pending=phase13HerbArrival?.escort===chick&&!chick.phase13Herbs;
    put(chick,chick.health);
    phase5Deliver(); // the real next update once an escort catches up
    const first=[pending,!!chick.phase13Herbs,!!other.phase13Herbs,chick.health,phase10FieldCareCost(chick)];
    const next=phase5.eggs.find(e=>e.route==='cover');
    phase5.eggs.splice(phase5.eggs.indexOf(next),1);phase5.carried=next;phase5Deliver();
    const output={first,own:!!chick.phase13Herbs,stack:!!other.phase13Herbs,safe:phase5SafeCount()};
    phase5.gold=5;updateHud();
    return output;
   });
   assert.deepEqual(grant,{first:[true,true,false,seed.cap-60,6],own:true,stack:false,safe:5});
   await book();
   const treatment=page.locator('[data-action="care:0"]');
   assert.match(await treatment.innerText(),/治伤\s*6/);assert.ok(await treatment.isDisabled());
   await action('close');
   await page.evaluate(()=>{phase5.gold=6;});
   await book();
   if(process.env.FOREST_CARE_SCREEN&&width===390)await page.screenshot({path:process.env.FOREST_CARE_SCREEN});
   await action('care:0');
   assert.deepEqual(await page.evaluate(()=>[phase5.gold,chicks[0].health,!!chicks[0].phase13Herbs]),[0,seed.cap,false]);
   assert.equal(await treatment.count(),0);
   await action('close');
   const limits=await page.evaluate(()=>{
    const c=chicks[0],home=phase5Coop();
    Object.assign(c,{x:home.x,y:home.y,health:0,phase13Herbs:true});
    const field=phase10FieldCare(c);
    phase5RecallChick(c);c.health=c.maxHealth-22;phase5.gold=2;
    const paid=phase5HealChick(c);
    const once=[field,paid,phase5.gold,c.health,!!c.phase13Herbs];
    const leave=()=>{
     Object.assign(c,{atCoop:false,x:home.x+PHASE4I.deliveryRadius+35,y:home.y,health:c.maxHealth-42});
     const egg=phase5.eggs.find(e=>e.route==='cover');
     phase5.eggs.splice(phase5.eggs.indexOf(egg),1);phase5.carried=egg;phase5Deliver();
     const pending=phase13HerbArrival?.escort===c;
     if(pending)elapsed=phase13HerbArrival.until+.01;
     Object.assign(c,{...home});phase5Deliver();
     return pending&&!phase13HerbArrival&&!c.phase13Herbs;
    };
    const expired=leave();
    resetGame();return {once,expired,restart:chicks.some(c=>c.phase13Herbs)||!!phase13HerbArrival};
   });
   assert.deepEqual(limits,{once:[false,true,0,seed.cap,false],expired:true,restart:false});
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   console.log(width+'px: actual pin and shop controls, same yard with wounded escort, no free heal, one kit, two ways to redeem.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
