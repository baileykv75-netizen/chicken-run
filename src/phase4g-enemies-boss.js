// Phase 4G: elite foxes and Redtail King. Loaded after the 4F director.
// Isolated additions: ordinary fox combat and existing XP/cauldron stay authoritative.
const PHASE4G = Object.freeze({
  bossInterval: 180,
  elites: {
    stalker: { name: '潜行狐狸', hp: 2.0, speed: 1.10, xp: 2.5 },
    charger: { name: '冲锋狐狸', hp: 2.4, speed: 0.96, xp: 3 },
    caller:  { name: '号令狐狸', hp: 1.82, speed: 0.86, xp: 3.1 },
  },
});
let phase4g = null;
function phase4gReset() {
  phase4g = { nextBossAt: PHASE4G.bossInterval, bossNumber: 0,
    nextEliteAt: 42, boss: null, summons: 0, suppressElite: false, noticeFor: 0 };
}
phase4gReset();

function phase4gAlive(fox) { return fox && !fox.dead && fox.health > 0; }
function phase4gChickTarget(fox) {
  return nearestAvailableChick(fox) || player;
}
function phase4gMakeElite(fox, kind) {
  const data = PHASE4G.elites[kind];
  fox.phase4gKind = kind;
  fox.phase4gMode = 'pursue';
  fox.phase4gClock = 0;
  fox.phase4gCooldown = fox.phase5Ambush?(kind==='caller'?1.45:.9):
    kind==='stalker'?3.4:kind==='charger'?3:5;
  fox.phase4gTelegraph = null;
  fox.phase4gFacing = { x: 1, y: 0 };
  fox.speed *= data.speed;
  fox.health *= data.hp;
  fox.maxHealth = fox.health;
  fox.xp *= data.xp;
  fox.radius = kind === 'charger' ? 20 : 17;
  fox.phase4gBaseSpeed = fox.speed;
  return fox;
}

const phase4gSpawnBase = spawnFox;
spawnFox = function spawnPhase4gFox(forcedType = null) {
  const count = foxes.length;
  const result = phase4gSpawnBase(forcedType);
  if (!result || foxes.length <= count || !phase4g) return result;
  const fox = foxes[foxes.length - 1];
  if (phase4g.suppressElite || elapsed < phase4g.nextEliteAt || foxes.length >= currentFoxLimit()) return result;
  const bossActive = phase4gAlive(phase4g.boss);
  const phaseName = typeof phase4f !== 'undefined' && phase4f ? phase4f.phase : 'threat';
  const danger = typeof phase4fSafety === 'function' && phase4fSafety().inDanger;
  const chance = danger ? 0.012 : bossActive ? 0.025 :
    phaseName === 'hard' ? 0.20 : phaseName === 'threat' ? 0.10 : 0.035;
  if (Math.random() < chance) {
    const pool = ['stalker','charger','caller'];
    phase4gMakeElite(fox, pool[Math.floor(Math.random() * pool.length)]);
    phase4g.nextEliteAt = elapsed + (phaseName === 'hard' ? 8 : 12);
  }
  return result;
};

