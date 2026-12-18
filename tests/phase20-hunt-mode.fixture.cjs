'use strict';
const assert=require('node:assert/strict');
module.exports=async function verifyOptionalHunt(b,url){
 const all=[];
  for(const [width,height,touch,mode] of [[320,740,true,'standard'],[320,740,true,'hunt'],[844,390,true,'hunt'],[1366,768,false,'hunt']]){
    const p=await b.newPage({offline:true,viewport:{width,height},hasTouch:touch,isMobile:touch});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
    await p.goto(url);
    await p.locator('#phase6Seed').fill('FARM-MEADOW');
    assert.equal(await p.locator('#phase20Mode').inputValue(),'standard');
    const selection=p.locator('#phase20Mode');
    if(touch)await selection.selectOption(mode);
    else{
      await selection.focus();
      assert.equal(await selection.evaluate(el=>el===document.activeElement),true);
      await p.keyboard.press('ArrowDown');
      assert.equal(await selection.inputValue(),'hunt','the browser must handle arrows in a focused select');
      await p.keyboard.press('ArrowUp');
      assert.equal(await selection.inputValue(),'standard');
      await p.keyboard.press('ArrowDown');
      assert.equal(await selection.inputValue(),mode);
    }
    const overflow=await p.locator('#phase20Mode').evaluate(e=>{
      const {left,right}=e.getBoundingClientRect();return left<0||right>innerWidth||e.labels[0].textContent!=='动态难度';
    });
    assert.equal(overflow,false);
    if(touch)await p.locator('#startButton').tap();else await p.locator('#startButton').click();
    const proof=await p.evaluate(({mode})=>{
      const fingerprint={egg:phase5.eggs.map(({route,x,y,bonus})=>[route,x,y,bonus]),
        ground:phase4j.solids.map(({kind,x,y,r})=>[kind,x,y,r]),seed:phase6.seed,weapon:player.weapon,opening:phase4f.pressure,score:phase5SafeCount()};
      const hunt=phase6.hunt,phase20Home=phase5Coop(),r=player.radius;
      const take=(count,route='short')=>{
        phase5.deliveries=count;phase5.runs=count+1;
        phase5.carried={route,hint:'带蛋回棚'};
      };
      take(2);
      let spot=null;
      for(let i=0;i<36&&!spot;i++){
        const a=Math.PI*i/18;
        player.x=phase20Home.x+570*Math.cos(a);player.y=phase20Home.y+570*Math.sin(a);
        if(phase4jClear(player.x,player.y,r)&&phase20MaskPlan())spot=[player.x,player.y];
      }
      if(!spot)throw Error('Cannot set up fair open lane');
      phase20MaskStep();const noEarlyHit=phase20Mask.attack===null;
      take(3);phase20MaskStep();const earlier=!!phase20Mask.attack;
      if(!hunt){take(5);phase20MaskStep();}
      const lane=phase20Mask.attack,m=PHASE20_MASK, hp=player.health;
      if(!lane)throw Error('Expected an active mask lane');
      const order={first:false,slot:2,pack:1,type:'normal'};
      phase5.cleanPush=1;phase5.cleanPushAt=elapsed;take(6,'risk');player.health=player.maxHealth;
      const overlapRefused=phase20CounterKind({route:'risk'},order,6,66)===null;
      player.x=lane.x+lane.vx*132-lane.vy*78;player.y=lane.y+lane.vy*132+lane.vx*78;
      elapsed=lane.at+m.tell+m.dash+m.exit+.03;phase20MaskStep();
      const dodge=player.health===hp&&phase20Mask.dodges===1;
      const kinds=['short','cover','risk'].map(route=>phase20CounterKind({route},order,6,66));
      player.health=player.maxHealth*.48;
      const vulnerable=phase20CounterKind({route:'risk'},order,6,66);
      player.health=player.maxHealth;
      const exhausted=phase20CounterKind({route:'risk',counterUsed:true},order,6,66);
      const oldCases=['short','cover','risk'].map(route=>phase20CounterKind({route},order,6,53));
      take(6,'risk');phase5.encounter={route:'risk'};
      phase4f.pressure=66;
      const originalCount=foxes.length;
      const point={x:spot[0],y:spot[1]};
      const spawned=phase5SpawnThreat('normal',true,point,order);
      const f=foxes.at(-1);
      const first={count:foxes.length-originalCount,converted:!!f.phase20CounterPack,kind:f.phase4gKind||null,
        hp:f.health,xp:f.xp,speed:f.speed,samePoint:f.x===point.x&&f.y===point.y,used:!!phase5.encounter.counterUsed};
      const again=phase5SpawnThreat('normal',true,point,order);
      const second=!!foxes.at(-1).phase20CounterPack;
      const ally=foxes.at(-1), countAtOrder=foxes.length;
      if(hunt){
        player.x=f.x+132;player.y=f.y;f.phase4gCooldown=0;
        phase4gUpdateElite(f,.016);
        const told=f.phase4gMode==='callTell';
        phase4gUpdateElite(f,.9);
        first.rally={told,allyHaste:ally.phase4gHasteFor,added:foxes.length-countAtOrder};
      }
      // Exercise the real branch record writer without claiming a native win.
      const prev=phase6ReadRecords(),plain=phase6ReadRecords(PHASE6_STYLE_RECORDS),night=phase6ReadRecords(PHASE20_HUNT_RECORDS);
      elapsed=180;phase6RecordVictory();
      const where={legacy:JSON.stringify(phase6ReadRecords())!==JSON.stringify(prev),
        standard:JSON.stringify(phase6ReadRecords(PHASE6_STYLE_RECORDS))!==JSON.stringify(plain),
        hunt:JSON.stringify(phase6ReadRecords(PHASE20_HUNT_RECORDS))!==JSON.stringify(night),
        headline:ui.resultBest.textContent};
      return {hunt,fingerprint,noEarlyHit,earlier,overlapRefused,dodge,kinds,vulnerable,exhausted,oldCases,spawned,again,first,second,where};
    },{mode});
    assert.equal(proof.hunt,mode==='hunt');
    assert.ok(proof.noEarlyHit&&proof.dodge&&proof.overlapRefused&&proof.spawned&&proof.again);
    assert.equal(proof.earlier,mode==='hunt');
    assert.equal(proof.vulnerable,null);assert.equal(proof.exhausted,null);
    assert.deepEqual(proof.oldCases,[null,null,null]);
    assert.deepEqual(proof.kinds,mode==='hunt'?['charger','stalker','caller']:[null,null,null]);
    assert.equal(proof.first.count,1);assert.ok(proof.first.samePoint);
    assert.equal(proof.first.converted,mode==='hunt');assert.equal(proof.first.used,mode==='hunt');
    assert.equal(proof.first.kind,mode==='hunt'?'caller':null);assert.equal(proof.second,false);
    if(mode==='hunt')assert.deepEqual(proof.first.rally,{told:true,allyHaste:2.1,added:0});
    assert.deepEqual([proof.where.legacy,proof.where.standard,proof.where.hunt],mode==='hunt'?[false,false,true]:[true,true,false]);
    assert.equal(proof.where.headline.startsWith('巡猎 · '),mode==='hunt');
    await p.locator('#phase6Replay').evaluate(b=>b.click());
    assert.equal(await p.locator('#phase20Mode').inputValue(),mode);
    assert.equal(await p.locator('#phase6Seed').inputValue(),'FARM-MEADOW');
    assert.deepEqual(errors,[]);all.push(proof);await p.close();
  }
  for(const proof of all){
    const base=all[0];assert.deepEqual(proof.fingerprint,base.fingerprint);
    assert.deepEqual([proof.first.hp,proof.first.xp,proof.first.speed],[base.first.hp,base.first.xp,base.first.speed]);
  }
  console.log('HUNT_FOCUS_EXIT=0',JSON.stringify(all.map(({hunt,earlier,kinds,dodge,first,where})=>({hunt,earlier,kinds,dodge,first,where}))));
};
