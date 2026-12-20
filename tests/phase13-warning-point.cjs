'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await page.locator('#phase6Seed').fill('FARM-MEADOW');
  await page.locator('#startButton').click();
  const result=await page.evaluate(()=>{
   const scenario=(blocked,drop)=>{
    resetGame();state='playing';
    phase4j.solids=[];phase4j.mud=[];foxes=[];elapsed=60;
    phase5.deliveries=7;phase4f.pressure=78;spawnTimer=999;
    const coop=phase5Coop();
    Object.assign(player,{x:coop.x+610,y:coop.y+30});
    phase5.carried={id:'late-warning:7:short',route:'short'};
    phase5TriggerAmbush();
    const plan=phase5.encounter, start={x:player.x,y:player.y};
    const predicted=phase6Incoming(plan.plan.spawns[0]),v=normalized(predicted.x-start.x,predicted.y-start.y);
    const q={x:start.x+v.x*184.8-v.y*54,y:start.y+v.y*184.8+v.x*54};
    const drift=normalized(predicted.x-q.x,predicted.y-q.y);
    if(blocked)phase4j.solids=[{kind:'rock',x:q.x+drift.x*260,y:q.y+drift.y*260,r:27}];
    updateDirector(.016);
    const marker=plan.warning?.point;
    const announced=!!marker&&ui.waveNotice.textContent.includes('近径');
    let early=false;
    for(let i=0;i<60;i++){
     player.x+=v.x*3.08-v.y*.90;player.y+=v.y*3.08+v.x*.90;
     elapsed+=.016;updateDirector(.016);
     if(i<56&&foxes.some(f=>f.phase5Ambush))early=true;
    }
    const waited=plan.warning?.point===marker&&plan.next===0&&!foxes.some(f=>f.phase5Ambush);
    if(drop){phase5.dropped=phase5.carried;phase5.carried=null;}
    drawWorld();
    Object.assign(player,start);
    elapsed+=.016;updateDirector(.016);
    const head=foxes.find(f=>f.phase5Ambush);
    const same=head&&head.x===marker.x&&head.y===marker.y&&plan.next===1&&!plan.warning;
    const noNewPack=plan===phase5.encounter&&phase5.runs===1;
    return {announced,noEarly:!early,waited,same,noNewPack};
   };
   const camping=(blockTwice=false)=>{
    resetGame();state='playing';
    phase4j.solids=[];phase4j.mud=[];foxes=[];elapsed=60;spawnTimer=999;
    phase5.deliveries=7;phase4f.pressure=78;
    const home=phase5Coop();
    Object.assign(player,{x:home.x+610,y:home.y+30});
    phase5.carried={id:'camp-warning:7:risk',route:'risk'};
    phase5TriggerAmbush();
    const run=phase5.encounter;
    const step=(dt=.019)=>{elapsed+=dt;updateDirector(dt);};
    step();
    const old=run.warning.point;
    const dir=normalized(old.x-player.x,old.y-player.y);
    // Walk inward but keep enough room between the old anchor and the
    // guardian to be in normal fighting space rather than touch-spawning.
    Object.assign(player,{x:old.x-150*dir.x,y:old.y-150*dir.y});
    for(let i=0;i<80;i++)step();
    const keepsEarlyMark=run.warning?.point===old&&run.next===0;
    for(let i=0;i<160&&run.warning?.point===old;i++)step();
    const redirected=run.warning?.point;
    const readable=redirected&&redirected!==old&&distanceSquared(redirected,player)>=330**2-1&&
      distanceSquared(redirected,old)>=250**2&&ui.waveNotice.textContent.includes('追兵转向')&&run.next===0;
    const fullTell=readable&&run.warning.ready-run.realClock>=.94;
    let early=false,onlyOnce=true;
    if(readable&&blockTwice){
     const pass={x:player.x,y:player.y},line=normalized(redirected.x-pass.x,redirected.y-pass.y);
     Object.assign(player,{x:redirected.x-150*line.x,y:redirected.y-150*line.y});
     for(let i=0;i<190;i++){step();if(run.next)early=true;}
     onlyOnce=run.warning?.point===redirected&&run.next===0;
     Object.assign(player,pass);
     step();
    }else if(readable){
     for(let i=0;i<48;i++){step();if(run.next)early=true;}
     for(let i=0;i<4&&!run.next;i++)step();
    }
    const next=foxes.find(f=>f.phase5Ambush);
    const exact=!!next&&next.x===redirected?.x&&next.y===redirected?.y&&run.next===1;
    return {keepsEarlyMark,readable:!!readable,fullTell:!!fullTell,noEarly:!early,onlyOnce,exact};
   };
   return {open:scenario(false,false),rockAndDroppedEgg:scenario(true,true),camping:camping(),twice:camping(true)};
  });
  const expected={announced:true,noEarly:true,waited:true,same:true,noNewPack:true};
  const redirect={keepsEarlyMark:true,readable:true,fullTell:true,noEarly:true,onlyOnce:true,exact:true};
  assert.deepEqual(result,{open:expected,rockAndDroppedEgg:expected,camping:redirect,twice:redirect});
  assert.deepEqual(errors,[]);
  console.log('A passed warning stays fixed; camping permits one distant redirect with a full warning',result);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
