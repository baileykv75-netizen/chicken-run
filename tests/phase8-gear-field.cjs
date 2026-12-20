// Validate exact gear decisions that matter on the ranch, not only the shop text.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      const native=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:native(fn);
    });
    await page.goto(process.env.GAME_URL||pathToFileURL(resolve('index.html')).href);
    const outcomes=await page.evaluate(()=>{
      let c;
      const setup=()=>{
        resetGame();state='playing';elapsed=30;phase4j.solids=[];phase4j.mud=[];
        player.x=870;player.y=900;c=chicks[0];
        Object.assign(c,{x:900,y:900,atCoop:false,protectedFor:0,health:80,equipment:[]});
        foxes=[];
      };
      const fox=(x,y,extra={})=>{
        const f={x,y,health:500,maxHealth:500,radius:14,hitFlash:0,speed:100,stunnedFor:0,dead:false,...extra};
        foxes.push(f);return f;
      };
      const gear=(id,level=1)=>({id,level});
      setup();
      const safeIdle= !phase5GearActive(c,gear('trap'))&&!phase5GearActive(c,gear('overdrive'));
      const tooFar=fox(1178,900);
      const holdsSpear= !phase5GearActive(c,gear('storm-spear'))&&tooFar.health===500;
      const farWait=!phase5GearActive(c,gear('trap'));
      const expected=fox(1155,900);
      const castsSpear=phase5GearActive(c,gear('storm-spear'))&&expected.health===466&&tooFar.health===500;
      setup();
      const edge=fox(1227,900);
      const echoes=phase5GearActive(c,gear('echo'))&&edge.health===483;
      for(const [id,level] of [['sniper',1],['rotary',3]]){
        const item=phase5AddItem(id,level);c.equipment.push(item.uid);
      }
      const echoesBetter=phase5GearActive(c,gear('echo'))&&Math.abs(edge.health-(483-56.25))<.001;
      const overdrives=phase5GearActive(c,gear('overdrive'))&&c.phase5OverdriveUntil===31.5;
      setup();
      const noBeneficiary=!!fox(1000,900)&&!phase5GearActive(c,gear('overdrive'));
      const poorTarget=fox(1000,920,{phase4gKind:'charger'});
      const lured=phase5GearActive(c,gear('lure'))&&phase5Decoys.length===1&&
        foxes[0].target===phase5Decoys[0].dummy&&!poorTarget.target;
      const placedWithoutWall=phase5GearActive(c,gear('trap',3))&&phase5Traps.length===1;
      setup();
      phase4j.solids=[{kind:'rock',x:937,y:900,r:11}];
      const walled=fox(962,900);
      const throughWall=phase5GearActive(c,gear('timeslow'))||phase5GearActive(c,gear('lure'))||
        phase5GearActive(c,gear('trap'))||walled.stunnedFor!==0;
      const visible=fox(900,982);
      const notAcrossWall=phase5GearActive(c,gear('timeslow'))&&visible.stunnedFor===.37&&walled.stunnedFor===0;
      setup();
      const lureElite=fox(1000,900,{phase4gKind:'stalker'});
      const noLureWaste=!phase5GearActive(c,gear('lure'))&&phase5Decoys.length===0&&!lureElite.target;
      setup();
      const ordinary=fox(925,900),bru=fox(1080,900,{type:'brute',phase8BruteTell:{x:1080,y:900,dx:-1,dy:0,left:.25}});
      const knocksBrute=phase5GearActive(c,gear('frost'))&&phase5RoleStats.interrupts===1&&!bru.phase8BruteTell&&ordinary.stunnedFor===0;
      return {safeIdle,holdsSpear,farWait,castsSpear,echoes,echoesBetter,overdrives,noBeneficiary,lured,
        placedWithoutWall,throughWall,notAcrossWall,noLureWaste,knocksBrute};
    });
    console.log('Field gear:',outcomes);
    for(const [name,result] of Object.entries(outcomes))assert.equal(result,name!=='throughWall',name);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
