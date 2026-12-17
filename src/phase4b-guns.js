// Guns offer concentrated range but can't maintain it indefinitely. This uses
// simulation time so opening a menu or taking a level doesn't refill ammo.
const PHASE10_GUN_LOAD={
  revolver:{rounds:4,reload:1.72},rifle:{rounds:3,reload:1.85},shotgun:{rounds:2,reload:1.60},
};
function phase10GunKit(){return PHASE10_GUN_LOAD[player?.gunArchetype]||PHASE10_GUN_LOAD.shotgun;}
function phase10VisibleFoe(fox){return !fox.dead&&fox.health>0&&phase4jLineClear(player.x,player.y,fox.x,fox.y,5);}
function phase10GunTarget(maxRange){
  let best=null,range2=maxRange**2;
  for(const fox of foxes){
    const d=distanceSquared(player,fox);
    if(d<=range2&&phase10VisibleFoe(fox)){best=fox;range2=d;}
  }
  return best;
}
function activateGunWorldline() {
  if (player.gunMode||player.phase10ColdPledge) return;
  setSkillLevel('end-cold-weapons', 1);
  player.gunMode = true;
  player.gunArchetype = player.weapon === 'sword' ? 'revolver' : player.weapon === 'spear' ? 'rifle' : 'shotgun';
  player.phase10Ammo=phase10GunKit().rounds;
  player.phase10ReloadAt=0;
  const originalBase = WEAPONS[player.weapon].attackInterval;
  const speedFactor = player.attackInterval / originalBase;
  const newBase = player.gunArchetype === 'revolver' ? 0.64 : player.gunArchetype === 'rifle' ? 0.86 : 1.18;
  player.attackInterval = Math.max(0.25, newBase * speedFactor);
  // Sword's pre-evolution overlimit route must also grant its revolver benefit.
  // Sword's wider cleave is translated into a wider revolver target spread.
  const inheritedFanTargets = Math.max(0,
    Math.round(((player.swordArc || 1.12) - 1.12) / 0.16));
  player.revolverTargets = Math.min(7,
    (player.overlimitRoute === 'sword-ring' ? 5 : 3) + inheritedFanTargets);
  player.spearBusy = false;
  player.hammerWindup = 0;
  spearShots = [];
  addParticles(player.x, player.y, '⚙️', 10);
  addParticles(player.x, player.y, '🔫', 4);
  playTone(210, 0.18, 0.06, 'square');
  updateHud();
}

// Convert spear's accumulated projectile-speed upgrades into rifle range.
// Hitscan bullets have no travel time, so retaining projectileSpeed alone
// would silently discard a previously paid-for upgrade.
function stage4bRifleRange() {
  const base = Math.max(390, player.attackRange * 1.35);
  const original = WEAPONS.spear.projectileSpeed || 1;
  const speedGrowth = Math.max(0, player.projectileSpeed / original - 1);
  return base * (1 + Math.min(0.6, speedGrowth * 0.5));
}

function performRevolverAttack() {
  const revolverRange = Math.max(230, player.attackRange * 3.2);
  const targets = foxes
    .filter((fox) => distanceSquared(player, fox) <= revolverRange ** 2 && phase10VisibleFoe(fox))
    .sort((a, b) => distanceSquared(player, a) - distanceSquared(player, b))
    .slice(0, player.revolverTargets || 3);
  if (!targets.length) return false;
  const baseDamage = Math.max(24, player.attackDamage * 0.78);
  for (const target of targets) {
    const direction = normalized(target.x - player.x, target.y - player.y);
    damageFox(target, baseDamage, direction, 9);
    stage4bGunShots.push({ x1: player.x, y1: player.y, x2: target.x, y2: target.y, life: 0.1, kind: 'revolver' });
  }
  // The old sword Double Slash becomes an actual follow-up shot, not merely
  // an unused chance stat or an extra target slot.
  if ((player.doubleSlashChance || 0) > 0 && Math.random() < player.doubleSlashChance) {
    const target = targets.find((fox) => !fox.dead && fox.health > 0);
    if (target) {
      const direction = normalized(target.x - player.x, target.y - player.y);
      damageFox(target, baseDamage * 0.72, direction, 9);
      stage4bGunShots.push({ x1: player.x, y1: player.y, x2: target.x, y2: target.y,
        life: 0.12, kind: 'revolver' });
    }
  }
  player.facing = normalized(targets[0].x - player.x, targets[0].y - player.y);
  // Retain the sword's every-third-attack wave, including the ring route.
  player.swordRhythm = (player.swordRhythm || 0) + 1;
  if (player.swordRhythm % 3 === 0 && typeof stage4cSwordWave === 'function')
    stage4cSwordWave();
  playTone(760, 0.045, 0.035, 'square');
  return true;
}

