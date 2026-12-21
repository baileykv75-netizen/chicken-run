'use strict';
const a=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try {
 const p=await b.newPage({offline:true,viewport:{width:1200,height:780}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(resolve(process.argv[2])).href);
 await p.locator('#phase6Seed').fill('FARM-MEADOW');await p.locator('#startButton').click();
 const out=await p.evaluate(()=>{
  const home=phase5Coop();
  const approaches=[0,.3,.8,1.3,1.57,2.1,3.1,-.7,-1.57];
  const sample=approaches.map(t=>({x:home.x+580*Math.cos(t),y:home.y+580*Math.sin(t)}));
  const valid=sample.filter(point=>homecoming72FinalePlan(home,point,phase4jReachable,homecoming72LaneClear));
  const before=homecoming72Chapter(1),mid=homecoming72Chapter(4),late=homecoming72Chapter(7);
  if(!valid.length)throw Error('no feasible posts across tested angles');
  const place=valid[0];
  const equipEscort=()=>{
    const chick=phase4hCreateChick();chick.atCoop=true;chick.health=chick.maxHealth=100;
    Object.assign(chick,home);chicks.push(chick);
    const armor=phase5AddItem('armor');if(!phase5EquipItem(chick,armor.uid))throw Error('could not equip escort');
    chick.atCoop=false;return chick;
  };
  const loadEgg=()=>{
    Object.assign(player,place);phase5.carried=phase5.eggs.shift();phase5TriggerAmbush();
  };
  for(let i=0;i<6;i++){
    const chicken=phase4hCreateChick();chicken.atCoop=true;Object.assign(chicken,home);chicks.push(chicken);
  }
  const escorts=[equipEscort(),equipEscort()];
  if(phase5SafeCount()!==7)throw Error('unexpected starting roster');
  loadEgg();homecoming72StepFinale();
  const premature=homecoming72FinaleActive()||!!phase4g.boss;
  Object.assign(player,home);phase5Deliver();updateHud(true);
  const oldSeparate=phase5SafeCount()===8&&escorts.every(c=>!c.atCoop)&&!homecoming72Finale;
  const recallHint=phase5Status.textContent.includes('选留守');
  if(!phase5RecallChick(escorts[0]))throw Error('left-behind escort could not be recalled explicitly');
  if(phase5SafeCount()!==9)throw Error('unexpected post-recall roster');
  loadEgg();homecoming72StepFinale();
  const act=homecoming72Finale,active=homecoming72FinaleActive(),post=act?.post;
  if(!post)throw Error('no timed post');
  const egg=phase5.carried;
  phase5.carried=phase5.eggs[0];
  const unrelatedInactive=!homecoming72FinaleActive();
  phase5.dropped={...egg};phase5.carried=null;homecoming72StepFinale();
  const dropKeeps=homecoming72FinaleActive()&&homecoming72Finale===act;
  phase5.carried=phase5.dropped;phase5.dropped=null;
  homecoming72StepFinale();
  const noSneakSpawn=!phase4g.boss;
  const drive=(to,close)=>{
    let frames=0;while(state==='playing'&&distanceSquared(player,to)>close**2&&frames++<360){
      let dx=to.x-player.x,dy=to.y-player.y;const d=Math.hypot(dx,dy);
      keys.clear();
      if(Math.abs(dx)>.32*d)keys.add(dx>0?'d':'a');
      if(Math.abs(dy)>.32*d)keys.add(dy>0?'s':'w');
      update(1/60);
    }
    keys.clear();return frames;
  };
  const route=act.flank;
  const approach=drive(act.entry,12);
  const king=phase4g.boss;
  if(!king)throw Error('boss did not spawn on approach');
  const legit=act.boss===king&&!king.dead;
  const flankWalk=drive(route,14)+drive(home,70);
  const result={valid:valid.length,before,mid,late,premature,oldSeparate,recallHint,active,unrelatedInactive,dropKeeps,
    noSneakSpawn,legit,approach,flankWalk,won:state==='result'&&phase5SafeCount()===10,
    kingAlive:!king.dead&&king.health>0,escortStillFollows:!escorts[1].atCoop,closed:!homecoming72Finale};
  resetGame();result.cleanReset=!homecoming72Finale&&!homecoming72SiegeBanked&&phase5SafeCount()===1;
  state="playing"; // Start the second controlled run after reset.
  for(let i=0;i<6;i++){
    const chicken=phase4hCreateChick();chicken.atCoop=true;Object.assign(chicken,home);chicks.push(chicken);
  }
  const [left,right]=[equipEscort(),equipEscort()];
  loadEgg();
  // Same seven stored; only companions actually able to follow count.
  Object.assign(left,{x:player.x,y:player.y});Object.assign(right,{x:player.x+300,y:player.y});
  homecoming72StepFinale();
  result.farNotCounted=!homecoming72Finale;
  Object.assign(right,{x:player.x,y:player.y});right.carriedBy={};
  homecoming72StepFinale();
  result.captiveNotCounted=!homecoming72Finale;
  right.carriedBy=null;right.health=0;
  homecoming72StepFinale();
  result.downedNotCounted=!homecoming72Finale;
  right.health=60;
  homecoming72StepFinale();
  const squadAct=homecoming72Finale;
  result.squadReady=phase5SafeCount()===7&&!!squadAct?.flank;
  if(!squadAct)throw Error('No siege for a final egg with both escorts deployed');
  right.health=0;elapsed=squadAct.readyAt+.01;
  Object.assign(player,squadAct.entry);
  homecoming72StepFinale();
  result.siegePersists=homecoming72Finale===squadAct&&squadAct.spawned;
  right.health=60;
  Object.assign(player,home);phase5Deliver();
  result.noAutoRecall=state==='playing'&&phase5SafeCount()===8;
  // Players may delay manual recall. Do not show another finale for a
  // subsequent egg after they already brought one through the siege.
  loadEgg();const near={x:player.x,y:player.y};Object.assign(left,near);Object.assign(right,near);
  homecoming72StepFinale();
  result.bankedOnce=homecoming72SiegeBanked&&!homecoming72Finale;
  phase5.carried=null;
  Object.assign(player,home);
  Object.assign(left,home);Object.assign(right,home);
  if(!phase5RecallChick(left)||!phase5RecallChick(right))throw Error('Squad could not be recalled');
  phase5Deliver();
  result.squadWon=state==='result'&&phase5SafeCount()===10&&!squadAct.boss.dead;
  return result;
 });
 a.ok(out.valid>=4);a.equal(out.premature,false);
 for(const k of ['oldSeparate','recallHint','active','unrelatedInactive','dropKeeps','noSneakSpawn','legit','won','kingAlive','escortStillFollows','closed','cleanReset','farNotCounted','captiveNotCounted','downedNotCounted','squadReady','siegePersists','noAutoRecall','bankedOnce','squadWon'])a.equal(out[k],true,k);
 a.equal(new Set([out.before,out.mid,out.late]).size,3);
 a.ok(out.approach<360&&out.flankWalk>0&&out.flankWalk<540);
 a.deepEqual(errors,[]);
 console.log('Finale fixture: announced post, traversable flank, tenth chick wins with king alive.',out);
} finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
