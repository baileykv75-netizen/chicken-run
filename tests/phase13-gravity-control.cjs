'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({viewport:{width:390,height:740},offline:true,hasTouch:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
    await page.goto(pathToFileURL(resolve(process.argv[2])).href);
    const got=await page.evaluate(()=>{
      phase6Input.value='FARM-PR-02';
      document.querySelector('[data-weapon=hammer]').click();
      document.querySelector('#startButton').click();
      soundEnabled=false;elapsed=3;
      phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
      const c=chicks[0],item=phase5AddItem('gravity');
      if(!phase5EquipItem(c,item.uid)||!phase5DispatchChick(c))throw Error('gear arrangement');
      const down={...c,id:10,x:1060,y:1100,health:0,atCoop:false,equipment:[]};chicks.push(down);
      const foe=(x,y,extra={})=>({x,y,health:240,maxHealth:240,type:'normal',radius:14,
        stunnedFor:0,speed:100,xp:1,dead:false,hitFlash:0,...extra});
      const set=(field,{guardianX=1000,guardianY=1000,ward=false,level=1}={})=>{
        Object.assign(c,{x:980,y:1100});Object.assign(player,{x:guardianX,y:guardianY});
        elapsed+=2;item.level=level;item.cooldown=0;foxes=field;down.atCoop=!ward;
        const before=phase5RoleStats.controls;
        phase5UpdateGearCombat(1/60);
        const cue=phase10SquadSignals.get(c);
        return {position:field.map(f=>[f.x,f.y]),damage:field.map(f=>240-f.health),
          controls:phase5RoleStats.controls-before,cd:item.cooldown,
          cue:cue?.until>elapsed?cue.item:null,text:phase5RolePings.some(p=>p.until>elapsed&&p.label.includes('聚拢'))};
      };
      const clean=set([foe(1010,1100),foe(1080,1100),foe(1022,1100)]);
      const guardian=set([foe(1010,1100),foe(1112,1100)],{guardianX:1060,guardianY:1100});
      const downed=set([foe(1010,1100),foe(1100,1100)],{ward:true});
      const holding=set([foe(1010,1100),foe(1080,1100)],{guardianX:1051,guardianY:1100});
      const away=set([foe(1010,1100),foe(1080,1100)],{guardianX:1086,guardianY:1100});
      const isolated=set([foe(1010,1100)]);
      const damage=set([foe(1010,1100),foe(1090,1100)],{guardianX:1063,guardianY:1100,level:3});
      phase4j.solids=[{kind:'rock',x:1050,y:1100,r:12}];phase4jInvalidateGeometry();
      const rock=set([foe(1010,1100),foe(1090,1100)],{level:3});
      phase4j.solids=[];phase4jInvalidateGeometry();
      // Test two pre-existing items in ordinary control-first gear order.
      const grenade=phase5AddItem('grenade');c.atCoop=true;
      if(!phase5EquipItem(c,grenade.uid)||!phase5DispatchChick(c))throw Error('grenade arrangement');
      const combo=set([foe(1010,1100),foe(1120,1100)]);
      grenade.cooldown=0;
      const solo=set([foe(1010,1100),foe(1120,1100)],{guardianX:1090,guardianY:1100});
      return {clean,guardian,downed,holding,away,isolated,damage,rock,combo,solo,playerBody:player.radius+16};
    });
    assert.deepEqual(got.clean.position,[[1010,1100],[1042,1100],[1010,1100]],JSON.stringify(got));
    assert.deepEqual(got.clean.damage,[0,0,0]);assert.equal(got.clean.controls,2);
    assert.equal(got.clean.cd,4);assert.equal(got.clean.cue,'gravity');assert.equal(got.clean.text,true);
    assert.ok(got.guardian.position[1][0]>1060+got.playerBody&&got.guardian.position[1][0]<1112);
    assert.ok(got.downed.position[1][0]>1060+26&&got.downed.position[1][0]<1100);
    assert.equal(got.holding.position[1][0],1080);assert.equal(got.holding.cd,0);
    assert.equal(got.holding.controls,0);assert.equal(got.holding.cue,null);
    assert.equal(got.away.position[1][0],1042);
    assert.equal(got.isolated.cd,0);assert.equal(got.isolated.controls,0);
    assert.equal(got.damage.position[1][0],1090);assert.deepEqual(got.damage.damage,[14,14]);assert.ok(got.damage.cd>0);
    assert.equal(got.rock.position[1][0],1090);assert.deepEqual(got.rock.damage,[14,0]);
    assert.deepEqual(got.combo.damage,[26,26]);assert.equal(got.combo.controls,1);
    assert.deepEqual(got.solo.damage,[26,0]);assert.equal(got.solo.controls,0);
    assert.deepEqual(errors,[]);
    console.log('Gravity gathers safe targets and reports real control without stacking on escorts',got);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