function performRifleAttack() {
  const rifleRange = stage4bRifleRange();
  const target = phase10GunTarget(rifleRange);
  if (!target) return false;
  const direction = normalized(target.x - player.x, target.y - player.y);
  const endX = player.x + direction.x * rifleRange;
  const endY = player.y + direction.y * rifleRange;
  const candidates = foxes
    .filter((fox) => !fox.dead && fox.health > 0 && pointSegmentDistance(fox.x, fox.y, player.x, player.y, endX, endY) <= fox.radius + 7)
    .sort((a, b) => distanceSquared(player, a) - distanceSquared(player, b))
    .slice(0, Math.max(3, player.maxPierce));
  const rifleDamage = Math.max(25, (player.damageOut + player.damageBack) * 0.84);
  candidates.forEach((fox, index) => damageFox(fox, rifleDamage * Math.pow(0.9, index), direction, 8));
  player.spearThrows += 1;
  if (player.dashEvery > 0 && player.spearThrows % player.dashEvery === 0) performSpearDash(direction);
  player.facing = direction;
  stage4bGunShots.push({ x1: player.x, y1: player.y, x2: endX, y2: endY, life: 0.12, kind: 'rifle' });
  playTone(560, 0.06, 0.04, 'square');
  return true;
}

function performShotgunAttack() {
  const shotgunRange = Math.max(145, player.slamRadius * 1.55);
  const target = phase10GunTarget(shotgunRange);
  if (!target) return false;
  const direction = normalized(target.x - player.x, target.y - player.y);
  const facingAngle = Math.atan2(direction.y, direction.x);
  let hitAny = false;
  for (const fox of foxes) {
    if (fox.dead || fox.health <= 0) continue;
    const dx = fox.x - player.x;
    const dy = fox.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > shotgunRange + fox.radius) continue;
    let difference = Math.atan2(dy, dx) - facingAngle;
    difference = Math.atan2(Math.sin(difference), Math.cos(difference));
    if (Math.abs(difference) > 0.72 || !phase10VisibleFoe(fox)) continue;
    const falloff = clamp(1 - distance / (shotgunRange * 1.45), 0.55, 1);
    damageFox(fox, player.attackDamage * 0.92 * falloff, normalized(dx, dy), player.knockback * 1.15, player.stunDuration * 0.55);
    hitAny = true;
  }
  player.facing = direction;
  // Hammer's secondary shockwave remains an attack effect after evolving
  // into a shotgun, using the already-existing delayed-slam system.
  if (player.secondarySlam && typeof stage4cDelayedSlams !== 'undefined') {
    stage4cDelayedSlams.push({
      // Centre the echo in the shotgun impact zone. Strong knockback may
      // otherwise push hit foxes beyond a pulse centred near the player.
      x: player.x + direction.x * Math.min(100, shotgunRange * 0.72),
      y: player.y + direction.y * Math.min(100, shotgunRange * 0.72),
      radius: player.slamRadius * 1.18,
      delay: 0.42,
      damage: player.attackDamage * 0.48,
    });
  }
  stage4bGunShots.push({ x1: player.x, y1: player.y, x2: player.x + direction.x * shotgunRange, y2: player.y + direction.y * shotgunRange, life: 0.16, kind: 'shotgun' });
  cameraShake = Math.max(cameraShake, 6);
  playTone(125, 0.1, 0.06, 'square');
  return hitAny;
}

