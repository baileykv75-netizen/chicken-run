// Spear growth patch: visible multi-projectile scaling with mobile-friendly collision batching.
const stage4eSpearCreatePlayerBase = createPlayer;
createPlayer = function createStage4eSpearPlayer() {
  const next = stage4eSpearCreatePlayerBase();
  next.spearCount = 1;
  next.spearSpread = 0.135;
  next.spearSideDamage = 0.76;
  return next;
};

function stage4eRotateDirection(direction, angle) {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  return {
    x: direction.x * cosine - direction.y * sine,
    y: direction.x * sine + direction.y * cosine,
  };
}

function stage4eSpearVolleyDirections(direction, count) {
  if (count <= 1) return [{ direction, multiplier: 1 }];
  // An even fan used to straddle a distant target, so learning volley could
  // turn a guaranteed hit into two misses. Preserve the old total multiplier
  // at point blank; the unpaired wing alternates sides on each throw.
  const result = [{ direction, multiplier: 1 }];
  const spread = player.spearSpread || 0.135;
  const side = player.spearSideDamage || 0.76;
  const wingDamage = count % 2 ? side : (count * side - 1) / (count - 1);
  const firstSide = player.spearThrows % 2 ? 1 : -1;
  for (let index = 1; index < count; index += 1) {
    const offset = (index % 2 ? firstSide : -firstSide) * Math.ceil(index / 2) * spread;
    result.push({
      direction: stage4eRotateDirection(direction, offset),
      multiplier: wingDamage,
    });
  }
  return result;
}

function stage4ePointSegmentDistanceSquared(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lengthSquared = abx * abx + aby * aby;
  if (lengthSquared <= 0.0001) {
    const dx = px - ax;
    const dy = py - ay;
    return dx * dx + dy * dy;
  }
  const projection = ((px - ax) * abx + (py - ay) * aby) / lengthSquared;
  const t = projection < 0 ? 0 : projection > 1 ? 1 : projection;
  const dx = px - (ax + abx * t);
  const dy = py - (ay + aby * t);
  return dx * dx + dy * dy;
}

function stage4eSpearFlightTime(speed = player.projectileSpeed) {
  return player.attackRange / speed * (1 + 1 / 1.16);
}

performSpearAttack = function performStage4eSpearVolley() {
  if (player.spearBusy || spearShots.length > 0) {
    // The attack timer expired before the spear returned. Ignore only the
    // target-search retry delay, not an actual weapon cooldown.
    if (attackTimer <= 0) player.spearWaitingForReturn = true;
    return false;
  }
  const target = nearestLivingFox(player.attackRange);
  if (!target) return false;

  const direction = getAttackDirection(target);
  player.facing = direction;
  player.spearThrows += 1;

  if (player.dashEvery > 0 && player.spearThrows % player.dashEvery === 0) {
    const dashDirection = getSpearDashDirection();
    performSpearDash(dashDirection);
  }

  player.spearWaitingForReturn = false;
  player.spearBusy = true;
  phase72StampCold('throw',direction);
  const count = clamp(Math.floor(player.spearCount || 1), 1, 6);
  for (const volley of stage4eSpearVolleyDirections(direction, count)) {
    const angled=spearShots.length===0&&player.phase11Technique==='tech-angle-spear'&&player.phase10ColdPledge&&!player.gunMode;
    spearShots.push({
      originX: player.x,
      originY: player.y,
      direction: volley.direction,
      distance: player.attackRange,
      progress: 0,
      returning: false,
      speed: player.projectileSpeed,
      previousX: player.x,
      previousY: player.y,
      x: player.x,
      y: player.y,
      damageMultiplier: volley.multiplier,
      hitOut: new Set(),
      hitBack: new Set(),
      pierceOut: 0,
      pierceBack: 0,
      angled,
      sunFlight: player.overlimitRoute === 'spear-sun',
    });
  }

  addParticles(player.x + direction.x * 24, player.y + direction.y * 24, '✦', Math.min(4, count));
  playTone(610 + count * 18, 0.065, 0.034, 'triangle');
  return true;
};

