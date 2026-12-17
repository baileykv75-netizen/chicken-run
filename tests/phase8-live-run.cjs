// Slow end-to-end keyboard QA on the standalone build. Observes the simulation
// to steer real input. It never writes player data or the clock, grants XP/gold,
// adjusts foes, or advances the loop itself. Run manually with a few minutes free.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const source=pathToFileURL(resolve(process.argv[2]||'index.html')).href;
const seed=process.env.SEED||'FARM-MEADOW';
const weapon=process.env.WEAPON||'spear';
const target=Number(process.env.TRIPS||9);
const kit={hammer:'armor',sword:'rotary',spear:'frost'}[weapon];
const wait=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1000,height:710},offline:true});
  const faults=[],network=[];
  page.on('pageerror',e=>faults.push(e.message));
  page.on('request',r=>{if(r.url().startsWith('http'))network.push(r.url());});
  await page.goto(source);
  await page.locator('#phase6Seed').fill(seed);
  await page.locator('[data-weapon="'+weapon+'"]').click();
  await page.locator('#startButton').click();
  const action=a=>page.locator('[data-action="'+a+'"]:enabled').first();
  const click=async a=>{const b=action(a);if(await b.count()){await b.click();return true;}return false;};
  const shop=page.locator('#phase5ShopButton');
  await shop.click();
  assert(await click('starter:'+kit));
  assert(await click('deploy:0'));
  assert(await click('close'));
  const held=new Set();
  async function keys(desired=[]){
   for(const key of [...held])if(!desired.includes(key)){await page.keyboard.up(key);held.delete(key);}
   for(const key of desired)if(!held.has(key)){await page.keyboard.down(key);held.add(key);}
  }
  let announced=-1,reported=0,pauseDone=false,rested=-1,recalled=false;
  const end=Date.now()+360000;
  let summary={};
  while(Date.now()<end){
   summary=await page.evaluate(({target,rested})=>{
    const report={state,elapsed:Math.round(elapsed*100)/100,hp:Math.round(player.health),near:phase5NearCoop(),
      n:phase5.deliveries,safe:phase5SafeCount(),active:phase5.carried?.route||'',drops:phase5RunStats.eggDrops,
      routes:{...phase5RunStats.routes},gold:phase5.gold,canRecall:chicks.some(c=>c.equipment?.length&&!c.atCoop&&!c.lost&&!c.carriedBy&&phase5WithinRecallRange(c))};
    if(state!=='playing'||report.n>=target)return report;
    const needRation=player.health<player.maxHealth*.46&&phase5.gold>=12&&!phase5.carried&&!phase5.dropped&&rested!==report.n;
    const preferred=report.n===2?'cover':report.n===4?'risk':'short';
    const available=phase5.eggs.find(e=>e.route===preferred)||phase5.eggs[0];
    const goal=phase5.dropped||(phase5.carried||needRation?phase5Coop():available);
    if(!goal)return report;
    const mover=window.liveItinerary||={radius:player.radius,run:0};
    const tag=goal.id||'coop';
    const moved=Math.hypot((mover.x??player.x)-player.x,(mover.y??player.y)-player.y);
    Object.assign(mover,{x:player.x,y:player.y});
    if(mover.tag!==tag){mover.tag=tag;mover.witness=null;mover.phase4jPath=null;mover.phase4jWaypoint=null;mover.stuck=0;}
    else mover.stuck=moved<1?(mover.stuck||0)+1:0;
    if(mover.stuck>14&&!mover.witness){
      mover.witness=phase8PlanTravel(mover,goal.x,goal.y,player.radius);
      mover.stuck=0;mover.phase4jTurn=(mover.phase4jTurn||1)*-1;
    }
    while(mover.witness?.length&&Math.hypot(mover.witness[0].x-player.x,mover.witness[0].y-player.y)<40)mover.witness.shift();
    const aim=mover.witness?.[0]||goal;
    const d=phase4jSteer(mover,aim.x,aim.y);
    return {...report,v:d,needRation,route:!phase5.carried&&!phase5.dropped&&!needRation?available.route:''};
   },{target,rested});
   if(summary.state==='result'||summary.n>=target||summary.safe>=10)break;
   if(summary.n!==reported){
     reported=summary.n;console.log(JSON.stringify({checkpoint:reported,...summary,v:undefined}));
   }
   if(summary.state==='upgrading'){
    await keys();
    const cards=page.locator('#upgradeChoices .upgrade-choice');
    const choices=await cards.evaluateAll(e=>e.map(x=>x.getAttribute('data-upgrade')));
    const priority=[...(summary.hp<55?['health']:[]),'brucie','knife-shield','spear-sun','sword-ring','hammer-sky','damage','armor','rate'];
    const i=priority.map(v=>choices.indexOf(v)).find(i=>i>=0);
    await cards.nth(i??0).click();
    continue;
   }
   if(summary.state!=='playing')throw Error('Unexpected transient screen '+summary.state);
   if(summary.n===1&&!pauseDone){
    pauseDone=true;await keys();await page.keyboard.press('Escape');await wait(160);
    assert.equal(await page.evaluate(()=>state),'paused');
    await page.keyboard.press('Escape');continue;
   }
   if(summary.needRation&&summary.near){
    rested=summary.n;await keys();await shop.click();await click('ration');await click('close');continue;
   }
   if(summary.route&&summary.n!==announced){
    announced=summary.n;await page.keyboard.press({short:'1',cover:'2',risk:'3'}[summary.route]); 
   }
   const v=summary.v||{x:0,y:0};
   const want=[...(v.x<-.33?['a']:v.x>.33?['d']:[]),...(v.y<-.33?['w']:v.y>.33?['s']:[])];
   await keys(want);
   await wait(57);
  }
  await keys();
  if(summary.state==='playing'&&summary.n>=target&&summary.near&&summary.canRecall){
   await shop.click();const b=page.locator('[data-action^="recall:"]:enabled').first();
   if(await b.count()){await b.click();recalled=true;}
   await click('close');
   await wait(250);
  }
  const endState=await page.evaluate(()=>({state,safe:phase5SafeCount(),hp:Math.round(player.health)}));
  console.log('Live result',JSON.stringify({seed,weapon,summary,recalled,endState}));
  assert(summary.n>=target||endState.safe>=10,'did not complete expected trips');
  assert.deepEqual(faults,[]);
  assert.deepEqual(network,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
