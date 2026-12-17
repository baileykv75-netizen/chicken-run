'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await browser.newPage({offline:true});const faults=[];
    page.on('pageerror',e=>faults.push(e.message));
    await page.addInitScript(()=>{const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:r(f);});
    await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
    const outcome=await page.evaluate(()=>{
      function trial(x,vx,rock){
        resetGame();state='playing';elapsed=9;phase4j.solids=rock?[rock]:[];phase4j.mud=[];
        player.x=x;player.y=800;player.phase8Vx=vx;player.phase8Vy=0;player.health=100;
        player.invulnerableFor=0;player.armor=0;
        const f={x:800,y:800,health:200,maxHealth:200,radius:17,speed:130,type:'swift',dead:false,hitFlash:0,stunnedFor:0,phase10Patrol:true};
        foxes=[f];phase4gMakeElite(f,'charger');
        f.phase4gCooldown=0;
        const tick=()=>{elapsed+=1/120;phase4gUpdateElite(f,1/120);};
        tick();
        const lock=f.phase4gTelegraph,firstMode=f.phase4gMode;
        const extent=lock&&(f.phase4gChargeStart.x+lock.dir.x*lock.length+player.radius+f.radius+7);
        const exactX=f.x;
        if(lock)for(let i=0;i<Math.round(1.4*120);i++){
          if(vx!==0&&i<100)player.x+=vx/120;
          tick();
        }
        return {start:x,initialSpeed:vx,firstMode,extent,endMode:f.phase4gMode,health:player.health,firstMovement:Math.round((f.x-exactX)*100)/100,tells:phase5RunStats.foxTells.charger||0};
      }
      return {stationaryFar:trial(1088,0),stationaryNear:trial(947,0),closing:trial(1068,-140),
        receding:trial(1050,120),edge:trial(946,0,{kind:'rock',x:880,y:824,r:12})};
    });
    console.log('Reachable charge tells',JSON.stringify(outcome));
    assert.deepEqual(faults,[]);
    for(const scene of ['stationaryFar','receding','edge']){
      const r=outcome[scene];
      assert.equal(r.firstMode,'pursue',scene);
      assert.equal(r.tells,0,scene);
      assert.equal(r.extent,null,scene);assert.equal(r.health,100,scene);
    }
    for(const scene of ['stationaryNear','closing']){
      const r=outcome[scene];assert.equal(r.firstMode,'windup',scene);
      assert.equal(r.health,87,scene);assert.equal(r.tells,1,scene);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
