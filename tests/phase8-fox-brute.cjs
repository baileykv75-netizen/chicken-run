// Brute's visible wedge and its actual outcome share one reach and direction.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const native=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:native(fn);
  });
  const url=process.env.GAME_URL||pathToFileURL(resolve('index.html')).href;
  await page.goto(url);
  const results=await page.evaluate(()=>{
   function prepare(){
    resetGame();state='playing';elapsed=8;phase4j.solids=[];phase4j.mud=[];
    player.x=850;player.y=800;player.health=100;player.armor=0;player.invulnerableFor=0;
    const f={x:800,y:800,radius:18,health:100,maxHealth:100,speed:135,type:'brute',
      hitFlash:0,stunnedFor:0,dead:false,phase6Route:'risk',phase5DamageScale:1};
    foxes=[f];return f;
   }
   const advance=s=>{for(let i=0;i<Math.round(s*120);i++){elapsed+=1/120;updateFoxes(1/120);}};
   let f=prepare();advance(.205);
   const warned=player.health===100&&f.phase8BruteTell?.left>0&&f.phase8BruteTell?.dx>.99;
   advance(.245);
   const heavy=player.health===82&&phase5RunStats.hits['重撞']===1&&f.phase8BruteReady>elapsed;
   f=prepare();advance(.205);player.x=800;player.y=858;advance(.245);
   const dodged=player.health===100&&!f.phase8BruteTell&&f.phase8BruteReady>elapsed;
   f=prepare();
   function markCurrent(enemy,offset=0){
    phase5.carried=phase5.eggs.find(e=>e.route==='risk');
    enemy.phase5Ambush=true;enemy.phase6Run=phase5.runs+offset;
    enemy.phase6Order={first:true,role:'pincer',pack:0};
   }
   markCurrent(f);player.x=890;advance(.16);
   const headWarnsAtStandOff=player.health===100&&f.phase8BruteTell?.profile===PHASE12_BRUTE_HEAD&&f.phase8BruteTell?.left>.35;
   player.x=800;player.y=888;advance(.43);
   const leaderOpening=f.phase12MissUntil>elapsed&&f.stunnedFor>.4&&phase5Exposed(f)&&player.health===100;
   const target={...f,dead:false,health:100,phase5OpeningUntil:f.phase5OpeningUntil};
   player.phase10ColdPledge=true;player.phase11Technique='tech-riposte';
   const follow={x:800,y:745,radius:16,health:200,maxHealth:200,type:'normal',stunnedFor:0,dead:false};
   foxes=[target,follow];
   damageFox(target,40,{x:0,y:-1},0);
   const actualPunish=follow.health<200&&player.phase11Uses===1;
   f=prepare();markCurrent(f,-1);advance(.205);player.x=800;player.y=858;advance(.245);
   const oldLeader=!f.phase12MissUntil&&f.stunnedFor===0;
   f=prepare();markCurrent(f);advance(.205);player.invulnerableFor=1;advance(.39);
   const shieldNotDodge=player.health===100&&!f.phase12MissUntil;
   f=prepare();markCurrent(f);player.x=890;advance(.60);
   const headHitAtStandOff=player.health===82&&phase5RunStats.hits['重撞']===1&&!f.phase12MissUntil;
   f=prepare();markCurrent(f);player.x=890;advance(.16);
   player.x=935;advance(.45);
   const canLeave=player.health===100&&f.phase12MissUntil>elapsed;
   f=prepare();advance(.205);
   const x=f.x;f.stunnedFor=.25;advance(.025);
   const halted=f.x===x&&!f.phase8BruteTell;
   advance(.245);
   const interrupted=halted&&player.health===100&&!f.phase8BruteTell&&f.phase8BruteReady>elapsed;
   f=prepare();advance(.205);phase4j.solids=[{kind:'rock',x:828,y:800,r:8}];advance(.245);
   const wall=player.health===100&&!f.phase8BruteTell;
   f=prepare();player.x=820;f.type='normal';advance(.0167);
   const light=player.health===88&&phase5RunStats.hits['近身']===1;
   f=prepare();
   const unit=chicks[0];unit.atCoop=false;unit.equipment=[15,16];
   f.carrying=unit;unit.carriedBy=f;phase4jFinishCapture(f);
   const debrief=phase5Debrief(false);
   const lostGear=unit.lost&&phase5DebriefEntry.gearLost===2&&debrief.includes('损失装备 2 件')&&debrief.includes('失散 1 只')&&phase4i.notice.includes(phase72ChickName(unit)+'）失散了');
   const encounter=(heavy)=>{
    f=prepare();
    player.x=1600;player.y=1600;
    Object.assign(f,{x:1588,y:1600,phase5DamageScale:1.55,type:heavy?'brute':'normal'});
    if(heavy)f.phase8BruteTell={x:f.x,y:f.y,dx:1,dy:0,left:.003};
    attackTimer=20;spawnTimer=20;phase5.deliveries=4;
    phase5.carried={...phase5.eggs[0],route:'risk'};phase5.eggs.shift();
    update(.012);
    return {hurt:player.health<=84,dropped:!!phase5.dropped,kept:!!phase5.carried};
   };
   const bump=encounter(false),windup=encounter(true);
   const honestDrop=bump.hurt&&bump.kept&&!bump.dropped&&windup.hurt&&windup.dropped&&!windup.kept;
   return {warned,heavy,dodged,headWarnsAtStandOff,leaderOpening,actualPunish,oldLeader,shieldNotDodge,headHitAtStandOff,canLeave,interrupted,wall,light,lostGear,honestDrop};
  });
  console.log('Brute roles:',results);
  for(const [name,got] of Object.entries(results))assert.equal(got,true,name);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