const stage4bWeaponUpgrades = weaponUpgrades;
weaponUpgrades = function stage4bGunUpgrades() {
  if (!player?.gunMode) return stage4bWeaponUpgrades();
  if (player.gunArchetype === 'revolver') {
    return [
      {
        id: 'revolver-chamber', icon: '🎯', name: '扩容弹巢',
        description: '左轮每轮多锁定 1 个目标',
        apply: () => { player.revolverTargets = Math.min(7, (player.revolverTargets || 3) + 1); },
      },
      {
        id: 'revolver-draw', icon: '⚡', name: '快速拔枪',
        description: '左轮攻击间隔缩短 14%',
        apply: () => { player.attackInterval = Math.max(0.24, player.attackInterval * 0.86); },
      },
      {
        id: 'revolver-fan', icon: '🌀', name: '扇面扫射',
        description: '继承长剑范围，左轮索敌距离提高 22%',
        apply: () => { player.attackRange *= 1.22; },
      },
    ];
  }
  if (player.gunArchetype === 'rifle') {
    return [
      {
        id: 'rifle-pierce', icon: '🧷', name: '穿甲弹',
        description: '步枪额外穿透 2 只狐狸',
        apply: () => { player.maxPierce += 2; },
      },
      {
        id: 'rifle-bolt', icon: '⚙️', name: '快速拉栓',
        description: '步枪攻击间隔缩短 13%',
        apply: () => { player.attackInterval = Math.max(0.28, player.attackInterval * 0.87); },
      },
      {
        id: 'rifle-slide', icon: '💨', name: '战术滑步',
        description: '每 3 次射击触发一次继承自长枪的位移',
        apply: () => { player.dashEvery = 3; player.dashDistance *= 1.08; },
      },
    ];
  }
  return [
    {
      id: 'shotgun-caliber', icon: '💣', name: '加重霰弹',
      description: '霰弹伤害提高 18%，击退提高 20%',
      apply: () => { player.attackDamage *= 1.18; player.knockback *= 1.2; },
    },
    {
      id: 'shotgun-spread', icon: '📣', name: '短管扩散',
      description: '继承大锤范围，霰弹覆盖半径提高 20%',
      apply: () => { player.slamRadius *= 1.2; },
    },
    {
      id: 'shotgun-stun', icon: '💫', name: '震撼弹',
      description: '霰弹命中附加更长眩晕',
      apply: () => { player.stunDuration += 0.32; },
    },
  ];
};

function performGunAttack() {
  const kit=phase10GunKit();
  player.phase10Ammo??=kit.rounds;
  if(player.phase10Ammo===0){
    if((player.phase10ReloadAt||0)>elapsed)return false;
    player.phase10Ammo=kit.rounds;
  }
  const fired=player.gunArchetype==='revolver'?performRevolverAttack():
    player.gunArchetype==='rifle'?performRifleAttack():performShotgunAttack();
  if(fired&&--player.phase10Ammo===0)player.phase10ReloadAt=elapsed+kit.reload;
  return fired;
}

const stage4bPerformWeaponAttack = performWeaponAttack;
performWeaponAttack = function performStage4bWeaponAttack() {
  const attacked = player.gunMode ? performGunAttack() : stage4bPerformWeaponAttack();
  if (attacked && skillLevel('knife-shield') > 0) {
    player.knifeShieldCounter += 1;
    const needed = skillLevel('knife-shield') >= 3 ? 2 : 3;
    const maxCharges = skillLevel('knife-shield') >= 3 ? 2 : 1;
    if (player.knifeShieldCounter >= needed) {
      player.knifeShieldCounter = 0;
      player.knifeShieldCharges = Math.min(maxCharges, player.knifeShieldCharges + 1);
      addParticles(player.x, player.y, '🛡️', 3);
    }
  }
  return attacked;
};