function phase4gSpawnMinions(count, center) {
  if (!phase4g) return 0;
  const suppress=phase4g.suppressElite;
  phase4g.suppressElite = true;
  let spawned=0;
  try {
    for (let i = 0; i < count && foxes.length < currentFoxLimit(); i++) {
      if (!spawnFox(i % 3 === 0 ? 'swift' : 'normal')) break;
      const fox = foxes[foxes.length - 1];
      const back = center.phase4gKind==='caller'?Math.atan2(center.y-player.y,center.x-player.x):0;
      const angle = back+(i / Math.max(1, count)) * Math.PI * 2;
      const clear = phase4jFindObjective(center.x + Math.cos(angle) * 105,
        center.y + Math.sin(angle) * 105, fox.radius || 20);
      if(center.phase4gKind==='caller'&&(clear.x-player.x)**2+(clear.y-player.y)**2<155**2){
        foxes.pop();continue;
      }
      fox.x = clear.x; fox.y = clear.y;
      spawned++;
      if(center.phase5Ambush){
        fox.phase5Ambush=true;
        fox.phase6Route=center.phase6Route;
        fox.phase6Run=center.phase6Run;
      }
    }
  } finally { phase4g.suppressElite = suppress; }
  return spawned;
}
function phase4gSpawnBoss(post=null) {
  if (phase4gAlive(phase4g.boss)) return;
  if (foxes.length >= currentFoxLimit()) {
    phase4g.nextBossAt = elapsed + 5;
    return;
  }
  phase4g.suppressElite = true;
  const before = foxes.length;
  try { spawnFox('brute'); } finally { phase4g.suppressElite = false; }
  if (foxes.length <= before) return;
  const fox = foxes[foxes.length - 1];
  phase4g.bossNumber += 1;
  fox.phase4gKind = 'boss';
  fox.phase4gMode = 'approach';
  fox.phase4gClock = 0;
  fox.phase4gCooldown = 2.2;
  fox.phase4gFacing = { x: 1, y: 0 };
  fox.radius = 35;
  const clearBoss = post || phase4jFindObjective(fox.x, fox.y, fox.radius + 4);
  fox.x = clearBoss.x; fox.y = clearBoss.y;
  fox.speed = 92 + Math.min(24, phase4g.bossNumber * 4);
  fox.phase4gBaseSpeed = fox.speed;
  const hp = 720 + phase4g.bossNumber * 175 + dangerLevel * 22;
  fox.health = hp;
  fox.maxHealth = hp;
  fox.xp = 24;
  fox.phase4gBossReward = false;
  phase4g.boss = fox;
  phase4g.nextBossAt = elapsed + PHASE4G.bossInterval;
  waveRemaining = Math.min(waveRemaining, 5);
  spawnTimer = Math.max(spawnTimer, 2.2);
  phase4g.noticeFor = 3.2;
  ui.waveNotice.textContent = '赤尾狐王来了！注意攻击预警';
  ui.waveNotice.classList.remove('hidden');
  playTone(160, 0.26, 0.07, 'sawtooth');
  return fox;
}

