// Run against the game with the same GAME_URL and CHROMIUM_PATH as phase6-release.
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1280,height:800}});
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765/');
    await page.fill('#phase6Seed','SKILL-08');
    await page.click('#startButton');
    const report = await page.evaluate(() => {
      const check = (condition, info) => { if (!condition) throw Error(info); };
      const fresh = weapon => {
        selectedWeapon = weapon;
        resetGame();
        state = 'playing';
        phase4j.solids = [];
        phase4j.mud = [];
        foxes = [];
        player.level = 8;
      };
      const ids = cards => cards.map(c => c.id);
      const at = distance => ({x:player.x+distance,y:player.y,radius:12,speed:0,health:10000,
        maxHealth:10000,stunnedFor:0,hitFlash:0,type:'normal',xp:1,dead:false,carrying:null});
      const button = id => ui.upgradeChoices.querySelector('[data-upgrade="' + id + '"]');
      const forceOffer = id => {
        showUpgradeChoices();
        const pool = [...weaponUpgrades(), ...commonUpgrades(), ...availableMechanismSkills()];
        renderUpgradeChoices([pool.find(c => c.id === id)]);
        button(id).click();
      };
      let hands = 0;
      for (const weapon of ['sword','spear','hammer']) {
        for (const evolved of [false,true]) {
          fresh(weapon);
          if (evolved) activateGunWorldline();
          for (const capped of [false,true]) {
            if (capped) {
              for (const card of availableMechanismSkills()) setSkillLevel(card.id,card.maxLevel);
              Object.assign(player,{attackInterval:0.21,armor:0.6,doubleSlashChance:0.75,revolverTargets:7,spearCount:5});
            }
            for (let n=0;n<40;n++) {
              const first = buildUpgradeChoices();
              const second = buildUpgradeChoices(new Set(ids(first)));
              const pool = [...availableMechanismSkills(),...weaponUpgrades(),...commonUpgrades()].filter(stage4bCanImprove);
              const offered = [...first,...second];
              check(new Set(ids(first)).size === 3 && new Set(ids(second)).size === 3,'duplicate in hand');
              const fork=ids(first).includes('cold-mastery')&&ids(first).includes('end-cold-weapons');
              if(fork){
                check(ids(first).slice(0,2).join()===ids(second).slice(0,2).join()&&first[2].id!==second[2].id,'bad weapon fork reroll');
              }else {
                const eligible=pool.filter(c=>c.id!=='cold-mastery'&&c.id!=='end-cold-weapons');
                check(new Set(ids(offered)).size === Math.min(6,eligible.length),'stale reroll: '+ids(offered));
              }
              check(offered.every(c => stage4bCanImprove(c)), 'capped choice');
              check(first.some(c => ['health','armor','speed','brucie','knife-shield'].includes(c.id)), 'no recovery or control');
              check(offered.every(c => !/undefined|NaN/.test(JSON.stringify(stage4bCardInfo(c)))),'invalid preview');
              hands += 2;
            }
          }
        }
        fresh(weapon);
        setSkillLevel('break-cauldron',1);
        stage4cChargeCauldron(20);
        showUpgradeChoices();
        const before = stage4bLastChoices.slice();
        ui.rerollButton.click();
        check(before[0] === stage4bLastChoices[0] && before[1] === stage4bLastChoices[1] &&
          before[2] !== stage4bLastChoices[2], 'lost or shuffled route');
        button(stage4bLastChoices[2]).click();
        check(!player.overlimitChosen && player.cauldronReady,'defer route');
        showUpgradeChoices();
        button(before[1]).click();
        check(player.overlimitRoute === before[1] && !player.cauldronReady && !stage4cOverlimitDefinitions().length,'route exclusivity');
      }
      fresh('sword');
      phase5.carried = {route:'cover'};
      check(ids(buildUpgradeChoices()).includes('armor'),'return-trip offer');
      phase5.carried = null;
      foxes = [{...at(50),carrying:chicks[0]}];
      player.health = 18;
      showUpgradeChoices();
      check(button('health') && button('brucie'),'no rescue/triage choice');
      const stale = button('health');
      const old = stage4bLastChoices.slice();
      ui.rerollButton.click();
      const rolled = stage4bLastChoices.slice();
      ui.rerollButton.click();
      rerollUpgradeChoices();
      stale.click();
      check(state === 'upgrading' && ui.rerollButton.disabled && ui.rerollCount.textContent === '0/1' &&
        rolled.join() === stage4bLastChoices.join() && rolled.every(id=>!old.includes(id)),'reroll accounting');
      check(player.health === 18 && !stage4dCurrentRecords().length,'stale selection applied');
      button(rolled[0]).click();
      check(state === 'playing' && stage4dCurrentRecords().length === 1,'one pick per level');
      foxes = [];
      forceOffer('brucie');
      check(stage4dCurrentRecords().find(c=>c.id==='brucie').description.includes('14'),'wrong codex rank');
      forceOffer('knife-shield');
      check(player.stage4dWatchPartners && player.knifeShieldCharges === 1,'combination did not activate');

      check(stage4dCurrentRecords().find(c=>c.id==='brucie').description.includes('8 秒'),'stale combo cooldown');

      fresh('sword');
      forceOffer('break-cauldron');
      const carrier = at(45), captive = chicks[0];
      captive.atCoop = false;
      carrier.xp = 0;
      foxes = [carrier];
      function grab() { carrier.carrying = captive; captive.carriedBy = carrier; }
      grab();
      damageFox(carrier,5,{x:1,y:0},0,0.8);
      check(!carrier.carrying && !player.cauldronEnergy,'stagger must not earn kill bonus');
      grab();
      damageFox(carrier,20000,{x:1,y:0},0);
      check(player.cauldronEnergy===3,'carrier defeat charge');
      stage4cChargeCauldron(2);
      updateHud(true);
      check([ui.cauldronPill.title,stage4e3CauldronToast.textContent,stage4dCurrentRecords()[0].description]
        .every(text=>text.includes('击败叼鸡狐额外 +2')),'inconsistent rules');

      fresh('hammer');
      check(stage4e3CauldronToast.classList.contains('hidden'),'stale cauldron notice');
      player.x=phase5Coop().x+330;
      check(!phase5NearCoop(),'opening fixture must be outside coop');
      gainExperience(60);
      const expected = stage4e2PendingUpgrades + 1;
      check(expected >= 3,'multi-level fixture');
      for (let i=0;i<expected;i++) {
        check(state === 'upgrading' && !ui.rerollButton.disabled && ui.rerollCount.textContent === '1/1','unpaused or spent queue');
        ui.rerollButton.click();
        button(stage4bLastChoices[0]).click();
        check(state === 'playing','single draft click must not open another');
        stage4e2OpenNextUpgrade();
        check(state === 'playing','no automatic follow-up in the field');
        if(i===0) Object.assign(player, phase5Coop());
        homecoming72SyncDraft();
        if(i+1<expected) {
          check(!homecoming72Draft.hidden,'banked choice should be visible in coop');
          homecoming72Draft.click();
        }
      }
      check(state === 'playing' && !stage4e2PendingUpgrades &&
        Object.values(player.stage4dAcquired).reduce((a,b)=>a+b,0) === expected,'lost level');
      fresh('sword');
      attackTimer = player.attackInterval/2;
      const previous = player.attackInterval;
      forceOffer('rate');
      check(player.attackInterval < previous && Math.abs(attackTimer - player.attackInterval/2) < 1e-8,'remaining cooldown');
      const target = at(62);
      foxes = [target];
      update(attackTimer-0.001);
      check(target.health === 10000,'free attack');
      update(0.002);
      check(target.health < 10000 && Math.abs(attackTimer-player.attackInterval) < 1e-8,'first attack after cooldown');

      // Run actual attack ticks, not just tooltip assertions. Bare spear is
      // flight-limited, while a sufficiently fast return or rifle is not.
      const cadence = (mode, tier, hz) => {
        fresh('spear');
        spawnTimer = 999;
        if (mode === 'fast') {
          for (let n=0;n<7;n++) weaponUpgrades().find(c=>c.id==='spear-return-force').apply();
        } else if (mode === 'rifle') activateGunWorldline();
        const rate = commonUpgrades().find(c=>c.id==='rate');
        if (mode === 'bare') check(!stage4bCanImprove(rate),'unusable flight-limited rate');
        for (let n=0;n<tier;n++) {
          if (mode !== 'bare') check(stage4bCanImprove(rate),'valid acceleration hidden '+mode);
          // Also exercise old builds which already own a now-hidden card.
          rate.apply();
        }
        const dummy = at(145);
        foxes = [dummy];
        attackTimer = 0;
        player.dashEvery = 0;
        const frames = [];
        for (let n=0;n<hz*5 && frames.length<4;n++) {
          dummy.x = player.x+145;dummy.y = player.y;
          const throws = player.spearThrows;
          update(1/hz);
          if (player.spearThrows > throws) frames.push(n);
        }
        check(frames.length === 4 && dummy.health < 10000,'missed real attacks '+mode);
        return (frames[3]-frames[0])/(3*hz);
      };
      const cadenceMs = {};
      for (const hz of [30,60,120]) {
        for (const mode of ['bare','fast','rifle']) {
          const timings = [0,1,2,3].map(n=>Math.round(1000*cadence(mode,n,hz)));
          check(timings.slice(1).every((t,i)=>mode==='bare' ? t===timings[i] : t<timings[i]),
            'cadence regression '+mode+' '+hz+' '+timings);
          if (hz===60) cadenceMs[mode] = timings;
        }
      }

      // A pending follow-up belongs to the current player and simulation,
      // not a timeout that can damage a new run or a newly evolved weapon.
      for (const next of ['normal','restart','evolve']) {
        fresh('sword');
        player.doubleSlashChance = 1;
        let victim = at(48);
        foxes = [victim];
        check(performWeaponAttack(),'failed to start slash');
        if (next === 'restart') {
          fresh('sword');victim = at(48);foxes = [victim];
        } else if (next === 'evolve') activateGunWorldline();
        attackTimer = 1;
        const hp = victim.health;
        update(0.05);
        check(victim.health === hp,'instant duplicate hit');
        update(0.05);
        check(next === 'normal' ? victim.health < hp : victim.health === hp,'stale double slash '+next);
      }

      fresh('spear');
      player.attackInterval = 0.3;
      forceOffer('spear-return-force');
      check(player.attackInterval === 0.3,'spear return slowed attack');
      stage4cApplyOverlimit('spear-dragon');
      check(player.attackInterval === 0.3,'overlimit slowed attack');
      const x = player.x;
      const edge = x + player.dashDistance + 35;
      phase4j.solids = [{kind:'rock',x:edge,y:player.y,r:12}];
      phase4j.mud = [];
      performSpearDash({x:1,y:0});
      check(player.x < edge && phase4jClear(player.x, player.y, player.radius || 18),'dash crossed rock');
      fresh('spear');
      activateGunWorldline();
      player.dashEvery = 0;
      for (let count=1;count<=6;count++) {
        player.spearCount = count;
        const victim = at(stage4bRifleRange()-1);
        foxes = [victim];
        check(performRifleAttack() && victim.health < 10000,'volley missed center: '+count);
        const volley = stage4eSpearVolleyDirections({x:1,y:0},count);
        const oldTotal = (count%2 ? 1 : 0) + (count-count%2)*player.spearSideDamage;
        check(Math.abs(volley.reduce((sum,v)=>sum+v.multiplier,0)-oldTotal)<1e-9,'unbudgeted damage');
      }
      return {hands, expected, volleyCounts:6, cadenceMs};
    });
    console.log('skill selection and weapon growth',report);

    await page.evaluate(() => {
      selectedWeapon='sword';resetGame();state='playing';player.level=8;player.health=25;
      setSkillLevel('knife-shield',1);
      showUpgradeChoices();
      const pool = [...availableMechanismSkills(),...weaponUpgrades(),...commonUpgrades()];
      renderUpgradeChoices(['sword-double','brucie','health'].map(id=>pool.find(c=>c.id===id)));
    });
    for (const [width,height] of [[1280,800],[360,640],[320,568],[568,320],[844,390]]) {
      await page.setViewportSize({width,height});
      assert.ok(await page.evaluate(() => {
        const modal = ui.upgradePanel;
        return modal.scrollWidth <= modal.clientWidth && modal.scrollHeight <= modal.clientHeight &&
          Array.from(ui.upgradeChoices.children).every(c => c.scrollWidth <= c.clientWidth && c.scrollHeight <= c.clientHeight);
      }), 'skill layout overflow at '+width);
    }
    await page.locator('[data-upgrade="health"]').click();
    assert.deepEqual(await page.evaluate(()=>[state,player.health,player.maxHealth]),['playing',60,125]);
    // A kill and a heavy hit in the same simulation step: XP cannot suppress
    // the egg drop or show a health prediction from before the collision.
    const sameTick = await page.evaluate(() => {
      selectedWeapon='sword';resetGame();state='playing';phase4j.solids=[];phase4j.mud=[];
      player.x+=389;player.invulnerableFor=0;attackTimer=0;
      phase5.deliveries=3;phase5.carried={route:'short'};
      const fox={x:player.x+15,y:player.y,radius:12,speed:0,health:1,maxHealth:10,stunnedFor:0,
        hitFlash:0,type:'normal',xp:5,dead:false,carrying:null};
      const bx=player.x-23;
      foxes=[fox,{...fox,x:bx,type:'brute',health:200,maxHealth:200,
        phase8BruteTell:{x:bx,y:player.y,dx:1,dy:0,left:.008}}];
      update(.012);
      return {state,drop:!!phase5.dropped,hit:player.health<100,
        banked:stage4e2PendingUpgrades};
    });
    assert.deepEqual(sameTick,{state:'playing',drop:true,hit:true,banked:1});
    await page.evaluate(()=>{
      // Hit and drop resolve before presenting the banked choice at the coop.
      phase5.dropped=null;Object.assign(player,phase5Coop());homecoming72SyncDraft();
    });
    await page.locator('#homecoming72Draft').click();
    assert.ok(await page.evaluate(()=>ui.upgradePanel.querySelector('p').textContent.includes(Math.ceil(player.health)+'/')));
    const modalState = () => page.evaluate(()=>[
      state,...['upgradePanel','pausePanel','buildPanel','resultPanel'].filter(id=>!ui[id].classList.contains('hidden'))
    ]);
    await page.evaluate(()=>{
      const stale = {'chick-awaken':{id:'chick-awaken',name:'不可被抓',rarity:'旧版'}, 'chicken-hill':null,
        'break-cauldron':{id:'break-cauldron',name:'助我破鼎',rarity:'机制',description:'救鸡额外 +2'}};
      localStorage.setItem(STAGE4D_SEEN_KEY,JSON.stringify({...stage4dReadSeen(),...stale}));
    });
    await page.click('#buildButton');
    assert.deepEqual(await modalState(),['upgrading','buildPanel']);
    const ledger = await page.locator('#codexList').innerText();
    assert.ok(!/不可被抓|历练|觉醒|救鸡额外/.test(ledger) && ledger.includes('击败叼鸡狐额外 +2'));
    assert.ok(await page.evaluate(()=>{
      const before = stage4bLastChoices.join();
      ui.rerollButton.click();
      ui.upgradeChoices.children[0].click();
      return !stage4bRerollUsed && state==='upgrading' && stage4bLastChoices.join()===before;
    }),'hidden controls spent a level');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Space');
    assert.deepEqual(await modalState(),['upgrading','upgradePanel']);
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    assert.ok(await page.evaluate(()=>document.activeElement===ui.upgradeChoices.children[1]));
    await page.keyboard.press('Enter');
    assert.deepEqual(await modalState(),['playing']);
    await page.click('#pauseButton');
    await page.click('#pauseCodexButton');
    await page.keyboard.press('Escape');
    assert.deepEqual(await modalState(),['paused','pausePanel']);
    await page.click('#restartFromPauseButton');
    assert.deepEqual(await page.evaluate(()=>[
      stage4e2PendingUpgrades,stage4dCurrentRecords().length,stage4bRerollUsed,player.gunMode,player.overlimitChosen
    ]),[0,0,false,false,false]);
    await page.click('#buildButton');
    await page.keyboard.press('Escape');
    assert.deepEqual(await modalState(),['playing']);
    assert.deepEqual(errors,[]);
    console.log('skill layouts, hit/drop timing, codex, focus and restart passed');
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