// Lock the central spear's actual curved-back chord at the turn. Outer
// projectiles always retain their original return path. No ongoing homing.
function phase20SpearReturn(shot){
  const d=shot.direction,ox=shot.originX,oy=shot.originY;
  const side=(player.y-oy)*d.x-(player.x-ox)*d.y;
  if(Math.abs(side)<52)return;
  const shift=clamp(side,-138,138);
  const back=clamp((player.x-ox)*d.x+(player.y-oy)*d.y,-38,62);
  const x=ox+d.x*back-d.y*shift,y=oy+d.y*back+d.x*shift;
  const fromX=ox+d.x*shot.distance,fromY=oy+d.y*shot.distance;
  if(!phase4jLineClear(ox,oy,fromX,fromY,6)||!phase4jLineClear(fromX,fromY,x,y,6))return;
  const length=Math.max(1,Math.hypot(x-fromX,y-fromY));
  shot.angleReturn={x,y,fromX,fromY,length,direction:{x:(x-fromX)/length,y:(y-fromY)/length},credited:false};
}
updateSpearShots = function updateStage4eSpearShots(deltaTime) {
  if (spearShots.length === 0) return;

  const isSunRoute = player.overlimitRoute === 'spear-sun';
  const falloffBase = isSunRoute ? 0.985 : 0.95;
  const pierceLimit = isSunRoute ? player.maxPierce + 5 : player.maxPierce;
  const routeMultiplier = isSunRoute ? 1.24 : 1;
  const previousBatchState = stage4cBatchDamage;
  let totalHits = 0;

  stage4cBatchDamage = true;
  try {
    for (const shot of spearShots) {
      shot.previousX = shot.x;
      shot.previousY = shot.y;
      const outwardDuration = shot.distance / shot.speed;
      const returnDuration = (shot.angleReturn?.length||shot.distance) / (shot.speed * 1.16);
      const turnedBeforeStep=shot.returning;

      if (!shot.returning) {
        shot.progress += deltaTime / outwardDuration;
        if (shot.progress >= 1) {
          shot.progress = 1;
          shot.returning = true;
          if(shot.angled)phase20SpearReturn(shot);
        }
      } else {
        shot.progress -= deltaTime / returnDuration;
      }

      const shifted=shot.angleReturn&&turnedBeforeStep?shot.angleReturn:null;
      if(shifted){
        const t=Math.max(0,shot.progress);
        shot.x=shifted.x+(shifted.fromX-shifted.x)*t;
        shot.y=shifted.y+(shifted.fromY-shifted.y)*t;
      }else{
        shot.x = shot.originX + shot.direction.x * shot.distance * shot.progress;
        shot.y = shot.originY + shot.direction.y * shot.distance * shot.progress;
      }

      // The final outward segment still uses the outward hit gate for an
      // activated chord; an unchanged shot retains legacy hit behavior.
      const returning=shot.returning&&(!shot.angleReturn||turnedBeforeStep);
      const hitSet = returning ? shot.hitBack : shot.hitOut;
      const pierceKey = returning ? 'pierceBack' : 'pierceOut';
      const limit=shifted?Math.min(2,pierceLimit):pierceLimit;
      if (shot[pierceKey] >= limit) continue;
      const hitDirection=shifted?shifted.direction:shot.direction;

      // Cheap broad phase first; exact segment distance runs only for nearby foxes.
      const padding = 28;
      const minX = Math.min(shot.previousX, shot.x) - padding;
      const maxX = Math.max(shot.previousX, shot.x) + padding;
      const minY = Math.min(shot.previousY, shot.y) - padding;
      const maxY = Math.max(shot.previousY, shot.y) + padding;

      for (const fox of foxes) {
        if (shot[pierceKey] >= limit) break;
        if (fox.dead || fox.health <= 0 || hitSet.has(fox)) continue;
        if (fox.x < minX || fox.x > maxX || fox.y < minY || fox.y > maxY) continue;

        const hitRadius = fox.radius + 9;
        if (
          stage4ePointSegmentDistanceSquared(
            fox.x,
            fox.y,
            shot.previousX,
            shot.previousY,
            shot.x,
            shot.y,
          ) > hitRadius * hitRadius
        ) continue;

        // Damage already respects solid cover. Apply that rule here too,
        // before a blocked contact spends piercing capacity or shows a hit.
        if (!phase4jLineClear(player.x, player.y, fox.x, fox.y, 5)) continue;
        hitSet.add(fox);
        const falloff = Math.pow(falloffBase, shot[pierceKey]);
        shot[pierceKey] += 1;
        const baseDamage = returning ? player.damageBack : player.damageOut;
        const volleyMultiplier = shot.damageMultiplier || 1,before=fox.health;
        damageFox(
          fox,
          baseDamage * falloff * routeMultiplier * volleyMultiplier * (shifted?.82:1),
          hitDirection,
          player.knockback,
        );
        if(shifted&&!shifted.credited&&fox.health<before){
          shifted.credited=true;player.phase11Uses=(player.phase11Uses||0)+1;
          phase5RolePing(fox,'牵线回枪 · 横向拉开','#d2eade',null,true);
        }
        totalHits += 1;
      }
    }
  } finally {
    stage4cBatchDamage = previousBatchState;
  }

  // Compact in place instead of allocating a new projectile array every frame.
  let writeIndex = 0;
  for (let readIndex = 0; readIndex < spearShots.length; readIndex += 1) {
    const shot = spearShots[readIndex];
    if (shot.returning && shot.progress <= 0) continue;
    spearShots[writeIndex] = shot;
    writeIndex += 1;
  }
  const hadShots = spearShots.length > 0;
  spearShots.length = writeIndex;

  if (totalHits > 0 && !stage4cLowFxMode) {
    const centerShot = spearShots[Math.floor(spearShots.length / 2)];
    if (centerShot) addParticles(centerShot.x, centerShot.y, '✦', Math.min(2, totalHits));
  }

  if (hadShots && spearShots.length === 0 && player && player.weapon === 'spear') {
    player.spearBusy = false;
    if (player.spearWaitingForReturn) attackTimer = 0;
    player.spearWaitingForReturn = false;
  }
};

