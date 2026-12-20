// Exact offline behavior: only banked reinforcements stop, not living animals.
'use strict';
const a=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1180,height:740}});
  const errors=[],network=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#phase6Seed').fill('FARM-PRESSURE');
  await p.locator('#startButton').click();
  await p.waitForFunction(()=>elapsed>.1);
  const got=await p.evaluate(()=>{
    soundEnabled=false;
    const coop=phase5Coop(),egg=phase5.eggs.shift();
    Object.assign(player,{x:egg.x,y:egg.y});
    phase5.carried=egg;phase5TriggerAmbush();
    const order=phase5.encounter.plan.spawns[0];
    const point=phase4jFindObjective(coop.x+250,coop.y,28);
    if(!phase5SpawnThreat('normal',true,point,order))throw Error('missing pursuer');
    const pursuer=foxes.at(-1); pursuer.health-=9;
    const savedHp=pursuer.health,gold=phase5.gold,defeats=foxesDefeated,score=phase4f.pressure;
    const warningCount=phase5.waveLeft;
    Object.assign(player,{x:coop.x,y:coop.y});
    phase5Deliver();
    const survived=foxes.includes(pursuer)&&!pursuer.dead&&pursuer.health===savedHp;
    const closed=warningCount>0&&!phase5.encounter&&!waveRemaining&&!phase5.carried;
    const legitimate=phase5SafeCount()===2&&phase5.gold-gold===egg.bonus&&foxesDefeated===defeats;
    const keptPressure=phase4f.pressure===score;
    const start=distanceSquared(pursuer,player);
    for(let i=0;i<8;i++)updateFoxes(1/60);
    const stillChases=distanceSquared(pursuer,player)<start;
    const after=foxes.length;
    updateDirector(1);
    const quietCoop=foxes.length===after;
    Object.assign(player,{x:egg.x,y:egg.y});
    phase4f.killed=5;phase5AdjustPressure();
    const rises=phase4f.pressure>score&&pursuer.health===savedHp;
    const stronger=phase4f.pressure;
    player.health=player.maxHealth*.24;phase4f.damage=26;phase5AdjustPressure();
    const eases=phase4f.pressure<stronger&&pursuer.health===savedHp;
    const quiet=phase4f.pressure;
    // The old injury is real, but waiting safely does not cool the director again.
    Object.assign(player,{x:coop.x,y:coop.y});
    Object.assign(pursuer,{x:coop.x+488,y:coop.y});
    phase5AdjustPressure();phase5AdjustPressure();phase5AdjustPressure();
    const quietWound=phase4f.pressure===quiet;
    phase4f.damage=.02*player.maxHealth;phase5AdjustPressure();
    const newHitCool=phase4f.pressure===Math.max(22,quiet-12);
    const cooled=phase4f.pressure;phase5AdjustPressure();
    const newHitOnce=phase4f.pressure===cooled;
    player.health=player.maxHealth;
    const escort=chicks[0];
    escort.atCoop=false;escort.equipment=[1,2,3,4];escort.health=0;
    const disabled=phase5Difficulty();
    escort.health=1;
    const healthyEquipment=phase5Difficulty()>disabled;
    escort.atCoop=true;escort.equipment=[];
    const downedGearNotCounted=phase5Difficulty()===disabled;
    const other=phase5.eggs.find(e=>e.route==='risk');
    Object.assign(player,{x:other.x,y:other.y});phase5.carried=other;
    phase5TriggerAmbush();
    const oldOrderEnds=pursuer.phase6Run!==phase5.runs&&foxes.includes(pursuer);
    return {survived,closed,legitimate,keptPressure,stillChases,quietCoop,rises,eases,quietWound,newHitCool,newHitOnce,healthyEquipment,downedGearNotCounted,oldOrderEnds,
      samples:[score,stronger,quiet]};
  });
  const {samples,...checks}=got;
  for(const [k,v] of Object.entries(checks))a.equal(v,true,k);
  a.deepEqual(errors,[]);a.deepEqual(network,[]);
  console.log('Delivery leaves live pursuers, pressure persists and adapts',got);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
