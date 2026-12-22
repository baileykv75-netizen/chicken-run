// Offline result screens report a real release and the bird's later whereabouts.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    for(const [width,height,mode] of [[310,568,'recall'],[390,844,'held'],[844,390,'lost'],[1366,768,'lethal']]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<=844,offline:true});
      const errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
      await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
        window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
      await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
      await page.locator('#phase6Seed').fill('FARM-PR-02');
      await page.locator('#startButton').click();
      const expected=await page.evaluate(mode=>{
        phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
        const ally=chicks[0];Object.assign(ally,{x:1010,y:800,atCoop:false,health:100});
        const captive={...ally,id:24};chicks.push(captive);
        function grab(x){
          Object.assign(captive,{x,y:800,health:0,invulnerableFor:0,carriedBy:null});
          phase5SpawnThreat('normal',false,{x,y:800});
          const fox=foxes.at(-1);Object.assign(fox,{x,y:800,xp:0,health:110});
          phase5TryAttackChick(fox,captive);
          if(fox.carrying!==captive)throw Error('capture setup');
          return fox;
        }
        elapsed=5;
        phase72ChickRelief(ally);
        phase72PaintRescuePostcard();
        if(!phase72RescuePostcard.classList.contains('hidden'))throw Error('routine relief should not be reported');
        const fox=grab(1100);
        phase5Deal(ally,fox,4,0,.1);
        phase72PaintRescuePostcard();
        if(!phase72RescuePostcard.classList.contains('hidden'))throw Error('light hit did not release anyone');
        if(mode==='lethal'){
          damageFox(fox,180,{x:1,y:0},0,.1);
          defeatFox(fox);
        }else{
          phase5Deal(ally,fox,5,0,.6);
        }
        if(captive.carriedBy)throw Error('still carried after real rescue');
        const name=phase72ChickName(captive);
        let story=(mode==='lethal'?name+'从狐狸嘴里逃了出来':phase72ChickName(ally)+'从狐狸嘴里救回了'+name)+'，';
        if(mode==='recall'){
          const {x,y}=phase5Coop();Object.assign(player,{x,y});Object.assign(captive,{x:x+18,y});
          if(!phase5RecallChick(captive))throw Error('real recall failed');
          story+='已平安归巢。';
          for(let i=0;i<9;i++)chicks.push({id:30+i,atCoop:true,lost:false,health:100});
          phase5Deliver();
        }else{
          if(mode==='held'||mode==='lost'){
            const second=grab(1100);
            if(mode==='lost'){
              // Exercise a terminal capture of an unarmed bird (no gear loss).
              captive.equipment=[];phase4jFinishCapture(second);
              if(!captive.lost||captive.carriedBy||phase5RunStats.gearLost)throw Error('invalid loss state');
              if(!phase4i.notice.includes(name+'）失散了'))throw Error('unarmed loss had no true named cue');
            }
          }
          story+=mode==='held'?'后来又被狐狸叼走。':mode==='lost'?'后来还是失散了。':'尚未归巢。';
          player.health=0;finishGame();
        }
        return story;
      },mode);
      const postcard=page.locator('#phase72RescuePostcard');
      await postcard.waitFor({state:'visible'});
      assert.equal(await postcard.locator('strong').innerText(),expected);
      const report=await page.locator('#resultText').textContent();
      if(mode==='lost'){assert.match(report,/失散 1 只/);assert.doesNotMatch(report,/损失装备/);}
      else assert.doesNotMatch(report,/失散 [0-9]+ 只/);
      assert(await postcard.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
      assert(await page.evaluate(()=>{
        const panel=document.querySelector('#resultPanel').getBoundingClientRect();
        return ['phase6Replay','restartButton'].every(id=>{
          const r=document.getElementById(id).getBoundingClientRect();
          return r.height>=44&&r.top>=panel.top&&r.bottom<=panel.bottom;
        });
      }), 'both replay buttons must fit without scroll');
      if(process.env.QA_POSTCARD_PREFIX)await page.screenshot({path:process.env.QA_POSTCARD_PREFIX+width+'.png'});
      await page.locator('#phase6Replay').click();
      assert.equal(await postcard.isVisible(),false);
      await page.locator('#startButton').click();
      await page.evaluate(()=>{phase72ChickRelief(chicks[0]);player.health=0;finishGame();});
      assert.equal(await postcard.isVisible(),false);
      assert.doesNotMatch(await page.locator('#resultText').textContent(),/失散 [0-9]+ 只/);
      assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
      await page.close();console.log(width,mode,expected,'replay & clear passed');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
