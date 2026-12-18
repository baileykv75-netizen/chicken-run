function phase14CloseCover(chick,equippedCount){
  return equippedCount>0&&chick.health>0&&chick.health<chick.maxHealth*.4;
}

updateChicks = function updateFollowerOnlyChicks(deltaTime) {
  const rallySpeedMultiplier = player.rallyPulseFor > 0 ? 1.45 : 1;

  for (const chick of chicks) {
    if (chick.lost) continue;
    chick.phase += deltaTime * 5;
    chick.protectedFor = Math.max(0, (chick.protectedFor || 0) - deltaTime);

    if (chick.carriedBy) {
      chick.x = chick.carriedBy.x;
      chick.y = chick.carriedBy.y + 14;
      continue;
    }

    chick.wanderAngle += deltaTime * random(0.45, 0.8);
    let velocityX = Math.cos(chick.wanderAngle) * 12;
    let velocityY = Math.sin(chick.wanderAngle * 0.92) * 12;

    const dx = player.x - chick.x;
    const dy = player.y - chick.y;
    const playerDistance = Math.hypot(dx, dy);
    const followDirection = normalized(dx, dy);

    // The combat loadout holds resolved slots; don't rebuild a bag array
    // for each chick on every movement update (and don't count stale uids).
    const equippedCount = chick.equipment?.length && typeof phase8CombatLoadout === 'function'
      ? phase8CombatLoadout(chick).count : 0;
    const deployedWithGear = equippedCount>0;
    // A wounded equipped chick tries to get back under the guardian's
    // weapon, not wait at the edge of the ordinary formation. All of the
    // old dodge, collision, speed, damage and capture rules still apply.
    const closeCover=phase14CloseCover(chick,equippedCount);
    const followRadius=deployedWithGear?(closeCover?41:58):player.chickAura;
    if (playerDistance > followRadius) {
      const excess = clamp((playerDistance - followRadius) / 95, 0, 1);
      const followStrength = deployedWithGear ? 185 + excess * 80 : player.chickPull + excess * 95;
      velocityX += followDirection.x * followStrength;
      velocityY += followDirection.y * followStrength;
    } else if (playerDistance < 34) {
      const separate = normalized(chick.x - player.x, chick.y - player.y);
      velocityX += separate.x * 28;
      velocityY += separate.y * 28;
    }

    // Rescue followers keep their original movement. Every equipped weapon
    // grants +12 speed; no combination can outrun the player.
    if(equippedCount&&typeof phase11EscortDodge==='function'){
      const dodge=phase11EscortDodge(chick,playerDistance,followDirection);
      if(dodge){velocityX=dodge.x*220;velocityY=dodge.y*220;}
    }
    const baseSpeed = equippedCount ? 170 + 12 * equippedCount : ENDLESS_CONFIG.chickSpeed;
    // Gear still adds 12 to formation pace. Once the guardian has opened a
    // visible gap, trained escorts match the guardian's top speed instead
    // of falling another 23 units behind every second on straight ground.
    // This gives no bonus to a rescued chick, no teleport or invulnerability.
    const pace=equippedCount?baseSpeed+Math.min(1,Math.max(0,(playerDistance-82)/42))*Math.max(0,player.speed-baseSpeed):baseSpeed;
    const maxSpeed = equippedCount ? Math.min(player.speed, pace) : pace * rallySpeedMultiplier;
    const speed = Math.hypot(velocityX, velocityY);
    if (speed > maxSpeed) {
      velocityX = (velocityX / speed) * maxSpeed;
      velocityY = (velocityY / speed) * maxSpeed;
    }

    // Check the whole look-ahead segment: its endpoint can already be
    // past a thin log while the chick is still stuck against the near side.
    const chickStep = Math.hypot(velocityX, velocityY);
    if (playerDistance > followRadius && chickStep > 0.1
        && !phase4jLineClear(chick.x,chick.y,chick.x + velocityX / chickStep * 55,
          chick.y + velocityY / chickStep * 55, chick.radius || 10)) {
      const route = phase4jSteer(chick, player.x, player.y);
      velocityX = route.x * chickStep;
      velocityY = route.y * chickStep;
    }
    const beforeX=chick.x,beforeY=chick.y;
    phase4jMoveEntity(chick, chick.x + velocityX * deltaTime, chick.y + velocityY * deltaTime, chick.radius || 10);
    if(deltaTime>0){chick.phase8Vx=(chick.x-beforeX)/deltaTime;chick.phase8Vy=(chick.y-beforeY)/deltaTime;}
  }
};

