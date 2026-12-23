'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[480,280],[568,320],[390,844],[1366,768]]){
   const touch=width<900,p=await b.newPage({offline:true,hasTouch:touch,isMobile:touch,viewport:{width,height},reducedMotion:'reduce'});
   const errs=[],req=[];p.on('pageerror',e=>errs.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url()))req.push(r.url());});
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f)});
   await p.goto(pathToFileURL(resolve(process.argv[2])).href);
   const press=sel=>p.locator(sel).first()[touch?'tap':'click']({timeout:6000});
   await press('#startButton');
   const f=await p.evaluate(()=>{
      update(1/60);const c=chicks[0],home=phase5Coop();
      Object.assign(player,home);phase5EquipItem(c,phase5AddItem('frost').uid);phase5DispatchChick(c);
      phase5.gold=130;phase6.starter=true;phase5.deliveries=3;for(let i=0;i<3;i++){const o=phase4hCreateChick();Object.assign(o,home,{atCoop:true,health:100,maxHealth:100});chicks.push(o);}
      const tip=()=>phase72SquadBenchTip([c]);
      const noContribution=tip();
      phase13Credit(c,'controls',6);
      const armor=tip();
      phase5.deliveries=2;const homes=chicks.filter(x=>x.atCoop);homes.forEach(x=>x.atCoop=false);const early=tip();homes.forEach(x=>x.atCoop=true);phase5.deliveries=3;
      phase5.gold=25;const short=tip();const spareItem=phase5AddItem('armor');const spare=tip();phase5Arsenal.items=phase5Arsenal.items.filter(i=>i!==spareItem);phase5.gold=130;
      c.health=30;const injury=tip();c.health=80;
      c.carriedBy={};const captive=tip();c.carriedBy=null;
      c.x=player.x+500;const distant=tip();c.x=player.x+30;
      phase5.deliveries=7;const late=tip();phase5.deliveries=3;
      const id=c.id,uid=c.equipment[0];updateHud(true);
      return {id,uid,armor,early,short,spare,injury,captive,distant,late,noContribution};
   });
   assert.equal(f.noContribution,'');assert.equal(f.early,'');assert.equal(f.short,'');assert.equal(f.captive,'');assert.equal(f.distant,'');
   assert.match(f.spare,/从背包装铁壁装甲（已有）/);assert.match(f.armor,/留守→购买并装上铁壁装甲（26金，生命上限\+30）→出战/);assert.match(f.injury,/伤得很重.*治伤/);assert.match(f.late,/协防少一只火力鸡/);
   await press('#phase5ShopButton');
   const cut=()=>p.evaluate(()=>{
     const el=document.querySelector('.p5-squad-hint'),body=document.querySelector('.p5-body'),r=el.getBoundingClientRect(),b=body.getBoundingClientRect();
     return {text:el.textContent,visible:r.top>=b.top&&r.bottom<=b.bottom&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),overflow:body.scrollWidth>body.clientWidth+1};
   });
   const before=await cut();assert(before.visible&&!before.overflow);assert.match(before.text,/铁壁装甲/);
   assert.equal(await p.evaluate(()=>phase5.gold),130);
   await press('[data-action="recall:'+f.id+'"]');await press('[data-action="tab:buy"]');await press('[data-action="category:守护"]');await press('[data-action="buy:armor"]:enabled');
   await press('[data-action="tab:equip"]');
   const armorId=await p.evaluate(()=>phase5Arsenal.items.find(i=>i.id==='armor').uid);
   await press('[data-action="equip:'+armorId+'"]:enabled');await press('[data-action="deploy:'+f.id+'"]:enabled');
   await p.locator('.p5-squad-hint').scrollIntoViewIfNeeded();const level=await cut();assert.match(level.text,/升级小鸡（35金，生命上限\+60）/);assert(level.visible&&!level.overflow);
   let facts=await p.evaluate(id=>{let c=phase5ChickById(id);return {gold:phase5.gold,hp:c.health,max:c.maxHealth,gear:phase5ChickItems(c).map(i=>i.id),out:!c.atCoop};},f.id);
   assert.deepEqual(facts,{gold:104,hp:104,max:130,gear:['frost','armor'],out:true});
   await press('[data-action="recall:'+f.id+'"]');await press('[data-action="level"]:enabled');await press('[data-action="deploy:'+f.id+'"]:enabled');
   await p.locator('.p5-squad-hint').scrollIntoViewIfNeeded();const upgrade=await cut();assert.match(upgrade.text,/强化冰霜法器（25金）/);assert(upgrade.visible&&!upgrade.overflow);
   await press('[data-action="recall:'+f.id+'"]');await press('[data-action="upgrade:'+f.uid+'"]:enabled');await press('[data-action="deploy:'+f.id+'"]:enabled');
   facts=await p.evaluate(id=>{let c=phase5ChickById(id);return {gold:phase5.gold,hp:c.health,max:c.maxHealth,level:c.trainingLevel,gear:phase5ChickItems(c).map(i=>[i.id,i.level]),out:!c.atCoop,tip:phase72SquadBenchTip([c])};},f.id);
   assert.deepEqual(facts,{gold:44,hp:152,max:190,level:2,gear:[['frost',2],['armor',1]],out:true,tip:'整备建议 · '+await p.evaluate(id=>phase72ChickName(phase5ChickById(id)),f.id)+'：留守→强化铁壁装甲（25金）→出战。'});
   await press('[data-action="close"]');assert.deepEqual(errs,[]);assert.deepEqual(req,[]);
   console.log(JSON.stringify({width,height,before,level,upgrade,facts}));await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
