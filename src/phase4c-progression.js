// Phase 4C: cauldron progression and first weapon overlimit branches.
ui.cauldronPill = document.querySelector('#cauldronPill');
ui.cauldronEnergy = document.querySelector('#cauldronEnergy');

const STAGE4C_CAULDRON_GOAL = 20;
const STAGE4C_CAULDRON_RULES = '击败蛮力狐 +3，其余狐狸 +1；击败叼鸡狐额外 +2';
const STAGE4C_CAULDRON_DESC = STAGE4C_CAULDRON_RULES + '。攒满 20 点鼎火，下次升级可选一条超限路线。';
let stage4cDelayedSlams = [];

const stage4cProgressionResetBase = resetGame;
resetGame = function resetStage4cProgression() {
  stage4cDelayedSlams = [];
  stage4cProgressionResetBase();
};

function stage4cChargeCauldron(amount) {
  if (!player || skillLevel('break-cauldron') <= 0 || player.overlimitChosen) return;
  player.cauldronEnergy = Math.min(STAGE4C_CAULDRON_GOAL, (player.cauldronEnergy || 0) + amount);
  if (player.cauldronEnergy >= STAGE4C_CAULDRON_GOAL && !player.cauldronReady) {
    player.cauldronReady = true;
    addParticles(player.x, player.y, '🔥', 8);
    addParticles(player.x, player.y, '鼎', 3);
    playTone(980, 0.2, 0.05, 'triangle');
  }
}

const stage4cProgressionDefeatFoxBase = defeatFox;
defeatFox = function defeatStage4cFox(fox) {
  if (fox.dead) return;
  const carriedRescue = Boolean(fox.carrying);
  const wasStunned = (fox.stunnedFor || 0) > 0;
  const x = fox.x;
  const y = fox.y;
  const type = fox.type;
  stage4cChargeCauldron((type === 'brute' ? 3 : 1) + (carriedRescue ? 2 : 0));
  stage4cProgressionDefeatFoxBase(fox);

  if (player?.overlimitRoute === 'sword-chase' && (player.chaseLightCooldown || 0) <= 0) {
    const target = nearestFoxToPoint(x, y, 230);
    if (target) {
      player.chaseLightCooldown = 0.12;
      const direction = normalized(target.x - x, target.y - y);
      damageFox(target, player.attackDamage * 0.58, direction, player.knockback * 0.6);
      dashTrails.push({ x1: x, y1: y, x2: target.x, y2: target.y, life: 0.16 });
    }
  }

  if (player?.overlimitRoute === 'hammer-control' && wasStunned) {
    for (const nearby of foxes) {
      if (nearby.dead || nearby.health <= 0) continue;
      const dx = nearby.x - x;
      const dy = nearby.y - y;
      if (dx * dx + dy * dy <= 110 ** 2) {
        nearby.stunnedFor = Math.max(nearby.stunnedFor || 0, 0.42);
      }
    }
  }
};

function stage4cApplyOverlimit(route) {
  player.overlimitRoute = route;
  player.overlimitChosen = true;
  player.cauldronReady = false;
  player.cauldronEnergy = STAGE4C_CAULDRON_GOAL;

  if (route === 'sword-ring') {
    player.attackRange *= 1.12;
    if (player.gunMode) player.revolverTargets = Math.min(7, (player.revolverTargets || 3) + 2);
  } else if (route === 'sword-chase') {
    player.attackInterval = Math.max(0.22, player.attackInterval * 0.88);
  } else if (route === 'spear-sun') {
    player.maxPierce += 3;
    player.damageOut *= 1.12;
    player.damageBack *= 1.12;
  } else if (route === 'spear-dragon') {
    player.dashEvery = Math.min(player.dashEvery || 4, 3);
    player.dashDistance *= 1.18;
    player.doubleDash = true;
  } else if (route === 'hammer-sky') {
    player.attackDamage *= 1.12;
    player.secondarySlam = true;
  } else if (route === 'hammer-control') {
    player.stunDuration += 0.42;
    player.knockback *= 1.12;
  }

  setSkillLevel(route, 1);
  addParticles(player.x, player.y, '⚡', 10);
  playTone(1080, 0.22, 0.055, 'sawtooth');
}

