'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const faults=[];p.on('pageerror',e=>faults.push(e.message));
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#phase6Seed').fill('ROUTE-PAY');
  await p.locator('#startButton').tap();
  await p.locator('[data-route="cover"]:visible').tap();
  await p.waitForFunction(()=>phase6Legend.textContent.includes('白装'));
  await p.waitForFunction(()=>phase6Legend.textContent.includes('最多回 12 HP'));
  assert.match(await p.locator('[data-route="short"]').getAttribute('aria-label'), /最多回 20 HP/);
  assert.match(await p.locator('[data-route="risk"]').getAttribute('aria-label'), /最多回 8 HP · 击倒★另 \+12 金/);
  await p.evaluate(()=>{
    const egg=phase5.eggs.find(e=>e.route==='risk');
    Object.assign(player,{x:egg.x-220,y:egg.y});
  });
  await p.setViewportSize({width:320,height:640});
  await p.waitForFunction(()=>phase7SelectedEgg()?.route==='cover'&&phase6Legend.textContent.includes('② 林隙')&&phase6Legend.textContent.includes('最多回 12 HP'));
  assert.doesNotMatch(await p.locator('#phase6Legend').textContent(),/险滩|击倒★/);
  const legend=await p.locator('#phase6Legend').boundingBox();
  assert.ok(legend.x>=0&&legend.x+legend.width<=320,'pinned reward legend must stay on small screen');
  if(process.env.ROUTE_PIN_SCREEN)await p.screenshot({path:process.env.ROUTE_PIN_SCREEN});
  await p.locator('[data-route="cover"]:visible').tap();
  await p.waitForFunction(()=>!phase7SelectedEgg()&&phase6Legend.textContent.includes('险滩')&&phase6Legend.textContent.includes('最多回 8 HP'));
  if(process.env.ROUTE_REWARD_SCREEN)await p.screenshot({path:process.env.ROUTE_REWARD_SCREEN});
  await p.setViewportSize({width:390,height:844});
  const t=await p.evaluate(()=>{
    const counts=()=>[phase5.gold,player.health,phase5Arsenal.items.length,phase5SafeCount()];
    const home=phase5Coop(), e=key=>phase5.eggs.find(x=>x.route===key);
    Object.assign(player,home,{health:45});
    const deliver=route=>{
      player.health=45;
      const egg=e(route),old=counts();
      phase5.eggs.splice(phase5.eggs.indexOf(egg),1);
      phase5.carried=egg;phase5TriggerAmbush();
      phase5Deliver();
      return counts().map((x,i)=>x-old[i]);
    };
    const near=deliver('short'), cover=deliver('cover'), coverAgain=deliver('cover'), bad=deliver('risk');
    const run=phase5.runs;
    const leader=phase6Run=>({x:player.x+50,y:player.y,radius:15,health:42,maxHealth:42,dead:false,
      stunnedFor:0,type:'normal',target:player,phase6Run,phase6Order:{first:true,role:'pincer',pack:0}});
    const risk=e('risk'), before=counts();
    phase5.carried=risk;phase5.eggs.splice(phase5.eggs.indexOf(risk),1);phase5TriggerAmbush();
    const pushed=leader(phase5.runs);
    const pushX=pushed.x;
    damageFox(pushed,7,{x:1,y:0},36,.20);
    const survivedPush=pushed.health===35&&pushed.x>pushX+20&&!pushed.dead;
    const paidForPush=!!risk.phase10Bounty;
    defeatFox(leader(run));
    const stale=!!risk.phase10Bounty;
    // A dropped egg keeps the same outing and its bounty qualification.
    phase5.dropped={...risk,x:player.x+200,y:player.y};
    phase5.carried=null;
    defeatFox(leader(phase5.runs));
    const marked=phase5.dropped.phase10Bounty;
    phase5.carried=phase5.dropped;phase5.dropped=null;
    phase6.tacticUntil=0;
    const receiptVisible=phase6RouteLegend(null).includes('破阵已记')&&phase6RouteLegend(null).includes('12 金');
    const beforeBank=counts();
    phase5Deliver();
    const afterBank=counts();
    phase5Deliver();
    return {near,cover,coverAgain,bad,stale,survivedPush,paidForPush,marked,receiptVisible,delta:afterBank[0]-beforeBank[0],noDouble:counts()[0]===afterBank[0],before,shortOffer:phase10RouteOffer(e('short')),coverOffer:phase10RouteOffer(e('cover'))};
  });
  assert.equal(t.shortOffer,'最多回 16 HP');
  assert.equal(t.coverOffer,'最多回 12 HP · 绕掩体可拖慢增援');
  assert.deepEqual(t.near,[14,20,0,1]);
  assert.deepEqual(t.cover,[24,12,1,1]);
  assert.deepEqual(t.coverAgain,[24,12,0,1]);
  assert.deepEqual(t.bad,[42,8,0,1]);
  assert.equal(t.stale,false);
  assert.equal(t.survivedPush,true);
  assert.equal(t.paidForPush,false);
  assert.equal(t.marked,true);
  assert.equal(t.receiptVisible,true);
  assert.equal(t.delta,54);
  assert.equal(t.noDouble,true);
  await p.evaluate(()=>{
    phase4iMessage('安全归巢 +1 · 鸡棚 6/10 · +42 金币 · 破阵 +12 金 · 追兵还在！ ｜小队 牵制 7 · 伤害 163');
    showUpgradeChoices();
  });
  assert.equal(await p.locator('.phase4h-message').evaluate(el=>getComputedStyle(el).visibility),'hidden','field receipt obscures the draft');
  await p.locator('.upgrade-choice').first().tap();
  assert.equal(await p.locator('.phase4h-message').evaluate(el=>getComputedStyle(el).visibility),'visible','receipt failed to resume');
  assert.deepEqual(faults,[]);
  console.log(t);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