const stage4eSpearWeaponUpgradesBase = weaponUpgrades;
weaponUpgrades = function stage4eSpearWeaponUpgrades() {
  if (!player || player.weapon !== 'spear' || player.gunMode) {
    return stage4eSpearWeaponUpgradesBase();
  }

  const upgrades = [];
  if ((player.spearCount || 1) < 5) {
    upgrades.push({
      id: 'spear-volley',
      icon: '🔱',
      rarity: '武器',
      name: '枪出如林',
      description: () => `每轮额外投出 1 支长枪（当前 ${player.spearCount || 1} 支，最多 5 支）`,
      apply: () => {
        player.spearCount = Math.min(5, (player.spearCount || 1) + 1);
        player.spearSpread = Math.max(0.105, (player.spearSpread || 0.135) * 0.96);
        player.weaponUpgradeCount = (player.weaponUpgradeCount || 0) + 1;
      },
    });
  }

  upgrades.push(
    {
      id: 'spear-edge',
      icon: '💥',
      rarity: '武器',
      name: '破阵枪锋',
      description: '投出与召回伤害提高 18%，并额外穿透 1 只狐狸',
      apply: () => {
        player.damageOut *= 1.18;
        player.damageBack *= 1.18;
        player.maxPierce += 1;
        player.weaponUpgradeCount = (player.weaponUpgradeCount || 0) + 1;
      },
    },
    {
      id: 'spear-return-force',
      icon: '↩️',
      rarity: '武器',
      name: '回马增势',
      description: '召回伤害提高 24%，飞行速度提高 15%，攻击间隔缩短 6%',
      apply: () => {
        player.damageBack *= 1.24;
        player.projectileSpeed *= 1.15;
        player.attackInterval = Math.min(player.attackInterval, Math.max(0.36, player.attackInterval * 0.94));
        player.weaponUpgradeCount = (player.weaponUpgradeCount || 0) + 1;
      },
    },
    {
      id: 'spear-dash-growth',
      icon: '🐉',
      rarity: '武器',
      name: '七进七出',
      description: '每 3 次投枪触发突进；突进距离与伤害提高 15%',
      apply: () => {
        player.dashEvery = 3;
        player.dashDistance *= 1.15;
        player.dashDamage *= 1.15;
        player.weaponUpgradeCount = (player.weaponUpgradeCount || 0) + 1;
      },
    },
  );

  return upgrades;
};

const stage4eSpearOverlimitBase = stage4cApplyOverlimit;
stage4cApplyOverlimit = function stage4eSpearOverlimit(route) {
  stage4eSpearOverlimitBase(route);
  if (route === 'spear-sun') {
    player.spearCount = Math.min(6, (player.spearCount || 1) + 1);
    player.spearSideDamage = Math.min(0.9, (player.spearSideDamage || 0.76) + 0.08);
  } else if (route === 'spear-dragon') {
    player.attackInterval = Math.min(player.attackInterval, Math.max(0.32, player.attackInterval * 0.9));
    player.spearSpread = Math.max(0.095, (player.spearSpread || 0.135) * 0.9);
  }
};