function triggerKnifeShield() {
  const level = skillLevel('knife-shield');
  if (level <= 0 || player.knifeShieldCharges <= 0) return false;
  const touching = foxes.some((fox) => !fox.dead && fox.health > 0 && circlesOverlap(fox, player, 2));
  if (!touching) return false;
  player.knifeShieldCharges -= 1;
  player.invulnerableFor = Math.max(player.invulnerableFor, 0.82);
  const radius = player.weapon === 'spear' ? 125 : player.weapon === 'hammer' ? 105 : 92;
  const damage = (player.weapon === 'hammer' ? 34 : player.weapon === 'spear' ? 25 : 28) * (1 + (level - 1) * 0.3);
  for (const fox of foxes) {
    if (fox.dead || fox.health <= 0) continue;
    const dx = fox.x - player.x;
    const dy = fox.y - player.y;
    if (Math.hypot(dx, dy) <= radius + fox.radius) {
      damageFox(fox, damage, normalized(dx, dy), player.weapon === 'hammer' ? 48 : 30, player.weapon === 'hammer' ? 0.35 : 0.12);
    }
  }
  addParticles(player.x, player.y, '🛡️', 7);
  playTone(920, 0.1, 0.05, 'triangle');
  return true;
}

const stage4bUpdateFoxes = updateFoxes;
updateFoxes = function updateStage4bFoxes(deltaTime) {
  for (const fox of foxes) {
    if (fox.target && (fox.target.awakened || fox.target.scouting)) fox.target = null;
  }
  triggerKnifeShield();
  stage4bUpdateFoxes(deltaTime);
};

const stage4bUpdateChicks = updateChicks;
updateChicks = function updateStage4bChicks(deltaTime) {
  stage4bUpdateChicks(deltaTime);
  for (const chick of chicks) {
    if (chick.scouting) {
      chick.x = player.x;
      chick.y = player.y;
    }
  }
};

function updateStage4bSystems(deltaTime) {
  updateBrucie(deltaTime);
  updateExpeditions(deltaTime);
  updateCombatChicks(deltaTime);
  for (const shot of stage4bGunShots) shot.life -= deltaTime;
  stage4bGunShots = stage4bGunShots.filter((shot) => shot.life > 0);
}

const stage4bUpdate = update;
update = function updateStage4b(deltaTime) {
  stage4bUpdate(deltaTime);
  if (state === 'playing') updateStage4bSystems(deltaTime);
};

// One simulation-clock source for the HUD and the field mark. Menus pause
// the clock, and showing progress never consumes or restores ammunition.
function phase13ReloadProgress(kit=phase10GunKit()){
  if(!player?.gunMode||player.phase10Ammo!==0||!(player.phase10ReloadAt>elapsed))return null;
  return clamp(1-(player.phase10ReloadAt-elapsed)/kit.reload,0,1);
}
function phase13DrawReload(){
  const progress=phase13ReloadProgress();
  if(progress===null)return;
  const x=Math.round(player.x)-19,y=Math.round(player.y)+37;
  roundedRectangle(x,y,38,5,2,'#3e382c');
  if(progress>0)roundedRectangle(x+1,y+1,36*progress,3,1,'#e9cb80');
}

function phase10GunDisplay(kit){
  return phase13ReloadProgress(kit)!==null?'装填中':
    (player.phase10Ammo||kit.rounds)+'/'+kit.rounds;
}

const stage4bUpdateHud = updateHud;
updateHud = function updateStage4bHud() {
  stage4bUpdateHud();
  if (!player?.gunMode) return;
  const kit=phase10GunKit();
  const stateText=phase10GunDisplay(kit);
  if (player.gunArchetype === 'revolver') {
    ui.weaponIcon.textContent = '🔫';
    ui.weaponName.textContent = '左轮 · '+stateText;
  } else if (player.gunArchetype === 'rifle') {
    ui.weaponIcon.textContent = '🎯';
    ui.weaponName.textContent = '步枪 · '+stateText;
  } else {
    ui.weaponIcon.textContent = '💥';
    ui.weaponName.textContent = '霰弹 · '+stateText;
  }
};