function stage4cOverlimitDefinitions() {
  if (!player?.cauldronReady || player.overlimitChosen) return [];
  if (player.weapon === 'sword') {
    return [
      {
        id: 'sword-ring', icon: '⭕', rarity: '超限', maxLevel: 1,
        name: '无死角',
        description: () => {const ring=stage4bRingPreview();return ring.text+'。'+ring.effect;},
        apply: () => stage4cApplyOverlimit('sword-ring'),
      },
      {
        id: 'sword-chase', icon: '✨', rarity: '超限', maxLevel: 1,
        name: '追光',
        description: () => '击败狐狸后，剑光自动追击附近下一只目标',
        apply: () => stage4cApplyOverlimit('sword-chase'),
      },
    ];
  }
  if (player.weapon === 'spear') {
    return [
      {
        id: 'spear-sun', icon: '☀️', rarity: '超限', maxLevel: 1,
        name: '贯日',
        description: () => {const route=stage4bSpearLimitPreview('spear-sun');return route.text+'。'+route.effect;},
        apply: () => stage4cApplyOverlimit('spear-sun'),
      },
      {
        id: 'spear-dragon', icon: '🐉', rarity: '超限', maxLevel: 1,
        name: '游龙',
        description: () => {const route=stage4bSpearLimitPreview('spear-dragon');return route.text+'。'+route.effect;},
        apply: () => stage4cApplyOverlimit('spear-dragon'),
      },
    ];
  }
  return [
    {
      id: 'hammer-sky', icon: '🌋', rarity: '超限', maxLevel: 1,
      name: '天崩',
      description: () => {const route=stage4bHammerLimitPreview('hammer-sky');return route.text+'。'+route.effect;},
      apply: () => stage4cApplyOverlimit('hammer-sky'),
    },
    {
      id: 'hammer-control', icon: '🔔', rarity: '超限', maxLevel: 1,
      name: '镇场',
      description: () => {const route=stage4bHammerLimitPreview('hammer-control');return route.text+'。'+route.effect;},
      apply: () => stage4cApplyOverlimit('hammer-control'),
    },
  ];
}

const stage4cProgressionSkillDefinitionsBase = currentSkillDefinitions;
currentSkillDefinitions = function currentStage4cSkills() {
  const definitions = stage4cProgressionSkillDefinitionsBase();
  definitions.push({
    id: 'break-cauldron',
    icon: '🏺',
    rarity: '机制',
    maxLevel: 1,
    minPlayerLevel: 4,
    name: '助我破鼎',
    description: () => STAGE4C_CAULDRON_DESC,
    apply: () => {
      setSkillLevel('break-cauldron', 1);
      player.cauldronEnergy = 0;
      player.cauldronReady = false;
      addParticles(player.x, player.y, '🏺', 6);
    },
  });
  return definitions.concat(stage4cOverlimitDefinitions());
};

const stage4cProgressionBuildChoicesBase = buildUpgradeChoices;
buildUpgradeChoices = function buildStage4cUpgradeChoices(excludedIds = new Set()) {
  if (player?.cauldronReady && !player.overlimitChosen) {
    const routes = stage4cOverlimitDefinitions();
    // Routes are mutually exclusive. Keep both visible and stable; the third
    // card is an explicit way to postpone the decision without losing it.
    const pool = [...weaponUpgrades(), ...commonUpgrades()]
      .filter(card => stage4bCanImprove(card) && !excludedIds.has(card.id));
    const extra = stage4bSupportPick(pool, stage4bDraftContext());
    return extra ? [...routes, extra] : routes;
  }
  const choiceContext=stage4bDraftContext();
  const explicitDraft=(typeof stage4e2OpeningUpgrade==='boolean'&&stage4e2OpeningUpgrade)||
    (state==='upgrading'&&excludedIds.has('cold-mastery')&&excludedIds.has('end-cold-weapons'));
  const atCoop=explicitDraft&&typeof homecoming72LiveDraftWindow==='function'&&homecoming72LiveDraftWindow()==='coop';
  // Explicit coop drafting can still offer the weapon fork during a rescue
  // or at low HP; the third card retains context-sensitive emergency help.
  // The current choice was already popped from the queue, but later levels
  // may still be banked. A batch reaching six must not erase the Lv.5 fork.
  const draftLevel=player?.level-(typeof stage4e2PendingUpgrades==='number'?stage4e2PendingUpgrades:0);
  if(draftLevel>=5&&(draftLevel-5)%3===0&&!player.gunMode&&!player.phase10ColdPledge
      &&(atCoop||(!choiceContext.rescue&&!choiceContext.hurt))){
    const fork=availableMechanismSkills().filter(c=>['cold-mastery','end-cold-weapons'].includes(c.id));
    if(fork.length===2){
      const pool=[...commonUpgrades().filter(c=>['health','armor','speed'].includes(c.id)),...availableMechanismSkills().filter(c=>c.id==='brucie'||c.id==='knife-shield')]
        .filter(card=>stage4bCanImprove(card)&&!excludedIds.has(card.id));
      const extra=stage4bSupportPick(pool,choiceContext);
      return extra?[...fork.reverse(),extra]:fork.reverse();
    }
  }
  return stage4cProgressionBuildChoicesBase(excludedIds);
};

