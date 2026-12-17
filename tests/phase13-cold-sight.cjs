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
   // A blocked hurtbox can overlap the narrow edge of a clear throw.
   // It must not eat a real target's limited piercing slot or hit marker.
   resetGame();state='playing';soundEnabled=false;
   Object.assign(player,{weapon:'spear',x:1200,y:1200,attackRange:220,
     projectileSpeed:420,damageOut:22,damageBack:22,maxPierce:1,spearBusy:false});
   phase4j.solids=[{kind:'rock',x:1255,y:1200,r:4}];phase4jInvalidateGeometry();
   const pass=returning=>{
    const hidden=mk(returning?1340:1300,1200),clear=mk(returning?1300:1340,1222);
    const geometry=!phase4jLineClear(1200,1200,hidden.x,hidden.y,5)&&phase4jLineClear(1200,1200,clear.x,clear.y,5);
    const from=returning?1420:1200;
    const shot={originX:1200,originY:1200,direction:{x:1,y:0},distance:220,progress:returning?1:0,returning,
      speed:420,previousX:from,previousY:1200,x:from,y:1200,damageMultiplier:1,
      hitOut:new Set(),hitBack:new Set(),pierceOut:0,pierceBack:0};
    spearShots=[shot];foxes=[hidden,clear];
    const hits=returning?shot.hitBack:shot.hitOut,k=returning?'pierceBack':'pierceOut';
    const trace=[];
    for(let i=0;i<26;i++){updateSpearShots(.016);trace.push([shot[k],hidden.health,clear.health]);}
    const noPhantom=trace.every(([used,hp,exposed])=>hp===900&&(used===0||exposed<900));
    const hitsActual=hits.has(clear)&&!hits.has(hidden)&&clear.health<900&&shot[k]===1;
    return {geometry,noPhantom,hitsActual};
   };
   return {weapons:results,edgeOut:pass(false),edgeBack:pass(true)};
  });
  for(const [weapon,out] of Object.entries(report.weapons))assert.deepEqual(out,{onlyShielded:true,fought:true,towardVisible:true,dealtDamage:true,closerClear:true},weapon);
  for(const edge of [report.edgeOut,report.edgeBack])assert.deepEqual(edge,{geometry:true,noPhantom:true,hitsActual:true});
  assert.deepEqual(errors,[]);console.log('Three cold weapons do not spend attacks through rocks, and preserve nearest-clear priority.',report);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