function phase4gDamagePlayer(amount, fox) {
  if (player.invulnerableFor > 0 || state !== 'playing') return;
  // A solid obstacle also blocks close-range boss and elite hits.
  if (!phase4jLineClear(fox.x, fox.y, player.x, player.y, 3)) return;
  const reduction = player.damageReductionFor > 0 ? 0.4 : 1;
  const roles={charger:['dash','冲锋'],stalker:['pounce','扑击'],caller:['callTell','号令']};
  const pattern=roles[fox.phase4gKind];
  const signature=pattern&&fox.phase4gMode===pattern[0];
  const pursuit=fox.phase6Route==='short'?.84:fox.phase6Route==='cover'?.95:1;
  const pressure=fox.phase5DamageScale?Math.min(signature?1.55:1.30,fox.phase5DamageScale):1;
  const damage = Math.max(2, amount * (1 - player.armor) * reduction*pressure*pursuit);
  if(typeof phase8RecordHit==='function')phase8RecordHit(damage,signature?pattern[1]:'近身',fox);
  player.health -= damage;
  player.invulnerableFor = 0.72;
  cameraShake = Math.max(cameraShake, 6);
  const direction = normalized(player.x - fox.x, player.y - fox.y);
  phase4jMoveEntity(player, player.x + direction.x * 24,
    player.y + direction.y * 24, player.radius || 18);
  if (player.health <= 0) finishGame();
}
function phase4gGrabChick(fox) {
  if (fox.carrying || fox.phase4gKind === 'boss') return;
  const chick = phase4gChickTarget(fox);
  if (chick === player || chick.protectedFor > 0 || chick.carriedBy || chick.lost) return;
  if (!circlesOverlap(fox, chick, 3)||!phase4jLineClear(fox.x,fox.y,chick.x,chick.y,3)) return;
  phase5TryAttackChick(fox, chick);
}
function phase4gMove(fox, x, y, seconds, speedScale = 1) {
  const dir = phase4jSteer(fox, x, y);
  fox.phase4gFacing = dir;
  const distance = Math.hypot(x - fox.x, y - fox.y);
  const move = Math.min(distance, fox.speed * speedScale * seconds);
  phase4jMoveEntity(fox, fox.x + dir.x * move, fox.y + dir.y * move, fox.radius || 14);
}
// Lock the corridor at the tell. A changing target, haste or a boss health
// threshold cannot rotate the attack or extend it past the telegraphed end.
function phase4gLockCharge(fox,target,speed,duration) {
  const face=normalized(target.x-fox.x,target.y-fox.y);
  const dir=face.x||face.y ? face : fox.phase4gFacing || {x:1,y:0};
  fox.phase4gFacing={...dir};
  const origin={x:fox.x,y:fox.y};
  const max=speed*duration;
  let length=0;
  for(let d=0;d<max;d+=5){
    const next=Math.min(d+5,max);
    if(!phase4jClear(origin.x+dir.x*next,origin.y+dir.y*next,fox.radius||15))break;
    length=next;
  }
  fox.phase4gChargeStart=origin;
  fox.phase8ContactedPlayer=false;
  fox.phase4gTelegraph={dir:{...dir},length,speed,duration};
}
// Warn when the locked body path can reach the guardian or an approaching
// target. Otherwise keep pursuing rather than spending a windup on empty land.
function phase15ChargeCanThreaten(fox,target,lock){
  const from=fox.phase4gChargeStart,dir=lock.dir;
  const reach=(fox.radius||15)+(target.radius||10)+7;
  const close=(x,y)=>{
    const dx=x-from.x,dy=y-from.y;
    const along=clamp(dx*dir.x+dy*dir.y,0,lock.length);
    return (dx-dir.x*along)**2+(dy-dir.y*along)**2<=reach**2;
  };
  if(close(target.x,target.y))return true;
  const vx=target.phase8Vx||0,vy=target.phase8Vy||0;
  const factor=Math.min(.45,92/(Math.hypot(vx,vy)||1));
  return close(target.x+vx*factor,target.y+vy*factor);
}
function phase8StartCommittedTell(fox, target, lead, speed, duration, mode) {
  phase4gLockCharge(fox,phase8ThreatAim(fox,target,lead),speed,duration);
  // A thin sightline can clear a tree trunk while the fox's full hitbox
  // wouldn't fit. Don't raise a tiny, harmless attack tell at that edge.
  if(fox.phase4gTelegraph.length<Math.max(32,fox.radius*1.6)){
    fox.phase4gTelegraph=null;fox.phase4gChargeStart=null;fox.phase4gCooldown=.28;
    return false;
  }
  if(mode==='windup'&&fox.phase4gKind==='charger'&&!phase15ChargeCanThreaten(fox,target,fox.phase4gTelegraph)){
    fox.phase4gTelegraph=null;fox.phase4gChargeStart=null;fox.phase4gCooldown=.14;
    return false;
  }
  fox.phase4gMode=mode;fox.phase4gClock=0;phase8Tell(fox);
  return true;
}
function phase4gStepCharge(fox,dt,damage,hunter=false) {
  const lock=fox.phase4gTelegraph;
  const origin=fox.phase4gChargeStart;
  if(!lock||!origin){fox.phase4gMode='recover';fox.phase4gClock=0;return;}
  const {dir,length,speed,duration}=lock;
  const forward=(fox.x-origin.x)*dir.x+(fox.y-origin.y)*dir.y;
  const lateral=Math.abs((fox.x-origin.x)*dir.y-(fox.y-origin.y)*dir.x);
  const delta=Math.min(length-forward,speed*dt);
  // Side knockback breaks the line rather than shifting it under a dodging player.
  const x=fox.x+dir.x*delta,y=fox.y+dir.y*delta;
  const moved=delta>.001 && lateral<4 && forward>=-4
    && phase4jLineClear(fox.x,fox.y,x,y,fox.radius||15)
    && phase4jMoveEntity(fox,x,y,fox.radius||15);
  if(moved){
    if(!fox.phase8ContactedPlayer&&circlesOverlap(fox,player,7)&&phase4jLineClear(fox.x,fox.y,player.x,player.y,3)){
      phase4gDamagePlayer(damage,fox);fox.phase8ContactedPlayer=true;
    }
    if(!hunter)phase4gKnockChicks(fox);
    if(hunter&&!fox.phase8PounceLanded){
      // No pounce damage or snag through solid terrain, and only one chick
      // contact is permitted during a pounce.
      const victim=fox.phase8PounceTarget;
      if(victim&&!victim.atCoop&&!victim.lost&&!victim.carriedBy&&
         circlesOverlap(fox,victim,4)&&phase4jLineClear(fox.x,fox.y,victim.x,victim.y,3)){
        phase5TryAttackChick(fox,victim);fox.phase8PounceLanded=true;
      }
    }
  }
  if(!moved || fox.phase4gClock>=duration || forward+delta>=length-.01){
    fox.phase4gMode='recover';fox.phase4gClock=0;
  }
}
function phase4gDrawCharge(fox) {
  const lock=fox.phase4gTelegraph;
  if(!lock)return;
  const start=fox.phase4gChargeStart;
  context.save();
  context.translate(start.x,start.y);
  context.rotate(Math.atan2(lock.dir.y,lock.dir.x));
  const radius=(fox.radius||15)+7;
  const isPounce=fox.phase4gKind==='stalker';
  context.fillStyle=isPounce?'rgba(121,78,89,.20)':'rgba(174,69,45,.17)';
  context.fillRect(0,-radius,lock.length,radius*2);
  context.strokeStyle=isPounce?'#784e59':'#aa4938';context.lineWidth=3;
  context.setLineDash(isPounce?[3,5]:[8,6]);context.beginPath();
  context.moveTo(0,0);context.lineTo(lock.length,0);context.stroke();
  context.setLineDash([]);context.beginPath();
  context.moveTo(lock.length-9,-7);context.lineTo(lock.length,0);
  context.lineTo(lock.length-9,7);context.stroke();
  context.restore();
}
function phase4gDashHit(fox, damage, knockChicks = false) {
  if ((player.x - fox.x) ** 2 + (player.y - fox.y) ** 2 < (fox.radius + player.radius + 7) ** 2) {
    if(phase4jLineClear(fox.x,fox.y,player.x,player.y,3))phase4gDamagePlayer(damage, fox);
  }
  if (knockChicks) phase4gKnockChicks(fox);
}
function phase4gKnockChicks(fox){
    for (const chick of chicks) {
      if (chick.lost || chick.atCoop || chick.carriedBy || chick.protectedFor > 0) continue;
      if ((chick.x - fox.x) ** 2 + (chick.y - fox.y) ** 2 > (fox.radius + chick.radius + 8) ** 2) continue;
      if(!phase4jLineClear(fox.x,fox.y,chick.x,chick.y,3))continue;
      const direction = normalized(chick.x - fox.x, chick.y - fox.y);
      phase4jMoveEntity(chick, chick.x + direction.x * 55,
        chick.y + direction.y * 55, chick.radius || 10);
      chick.protectedFor = 0.45;
    }
}
function phase8ThreatAim(fox,target,lead){
  const dx=(target.phase8Vx||0)*lead,dy=(target.phase8Vy||0)*lead;
  const far=Math.hypot(dx,dy),factor=far>48?48/far:1;
  const point={x:target.x+dx*factor,y:target.y+dy*factor};
  return phase4jLineClear(fox.x,fox.y,point.x,point.y,5)?point:target;
}
function phase8Tell(fox){
  if(typeof phase5RunStats!=='undefined'){
    const key=fox.phase4gKind;
    phase5RunStats.foxTells[key]=(phase5RunStats.foxTells[key]||0)+1;
  }
}
// Announce the same eligible pack that can actually gain the speed effect.
// Special foxes have their own state machines and never used the old buff.
function phase14CanRally(caller, ally) {
  return ally!==caller&&!ally.phase4gKind&&!ally.carrying&&phase4gAlive(ally)&&
    distanceSquared(caller,ally)<205**2&&phase4jLineClear(caller.x,caller.y,ally.x,ally.y,3);
}
function phase4gUpdateElite(fox, dt) {
  fox.hitFlash = Math.max(0, fox.hitFlash - dt);
  const oldStun = fox.stunnedFor || 0;
  fox.stunnedFor = Math.max(0, oldStun - dt);
  if (fox.stunnedFor > 0) return;
  if (fox.carrying) {
    phase4jUpdateCarryingFox(fox, dt, 1.08);
    return;
  }
  fox.phase4gCooldown -= dt;
  fox.phase4gClock += dt;
  // Charges cut off the guardian carrying an egg. Pounces threaten a
  // follower, while the caller's success depends on having a pack nearby.
  const target = fox.phase10Patrol||(fox.phase4gKind==='charger'&&fox.phase5Ambush&&phase5.carried)
    ? player : phase4gChickTarget(fox);
  if (fox.phase4gKind === 'stalker') {
    const dist=Math.hypot(target.x-fox.x,target.y-fox.y);
    if(fox.phase4gMode==='recover'){
      if(fox.phase4gClock>=.85){fox.phase4gMode='pursue';fox.phase4gCooldown=4.6;fox.phase4gTelegraph=null;}
      return;
    }
    if(fox.phase4gMode==='pounce'){
      phase4gStepCharge(fox,dt,10,true);
      return;
    }
    if(fox.phase4gMode==='stalkTell'){
      if(fox.phase4gClock>=.64){fox.phase4gMode='pounce';fox.phase4gClock=0;}
      return;
    }
    const pounceSpeed=fox.speed*2.85;
    if(fox.phase4gCooldown<=0&&dist<=pounceSpeed*.36+(target.radius||10)+fox.radius&&dist>=70&&
       phase4jLineClear(fox.x,fox.y,target.x,target.y,fox.radius||17)&&
       phase8StartCommittedTell(fox,target,.22,pounceSpeed,.36,'stalkTell')){
      fox.phase8PounceTarget=target===player?null:target;fox.phase8PounceLanded=false;
      addParticles(fox.x,fox.y,'◇',2);
      playTone(267,.10,.025,'triangle');
      return;
    }
    fox.phase4gMode=(dist>145&&fox.phase4gCooldown<=.4)?'sneak':'pursue';
    phase4gMove(fox,target.x,target.y,dt,fox.phase4gMode==='sneak'?1.08:1);
  } else if (fox.phase4gKind === 'charger') {
    const range=distanceSquared(fox,target);
    if(fox.phase4gMode==='pursue'&&fox.phase4gCooldown<=0&&
       range<=315**2&&range>=55**2&&phase4jLineClear(fox.x,fox.y,target.x,target.y,3)&&
       phase8StartCommittedTell(fox,target,.27,fox.speed*3.1,.44,'windup')) {
      if(range<260**2)playTone(196,.12,.025,'triangle');
    }
    if (fox.phase4gMode === 'windup' && fox.phase4gClock >= 0.9) {
      fox.phase4gMode = 'dash'; fox.phase4gClock = 0;
    }
    if (fox.phase4gMode === 'dash') {
      phase4gStepCharge(fox,dt,13);
      return;
    } else if (fox.phase4gMode === 'recover') {
      if (fox.phase4gClock >= (fox.phase10Patrol?.86:.55)) {
        fox.phase4gMode = 'pursue'; fox.phase4gCooldown = 4.2;
      }
    } else if (fox.phase4gMode === 'pursue') phase4gMove(fox, target.x, target.y, dt);
  } else if (fox.phase4gKind === 'caller') {
    if(fox.phase4gMode==='recover'){
      if(fox.phase4gClock>=.82){fox.phase4gMode='pursue';fox.phase4gCooldown=6.7;}
      return;
    }
    if(fox.phase4gMode==='callTell'){
      if(fox.phase4gClock>=.88){
        let rallied=false;
        for(const nearby of foxes){
          if(phase14CanRally(fox,nearby)){
            nearby.phase4gHasteFor=Math.max(nearby.phase4gHasteFor||0,2.1);rallied=true;
          }
        }
        if(!fox.phase8Called&&Math.hypot(player.x-fox.x,player.y-fox.y)>115){
          fox.phase8Called=phase4gSpawnMinions(1,fox)>0;rallied||=fox.phase8Called;
        }
        if(rallied&&fox.phase5Ambush&&fox.phase6Route==='risk')phase5RunStats.ralliedPacks++;
        addParticles(fox.x,fox.y,'♪',4);
        playTone(520,.11,.035,'triangle');
        fox.phase4gMode='recover';fox.phase4gClock=0;
      }
      return;
    }
    if(fox.phase4gCooldown<=0&&distanceSquared(player,fox)<=520**2&&
       foxes.some(f=>phase14CanRally(fox,f))){
      fox.phase4gMode='callTell';fox.phase4gClock=0;phase8Tell(fox);
      playTone(341,.17,.03,'triangle');
      return;
    }
    phase4gMove(fox,target.x,target.y,dt,.84);
  }
  if (fox.phase4gMode !== 'windup' && fox.phase4gMode !== 'recover') {
    phase4gGrabChick(fox);
    phase4gDashHit(fox, 12);
  }
}

