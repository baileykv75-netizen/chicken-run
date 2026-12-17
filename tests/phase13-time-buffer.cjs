'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({viewport:{width:390,height:740},offline:true});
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
      const c=chicks[0],time=phase5AddItem('timeslow'),frost=phase5AddItem('frost');
      if(!phase5EquipItem(c,time.uid)||!phase5EquipItem(c,frost.uid)||!phase5DispatchChick(c))throw Error('gear arrangement');
      Object.assign(c,{x:980,y:1100});Object.assign(player,{x:970,y:1100});
      const foe=(x,y,stun=0,extra={})=>({x,y,health:240,maxHealth:240,type:'normal',radius:14,
        stunnedFor:stun,speed:100,xp:1,dead:false,hitFlash:0,...extra});
      const sample=(field)=>{
        foxes=field;elapsed+=2;const before=phase5RoleStats.controls;
        phase5UpdateGearCombat(1/60);
        const cue=phase10SquadSignals.get(c);
        return {stun:field.map(f=>Math.round(f.stunnedFor*100)),cd:time.cooldown,
          controls:phase5RoleStats.controls-before,cue:cue?.until>elapsed?cue.item:null};
      };
      const f=foe(1040,1100,0,{phase4gKind:'charger',phase4gMode:'windup'});
      const overlap=sample([f]);
      // The next cast belongs just before the now-recovering fox can move,
      // not in the same frame as the shield-breaking frost attack.
      f.stunnedFor=.28;
      const early=sample([f]);
      f.stunnedFor=.12;
      const tail=sample([f]);
      time.cooldown=0;
      const mixed=sample([foe(1050,1100,.46),foe(980,1190),foe(980,1245)]);
      time.cooldown=0;
      phase4j.solids=[{kind:'rock',x:1030,y:1100,r:15}];phase4jInvalidateGeometry();
      const blocked=sample([foe(1080,1100)]);
      phase4j.solids=[];phase4jInvalidateGeometry();
      c.atCoop=true;
      const squad=Array.from({length:8},(_,i)=>({...c,id:21+i,equipment:[],trainingLevel:3,atCoop:true}));
      chicks=squad;
      for(const chick of squad){
        if(!phase5EquipItem(chick,phase5AddItem('timeslow',3).uid)||!phase5DispatchChick(chick))throw Error('stacked kit');
        Object.assign(chick,{x:980,y:1100});
      }
      const moving=foe(1040,1100);foxes=[moving];
      let count=0,free=0,longest=0,span=0;
      while(count++<180){
        elapsed+=1/60;
        phase5UpdateGearCombat(1/60);
        // Match normal fox stun countdown; freeze positions to keep the
        // fixture inside every piece of gear's maximum overlapping range.
        moving.stunnedFor=Math.max(0,moving.stunnedFor-1/60);
        if(moving.stunnedFor>0){longest=Math.max(longest,++span);}
        else{free++;span=0;}
      }
      return {overlap,early,tail,mixed,blocked,stack:{free,longest}};
    });
    assert.deepEqual(got.overlap,{stun:[39],cd:0,controls:0,cue:'frost'},JSON.stringify(got));
    assert.deepEqual(got.early,{stun:[28],cd:0,controls:0,cue:null});
    assert.deepEqual(got.tail,{stun:[37],cd:4.5,controls:1,cue:'timeslow'});
    assert.deepEqual(got.mixed,{stun:[46,37,0],cd:4.5,controls:1,cue:'timeslow'});
    assert.deepEqual(got.blocked,{stun:[0],cd:0,controls:0,cue:null});
    assert.ok(got.stack.free>=45&&got.stack.longest<=37,JSON.stringify(got.stack));
    assert.deepEqual(errors,[]);
    console.log('Time Buffer follows frost instead of spending its cooldown on redundant stun',got);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
