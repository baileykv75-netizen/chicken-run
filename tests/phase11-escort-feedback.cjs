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
  await p.locator('#startButton').tap();
  const report=await p.evaluate(()=>{
    phase4j.solids=[];phase4j.mud=[];foxes=[];elapsed=30;
    const c=chicks[0],coop=phase5Coop();
    Object.assign(player,{x:coop.x,y:coop.y,health:96});
    Object.assign(camera,{x:player.x,y:player.y});
    phase5DispatchChick(c);
    const set=(hp,x=player.x+48,y=player.y)=>Object.assign(c,{health:hp,carriedBy:null,x,y,equipment:[1]});
    set(30);
    phase6UIFrame();const care=phase6Legend.textContent.includes('付费治伤');
    set(0,player.x+704,player.y);phase6UIFrame();
    const down=phase6Legend.textContent.includes('1.5 秒')&&
      !phase6Directions.hidden&&phase6DirectionCopy.textContent.includes('1号倒地方向');
    phase6.directionUntil=elapsed+1;phase6UIFrame();
    const incoming=phase6DirectionCopy.textContent.includes('来袭方向');
    phase6.directionUntil=0;phase5.dropped={x:player.x+805,y:player.y};
    phase6UIFrame();const egg=phase6DirectionCopy.textContent.includes('遗落的蛋');
    phase5.dropped=null;
    c.carriedBy={x:player.x+805,y:player.y};
    phase6UIFrame();const captured=phase6DirectionCopy.textContent.includes('救援 1号');
    set(100);phase6UIFrame();const restored=!phase6Legend.textContent.includes('倒地');
    foxes=[{x:c.x+80,y:c.y,radius:12,speed:0,health:50,maxHealth:50,
      stunnedFor:0,hitFlash:0,type:'normal',xp:1,dead:false}];
    const drone={id:'drone',level:1};
    const before=phase5RoleStats.healed;
    const real=phase5GearActive(c,drone)&&player.health===100&&phase5RoleStats.healed-before===4&&
      phase5RolePings.at(-1)?.label.includes('+4 HP');
    const bank=phase10BankSquadTrip();
    const mat=bank.includes('战斗治疗 4')&&!phase10BankSquadTrip();
    const noOverHeal=!phase5GearActive(c,drone)&&phase5RoleStats.healed-before===4;
    phase4j.solids=[];
    const shield=phase5AddItem('armor');shield.ownerId=c.id;c.equipment=[shield.uid];
    c.x=player.x+100;c.y=player.y; c.health=29;
    const a=foxes[0];a.x=c.x;a.y=c.y+45;a.target=c;
    const y=c.y;
    updateChicks(.03);
    const shifted=c.y<y && Math.hypot(c.phase8Vx,c.phase8Vy)<=player.speed+.01 &&
      !!c.phase11Duck && c.health===29 && !c.invulnerableFor;
    phase5TryAttackChick(a,c);
    const stillHurts=c.health<29;
    c.x=player.x+190;c.y=player.y;c.health=29;elapsed+=5;
    c.phase11DuckAt=0;c.phase11Duck=null;
    const isolated=!phase11EscortDodge(c,190,{x:-1,y:0});
    c.x=player.x+100;c.y=player.y;c.health=49;
    const healthy=!phase11EscortDodge(c,100,{x:-1,y:0});
    return {care,down,incoming,egg,captured,restored,real,mat,noOverHeal,shifted,stillHurts,isolated,healthy};
  });
  assert.deepEqual(report,Object.fromEntries(Object.keys(report).map(k=>[k,true])));
  assert.deepEqual(faults,[]);
  console.log('Escort rescue and actual healing:',report);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