function phase4gUpdateBoss(fox, dt) {
  fox.hitFlash = Math.max(0, fox.hitFlash - dt);
  fox.stunnedFor = Math.max(0, (fox.stunnedFor || 0) - dt * 1.6);
  fox.phase4gClock += dt;
  fox.phase4gCooldown -= dt;
  const enraged = fox.health <= fox.maxHealth * 0.5;
  if (fox.stunnedFor > 0) return;
  if (fox.phase4gMode === 'approach') {
    phase4gMove(fox, player.x, player.y, dt, 0.75);
    if (fox.phase4gCooldown <= 0) {
      const dist = Math.hypot(player.x - fox.x, player.y - fox.y);
      fox.phase4gMode = dist < 125 ? 'swipeTell' : 'chargeTell';
      if(fox.phase4gMode==='chargeTell')
        phase4gLockCharge(fox,player,fox.speed*(enraged?4:3.3),.65);
      else fox.phase4gFacing = normalized(player.x - fox.x, player.y - fox.y);
      fox.phase4gClock = 0;
    }
  } else if (fox.phase4gMode === 'swipeTell') {
    if (fox.phase4gClock >= (enraged ? 0.72 : 1.0)) {
      if (Math.hypot(player.x - fox.x, player.y - fox.y) < 116) {
        phase4gDamagePlayer(enraged ? 24 : 19, fox);
      }
      addParticles(fox.x, fox.y, '✦', 5);
      fox.phase4gMode = 'recover'; fox.phase4gClock = 0;
    }
  } else if (fox.phase4gMode === 'chargeTell') {
    if (fox.phase4gClock >= (enraged ? 0.78 : 1.1)) {
      fox.phase4gMode = 'charge'; fox.phase4gClock = 0;
    }
  } else if (fox.phase4gMode === 'charge') {
    phase4gStepCharge(fox,dt,enraged?22:17);
  } else if (fox.phase4gMode === 'recover') {
    if (fox.phase4gClock >= (enraged ? 0.65 : 1.0)) {
      fox.phase4gMode = 'approach'; fox.phase4gClock = 0;
      fox.phase4gCooldown = enraged ? 1.55 : 2.4;
      if (++phase4g.summons % 2 === 0 && !phase4fSafety().inDanger) {
        phase4gSpawnMinions(enraged ? 3 : 2, fox);
      }
    }
  }
}

