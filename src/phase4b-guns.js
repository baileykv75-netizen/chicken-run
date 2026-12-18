// Guns offer concentrated range but can't maintain it indefinitely. This uses
// simulation time so opening a menu or taking a level doesn't refill ammo.
const PHASE10_GUN_LOAD={
  revolver:{rounds:4,reload:1.72},rifle:{rounds:3,reload:1.85},shotgun:{rounds:2,reload:1.60},
};
const PHASE14_COVER_KIT=Object.freeze({rounds:3,reload:PHASE10_GUN_LOAD.revolver.reload});
function phase14CoverPistol(p=player){return p?.gunArchetype==='revolver'&&p.phase14CoverPistol;}
function phase10GunKit(){return phase14CoverPistol()?PHASE14_COVER_KIT:
  PHASE10_GUN_LOAD[player?.gunArchetype]||PHASE10_GUN_LOAD.shotgun;}
function phase14RevolverRange(p=player,boost=1,short=phase14CoverPistol(p)){
  return short?Math.max(175,p.attackRange*2.35*boost):Math.max(230,p.attackRange*3.2*boost);
}
function phase14RevolverSlots(p=player){return Math.min(phase14CoverPistol(p)?3:7,p.revolverTargets||3);}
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

// One cover shot per completed reload. Regular rounds do not spend this
// opening, but missing the entire magazine does not roll it into the next.
function phase14PistolThreat(fox){
  if(!phase5Windup(fox)||distanceSquared(fox,player)>195**2||fox.phase4gMode==='callTell')return false;
  const brute=fox.phase8BruteTell;
  if(brute){
    const {reach,arc}=brute.profile||PHASE8_BRUTE;
    const dx=player.x-fox.x,dy=player.y-fox.y,d=Math.hypot(dx,dy);
    return d<=reach&&(d<1||dx*brute.dx+dy*brute.dy>=d*Math.cos(arc));
  }
  const tell=fox.phase4gTelegraph,from=fox.phase4gChargeStart;
  if(!tell||!from||tell.length<32)return false;
  const endX=from.x+tell.dir.x*tell.length,endY=from.y+tell.dir.y*tell.length;
  const inLane=c=>pointSegmentDistance(c.x,c.y,from.x,from.y,endX,endY)<(c.radius||10)+(fox.radius||13)&&
    phase4jLineClear(fox.x,fox.y,c.x,c.y,4);
  if(inLane(player))return true;
  for(const chick of chicks){
    if(chick.atCoop||chick.lost||chick.carriedBy||chick.health<=0||!chick.equipment?.length||
       distanceSquared(chick,player)>155**2)continue;
    if(fox.phase4gMode==='stalkTell'&&fox.phase8PounceTarget!==chick)continue;
    if(inLane(chick))return true;
  }
  return false;
}
function phase14CoverShot(fox){
  const wasHead=phase12RiskLeader(fox)&&!!fox.phase8BruteTell;
  if(fox.phase8BruteTell){
    const profile=fox.phase8BruteTell.profile||PHASE8_BRUTE;
    fox.phase8BruteTell=null;fox.phase8BruteReady=elapsed+profile.recovery;
  }else{
    fox.phase4gMode='recover';fox.phase4gClock=0;fox.phase4gCooldown=4.2;
    fox.phase4gTelegraph=null;fox.phase4gChargeStart=null;fox.phase8PounceTarget=null;
  }
  // Expose it for the squad to follow, but never count the guardian as a chick.
  const until=elapsed+.66;
  if((fox.phase5OpeningUntil||0)<until){phase13EscortOpening(fox,null,until,null);}
  player.phase14CoverUses=(player.phase14CoverUses||0)+1;
  phase5RolePing(fox,'护航手铳 · 截招','#e3e5bc',null,true);
  if(wasHead)phase6Tactic('手铳打断头狐 · 趁空档突围',1.15);
}
function performRevolverAttack() {
  const revolverRange = phase14RevolverRange();
  const visible = foxes
    .filter((fox) => distanceSquared(player, fox) <= revolverRange ** 2 && phase10VisibleFoe(fox))
    .sort((a, b) => distanceSquared(player, a) - distanceSquared(player, b));
  const cover=phase14CoverPistol()&&player.phase14CoverReady?visible.find(phase14PistolThreat):null;
  const targets=(cover?[cover,...visible.filter(fox=>fox!==cover)]:visible).slice(0,phase14RevolverSlots());
  if (!targets.length) return false;
  if(cover){phase14CoverShot(cover);player.phase14CoverReady=false;}
  const baseDamage = Math.max(24, player.attackDamage * 0.78);
  for (const target of targets) {
    const direction = normalized(target.x - player.x, target.y - player.y);
    damageFox(target, baseDamage, direction, 9);
    stage4bGunShots.push({ x1: player.x, y1: player.y, x2: target.x, y2: target.y, life: 0.1, kind: target===cover?'cover':'revolver' });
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
  // A successful intercept gets one dry snap instead of its normal shot.
  // This doesn't add a second oscillator or reuse the small-chick team cue.
  if(cover)playTone(1010,.056,.026,'triangle');
  else playTone(760, .045, .035, 'square');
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

// Optional spacing conversion. Recoil competes with a normal wide first
// shell: no invulnerability, bonus shell, contact damage, or wall traversal.
const PHASE20_RECOIL_CARD='shotgun-recoil';
function phase20RecoilReady(){
  return player?.gunMode&&player.gunArchetype==='shotgun'&&player.phase20Recoil&&
    (player.phase10Ammo===PHASE10_GUN_LOAD.shotgun.rounds||
     player.phase10Ammo===0&&elapsed>=(player.phase10ReloadAt||0));
}
function phase20RecoilStep(target,d){
  if(!phase20RecoilReady()||distanceSquared(player,target)>116**2)return null;
  const vx=player.phase8Vx||0,vy=player.phase8Vy||0;
  const away=-d.x*vx-d.y*vy,cross=Math.abs(d.x*vy-d.y*vx);
  if(away<62||away<cross*1.1)return null;
  const x=player.x,y=player.y,trial={x,y},r=player.radius||18;
  // A real step shortened by mud or geometry; stay out of a forced sidestep.
  phase4jMoveEntity(trial,x-d.x*49,y-d.y*49,r);
  const backwards=-d.x*(trial.x-x)-d.y*(trial.y-y);
  const drift=Math.abs(d.x*(trial.y-y)-d.y*(trial.x-x));
  if(backwards<25||drift>13)return null;
  return {x,y,backX:trial.x,backY:trial.y,at:elapsed};
}
function phase20RecoilCard(){
  return {id:PHASE20_RECOIL_CARD,icon:'↙',rarity:'改装',name:'改装：退蹬霰弹',
    description:'满膛首轮时，面前有近敌且你正向后跑，可借后坐多退一步。代价是这轮散射更窄、伤害更低。不够空间、侧跑或第二轮仍是普通霰弹。没有无敌。',
    apply:()=>{if(player.gunMode&&player.gunArchetype==='shotgun')player.phase20Recoil=true;}};
}
function performShotgunAttack() {
  const shotgunRange = Math.max(145, player.slamRadius * 1.55);
  const target = phase10GunTarget(shotgunRange);
  if (!target) return false;
  const direction = normalized(target.x - player.x, target.y - player.y);
  const facingAngle = Math.atan2(direction.y, direction.x);
  const recoil=phase20RecoilStep(target,direction);
  const spread=recoil ? .47 : .72, strength=recoil ? .70 : 1;
  let hitAny = false;
  for (const fox of foxes) {
    if (fox.dead || fox.health <= 0) continue;
    const dx = fox.x - player.x;
    const dy = fox.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > shotgunRange + fox.radius) continue;
    let difference = Math.atan2(dy, dx) - facingAngle;
    difference = Math.atan2(Math.sin(difference), Math.cos(difference));
    if (Math.abs(difference) > spread || !phase10VisibleFoe(fox)) continue;
    const falloff = clamp(1 - distance / (shotgunRange * 1.45), 0.55, 1);
    damageFox(fox, player.attackDamage * 0.92 * falloff*strength, normalized(dx, dy), player.knockback * 1.15, player.stunDuration * 0.55);
    hitAny = true;
  }
  player.facing = direction;
  const trace=phase14TraceLength(player.x,player.y,direction.x,direction.y,shotgunRange);
  // Hammer's secondary shockwave remains an attack effect after evolving
  // into a shotgun, using the already-existing delayed-slam system.
  if (player.secondarySlam && typeof stage4cDelayedSlams !== 'undefined') {
    // Strong knockback can carry an open target past a pulse centred on
    // the guardian. Use the impact zone, but never place it beyond cover.
    const impact=Math.min(trace,100,shotgunRange*.72);
    stage4cDelayedSlams.push({
      x:player.x+direction.x*impact,
      y:player.y+direction.y*impact,
      echoOwner:player,
      radius: player.slamRadius * 1.18,
      delay: 0.42,
      damage: player.attackDamage * 0.48,
    });
  }
  stage4bGunShots.push({ x1: player.x, y1: player.y, x2: player.x + direction.x * trace, y2: player.y + direction.y * trace, life: 0.16, kind: 'shotgun' });
  if(recoil&&hitAny&&state==='playing'){
    player.x=recoil.backX;player.y=recoil.backY;
    player.phase20RecoilOrigin=recoil;player.phase20RecoilUses=(player.phase20RecoilUses||0)+1;
    phase5RolePing(player,'退蹬 · 让出身位','#eeddb4',null,true);
  }
  cameraShake = Math.max(cameraShake, recoil?4:6);
  playTone(125, 0.1, 0.06, 'square');
  return hitAny;
}

const stage4bWeaponUpgrades = weaponUpgrades;
weaponUpgrades = function stage4bGunUpgrades() {
  if (!player?.gunMode) return stage4bWeaponUpgrades();
  if (player.gunArchetype === 'revolver') {
    const short=phase14CoverPistol();
    const upgrades=[
      {
        id: 'revolver-chamber', icon: '🎯', name: '扩容弹巢',
        description: '左轮每轮多锁定 1 个目标',
        apply: () => { player.revolverTargets = Math.min(7, (player.revolverTargets || 3) + 1); },
      },
      {
        id: 'revolver-draw', icon: '⚡', name: '快速拔枪',
        description: (short?'护航手铳':'左轮')+'攻击间隔缩短 14%',
        apply: () => { player.attackInterval = Math.max(0.24, player.attackInterval * 0.86); },
      },
      {
        id: 'revolver-fan', icon: '🌀', name: short?'短管准星':'扇面扫射',
        description: short?'强化护航手铳的索敌距离，每轮仍最多锁定 3 只。':'继承长剑范围，左轮索敌距离提高 22%',
        apply: () => { player.attackRange *= 1.22; },
      },
    ];
    if(!short&&player.level>=8){
      const {hurt,rescue}=stage4bDraftContext();
      if(hurt||rescue)return upgrades;
      upgrades.push({
        id:'revolver-cover',icon:'◇',name:'改装：护航手铳',
        description:'每轮最多打 3 只。装填亮 ◇ 后，本匣可截住一次威胁你或装备鸡的近处蓄力；挡不住已冲出的狐狸。本局不可撤销。',
        apply:()=>{
          if(player.gunArchetype!=='revolver'||phase14CoverPistol())return;
          player.phase14CoverPistol=true;player.phase14CoverReady=false;
          player.phase10Ammo=Math.min(player.phase10Ammo??3,3);
        },
      });
    }
    return upgrades;
  }
  if (player.gunArchetype === 'rifle') {
    const upgrades=[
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
    const {hurt,rescue}=stage4bDraftContext();
    if(player.level>=8&&!hurt&&!rescue&&!phase20AnchorRifle())upgrades.push(phase20AnchorCard());
    return upgrades;
  }
  const options=[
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
  const {hurt,rescue}=stage4bDraftContext();
  if(player.level>=8&&!hurt&&!rescue&&!player.phase20Recoil)options.push(phase20RecoilCard());
  return options;
};

function performGunAttack() {
  const kit=phase10GunKit();
  player.phase10Ammo??=kit.rounds;
  if(player.phase10Ammo===0){
    if((player.phase10ReloadAt||0)>elapsed)return false;
    player.phase10Ammo=kit.rounds;
    if(phase14CoverPistol())player.phase14CoverReady=true;
  }
  const fired=player.gunArchetype==='revolver'?performRevolverAttack():
    player.gunArchetype==='rifle'?performRifleAttack():performShotgunAttack();
  if(fired)player.phase15LastShotAt=elapsed;
  if(fired&&--player.phase10Ammo===0){
    if(phase14CoverPistol())player.phase14CoverReady=false;
    player.phase10ReloadAt=elapsed+kit.reload;
  }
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

// A quiet click is a field cue, not ammunition management. Restarting or
// muting never carries a pending sound over, and a real shot can cover it.
function phase15ReloadSettle(){
  if(state!=='playing'||!player?.gunMode)return;
  const at=player.phase10ReloadAt;
  if(!(at>0)||elapsed<at||player.phase15SignaledReload===at)return;
  player.phase15SignaledReload=at;
  if(soundEnabled&&!(elapsed-(player.phase15LastShotAt??-Infinity)<.075))
    playTone(468,.051,.026,'triangle');
}

function updateStage4bSystems(deltaTime) {
  phase15ReloadSettle();
  updateBrucie(deltaTime);
  updateExpeditions(deltaTime);
  updateCombatChicks(deltaTime);
  let visibleShots=0;
  for(const shot of stage4bGunShots){
    shot.life-=deltaTime;
    if(shot.life>0)stage4bGunShots[visibleShots++]=shot;
  }
  stage4bGunShots.length=visibleShots;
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
function phase14CoverIndicator(){
  return phase14CoverPistol()&&(player.phase14CoverReady||
    player.phase10Ammo===0&&elapsed>=(player.phase10ReloadAt||0));
}
function phase13DrawReload(){
  const progress=phase13ReloadProgress();
  if(progress===null){
    // Compact displays hide the weapon title. Keep the ready mark beside
    // the same feet as the reload bar, without another menu or HUD row.
    const anchor=phase20AnchorIndicator();
    if(anchor||phase14CoverIndicator()||phase20RecoilReady()){
      const x=Math.round(player.x),y=Math.round(player.y)+40;
      context.save();
      context.fillStyle=anchor?'#c8e3d9':'#e4d19a';context.strokeStyle='#524939';context.lineWidth=1.5;
      context.beginPath();context.moveTo(x,y-4);context.lineTo(x+5,y);
      context.lineTo(x,y+4);context.lineTo(x-5,y);context.closePath();
      context.fill();context.stroke();context.restore();
    }
    return;
  }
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
    const ready=phase14CoverIndicator();
    ui.weaponName.textContent = (phase14CoverPistol()?'护航铳':'左轮')+' · '+stateText+(ready?' ◇':'');
  } else if (player.gunArchetype === 'rifle') {
    ui.weaponIcon.textContent = '🎯';
    const label=phase20AnchorHudLabel()||'步枪 · '+stateText;
    if(ui.weaponName.textContent!==label)ui.weaponName.textContent=label;
  } else {
    ui.weaponIcon.textContent = '💥';
    const label=(player.phase20Recoil?'退蹬霰弹':'霰弹')+' · '+stateText+(phase20RecoilReady()?' ◇':'');
    if(ui.weaponName.textContent!==label)ui.weaponName.textContent=label;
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
  context.strokeStyle = shot.kind === 'shotgun' ? '#ffd36a' : shot.kind==='cover'?'#dce6af':shot.kind==='anchor'?'#c2e6e1':'#fff3b0';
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

function phase14DrawCoverGun(){
  context.save();
  context.lineJoin='round';context.lineCap='round';context.strokeStyle='#454b3e';context.fillStyle='#798066';context.lineWidth=1.5;
  context.beginPath();context.moveTo(9,-3);context.lineTo(24,-3);context.lineTo(24,1);
  context.lineTo(18,2);context.lineTo(15,9);context.lineTo(10,9);context.lineTo(12,2);context.closePath();
  context.fill();context.stroke();
  context.fillStyle='#aa895a';context.fillRect(18,-2,3,3);
  context.restore();
}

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
  if(phase14CoverPistol())phase14DrawCoverGun();
  else {
    context.strokeStyle = '#4e5964';
    context.lineWidth = player.gunArchetype === 'shotgun' ? 6 : 4;
    context.beginPath();
    context.moveTo(8, 0);
    context.lineTo(player.gunArchetype === 'revolver' ? 25 : 34, 0);
    context.stroke();
    context.fillStyle = '#8c653e';
    context.fillRect(12, 2, 7, 9);
  }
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
