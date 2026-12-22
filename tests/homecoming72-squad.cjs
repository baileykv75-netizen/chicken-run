// Confirm that a real alternating kit can cover a live return without
// freezing the world, adding a shot, or awarding imaginary rescues.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({viewport:{width:390,height:780},offline:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[],network=[];page.on('pageerror',e=>errors.push(String(e)));
    page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
    await page.addInitScript(()=>{
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
    });
    await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    const r=await page.evaluate(()=>{
      soundEnabled=false;phase6Input.value='FARM-PR-02';document.querySelector('#startButton').click();
      function fixture({safe=6,solo=false,dropped=false,late=false,warning=false,wall=false,foreign=false,deliveries=safe-1,fire='rotary'}={}){
        resetGame();elapsed=12;soundEnabled=false;
        const gunner=chicks[0],other=phase4hCreateChick(),home=phase5Coop();
        Object.assign(other,{...home,atCoop:true,health:100,maxHealth:100});chicks.push(other);
        const support=solo?gunner:other;
        const gun=phase5AddItem(fire),ice=phase5AddItem('frost');
        if(!phase5EquipItem(gunner,gun.uid)||!phase5EquipItem(support,ice.uid)||
           !phase5DispatchChick(gunner)||!solo&&!phase5DispatchChick(support))throw Error('loadout');
        // Spawn ordinary roster safely at the coop: only the two actors
        // with real items are involved. (The solo case needs one fewer.)
        for(let i=chicks.filter(c=>c.atCoop).length;i<safe;i++)
          chicks.push({...other,id:100+i,equipment:[],atCoop:true,...home});
        phase4j.solids=wall?[{kind:'rock',x:1179,y:1300,r:17}]:[];
        phase4j.bushes=[];phase4j.mud=[];phase4jInvalidateGeometry();
        Object.assign(player,{x:1100,y:1300});Object.assign(gunner,{x:1104,y:1328});
        if(!solo)Object.assign(support,{x:1104,y:1277});
        phase5.deliveries=deliveries;phase5.carried={id:'escort-fixture',route:'short'};phase5TriggerAmbush();
        if(dropped){phase5.dropped=phase5.carried;phase5.carried=null;}
        const encounter=phase5.encounter;
        if(warning)phase13AnnouncePack(encounter,{x:1550,y:1300});
        const mark=encounter.warning;
        const fox=(x,y,order=0)=>({x,y,radius:14,type:'normal',health:200,maxHealth:200,
          stunnedFor:0,speed:100,xp:1,dead:false,target:player,phase5Ambush:true,phase6Run:phase5.runs,phase6Order:{pack:order}});
        const head=fox(1134,1300), wing=fox(1255,1300), third=fox(1245,1255), fourth=fox(1274,1300);
        const neutral=fox(1240,1315,1),old=fox(1243,1320),elite=fox(1240,1324),carrier=fox(1241,1325);
        if(foreign)head.phase6Run--;
        old.phase6Run--;elite.phase4gKind='charger';elite.phase4gMode='pursue';carrier.carrying={};
        // Keep the capture preference out of actual fire resolution; check
        // that protected/excluded candidates separately against a real relay.
        foxes=fire==='sniper'?[head,wing,third,fourth,neutral,old]:[head,wing,third,fourth,neutral,old,elite];
        if(late)phase6Tactic('紧急预警',2,true);
        const count=foxes.length;
        phase5UpdateGearCombat(.016);
        const first={stops:[wing,third,fourth,neutral,old,elite].map(f=>f.stunnedFor),
          damage:phase5RoleStats.damage,head:head.health,count:foxes.length===count,
          untouched:[wing,third,fourth,neutral,old,elite].every(f=>f.health===200),
          warning:encounter.warning===mark,clock:encounter.clock,rescues:phase5RunStats.rescued,
          relay:phase13TeamRelays,brk:phase5RunStats.relayBreaks,message:phase6.tacticMessage,
          ping:phase5RolePings.some(p=>p.label.includes('协防'))};
        foxes.push(carrier);
        const another=phase72SquadRelay(support,gunner,head);
        const receipt=phase5Debrief(false);
        return {first,another,carrierStun:carrier.stunnedFor,receipt};
      }
      const cases={live:fixture(),normal:fixture({safe:5}),final:fixture({safe:9}),solo:fixture({solo:true}),
        drop:fixture({dropped:true}),urgent:fixture({late:true}),warning:fixture({warning:true}),
        blocked:fixture({wall:true}),prior:fixture({foreign:true}),
        keptOut:fixture({safe:5,deliveries:6}), otherFire:fixture({fire:'sniper'})};
      function bench(caseName){
        resetGame();phase5.deliveries=caseName==='early'?1:6;
        const home=phase5Coop();Object.assign(player,home);
        const gunner=chicks[0],helper=phase4hCreateChick();
        Object.assign(helper,home,{atCoop:true,health:100,maxHealth:100});chicks.push(helper);
        const fit=(c,id)=>phase5EquipItem(c,phase5AddItem(id).uid);
        fit(gunner,caseName==='gravityGrenade'?'grenade':caseName==='fireMissing'?'frost':'rotary');
        if(caseName==='same'){fit(gunner,'frost');fit(helper,'radar');}
        else if(caseName==='gravitySame'){fit(gunner,'gravity');fit(gunner,'grenade');fit(helper,'radar');}
        else if(caseName==='gravityGrenade'||caseName==='gravityGun')fit(helper,'gravity');
        else fit(helper,'frost');
        phase5DispatchChick(gunner);phase5DispatchChick(helper);
        if(caseName==='down'||caseName==='fireMissing')helper.health=0;
        if(caseName==='far')helper.x=player.x+300;
        if(caseName==='empty'){helper.x=player.x+300;gunner.x=player.x+300;}
        if(caseName==='carried')helper.carriedBy={};
        if(caseName==='hurt'){helper.health=0;gunner.health=15;}
        const before=phase5.gold;phase5ShopButton.click();
        const copy=phase5ShopPanel.querySelector('.p5-squad-hint')?.textContent||'';
        if(!phase5Arsenal.shopOpen||phase5.gold!==before)throw Error('roster mutated');
        phase5ShopClose();
        return copy;
      }
      cases.bench=Object.fromEntries(['ready','early','same','down','far','carried','hurt','empty',
        'gravityGun','gravitySame','gravityGrenade','fireMissing'].map(k=>[k,bench(k)]));
      resetGame();cases.reset=phase5RunStats.relayBreaks===0;
      return cases;
    });
    assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
    const {live}=r;
    assert.deepEqual(live.first.stops,[1.05,1.05,0,0,0,0]);
    assert.equal(live.first.relay,1);assert.equal(live.first.brk,1);
    assert(live.first.count&&live.first.untouched&&live.first.warning&&live.first.ping);
    assert.equal(live.first.clock,0);assert.equal(live.first.rescues,0);
    assert.equal(live.another,false);assert.equal(live.carrierStun,0);
    assert.match(live.first.message,/双鸡协防/);assert.match(live.receipt,/协防逼停 1 次/);
    for(const key of ['normal','final','solo','drop','blocked','prior']){
      assert.equal(r[key].first.brk,0,key);
      assert(r[key].first.stops.every(n=>n===0),key);
    }
    assert.equal(r.normal.first.damage,live.first.damage);
    assert.equal(r.solo.first.relay,0);
    assert.equal(r.keptOut.first.brk,1);
    assert.equal(r.otherFire.first.brk,1);assert.equal(r.otherFire.first.head,157);
    assert.equal(r.otherFire.first.relay,0);
    assert.match(r.otherFire.receipt,/协防逼停 1 次/);
    assert.equal(r.urgent.first.message,'紧急预警');
    assert(r.warning.first.warning&&r.warning.first.brk===1&&!r.warning.first.message?.includes('双鸡'));
    assert.match(r.bench.ready,/双鸡已就位/);
    for(const k of ['gravityGun','gravitySame']){
      assert.doesNotMatch(r.bench[k],/双鸡已就位/,k);
      assert.match(r.bench[k],/另一只小鸡装爆裂榴弹/,k);
    }
    assert.match(r.bench.gravityGrenade,/双鸡已就位.*引力核心.*爆裂榴弹/);
    assert.match(r.bench.early,/不会卸掉武器/);
    assert.match(r.bench.same,/试试双鸡搭配/);
    for(const k of ['down','far','carried'])assert.match(r.bench[k],/少一只/,k);
    assert.match(r.bench.hurt,/带伤出战.*先治伤/);
    assert.match(r.bench.down,/购买装备.*控制.*冰霜/);
    assert.match(r.bench.fireMissing,/购买装备.*火力.*机铳/);
    assert.match(r.bench.empty,/没有带装备.*先给两只/);
    assert(r.reset);
    console.log('late relay: same real hit, at most two same-pack stops, warning/rescue/count unchanged; no early, solo, dropped, old or through-wall bonus',live.first);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