// Leave the complete original fox logic in place for common foxes.
// Temporarily freeze only special enemy motion inside that routine, then apply their state machines.
const phase4gUpdateFoxesBase = updateFoxes;
updateFoxes = function updatePhase4gFoxes(dt) {
  const special = [];
  for (const fox of foxes) {
    if (!phase4gAlive(fox)) continue;
    if (fox.phase4gKind) {
      special.push([fox, fox.stunnedFor || 0]);
      fox.stunnedFor = Math.max(fox.stunnedFor || 0, dt + 0.01);
    } else if ((fox.phase4gHasteFor || 0) > 0) {
      fox.phase4gHasteFor = Math.max(0, fox.phase4gHasteFor - dt);
      fox.speed *= 1.22;
      fox.phase4gTemporarySpeed = true;
    }
  }
  try { phase4gUpdateFoxesBase(dt); }
  finally {
    for (const fox of foxes) {
      if (fox.phase4gTemporarySpeed) {
        fox.speed /= 1.22;
        fox.phase4gTemporarySpeed = false;
      }
    }
  }
  for (const [fox, realStun] of special) {
    if (!phase4gAlive(fox)) continue;
    fox.stunnedFor = realStun;
    if (fox.phase4gKind === 'boss') phase4gUpdateBoss(fox, dt);
    else phase4gUpdateElite(fox, dt);
  }
  foxes = foxes.filter(phase4gAlive);
};

