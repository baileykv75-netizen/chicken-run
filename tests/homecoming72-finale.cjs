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
  if(!valid.length){
    const angles=approaches.slice(0,4).map(aim=>[aim,...[1,-1].flatMap(turn=>[.9,1.2,1.5].map(angle=>{
      const point=(a,d)=>({x:home.x+Math.cos(a)*d,y:home.y+Math.sin(a)*d});
      const flank=point(aim+angle*turn,180),entry=point(aim+angle*turn,325),post=point(aim-.34*turn,300);
      return [phase4jReachable(flank.x,flank.y,30),phase4jReachable(entry.x,entry.y,30),homecoming72LaneClear(entry,flank,23),homecoming72LaneClear(flank,home,22),phase4jReachable(post.x,post.y,39)];
    }))]);
    throw Error('no feasible posts '+JSON.stringify({home,angles}));
  }
  const place=valid[0];
  Object.assign(player,place);
  phase5.carried=phase5.eggs.shift();phase5TriggerAmbush();
  homecoming72StepFinale();
  const premature=!!homecoming72Finale;
  for(let i=0;i<8;i++){
    const chicken=phase4hCreateChick();chicken.atCoop=true;Object.assign(chicken,{x:home.x,y:home.y});chicks.push(chicken);
  }
  if(phase5SafeCount()!==9)throw Error('unexpected starting roster');
  homecoming72StepFinale();
  const active=homecoming72FinaleActive(),post=homecoming72Finale?.post;
  if(!post)throw Error('no timed post '+JSON.stringify({active,phase5SafeCount:phase5SafeCount(),before:homecoming72Chapter(1),valid:valid.length,elapsed,act:homecoming72Finale}));
  homecoming72StepFinale();
  const noSneakSpawn=!phase4g.boss;
  elapsed=homecoming72Finale.readyAt+.01;homecoming72StepFinale();
  const king=phase4g.boss;
  if(!king)throw Error('boss did not spawn');
  const legit=king.x===post.x&&king.y===post.y&&!king.dead;
  const route=homecoming72Finale.flank;
  Object.assign(player,{x:route.x,y:route.y});
  let n=0;
  while(!phase5NearCoop()&&n++<90){
    const aim=normalized(home.x-player.x,home.y-player.y);
    phase4jMoveEntity(player,player.x+aim.x*3,player.y+aim.y*3,player.radius||18);
  }
  phase5Deliver();
  const result={valid:valid.length,before,mid,late,premature,active,noSneakSpawn,legit,flankWalk:n,won:state==='result'&&phase5SafeCount()===10,kingAlive:!king.dead&&king.health>0};
  resetGame();result.cleanReset=!homecoming72Finale&&phase5SafeCount()===1;return result;
 });
 a.ok(out.valid>=4);a.equal(out.premature,false);
 for(const k of ['active','noSneakSpawn','legit','won','kingAlive','cleanReset'])a.equal(out[k],true,k);
 a.equal(new Set([out.before,out.mid,out.late]).size,3);
 a.ok(out.flankWalk>0&&out.flankWalk<90);
 a.deepEqual(errors,[]);
 console.log('Finale fixture: announced post, traversable flank, tenth chick wins with king alive.',out);
} finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