const PHASE8_BRUTE = Object.freeze({reach:79, arc:.83, warning:.42, recovery:1.12});
const PHASE12_BRUTE_HEAD = Object.freeze({reach:112, arc:.74, warning:.56, recovery:1.12});
function phase8ApplyContact(fox,heavy){
  const baseDamage=heavy?18:12;
  const reduction=player.damageReductionFor>0?.4:1;
  const routeFactor=fox.phase6Route==='short'?.78:fox.phase6Route==='cover'?.90:1;
  const damage=Math.max(2,baseDamage*(fox.phase5DamageScale||1)*routeFactor*(1-player.armor)*reduction);
  if(typeof phase8RecordHit==='function')phase8RecordHit(damage,heavy?'重撞':'近身',fox);
  player.health-=damage;player.invulnerableFor=.72;cameraShake=heavy?10:7;
  const dir=normalized(player.x-fox.x,player.y-fox.y);
  const kick=heavy?36:25;
  phase4jMoveEntity(player,player.x+dir.x*kick,player.y+dir.y*kick,player.radius||18);
  playTone(heavy?96:120,.1,.055,'sawtooth');
  if(player.health<=0)finishGame();
}
// Brute pressure has a real tell instead of dealing full heavy damage on touch.
function phase8BruteThreat(fox,dt){
  if(fox.phase4gKind||fox.carrying||fox.type!=='brute')return false;
  if(fox.phase8BruteTell){
    const attack=fox.phase8BruteTell;
    const profile=attack.profile||PHASE8_BRUTE;
    attack.left-=dt;
    if(attack.left>0)return true;
    fox.phase8BruteTell=null;
    fox.phase8BruteReady=elapsed+profile.recovery;
    const dx=player.x-fox.x,dy=player.y-fox.y;
    const d=Math.hypot(dx,dy);
    const toward=d<1||dx*attack.dx+dy*attack.dy>=d*Math.cos(profile.arc);
    const swept=d<=profile.reach&&toward&&phase4jLineClear(fox.x,fox.y,player.x,player.y,3);
    if(swept&&player.invulnerableFor<=0)phase8ApplyContact(fox,true);
    else if(!swept&&typeof phase12MissedRush==='function')phase12MissedRush(fox);
    return true;
  }
  // A marked brute can contest a lane before it bumps the guardian. Its
  // longer windup and narrower committed arc still leave a clear way around.
  const head=typeof phase12RiskLeader==='function'&&phase12RiskLeader(fox);
  const profile=head?PHASE12_BRUTE_HEAD:PHASE8_BRUTE;
  if((fox.phase8BruteReady||0)>elapsed||
     distanceSquared(fox,player)>(profile.reach-17)**2||
     !phase4jLineClear(fox.x,fox.y,player.x,player.y,3))return false;
  const d=normalized(player.x-fox.x,player.y-fox.y);
  const dx=d.x||d.y?d.x:1,dy=d.y||0;
  fox.phase8BruteTell={x:fox.x,y:fox.y,dx,dy,left:profile.warning,profile};
  if(head)phase6Tactic('头狐蓄力 · 横移躲开扇面',profile.warning+.1,true);
  playTone(135,.12,.032,'triangle');
  return true;
}

