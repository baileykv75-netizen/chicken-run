// Geometry fixture invokes the same inventory, payout, fox AI and equipment
// entry points as live play. Native play with unmodified simulation is separate.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#startButton').click();
  const payout=await p.evaluate(()=>{
    const key=PHASE20_FLAG;phase5.gold=125;
    const locked=!phase5BuyGear(key)&&phase5.gold===125;
    const base=phase5Arsenal.items.length;
    phase10RoutePayout({route:'risk'});
    phase10RoutePayout({route:'short',phase10Bounty:true});
    const notJustArriving=phase5Arsenal.items.length===base&&!phase5.fordSignalUnlocked&&phase5RunStats.fordBountyGold===0;
    const first=phase10RoutePayout({route:'risk',phase10Bounty:true}),second=phase10RoutePayout({route:'risk',phase10Bounty:true});
    const copies=phase5Arsenal.items.filter(i=>i.id===key);
    const earned=phase5.fordSignalUnlocked&&phase5RunStats.fordBountyGold===24&&copies.length===1&&copies[0].level===1&&copies[0].ownerId===null;
    const prior=phase5.gold,paid=phase5BuyGear(key);
    return {locked,notJustArriving,first,second,earned,paid,spent:prior-phase5.gold};
  });
  assert.ok(payout.locked&&payout.notJustArriving&&payout.earned&&payout.paid);
  assert.match(payout.first,/背包获得岔路风旗/);assert.doesNotMatch(payout.second,/背包获得/);assert.equal(payout.spent,38);
  const field=await p.evaluate(()=>{
    const chick=chicks[0],item=phase5Arsenal.items.find(i=>i.id===PHASE20_FLAG);
    const equipped=phase5EquipItem(chick,item.uid);
    const out=phase5DispatchChick(chick);
    phase4j.solids=[];phase5.carried={route:'short'};phase5.runs=4;
    chick.x=1300;chick.y=1300;player.x=1390;player.y=1300;player.phase8Vx=140;
    const make=(x,y,extra={})=>({x,y,radius:14,type:'normal',health:100,stunnedFor:0,target:chick,...extra});
    const lead=make(1222,1300),elite=make(1220,1290,{phase4gKind:'charger'}),miss=make(1224,1359);
    const posted=make(1286,1285),carry=make(1220,1289,{carrying:{}});
    foxes=[lead,elite,miss,posted,carry];elapsed=12;
    const placed=phase5GearActive(chick,item);
    const a=phase20Flag;
    if(!a)throw Error('Expected a real retreat license');
    phase20TickFlags();
    elapsed+=.21;lead.x-=2;phase20TickFlags();
    const early=phase20FlagStats.redirected;
    elapsed+=.07;lead.x=1266;miss.x=1267;carry.x=1267;elite.x=1267;phase20TickFlags();
    const side=phase4jSteer(lead,chick.x,chick.y);
    const near={placed,early,health:lead.health,stun:lead.stunnedFor,changed:!!lead.phase20WrongFlag,
      other:!!(elite.phase20WrongFlag||miss.phase20WrongFlag||carry.phase20WrongFlag||posted.phase20WrongFlag),
      finished:!phase20Flag,controls:phase5RoleStats.controls,side,opened:phase20FlagStats.opened};
    elapsed+=1;const resumes=phase4jSteer(lead,chick.x,chick.y).x>.9&&!lead.phase20WrongFlag;
    item.level=3;elapsed+=8;lead.x=1214;lead.y=1295;miss.x=1219;miss.y=1326;posted.x=1300;
    const placed3=phase5GearActive(chick,item);
    phase20TickFlags();elapsed+=.31;
    lead.x=1269;miss.x=1267;
    phase20TickFlags();
    const third={placed:placed3,second:!!miss.phase20WrongFlag,opened:phase20FlagStats.opened,
      leadOpening:lead.phase5OpeningUntil>elapsed,missOpening:miss.phase5OpeningUntil>elapsed,total:phase20FlagStats.redirected};
    resetGame();const reset=!phase5.fordSignalUnlocked&&phase5RunStats.fordBountyGold===0&&phase20FlagStats.redirected===0&&!phase20Flag;
    return {equipped,out,near,resumes,third,reset};
  });
  assert.ok(field.equipped&&field.out&&field.near.placed);
  assert.deepEqual([field.near.early,field.near.health,field.near.stun,field.near.opened,field.near.controls],[0,100,0,0,1]);
  assert.ok(field.near.changed&&!field.near.other&&field.near.finished&&Math.abs(field.near.side.y)>.8&&field.resumes);
  assert.deepEqual(field.third,{placed:true,second:true,opened:2,leadOpening:true,missOpening:true,total:3});
  assert.ok(field.reset);assert.deepEqual(errors,[]);
  console.log('Ford flags: valid head-return reward, normal-only physical crossing, sideways AI, ranks and same-run stock',payout,field);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
