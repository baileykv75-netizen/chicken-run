// Slow end-to-end keyboard or CDP touch QA on the standalone build.
// TOUCH_MODE=1 enables touch; optional CPU_RATE=4 throttles Chromium.
// Observes the simulation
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
const worldline=process.env.WORLDLINE||'';
const technique=process.env.TECHNIQUE||'';
const itinerary=(process.env.ROUTES||'').split(',');
const payCare=process.env.CARE==='1';
const tactical=process.env.REACT==='1';
const hunt=process.env.HUNT==='1';
const addRescueGear=process.env.RESCUE_KIT==='1';
const target=Number(process.env.TRIPS||9);
const touch=process.env.TOUCH_MODE==='1',rate=Number(process.env.CPU_RATE||1);
const kit={hammer:'armor',sword:'rotary',spear:'frost'}[weapon];
const wait=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage(touch?
    {viewport:{width:390,height:844},offline:true,deviceScaleFactor:3,isMobile:true,hasTouch:true}:
    {viewport:{width:1000,height:710},offline:true});
  const cdp=touch||rate>1?await page.context().newCDPSession(page):null;
  if(rate>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate});
  const press=locator=>touch?locator.tap():locator.click();
  const faults=[],network=[];
  page.on('pageerror',e=>faults.push(e.message));
  page.on('request',r=>{if(r.url().startsWith('http'))network.push(r.url());});
  await page.goto(source);
  await page.locator('#phase6Seed').fill(seed);
  await press(page.locator('[data-weapon="'+weapon+'"]'));
  await press(page.locator('#startButton'));
  const action=a=>page.locator('[data-action="'+a+'"]:enabled').first();
  const click=async a=>{const b=action(a);if(await b.count()){await press(b);return true;}return false;};
  const shop=page.locator('#phase5ShopButton');
  await press(shop);
  assert(await click('starter:'+kit));
  assert(await click('deploy:0'));
  assert(await click('close'));
  const held=new Set();
  const vectors={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]};
  let finger=false,direction='';
  const contact=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',
    {type,touchPoints:type==='touchEnd'?[]:[{x,y,id:101}]});
  async function keys(desired=[]){
   if(touch){
    const next=desired.join('');
    if(next===direction)return;
    direction=next;
    if(!desired.length){if(finger){await contact('touchEnd');finger=false;}return;}
    if(!finger){await contact('touchStart',180,680);finger=true;}
    const [x,y]=desired.map(k=>vectors[k]).reduce(([a,b],[c,d])=>[a+c,b+d],[0,0]);
    await contact('touchMove',180+x*56,680+y*56);
    return;
   }
   for(const key of [...held])if(!desired.includes(key)){await page.keyboard.up(key);held.delete(key);}
   for(const key of desired)if(!held.has(key)){await page.keyboard.down(key);held.add(key);}
  }
  let announced=-1,reported=0,pauseDone=false,rested=-1,recalled=false,cared=-1,carePurchases=0,rescueKit=null;
 const reactions={sidestep:0,sidestepBrute:0,pursue:0,help:0,hunt:0};
 let visibleOpening=false;
  const end=Date.now()+360000;
  let summary={};
  while(Date.now()<end){
   summary=await page.evaluate(({target,rested,itinerary,payCare,tactical,hunt,canAddRescueKit})=>{
    const headTrace=window.liveHeadTrace||={seen:new WeakSet(),tells:new WeakSet(),opened:new WeakSet(),heads:0,warned:0,opens:0};
    for(const f of foxes){
      if(f.dead||f.type!=='brute'||!phase12RiskLeader(f)||!phase4jVisible(f,0))continue;
      if(!headTrace.seen.has(f)){headTrace.seen.add(f);headTrace.heads++;}
      if(f.phase8BruteTell&&!headTrace.tells.has(f)){headTrace.tells.add(f);headTrace.warned++;}
      if(f.phase12MissUntil>elapsed&&!headTrace.opened.has(f)){headTrace.opened.add(f);headTrace.opens++;}
    }
    const report={state,elapsed:Math.round(elapsed*100)/100,hp:Math.round(player.health),near:phase5NearCoop(),
      n:phase5.deliveries,safe:phase5SafeCount(),worldline:player.gunMode?'gun':player.phase10ColdPledge?'cold':'uncommitted',technique:player.phase11Technique||'',
      squad:{...phase5RoleStats},escorts:chicks.filter(c=>!c.atCoop&&(c.equipment?.length||c.lost)).map(c=>({id:c.id,hp:Math.ceil(c.health||0),
        range:Math.round(Math.hypot(player.x-c.x,player.y-c.y)),grabbed:!!c.carriedBy,lost:!!c.lost})),saves:phase5RunStats.rescued+phase5RunStats.revives,broken:phase5RunStats.brokenPacks,marks:foxes.filter(f=>f.phase12MissUntil>elapsed).length,hits:{...phase5RunStats.hits},pressure:phase4f.pressure,active:phase5.carried?.route||'',drops:phase5RunStats.eggDrops,
      routes:{...phase5RunStats.routes},headTrace:[headTrace.heads,headTrace.warned,headTrace.opens],gold:phase5.gold,canRecall:chicks.some(c=>c.equipment?.length&&!c.atCoop&&!c.lost&&!c.carriedBy&&phase5WithinRecallRange(c))};
    if(state!=='playing'||report.n>=target)return report;
   if(payCare&&report.near&&!phase5.carried&&!phase5.dropped){
    const patient=chicks.find(c=>c.health<c.maxHealth*.64&&phase10FieldCareCost(c)>0&&phase5.gold>=phase10FieldCareCost(c));
    if(patient)report.care=patient.id;
   }
    if(canAddRescueKit&&report.near&&report.n>=1&&!phase5.carried&&!phase5.dropped){
      const spare=chicks.find(c=>c.id!==0&&c.atCoop&&!c.lost);
      const item=phase5Arsenal.items.find(i=>i.id==='bramble-line'&&i.level===1&&i.ownerId===null);
      if(spare&&(item||phase5.gold>=29))report.rescueCandidate={chick:spare.id,uid:item?.uid||0};
    }
    const needRation=player.health<player.maxHealth*.46&&phase5.gold>=12&&!phase5.carried&&!phase5.dropped&&rested!==report.n;
    const preferred=itinerary[report.n]||(report.n===2?'cover':report.n===4?'risk':'short');
    const available=phase5.eggs.find(e=>e.route===preferred)||phase5.eggs[0];
    const mover=window.liveItinerary||={radius:player.radius,run:0};
    let rescue=null,best=345**2;
    if(tactical&&player.health>player.maxHealth*.44&&!phase5.dropped&&!needRation){
      for(const c of chicks){
        if(c.lost||c.atCoop||!c.equipment?.length||!c.carriedBy&&c.health>0)continue;
        const target=c.carriedBy||c,d=distanceSquared(target,player);
        if(d<best){rescue=target;best=d;}
      }
    }
    if(tactical&&mover.rescue!==rescue){
      mover.rescue=rescue;mover.rescueUntil=elapsed+4.25;
    }
    if(tactical&&rescue&&elapsed<mover.rescueUntil&&best<49**2){
      if(!rescue.carrying)return {...report,v:{x:0,y:0},needRation:false,route:'',react:'help'};
    }
    if(tactical){
      for(const f of foxes){
        const wide=f.phase8BruteTell;
        if(!f.dead&&wide&&phase12RiskLeader(f)&&distanceSquared(f,player)<(wide.profile?.reach||99)**2){
          const side=(player.x-wide.x)*-wide.dy+(player.y-wide.y)*wide.dx>=0?1:-1;
          for(const sign of [side,-side]){
            const x=-wide.dy*sign,y=wide.dx*sign;
            if(phase4jLineClear(player.x,player.y,player.x+x*62,player.y+y*62,player.radius))
              return {...report,v:{x,y},needRation:false,route:'',react:'sidestepBrute'};
          }
        }
        const tele=f.phase4gTelegraph,a=f.phase4gChargeStart||f;
        if(f.dead||f.phase4gMode!=='windup'&&f.phase4gMode!=='stalkTell'||!tele?.dir)continue;
        const q={x:a.x+tele.length*tele.dir.x,y:a.y+tele.length*tele.dir.y};
        if(distanceSquared(f,player)>255**2||
           pointSegmentDistance(player.x,player.y,a.x,a.y,q.x,q.y)>f.radius+21)continue;
        const d=tele.dir,k=(player.x-a.x)*-d.y+(player.y-a.y)*d.x>=0?1:-1;
        for(const sign of [k,-k]){
          const x=-d.y*sign,y=d.x*sign;
          if(phase4jLineClear(player.x,player.y,player.x+x*65,player.y+y*65,player.radius))
            return {...report,v:{x,y},needRation:false,route:'',react:'sidestep'};
        }
      }
    }
    let duel=null;
    if(hunt&&!rescue&&phase5.carried?.route==='risk'&&
       player.health>player.maxHealth*.56){
      if(mover.huntRun!==phase5.runs){
        const f=foxes.filter(f=>!f.dead&&f.type==='brute'&&phase12RiskLeader(f)&&
          distanceSquared(f,player)<185**2&&phase4jLineClear(player.x,player.y,f.x,f.y,5))
          .sort((a,b)=>distanceSquared(a,player)-distanceSquared(b,player))[0];
        if(f){mover.huntRun=phase5.runs;mover.huntFox=f;mover.huntEnd=elapsed+2.6;}
      }
      if(mover.huntRun===phase5.runs&&mover.huntEnd>elapsed&&!mover.huntFox.dead)duel=mover.huntFox;
      if(duel&&distanceSquared(duel,player)<52**2){
        return {...report,v:{x:0,y:0},needRation:false,route:'',react:'hunt'};
      }
    }
    const goal=phase5.dropped||(rescue&&elapsed<mover.rescueUntil?rescue:null)||duel||
      (phase5.carried||needRation?phase5Coop():available);
    if(!goal)return report;
    const tag=goal===rescue?'rescue':goal===duel?'duel':goal.id||'coop';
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
    return {...report,v:d,needRation,react:goal===rescue?'pursue':goal===duel?'hunt':'',route:!phase5.carried&&!phase5.dropped&&!needRation?available.route:''};
   },{target,rested,itinerary,payCare,tactical,hunt,canAddRescueKit:addRescueGear&&!rescueKit});
   if(summary.state==='result'||summary.n>=target||summary.safe>=10)break;
   if(summary.n!==reported){
     reported=summary.n;console.log(JSON.stringify({checkpoint:reported,...summary,v:undefined}));
   }
   if(summary.state==='upgrading'){
    await keys();
    const cards=page.locator('#upgradeChoices .upgrade-choice');
    const choices=await cards.evaluateAll(e=>e.map(x=>x.getAttribute('data-upgrade')));
    const priority=[...(summary.hp<55?['health']:[]),...(worldline==='gun'?['end-cold-weapons']:worldline==='cold'?['cold-mastery']:[]),...(technique?['tech-'+technique]:[]),'brucie','knife-shield','spear-sun','sword-ring','hammer-sky','damage','armor','rate'];
    const i=priority.map(v=>choices.indexOf(v)).find(i=>i>=0);
    await press(cards.nth(i??0));
    continue;
   }
   if(summary.state!=='playing')throw Error('Unexpected transient screen '+summary.state);
   if(summary.n===1&&!pauseDone){
    pauseDone=true;await keys();
    await (touch?press(page.locator('#pauseButton')):page.keyboard.press('Escape'));
    await wait(160);
    assert.equal(await page.evaluate(()=>state),'paused');
    await (touch?press(page.locator('#resumeButton')):page.keyboard.press('Escape'));
    continue;
   }
   if(summary.rescueCandidate){
    const {chick,uid}=summary.rescueCandidate;
    await keys();await press(shop);
    let item=uid;
    if(!item){
      for(const a of ['tab:buy','category:控制','preview:bramble-line'])assert(await click(a),a);
      await press(page.locator('.p5-detail [data-action="buy:bramble-line"]:enabled'));
      item=await page.evaluate(()=>phase5Arsenal.items.find(i=>i.id==='bramble-line'&&i.level===1&&i.ownerId===null)?.uid);
    }
    for(const a of ['tab:equip','select:'+chick,'equip:'+item,'deploy:'+chick,'close'])assert(await click(a),a);
    assert(await page.evaluate(({chick,item})=>chicks.some(c=>c.id===chick&&!c.atCoop&&c.equipment.includes(item)),{chick,item}));
    rescueKit={chick,item,trip:summary.n};
    console.log('Rescue kit dispatched',JSON.stringify(rescueKit));continue;
   }
   if(payCare&&summary.care!==undefined&&cared!==summary.n){
    cared=summary.n;await keys();await press(shop);
    if(await click('care:'+summary.care))carePurchases++;
    await click('close');continue;
   }
   if(summary.needRation&&summary.near){
    rested=summary.n;await keys();await press(shop);await click('ration');await click('close');continue;
   }
   if(summary.route&&summary.n!==announced){
    announced=summary.n;
    if(touch){await keys();await press(page.locator('[data-route="'+summary.route+'"]:visible').first());}
    else await page.keyboard.press({short:'1',cover:'2',risk:'3'}[summary.route]);
   }
   if(summary.react)reactions[summary.react]++;
   if(summary.marks)visibleOpening=true;
   const v=summary.v||{x:0,y:0};
   const want=[...(v.x<-.33?['a']:v.x>.33?['d']:[]),...(v.y<-.33?['w']:v.y>.33?['s']:[])];
   await keys(want);
   await wait(57);
  }
  await keys();
  if(summary.state==='playing'&&summary.n>=target&&summary.near&&summary.canRecall){
   await press(shop);const b=page.locator('[data-action^="recall:"]:enabled').first();
   if(await b.count()){await press(b);recalled=true;}
   await click('close');
   await wait(250);
  }
  const endState=await page.evaluate(()=>({state,safe:phase5SafeCount(),hp:Math.round(player.health)}));
  console.log('Live result',JSON.stringify({seed,weapon,touch,rate,worldline,summary,recalled,endState,carePurchases,rescueKit,tactical,hunt,reactions,visibleOpening}));
  if(addRescueGear)assert(rescueKit,'no rescue gear purchased or deployed');
  if(worldline)assert.equal(summary.worldline,worldline,'chosen draft branch was not reached');
  assert(summary.n>=target||endState.safe>=10,'did not complete expected trips');
  assert.deepEqual(faults,[]);
  assert.deepEqual(network,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