const stage4cProgressionSpearDashBase = performSpearDash;
performSpearDash = function performStage4cSpearDash(direction) {
  stage4cProgressionSpearDashBase(direction);
  if (!player.doubleDash) return;

  const startX = player.x;
  const startY = player.y;
  const secondDistance = player.dashDistance * 0.58;
  const dash = { x: startX, y: startY };
  phase4jMoveEntity(dash, startX + direction.x * secondDistance,
    startY + direction.y * secondDistance, player.radius || 18);
  const endX = dash.x, endY = dash.y;
  if (endX === startX && endY === startY) return;
  for (const fox of foxes) {
    if (fox.dead || fox.health <= 0) continue;
    if (pointSegmentDistance(fox.x, fox.y, startX, startY, endX, endY) <= fox.radius + 12) {
      damageFox(fox, player.dashDamage * 0.72, direction, player.knockback, 0.12);
    }
  }
  player.x = endX;
  player.y = endY;
  dashTrails.push({ x1: startX, y1: startY, x2: endX, y2: endY, life: 0.22 });
};

const stage4cProgressionHammerResolveBase = resolveHammerAttack;
resolveHammerAttack = function resolveStage4cOverlimitHammer() {
  const {x:centerX,y:centerY}=phase13HammerLanding(player);
  stage4cProgressionHammerResolveBase();
  if (player.secondarySlam) {
    const offset=Math.hypot(centerX-player.x,centerY-player.y);
    const dx=offset?(centerX-player.x)/offset:0,dy=offset?(centerY-player.y)/offset:0;
    const clear=phase14TraceLength(player.x,player.y,dx,dy,offset);
    stage4cDelayedSlams.push({
      x:player.x+dx*clear,
      y:player.y+dy*clear,
      echoOwner:player,
      radius: player.slamRadius * 1.18,
      delay: 0.42,
      damage: player.attackDamage * 0.48,
    });
  }
};

function stage4cUpdateDelayedSlams(deltaTime) {
  for (const slam of stage4cDelayedSlams) {
    slam.delay -= deltaTime;
    if (slam.delay > 0 || slam.done) continue;
    slam.done = true;
    hammerSlams.push({ x: slam.x, y: slam.y, radius: slam.radius, life: 0.3, maxLife: 0.3 });
    const wasBatch=stage4cBatchDamage;
    stage4cBatchDamage = true;
    for (const fox of foxes) {
      if (fox.dead || fox.health <= 0) continue;
      const dx = fox.x - slam.x;
      const dy = fox.y - slam.y;
      if (dx * dx + dy * dy <= (slam.radius + fox.radius) ** 2) {
        damageFox(fox, slam.damage, normalized(dx, dy), player.knockback * 0.65, 0.16, slam);
      }
    }
    stage4cBatchDamage = wasBatch;
    addParticles(slam.x, slam.y, '💥', 5);
  }
  stage4cDelayedSlams = stage4cDelayedSlams.filter((slam) => !slam.done);
}

const stage4cProgressionUpdateBase = update;
update = function updateStage4cProgression(deltaTime) {
  if (state === 'playing' && player?.followupSlashFor > 0) {
    player.followupSlashFor -= deltaTime;
    if (player.followupSlashFor <= 1e-8) {
      player.followupSlashFor = 0;
      if (player.weapon === 'sword' && !player.gunMode) performSwordAttack(true);
    }
  }
  stage4cProgressionUpdateBase(deltaTime);
  if (!player) return;
  player.chaseLightCooldown = Math.max(0, (player.chaseLightCooldown || 0) - deltaTime);
  if (state === 'playing') stage4cUpdateDelayedSlams(deltaTime);
};

const stage4cProgressionUpdateHudBase = updateHud;
updateHud = function updateStage4cProgressionHud() {
  stage4cProgressionUpdateHudBase();
  if (!player || !ui.cauldronPill || !ui.cauldronEnergy) return;
  const unlocked = skillLevel('break-cauldron') > 0;
  ui.cauldronPill.classList.toggle('hidden', !unlocked);
  if (!unlocked) return;
  ui.cauldronEnergy.textContent = player.overlimitChosen
    ? '超限'
    : player.cauldronReady
      ? '已满'
      : `${Math.floor(player.cauldronEnergy || 0)}/${STAGE4C_CAULDRON_GOAL}`;
};
