'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1180,height:740}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#startButton').click();
  const report=await p.evaluate(()=>{
   const mk=(x,y)=>({x,y,health:900,maxHealth:900,type:'normal',dead:false,radius:14,stunnedFor:0,speed:100,xp:0});
   const results={};
   for(const weapon of ['sword','spear','hammer']){
    resetGame();state='playing';soundEnabled=false;
    Object.assign(player,{weapon,x:1200,y:1200,attackRange:130,attackDamage:45,slamRadius:87,
      damageOut:22,damageBack:22,projectileSpeed:420,maxPierce:4,dashEvery:0,spearBusy:false,spearCount:1});
    phase4j.solids=[{kind:'rock',x:1235,y:1200,r:19}];phase4jInvalidateGeometry();
    const shielded=mk(1265,1200),visible=mk(1200,1291);
    const attack=weapon==='sword'?performSwordAttack:weapon==='spear'?performSpearAttack:beginHammerWindup;
    foxes=[shielded];
    const onlyShielded=!attack();
    spearShots=[];player.spearBusy=false;player.hammerWindup=0;player.swordRhythm=0;player.facing={x:1,y:0};
    foxes.push(visible);
    const fought=attack();
    const towardVisible=Math.abs(player.facing.x)<.04&&player.facing.y>.99;
    if(weapon==='spear')for(let i=0;i<180;i++)updateSpearShots(.016);
    if(weapon==='hammer')resolveHammerAttack();
    const dealtDamage=visible.health<900&&shielded.health===900;
    const armed={sword:performSwordAttack,spear:performSpearAttack,hammer:beginHammerWindup}[weapon];
    phase4j.solids=[];phase4jInvalidateGeometry();
    spearShots=[];player.spearBusy=false;player.hammerWindup=0;
    const closerClear=armed()&&player.facing.x>.96;
    results[weapon]={onlyShielded,fought,towardVisible,dealtDamage,closerClear};
   }
   return results;
  });
  for(const [weapon,out] of Object.entries(report))assert.deepEqual(out,{onlyShielded:true,fought:true,towardVisible:true,dealtDamage:true,closerClear:true},weapon);
  assert.deepEqual(errors,[]);console.log('Three cold weapons do not spend attacks through rocks, and preserve nearest-clear priority.',report);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