// Record the kill after all existing progression/cauldron hooks complete.
const phase4gDefeatBase = defeatFox;
defeatFox = function defeatPhase4gFox(fox) {
  const kind = fox.phase4gKind;
  const shouldReward = kind === 'boss' && !fox.dead;
  phase4gDefeatBase(fox);
  if (shouldReward && fox.dead) {
    phase4g.boss = null;
    phase4g.summons = 0;
    // Experience is already awarded by defeatFox(fox) via fox.xp; only a modest heal.
    player.health = Math.min(player.maxHealth, player.health + 25);
    addParticles(fox.x, fox.y, '★', 12);
    phase4g.noticeFor = 2.8;
    ui.waveNotice.textContent = '赤尾狐王退却！守卫者恢复25点生命';
    ui.waveNotice.classList.remove('hidden');
  }
};

const phase4gDirectorBase = updateDirector;
updateDirector = function updatePhase4gDirector(dt) {
  phase4gDirectorBase(dt);
  if (!phase4g || state !== 'playing') return;
  if (elapsed >= phase4g.nextBossAt) phase4gSpawnBoss();
  if (phase4gAlive(phase4g.boss)) {
    // Boss mechanics stay fixed; reduce incidental normal-wave overload.
    waveRemaining = Math.min(5, waveRemaining);
    spawnTimer = Math.max(spawnTimer, phase4fSafety().inDanger ? 2.4 : 1.15);
  }
  if (phase4g.noticeFor > 0) {
    phase4g.noticeFor -= dt;
    if (phase4g.noticeFor <= 0) ui.waveNotice.classList.add('hidden');
    else {
      waveNoticeTimer = Math.max(waveNoticeTimer, phase4g.noticeFor);
    }
  }
};
const phase4gResetBase = resetGame;
resetGame = function resetPhase4gGame() {
  phase4gReset();
  phase4gResetBase();
};

