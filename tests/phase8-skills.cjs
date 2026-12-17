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
    await page.click('#startButton');
    const report = await page.evaluate(() => {
      const check = (condition, info) => { if (!condition) throw Error(info); };
      const fresh = weapon => {
        selectedWeapon = weapon;
        resetGame();
        state = 'playing';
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
              check(new Set(ids(offered)).size === Math.min(6,pool.length),'stale reroll: '+ids(offered));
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

      fresh('hammer');
      gainExperience(15);
      const expected = stage4e2PendingUpgrades + 1;
      check(expected >= 3,'multi-level fixture');
      for (let i=0;i<expected;i++) {
        check(state === 'upgrading' && !ui.rerollButton.disabled && ui.rerollCount.textContent === '1/1','unpaused or spent queue');
        ui.rerollButton.click();
        button(stage4bLastChoices[0]).click();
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
      return {hands, expected, volleyCounts:6};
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
    assert.deepEqual(errors,[]);
    console.log('skill layouts and health choice passed');
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
