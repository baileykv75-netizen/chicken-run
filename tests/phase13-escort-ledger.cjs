'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1366]){
   const touch=width<1000;
   const page=await browser.newPage({viewport:{width,height:844},isMobile:touch,hasTouch:touch,offline:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const press=s=>touch?page.tap(s):page.click(s);
   await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   await press('#startButton');
   const setup=await page.evaluate(()=>{
    const helper=chicks[0], guard=phase4hCreateChick(), reserve=phase4hCreateChick();
    const home=phase5Coop();
    phase4j.solids=[];phase4j.mud=[];elapsed=15;foxes=[];
    for(const c of [guard,reserve]){
      Object.assign(c,{atCoop:true,health:100,maxHealth:100,x:home.x,y:home.y});
      chicks.push(c);
    }
    phase5DispatchChick(helper);phase5DispatchChick(guard);
    const armour=phase5AddItem('armor');phase5EquipItem(reserve,armour.uid);
    const gun=phase5AddItem('rotary');gun.ownerId=guard.id;guard.equipment=[gun.uid];
    const fox=(x,y,health)=>({x,y,health,maxHealth:health,radius:13,speed:0,
      stunnedFor:0,hitFlash:0,xp:0,dead:false,type:'normal',target:player});
    const near=fox(helper.x+35,helper.y-8,7);foxes=[near];
    const killed=phase5GearActive(guard,gun)&&near.dead;
    player.health=player.maxHealth-4;
    const sentry=fox(helper.x+70,helper.y-12,100);
    foxes=[sentry];
    const realHeal=phase5GearActive(helper,{id:'drone',level:1})&&
      !phase5GearActive(helper,{id:'drone',level:1})&&phase5RoleStats.healed===4;
    const before=phase5.gold;
    guard.health=0;guard.downedFor=0;phase5TryAttackChick(sentry,guard);
    return {helper:helper.id,guard:guard.id,reserve:reserve.id,uid:gun.uid,before,killed,realHeal};
   });
   assert(setup.killed&&setup.realHeal);
   await press('#phase5ShopButton');
   const card=(p,id)=>page.locator('[data-action="'+p+':'+id+'"]').locator('xpath=ancestor::div[contains(@class,"p5-chick-card")]');
   const helper=card('recall',setup.helper);
   const caught=card('recall',setup.guard);
   assert.match(await helper.innerText(),/本局 战斗治疗 4/);
   assert.doesNotMatch(await helper.innerText(),/击退 1/);
   assert.match(await caught.innerText(),/被狐狸叼走/);
   assert.match(await caught.innerText(),/本局 击退 1/);
   assert.doesNotMatch(await caught.innerText(),/战斗治疗/);
   assert(await caught.locator('button').isDisabled());
   assert.equal(await caught.locator('[data-action^="care:"]').count(),0);
   const layout=await caught.evaluate(el=>{
    const credit=el.querySelector('.p5-escort-credit'),row=el.getBoundingClientRect(),receipt=credit.getBoundingClientRect();
    return receipt.right<=row.right+1&&receipt.bottom<=row.bottom+1;
   });
   assert(layout,'receipt spills outside its own card');
   await press('[data-action="close"]');
   await page.evaluate(id=>{
    const c=chicks.find(c=>c.id===id),f=c.carriedBy;
    defeatFox(f);c.x=player.x+30;c.y=player.y;
   },setup.guard);
   await press('#phase5ShopButton');
   await press('[data-action="select:'+setup.reserve+'"]');
   await press('[data-action="recall:'+setup.guard+'"]');
   const reselected=await page.evaluate(({guard,uid})=>{
     const c=chicks.find(c=>c.id===guard);
     return {same:phase5SelectedChick()===c&&c.atCoop&&c.equipment.includes(uid),
       focussed:document.activeElement.dataset.action==='select:'+guard};
   },setup);
   assert.deepEqual(reselected,{same:true,focussed:true});
   assert.match(await card('select',setup.guard).innerText(),/本局 击退 1/);
   await page.evaluate(()=>{resetGame();state='playing';});
   assert.equal(await page.evaluate(()=>phase13EscortReceipt(chicks[0])),'');
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('Roster: actual kills and healing credited to their owners; captured chicks stay visible; recall selects for gear, keeps slots; credits reset.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
