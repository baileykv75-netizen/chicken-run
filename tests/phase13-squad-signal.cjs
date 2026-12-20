// Real Canvas and combat gear: protect a true support action from same-tick
// shots, not by introducing new cooldowns or attacks.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const w of [390,1000]){
    const page=await browser.newPage({viewport:{width:w,height:740},deviceScaleFactor:w===390?3:1,isMobile:w===390,hasTouch:w===390});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);});
    await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    const result=await page.evaluate(()=>{
      const start=ids=>{
        phase6Input.value='FARM-PR-02';soundEnabled=false;
        document.querySelector('#startButton').click();
        phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
        const chick=chicks[0];
        foxes.length=0;elapsed=2;
        for(const id of ids){
          if(!phase5EquipItem(chick,phase5AddItem(id).uid))throw Error('fixture could not equip '+id);
        }
        if(!phase5DispatchChick(chick))throw Error('fixture could not dispatch');
        Object.assign(player,{x:1100,y:1100});Object.assign(chick,{x:1040,y:1100});
        updateCamera(0,true);
        return chick;
      };
      const render=c=>phase10SquadSignals.get(c)?.item||null;
      const enemy=(x,y)=>{phase5SpawnThreat('normal',false,{x,y});return foxes.at(-1);};
      let chick=start(['armor','rotary']);
      let fox=enemy(1132,1100);
      const hp=fox.health;
      phase5UpdateGearCombat(1/60);
      const channels=[];
      const ellipse=context.ellipse;
      context.ellipse=function(x,y,...args){
        if(context.strokeStyle.toLowerCase()==='#edcb78')channels.push([x,y]);
        return ellipse.call(this,x,y,...args);
      };
      try{draw();}finally{delete context.ellipse;}
      const guard={item:render(chick),handled:phase5RoleStats.guards,actual:Math.round((hp-fox.health)*10)/10,
        sourceRing:channels.some(([x,y])=>x===chick.x&&y===chick.y+6),
        wardRing:channels.some(([x,y])=>x===player.x&&y===player.y+9),
        separate:Math.abs(phase5RolePings[0].y-phase5RolePings[1].y)>=18};
      // Another actual target dies before the stronger cue finishes.
      fox.health=1;
      const rotary=phase5Arsenal.items.find(item=>item.id==='rotary');
      phase5GearActive(chick,rotary);
      const finisher={item:render(chick),ended:fox.dead,kills:phase5RoleStats.kills,
        captions:phase5RolePings.filter(e=>e.label.includes('小鸡击退')).length};
      // A rapid repeated kill should still count, but not duplicate nearby text.
      const second=enemy(1160,1100);second.health=1;
      phase5GearActive(chick,rotary);
      finisher.second=second.dead;
      finisher.total=phase5RoleStats.kills;
      finisher.stillOne=phase5RolePings.filter(e=>e.label.includes('小鸡击退')).length;
      elapsed+=.36;enemy(1140,1100);
      phase5GearActive(chick,rotary);
      const frees=render(chick)==='rotary';
      const prior=chick;
      chick=start(['frost','rotary']);
      fox=enemy(1132,1100);
      phase4gMakeElite(fox,'charger');fox.phase4gMode='windup';fox.phase4gClock=.4;
      phase5UpdateGearCombat(1/60);
      const frost={item:render(chick),handled:phase5RoleStats.interrupts,chasing:phase5RoleStats.punishes,
        separate:Math.abs(phase5RolePings[0].y-phase5RolePings[1].y)>=18,
        recovered:fox.phase4gMode==='recover',cleared:render(prior)===null};
      const loc={x:1100,y:1030};
      phase5RolePings.length=0;
      for(let i=0;i<8;i++)phase5RolePing(loc,'普通追击','#cc8',null);
      const maxAtLocation=phase5RolePings.length;
      phase5RolePing(loc,'打断','#adf',null,true);
      const protectedCue=phase5RolePings.length===4&&phase5RolePings.some(p=>p.label==='打断');
      phase5RolePing(loc,'送走追兵','#dea',null,true);
      const protectedCap=phase5RolePings.length===4&&phase5RolePings.some(p=>p.label==='打断')&&
        phase5RolePings.some(p=>p.label==='送走追兵');
      return {guard,finisher,frees,frost,maxAtLocation,protectedCue,protectedCap};
    });
    assert.deepEqual(result.guard,{item:'armor',handled:1,actual:19.5,sourceRing:true,wardRing:true,separate:true});
    assert.deepEqual(result.finisher,{item:'armor',ended:true,kills:1,captions:1,second:true,total:2,stillOne:1});
    assert.equal(result.frees,true,'regular actions should be seen after a short support beat');
    assert.deepEqual(result.frost,{item:'frost',handled:1,chasing:1,separate:true,recovered:true,cleared:true});
    assert.equal(result.maxAtLocation,3);assert(result.protectedCue&&result.protectedCap);
    assert.deepEqual(errors,[]);
    console.log(w+'px squad signal: original hit/count, both support rings, interrupt outranks fire, real final hits and bounded text',result);
    await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