function phase4gChargeTellMode(mode) {
  return mode==='windup'||mode==='chargeTell'||mode==='stalkTell';
}

// Draw the same committed tell whether the actor is in view or only the
// corridor reaches into it. No extra outline for an uncommitted or spent tell.
function phase4gDrawTell(fox) {
  if (!fox.carrying && phase4gChargeTellMode(fox.phase4gMode)) phase4gDrawCharge(fox);
  if (!fox.carrying && fox.phase4gMode==='callTell') {
    context.lineWidth=2.5;context.strokeStyle='rgba(65,105,93,.85)';
    context.setLineDash([6,8]);context.beginPath();context.arc(fox.x,fox.y,205,0,Math.PI*2);context.stroke();
    context.setLineDash([]);context.beginPath();context.arc(fox.x,fox.y,18+187*Math.min(1,fox.phase4gClock/.88),0,Math.PI*2);context.stroke();
  }
  if (fox.phase4gKind==='boss' && fox.phase4gMode==='swipeTell') {
    context.fillStyle='rgba(190,102,78,.15)';
    context.strokeStyle='rgba(162,83,63,.65)';
    context.lineWidth=3;context.beginPath();context.arc(fox.x,fox.y,116,0,Math.PI*2);
    context.fill();context.stroke();
  }
}

function phase4gDrawEdgeTell(fox) {
  if (!fox.phase4gKind || !phase4gAlive(fox) || fox.carrying) return;
  const mode=fox.phase4gMode, pad=(Math.max(0,cameraShake)+3)/camera.zoom;
  let visible=false;
  if (phase4gChargeTellMode(mode)) {
    const lock=fox.phase4gTelegraph, a=fox.phase4gChargeStart;
    if (!lock || !a) return;
    const endX=a.x+lock.dir.x*lock.length,endY=a.y+lock.dir.y*lock.length;
    const extent=(fox.radius||15)+7+pad;
    const w=width/(2*camera.zoom)+extent,h=height/(2*camera.zoom)+extent;
    visible=Math.max(a.x,endX)>=camera.x-w&&Math.min(a.x,endX)<=camera.x+w&&
      Math.max(a.y,endY)>=camera.y-h&&Math.min(a.y,endY)<=camera.y+h;
  } else if (mode==='callTell') visible=stage4cVisiblePoint(fox.x,fox.y,206.25+pad);
  else if (mode==='swipeTell' && fox.phase4gKind==='boss') visible=stage4cVisiblePoint(fox.x,fox.y,117.5+pad);
  if (!visible) return;
  context.save();phase4gDrawTell(fox);context.restore();
}

