'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},offline:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('[data-weapon=hammer]').click();
  await p.locator('#startButton').click();
  const choices=await p.evaluate(()=>{
    player.phase10ColdPledge=true;player.level=8;foxes=[];
    showUpgradeChoices();
    return {cards:stage4bLastChoices,reroll:buildUpgradeChoices(new Set(stage4bLastChoices)).map(c=>c.id)};
  });
  assert.deepEqual(choices.cards,['tech-riposte','tech-escort','tech-cross-hammer']);
  assert.deepEqual(choices.reroll.slice(0,2),choices.cards.slice(0,2));assert.ok(!choices.reroll.includes('tech-cross-hammer'));
  await p.locator('[data-upgrade=tech-cross-hammer]').click();
  const result=await p.evaluate(()=>{
    phase4j.solids=[];
    const mk=(x,y)=>({x,y,radius:14,health:1000,maxHealth:1000,stunnedFor:0,type:'normal',dead:false,xp:0});
    const run=(vx,vy,wall=false)=>{
      Object.assign(player,{x:1400,y:1300,phase8Vx:vx,phase8Vy:vy,hammerWindup:0});
      const aim=mk(1470,1300),side=mk(1462,1350),other=mk(1470,1245);
      foxes=[aim,side,other];hammerSlams=[];stage4cDelayedSlams=[];
      if(wall)phase4j.solids=[{kind:'rock',x:1424,y:1328,r:12}];
      else phase4j.solids=[];
      phase4jInvalidateGeometry();
      const started=beginHammerWindup();
      const locked=player.phase20HammerVector;
      const announced=phase13HammerLanding(player),readRadius=phase13HammerContactRadius(player);
      player.phase8Vy=-(player.phase8Vy||90);
      const afterFlip=phase13HammerLanding(player);
      player.hammerWindup=0;
      resolveHammerAttack();
      const painted=hammerSlams[0];
      return {started,locked,x:announced.x,y:announced.y,readRadius,afterFlip,
        painted:[painted.x,painted.y,painted.radius],
        moved:[side.x-1462,side.y-1350],hit:[1000-side.health,1000-other.health],clear:!player.phase20HammerVector};
    };
    const standard=run(0,0),cross=run(0,150),opposite=run(0,-150),rock=run(0,150,true);
    const uses=player.phase11Uses;
    stage4cApplyOverlimit('hammer-sky');
    const inherited=run(0,150);
    const echo={near:Math.abs(stage4cDelayedSlams[0].y-inherited.y)<1,prior:player.overlimitRoute};
    resetGame();
    return {standard,cross,opposite,rock,uses,echo,reset:!player.phase20HammerVector&&!player.phase11Technique};
  });
  const {standard,cross,opposite,rock,uses,echo}=result;
  assert.ok(standard.started&&cross.started&&opposite.started&&rock.started);
  assert.equal(standard.locked,null);assert.ok(cross.locked.y>.9&&opposite.locked.y<-.9);
  assert.ok(cross.y>standard.y+37&&opposite.y<standard.y-37&&cross.readRadius<standard.readRadius);
  assert.deepEqual(cross.afterFlip,{x:cross.x,y:cross.y});assert.deepEqual(cross.painted,[cross.x,cross.y,cross.readRadius-20]);
  assert.ok(cross.hit[0]>0&&cross.hit[0]<standard.hit[0]&&cross.hit[1]===0&&cross.moved[1]>18&&Math.abs(cross.moved[0])<.02);
  assert.ok(rock.y<cross.y-10,JSON.stringify(rock));
  assert.ok(uses>=1&&cross.clear&&opposite.clear&&result.reset&&echo.near&&echo.prior==='hammer-sky');
  assert.deepEqual(errors,[]);
  console.log('Cold hammer: real draft, deliberate narrower fixed lateral hit, sideways displacement, terrain and echo preserved',result);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