const stage4bDrawChick = drawChick;
drawChick = function drawStage4bChick(chick) {
  if (chick.scouting) return;
  stage4bDrawChick(chick);
  if (!chick.awakened && !chick.cultivated) return;
  context.save();
  context.translate(chick.x, chick.y - 11);
  if (chick.awakened) {
    context.strokeStyle = '#d94f4f';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-8, 0);
    context.lineTo(8, 0);
    context.stroke();
  }
  if (chick.cultivated) {
    context.strokeStyle = 'rgba(126,82,190,.75)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(0, 10, 15 + Math.sin(elapsed * 4) * 2, 0, Math.PI * 2);
    context.stroke();
  }
  context.restore();
};

function drawStage4bDog(dog) {
  context.save();
  context.translate(dog.x, dog.y + Math.sin(dog.phase) * 2);
  context.font = '27px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('🐕', 0, 0);
  context.restore();
}

function drawStage4bGunShot(shot) {
  context.save();
  context.globalAlpha = clamp(shot.life / 0.16, 0, 1);
  context.strokeStyle = shot.kind === 'shotgun' ? '#ffd36a' : '#fff3b0';
  context.lineWidth = shot.kind === 'rifle' ? 4 : shot.kind === 'shotgun' ? 9 : 3;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(shot.x1, shot.y1);
  context.lineTo(shot.x2, shot.y2);
  context.stroke();
  context.restore();
}

const stage4bDrawWorld = drawWorld;
drawWorld = function drawStage4bWorld() {
  stage4bDrawWorld();
  stage4bDogs.forEach(drawStage4bDog);
  stage4bGunShots.forEach(drawStage4bGunShot);
};

const stage4bDrawPlayer = drawPlayer;
drawPlayer = function drawStage4bPlayer() {
  if (!player?.gunMode) {
    stage4bDrawPlayer();
    return;
  }

  context.save();
  context.translate(player.x, player.y);
  if (player.invulnerableFor > 0 && Math.floor(elapsed * 14) % 2 === 0) context.globalAlpha = 0.45;
  context.fillStyle = 'rgba(54,43,30,.2)';
  context.beginPath();
  context.ellipse(0, 15, 16, 6, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#f4eee1';
  context.beginPath();
  context.arc(0, 0, 16, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#8b6046';
  context.beginPath();
  context.arc(0, -4, 10, Math.PI, 0);
  context.fill();
  context.strokeStyle = '#6d8ebd';
  context.lineWidth = 4;
  context.beginPath();
  context.arc(0, 2, 12, 0.2, Math.PI - 0.2);
  context.stroke();
  context.rotate(Math.atan2(player.facing.y, player.facing.x));
  context.strokeStyle = '#4e5964';
  context.lineWidth = player.gunArchetype === 'shotgun' ? 6 : 4;
  context.beginPath();
  context.moveTo(8, 0);
  context.lineTo(player.gunArchetype === 'revolver' ? 25 : 34, 0);
  context.stroke();
  context.fillStyle = '#8c653e';
  context.fillRect(12, 2, 7, 9);
  context.restore();

  const healthRatio = clamp(player.health / player.maxHealth, 0, 1);
  roundedRectangle(player.x - 22, player.y + 24, 44, 6, 4, 'rgba(61,41,31,.22)');
  roundedRectangle(player.x - 22, player.y + 24, 44 * healthRatio, 6, 4, healthRatio > 0.35 ? '#e86464' : '#ffb23e');
};

const stage4bFinishGame = finishGame;
finishGame = function finishStage4bGame() {
  const wasGunMode = Boolean(player?.gunMode);
  const gunName = player?.gunArchetype === 'revolver' ? '左轮' : player?.gunArchetype === 'rifle' ? '步枪' : '霰弹枪';
  stage4bFinishGame();
  if (wasGunMode && ui.resultText) {
    ui.resultText.textContent = ui.resultText.textContent.replace(`使用${WEAPONS[player.weapon].name}`, `使用${gunName}`);
  }
};

updateBestText();
