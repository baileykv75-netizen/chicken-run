// One full offline real-time trip on emulated touch. No state/clock overrides.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const kit=process.env.MOBILE_KIT||'armor';
const source=process.argv[2]?pathToFileURL(resolve(process.argv[2])).href:
 (process.env.GAME_URL||'http://127.0.0.1:8765');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await b.newPage({viewport:{width:390,height:844},
    deviceScaleFactor:3,hasTouch:true,isMobile:true,offline:source.startsWith('file:')});
  const cdp=await page.context().newCDPSession(page);
  if(process.env.CPU_RATE)await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU_RATE)});
  const errors=[],net=[];page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{if(source.startsWith('file:')&&/^https?:/.test(r.url()))net.push(r.url())});
  await page.goto(source);
  await page.locator('#phase6Seed').fill(process.env.SEED||'FARM-PR-02');
  await page.locator('[data-weapon="spear"]').tap();
  await page.locator('#startButton').tap();
  await page.locator('#phase5ShopButton').tap();
  const starter=page.locator('[data-action="starter:'+kit+'"]');
  assert.equal(await starter.count(),1);
  {
   await starter.tap();
   await page.locator('[data-action^="deploy:"]').first().tap();
  }
  await page.locator('[data-action="close"]').tap();
  const mid={x:190,y:438,id:1};
  let started=false;
  async function release(){
   if(started){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});started=false;}
  }
  let summary={};
  for(let i=0;i<500;i++){
   summary=await page.evaluate(()=>{
    const report={tick:Math.round(elapsed*10)/10,state,health:Math.round(player.health),
      safe:phase5SafeCount(),deliveries:phase5.deliveries,runs:phase5.runs};
    if(state!=='playing'||phase5.deliveries>0)return report;
    const egg=phase5.eggs.find(e=>e.route==='short');
    const goal=phase5.dropped||(phase5.carried?phase5Coop():egg);
    const traveler=window.mobileTrip ||= {radius:player.radius};
    Object.assign(traveler,{x:player.x,y:player.y});
    return {...report, vector:phase4jSteer(traveler,goal.x,goal.y)};
   });
   if(summary.deliveries>0||summary.state==='result')break;
   if(summary.state==='upgrading'){
    await release();
    await page.locator('#upgradeChoices button').first().tap();
    continue;
   }
   if(!started){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[mid]});started=true;}
   const v=summary.vector||{x:0,y:0};
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:mid.x+v.x*52,y:mid.y+v.y*52}]});
   await new Promise(r=>setTimeout(r,66));
  }
  await release();
  console.log('Real mobile touch:',summary);
  assert.ok(['playing','upgrading'].includes(summary.state),summary.state);
  assert.equal(summary.deliveries,1);assert.equal(summary.runs,1);
  assert.ok(summary.tick>8);assert.ok(summary.health>0);
  // Combat/arrival XP can open a draft after the escort crosses the gate.
  // Dismiss it with an actual tap, then verify the same physical recall rule.
  const escortReady=()=>page.evaluate(()=>{
    const home=phase5Coop(),distance=Math.hypot(player.x-home.x,player.y-home.y);
    const traveler=window.mobileTrip;Object.assign(traveler,{x:player.x,y:player.y});
    return {state,opened:phase5Arsenal.shopOpen,distance,vector:phase4jSteer(traveler,home.x,home.y),
      eligible:!chicks[0].lost&&!chicks[0].carriedBy&&phase13CoopCanGather(chicks[0]),
      hp:chicks[0].health,gap:Math.round(Math.hypot(chicks[0].x-player.x,chicks[0].y-player.y))};
  });
  let status,opened=false;
  for(let i=0;i<100;i++){
    status=await escortReady();
    if(status.opened){opened=true;break;}
    if(status.state==='upgrading'){
      await release();
      await page.locator('#upgradeChoices button').first().tap({timeout:2500});
    }else if(status.state==='playing'){
      // The run does not end at the visible bank ring. Old pursuing foxes
      // can knock the guardian back out; walk farther in before trying to tap.
      if(status.distance>66){
        if(!started){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[mid]});started=true;}
        const v=status.vector;
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:mid.x+v.x*52,y:mid.y+v.y*52}]});
      }else{
        await release();
        if(status.eligible){
          try{await page.locator('#phase5ShopButton').tap({timeout:850});}
          catch(e){if(e.name!=='TimeoutError')throw e;}
        }
      }
    }else break;
    await new Promise(r=>setTimeout(r,85));
  }
  await release();
  assert.ok(opened,'Returning escort state '+JSON.stringify(status));
  await page.locator('[data-action^="recall:"]:enabled').first().tap();
  await page.locator('[data-action="close"]').tap();
  const got=await page.evaluate(()=>({safe:phase5SafeCount(),touch:joystick.active,x:joystick.x,y:joystick.y,
    gear:phase5ChickItems(chicks[0])[0]?.id}));
  assert.deepEqual(got,{safe:2,touch:false,x:0,y:0,gear:kit});

  // Start fresh so a late trip reward cannot open the upgrade UI mid-gesture.
  // A fox already in flight can finish a kill between closing the shop
  // and a touch click. Resolve genuine drafted upgrades before pausing, not
  // with a state override or a 30-second wait on a hidden restart button.
  for(let attempt=0;attempt<7;attempt++){
    const current=await page.evaluate(()=>state);
    if(current==='paused')break;
    if(current==='upgrading')await page.locator('#upgradeChoices button').first().tap({timeout:4000});
    else if(current==='playing')await page.locator('#pauseButton').tap({timeout:4000});
    else assert.fail('unexpected coop-to-pause state '+current);
  }
  assert.equal(await page.evaluate(()=>state),'paused','touch pause did not open after pending upgrade');
  await page.locator('#restartFromPauseButton').tap();
  assert.equal(await page.evaluate(()=>state==='playing'&&phase5.runs===0),true);
  // A second finger on empty ground must not steal the moving thumb's stick.
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const stick=()=>page.evaluate(()=>[joystick.pointerId,joystick.x,joystick.y,joystick.active]);
  const right={...mid,x:mid.x+68},up={...mid,y:mid.y-68},other={id:2,x:310,y:562};
  await touch('touchStart',mid);
  await touch('touchMove',right);
  await page.waitForFunction(()=>joystick.x===1,null,{timeout:2000});
  const [owner]=await stick();
  assert.notEqual(owner,null);
  await touch('touchStart',right,other);
  assert.deepEqual(await stick(),[owner,1,0,true]);
  await touch('touchMove',up,other);
  await page.waitForFunction(()=>joystick.y===-1,null,{timeout:2000});
  assert.deepEqual(await stick(),[owner,0,-1,true]);
  await touch('touchEnd');
  assert.deepEqual(await stick(),[null,0,0,false]);

  // A capture loss outside normal up/cancel must not leave movement latched.
  await touch('touchStart',mid);
  await touch('touchMove',right);
  await page.waitForFunction(()=>joystick.x===1,null,{timeout:2000});
  await page.evaluate(()=>canvas.releasePointerCapture(joystick.pointerId));
  await touch('touchMove',up);
  await page.waitForFunction(()=>!joystick.active,null,{timeout:2000});
  assert.deepEqual(await stick(),[null,0,0,false]);
  await touch('touchCancel');

  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