// Distinct, muted-color silhouettes, and readable telegraphs without pixel-art clash.
const phase4gDrawFoxBase = drawFox;
drawFox = function drawPhase4gFox(fox) {
  if (!fox.phase4gKind) { phase4gDrawFoxBase(fox); return; }
  if (!phase4gAlive(fox)) return;
  const boss = fox.phase4gKind === 'boss';
  const kind = fox.phase4gKind;
  const radius = boss ? 37 : 22;
  const face = (fox.carrying && fox.phase4jEscapeFacing) || fox.phase4gFacing || { x: 1, y: 0 };
  context.save();
  if (kind === 'stalker' && fox.phase4gMode === 'sneak') context.globalAlpha = 0.42;
  phase4gDrawTell(fox);
  if(!fox.carrying&&fox.phase4gMode==='recover'){
    context.fillStyle='#4a4535';context.font='bold 13px system-ui,sans-serif';context.textAlign='center';
    context.fillText('✧',fox.x,fox.y-radius-16);
  }
  const angle=Math.atan2(face.y,face.x),left=face.x<0;
  const key=boss||kind==='charger'?'foxBrute':kind==='stalker'?'foxSwift':'foxNormal';
  const size=boss?79:kind==='charger'?62:kind==='stalker'?48:54;
  const tall=boss?62:kind==='charger'?47:kind==='stalker'?31:39;
  const tilt=(left?-1:1)*Math.asin(Math.sin(angle))*.28;
  const ready=typeof phase20DrawFoxPose==='function'&&phase20DrawFoxPose(key,fox,size,tall,tilt,left,.62);
  context.translate(fox.x, fox.y);
  if(!ready){
    // Asset failure still preserves enemy shape and all attack signs.
    context.save();context.rotate(angle);
    context.fillStyle=kind==='stalker'?'#a29368':'#bd875e';
    context.strokeStyle='#715140';context.lineWidth=2;
    context.beginPath();context.ellipse(-radius*.1,0,radius,radius*.65,0,0,Math.PI*2);context.fill();context.stroke();
    context.fillStyle='#e9d5b0';
    context.beginPath();context.ellipse(radius*.45,2,radius*.44,radius*.29,0,0,Math.PI*2);context.fill();
    context.restore();
  }
  // A small shape mark supplements silhouettes and colors at phone scale:
  // slanted feather (hunter), shoulder wrap (charger), round bell (caller).
  context.rotate(tilt);context.scale(left?-1:1,1);
  context.strokeStyle='#5a4637';context.lineWidth=1.3;
  if(kind==='stalker'){
    context.fillStyle='#9b7780';context.beginPath();
    context.moveTo(-9,-11);context.lineTo(1,-17);context.lineTo(-2,-9);
    context.closePath();context.fill();context.stroke();
  }else if(kind==='charger'){
    context.fillStyle='#ad542e';context.beginPath();context.roundRect(-9,-11,12,14,3);
    context.fill();context.stroke();
    context.strokeStyle='#e7b477';context.beginPath();context.moveTo(-7,-7);context.lineTo(1,-7);context.stroke();
  }else if(kind==='caller'){
    context.fillStyle='#5b7f70';context.beginPath();context.arc(3,7,5.7,0,Math.PI*2);context.fill();context.stroke();
    context.fillStyle='#efc47a';context.beginPath();context.arc(3,8,2,0,Math.PI*2);context.fill();
  }else if(boss){
    context.fillStyle='#d9ad64';context.beginPath();context.moveTo(1,-19);context.lineTo(0,-26);
    context.lineTo(7,-22);context.lineTo(13,-27);context.lineTo(14,-19);
    context.closePath();context.fill();context.stroke();
  }
  context.restore();
  if (fox.health < fox.maxHealth) {
    const bar = boss ? 76 : 38;
    roundedRectangle(fox.x-bar/2,fox.y-radius-13,bar,5,3,'rgba(52,53,47,.30)');
    roundedRectangle(fox.x-bar/2,fox.y-radius-13,bar*clamp(fox.health/fox.maxHealth,0,1),5,3,boss?'#bf7867':'#b69a67');
  }
};
const phase4gBossHud = document.createElement('div');
phase4gBossHud.className = 'phase4g-boss-hud hidden';
phase4gBossHud.innerHTML = '<strong>赤尾狐王</strong><div class="phase4g-boss-track"><div class="phase4g-boss-fill"></div></div><small>留意地面预警 · 攻击间隙反击</small>';
document.querySelector('#app')?.append(phase4gBossHud);
const phase4gHudBase = updateHud;
updateHud = function updatePhase4gHud(force = false) {
  phase4gHudBase(force);
  const boss = phase4g?.boss;
  const visible = phase4gAlive(boss) && state === 'playing';
  phase4gBossHud.classList.toggle('hidden', !visible);
  if (visible) phase4gBossHud.querySelector('.phase4g-boss-fill').style.width =
    (100 * clamp(boss.health / boss.maxHealth,0,1)).toFixed(1) + '%';
};
