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
    const edgeTells=await page.evaluate(()=>{
      resetGame();state='playing';phase4j.solids=[];phase4j.mud=[];phase4j.bushes=[];
      player.x=1500;player.y=1300;camera.x=player.x;camera.y=player.y;camera.zoom=1;
      width=320;height=700;deviceScale=1;cameraShake=14;
      canvas.width=width;canvas.height=height;
      const ix=camera.x-width/2;
      const nativeStroke=context.stroke;
      const capture={red:0,mauve:0,green:0,swipe:0};
      const ink={'#aa4938':'red','#784e59':'mauve','rgba(65, 105, 93, 0.85)':'green','rgba(162, 83, 63, 0.65)':'swipe'};
      context.stroke=function(...a){const label=ink[this.strokeStyle];if(label)capture[label]++;return nativeStroke.apply(this,a);};
      const enemy=(kind,offset,mode,dx)=> {
        const f={x:ix+offset,y:camera.y,radius:25,speed:210,type:'brute',health:100,maxHealth:100,dead:false,hitFlash:0,stunnedFor:0};
        if(kind==='boss')f.phase4gKind='boss';
        else phase4gMakeElite(f,kind);
        f.phase4gMode=mode;f.phase4gClock=.3;
        if(dx) phase4gLockCharge(f,{x:f.x+dx,y:f.y},520,.50);
        return f;
      };
      function drawCue(f) {
        for(const key of Object.keys(capture)) capture[key]=0;
        foxes=[f];draw();
        return {ink:Object.values(capture),actor:stage4cVisiblePoint(f.x,f.y,80)};
      }
      try{return {
        charger:drawCue(enemy('charger',-96,'windup',175)),
        away:drawCue(enemy('charger',-96,'windup',-175)),
        pounce:drawCue(enemy('stalker',-96,'stalkTell',175)),
        call:drawCue(enemy('caller',-126,'callTell')),
        distantCall:drawCue(enemy('caller',-280,'callTell')),
        swipe:drawCue(enemy('boss',-94,'swipeTell')),
        spent:drawCue(enemy('charger',-96,'recover',175)),
        visible:drawCue(enemy('charger',+15,'windup',175)),
      };}finally{context.stroke=nativeStroke;}
    });
    console.log('Camera-edge tells',JSON.stringify(edgeTells));
    assert.deepEqual(edgeTells,{
      charger:{ink:[2,0,0,0],actor:false},
      away:{ink:[0,0,0,0],actor:false},
      pounce:{ink:[0,2,0,0],actor:false},
      call:{ink:[0,0,2,0],actor:false},
      distantCall:{ink:[0,0,0,0],actor:false},
      swipe:{ink:[0,0,0,1],actor:false},
      spent:{ink:[0,0,0,0],actor:false},
      visible:{ink:[2,0,0,0],actor:true},
    },'retain visible warnings even when the attack source is offscreen');
    assert.deepEqual(faults,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