updateFoxes = function updateBalancedFoxes(deltaTime) {
  for (const fox of foxes) {
    if (fox.dead || fox.health <= 0) continue;
    fox.hitFlash = Math.max(0, fox.hitFlash - deltaTime);
    if(fox.phase8BruteTell&&(fox.stunnedFor>=.18||fox.carrying||
       distanceSquared(fox,fox.phase8BruteTell)>16**2)){
      fox.phase8BruteTell=null;fox.phase8BruteReady=elapsed+PHASE8_BRUTE.recovery;
    }
    fox.stunnedFor = Math.max(0, fox.stunnedFor - deltaTime);
    if (fox.stunnedFor > 0) continue;
    if(Number.isFinite(fox.phase15BraceYaw))phase15TurnBrace(fox,deltaTime);
    if(phase8BruteThreat(fox,deltaTime)){
      if(state==='result')return;
      continue;
    }

    let targetX;
    let targetY;

    if (fox.carrying) {
      phase4jUpdateCarryingFox(fox, deltaTime);
      continue;
    } else {
      if (
        !fox.target ||
        fox.target.lost ||
        fox.target.atCoop ||
        fox.target.carriedBy ||
        (fox.target.protectedFor || 0) > 0
      ) {
        fox.target = nearestAvailableChick(fox);
      }
      const target = fox.target || player;
      targetX = target.x;
      targetY = target.y;
    }

    // Maintain contact instead of crossing the target and reversing every tick
    // while its damage or pickup lock is active. Keep dummies and collisions intact.
    const gap = Math.hypot(targetX - fox.x, targetY - fox.y);
    const reach = fox.target && !fox.target.phase5Dummy
      ? Math.max(0, (fox.radius || 14) + (fox.target.radius || 10) - 2) : 0;
    const speed = Math.min(fox.speed * deltaTime, Math.max(0, gap - reach));
    if (speed > 0) {
      const direction = phase4jSteer(fox, targetX, targetY);
      phase4jMoveEntity(fox, fox.x + direction.x * speed, fox.y + direction.y * speed, fox.radius || 14);
    }

    if (
      !fox.carrying &&
      fox.target &&
      !fox.target.phase5Dummy &&
      (fox.target.protectedFor || 0) <= 0 &&
      circlesOverlap(fox, fox.target, 2) &&
      phase4jLineClear(fox.x,fox.y,fox.target.x,fox.target.y,3)
    ) {
      phase5TryAttackChick(fox, fox.target);
    }

    if (fox.type!=='brute' && circlesOverlap(fox, player) && player.invulnerableFor <= 0 &&
        phase4jLineClear(fox.x,fox.y,player.x,player.y,3)) {
      phase8ApplyContact(fox,false);
      if(state==='result')return;
    }
  }
  foxes = foxes.filter((fox) => !fox.dead && fox.health > 0);
};

update = function updateEndlessGame(deltaTime) {
  elapsed += deltaTime;
  timeRemaining = elapsed;
  player.invulnerableFor = Math.max(0, player.invulnerableFor - deltaTime);
  player.damageReductionFor = Math.max(0, (player.damageReductionFor || 0) - deltaTime);
  player.rallyPulseFor = Math.max(0, (player.rallyPulseFor || 0) - deltaTime);

  const movement = getMovementInput();
  phase20GuardStance(movement,deltaTime);
  const hammerMoveMultiplier = player.hammerWindup > 0 ? (player.phase10ColdPledge?.8:.55) : 1;
  const beforeX=player.x,beforeY=player.y;
  phase4jMoveEntity(player,
    player.x + movement.x * player.speed * hammerMoveMultiplier * deltaTime,
    player.y + movement.y * player.speed * hammerMoveMultiplier * deltaTime,
    player.radius || 18);
  if(deltaTime>0){player.phase8Vx=(player.x-beforeX)/deltaTime;player.phase8Vy=(player.y-beforeY)/deltaTime;}

  if (player.hammerWindup > 0) {
    player.hammerWindup -= deltaTime;
    if (player.hammerWindup <= 0) resolveHammerAttack();
  }

  attackTimer -= deltaTime;
  if (player.hammerWindup <= 0 && (attackTimer <= 0 || phase20GuardCanAdvance(attackTimer))) {
    const attacked = performWeaponAttack();
    attackTimer = attacked
      ? player.attackInterval
      : Math.min(0.12, player.attackInterval * 0.25);
  }

  updateDirector(deltaTime);
  updateRally(deltaTime);
  updateChicks(deltaTime);
  updateFoxes(deltaTime);
  updateSpearShots(deltaTime);
  updateEffects(deltaTime);
  updateCamera(deltaTime);
  cameraShake = Math.max(0, cameraShake - deltaTime * 30);
  updateHud();

  // Phase 5: losing the last escort is not an instant defeat. The player can
  // still rescue another chick or recover an egg and return to the coop.
  if (player.health <= 0 && state === 'playing') finishGame();
};

updateBestText();
