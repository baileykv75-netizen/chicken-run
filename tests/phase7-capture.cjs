// Run against the standalone game or a local static server; no network services needed.
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const url = process.env.GAME_URL || pathToFileURL(resolve(__dirname, '../index.html')).href;
(async () => {
  const browser = await chromium.launch({
    headless: true, executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox'],
  });
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1366,height:768}});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    await page.click('#startButton');
    await page.waitForFunction(()=>state==='playing' && elapsed>0);
    const result=await page.evaluate(()=>{
      function fight(){
        resetGame();state='playing';phase4j.solids=[];phase4j.mud=[];
        player.x=650;player.y=500;
        const chick=chicks[0];
        Object.assign(chick,{x:700,y:500,health:0,atCoop:false,
          protectedFor:0,downedFor:2.2,invulnerableFor:0});
        const fox={x:749,y:500,radius:14,speed:145,type:'normal',health:200,
          maxHealth:200,xp:1,stunnedFor:0,hitFlash:0,dead:false,target:chick};
        foxes=[fox];
        return {fox,chick};
      }
      const {fox,chick}=fight();
      let minX=Infinity,maxX=-Infinity;
      for(let i=0;i<90;i++){
        updateChicks(1/60);updateFoxes(1/60);
        if(i>35){minX=Math.min(minX,fox.x);maxX=Math.max(maxX,fox.x);}
      }
      const drift=maxX-minX;
      for(let i=0;i<60&&!fox.carrying;i++){updateChicks(1/60);updateFoxes(1/60);}
      const grabbed=fox.carrying===chick && chick.carriedBy===fox;
      const start=fox.x;
      for(let i=0;i<25;i++)updateFoxes(1/60);
      const hold=Math.abs(fox.x-start)<.001 && fox.phase4jPickupFor>0;
      drawWorld();
      const gold=phase5.gold, kills=foxesDefeated;
      damageFox(fox,10,{x:1,y:0},10,.12);
      const light=fox.carrying===chick && chick.carriedBy===fox;
      const preImpact=fox.x;
      damageFox(fox,30,{x:1,y:0},50,.7);
      const heavy=fox.health>0 && !fox.dead && !fox.carrying && !chick.carriedBy
        && chick.health===18 && chick.x===preImpact && phase5.gold===gold
        && foxesDefeated===kills && !chick.lost;
      const {fox:blocker,chick:blocked}=fight();
      blocked.carriedBy=blocker;blocker.carrying=blocked;
      phase4j.solids=[{kind:'rock',x:686,y:500,r:18}];
      damageFox(blocker,40,{x:1,y:0},30,.8);
      const wall=blocker.health===200 && blocked.carriedBy===blocker;
      const {fox:charger,chick:target}=fight();
      target.atCoop=true;
      Object.assign(charger,{x:700,y:500,speed:140,phase4gKind:'charger',phase4gMode:'pursue',
        phase4gClock:0,phase4gCooldown:0,phase4gFacing:{x:1,y:0}});
      player.x=795;player.y=500;
      // Sight clears the rock edge, but the fox's wider body cannot.
      // The guardian is within reach of the clipped lane at commitment.
      // The reach-specific fixture separately checks too-distant rejection.
      phase4j.solids=[{kind:'rock',x:790,y:539,r:35}];
      phase4gUpdateElite(charger,.016);
      const corridor=charger.phase4gTelegraph;
      player.x=500;player.y=625;charger.speed=290;
      drawWorld();
      for(let i=0;i<100&&charger.phase4gMode!=='recover';i++)phase4gUpdateElite(charger,.016);
      const locked=!!corridor && corridor.dir.x>.99 && charger.x>700 && charger.x<767 && charger.y===500
        && charger.phase4gMode==='recover' && charger.x<=700+corridor.length+.001;
      const {fox:stub,chick:behind}=fight();
      behind.atCoop=true;
      Object.assign(stub,{x:700,y:500,speed:140,phase4gKind:'charger',phase4gMode:'pursue',
        phase4gClock:0,phase4gCooldown:0,phase4gFacing:{x:1,y:0}});
      player.x=920;player.y=500;
      phase4j.solids=[{kind:'rock',x:736,y:539,r:35}];
      phase4gUpdateElite(stub,.016);
      const ignoresStub=!stub.phase4gTelegraph&&stub.phase4gMode==='pursue';
      const {fox:guard,chick:wounded}=fight();
      guard.x+=150;wounded.downedFor=2.2;
      for(let i=0;i<94;i++)updateChicks(1/60);
      const revived=wounded.health===15 && wounded.downedFor===0 && !wounded.carriedBy;
      return {drift,grabbed,hold,light,heavy,wall,locked,ignoresStub,revived};
    });
    console.log('Escort capture:',result);
    assert.deepEqual(result,{drift:0,grabbed:true,hold:true,light:true,heavy:true,wall:true,locked:true,ignoresStub:true,revived:true});
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
