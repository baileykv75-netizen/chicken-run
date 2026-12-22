// Phase 4B: mechanism skills, one reroll per level-up, and gentler early pacing.
ui.rerollButton = document.querySelector('#rerollButton');
ui.rerollCount = document.querySelector('#rerollCount');

// Ease the first two minutes while keeping the endless curve intact.
CONFIG.foxSpawnIntervalStart = 2.85;
CONFIG.foxSpawnIntervalMin = 0.62;
ENDLESS_CONFIG.waveInterval = 35;
ENDLESS_CONFIG.dangerInterval = 45;
ENDLESS_CONFIG.mobileFoxLimit = 20;
ENDLESS_CONFIG.desktopFoxLimit = 26;

let stage4bDogs = [];
let stage4bGunShots = [];
let stage4bLastChoices = [];
let stage4bRerollUsed = false;

const stage4bCreatePlayer = createPlayer;
createPlayer = function createStage4bPlayer() {
  const next = stage4bCreatePlayer();
  next.skillLevels = Object.create(null);
  next.knifeShieldCounter = 0;
  next.knifeShieldCharges = 0;
  next.brucieCooldown = 9;
  next.scoutCooldown = 18;
  next.gunMode = false;
  next.phase10ColdPledge = false;
  next.gunArchetype = null;
  next.cultivationExp = 0;
  return next;
};

const stage4bResetGame = resetGame;
resetGame = function resetStage4bGame() {
  stage4bDogs = [];
  stage4bGunShots = [];
  stage4bLastChoices = [];
  stage4bRerollUsed = false;
  stage4bResetGame();
};

chooseFoxType = function chooseGentlerFoxType() {
  const roll = Math.random();
  const bruteChance = dangerLevel < 4 ? 0 : clamp((dangerLevel - 3) * 0.025, 0, 0.2);
  const swiftChance = clamp(0.08 + (dangerLevel - 1) * 0.024, 0.08, 0.36);
  if (roll < bruteChance) return 'brute';
  if (roll < bruteChance + swiftChance) return 'swift';
  return 'normal';
};

triggerWave = function triggerGentlerWave() {
  waveRemaining += Math.min(11, 2 + dangerLevel * 2);
  waveSpawnTimer = 0;
  waveNoticeTimer = 2.1;
  ui.waveNotice.textContent = `⚠ 狐狸潮来袭 · 危险 ${dangerLevel}`;
  ui.waveNotice.classList.remove('hidden');
  playTone(250, 0.18, 0.055, 'sawtooth');
};

const stage4bUpdateDirectorBase = updateDirector;
updateDirector = function updateStage4bDirector(deltaTime) {
  stage4bUpdateDirectorBase(deltaTime);
  if (waveRemaining > 0) {
    waveSpawnTimer = Math.max(waveSpawnTimer, 0.2);
  }
};

function skillLevel(id) {
  return player?.skillLevels?.[id] || 0;
}

function setSkillLevel(id, value) {
  player.skillLevels[id] = value;
}

function aliveChicks(filter = () => true) {
  return chicks.filter((chick) => !chick.lost && !chick.carriedBy && filter(chick));
}

function pickAwakeningTarget() {
  return aliveChicks((chick) => !chick.awakened && !chick.scouting)[0] || null;
}

function awakenOneChick() {
  const target = pickAwakeningTarget();
  if (!target) return false;
  target.awakened = true;
  target.guardCooldown = random(0.1, 0.5);
  target.protectedFor = Math.max(target.protectedFor || 0, 1.5);
  addParticles(target.x, target.y, '✨', 8);
  playTone(880, 0.14, 0.05, 'triangle');
  return true;
}

function ensureCultivatedChick() {
  let target = chicks.find((chick) => !chick.lost && chick.cultivated);
  if (target) return target;
  target = aliveChicks((chick) => !chick.scouting)[0] || null;
  if (!target) return null;
  target.cultivated = true;
  target.cultivationPower = 1;
  target.guardCooldown = random(0.1, 0.5);
  addParticles(target.x, target.y, '🌀', 7);
  return target;
}

function currentSkillDefinitions() {
  return [
    {
      id: 'chick-awaken',
      icon: '🥋',
      rarity: '机制',
      maxLevel: 3,
      name: '鸡不可貌相',
      description: () => {
        const level = skillLevel('chick-awaken');
        if (level === 0) return '觉醒一只小鸡：不可被抓，并会模仿当前武器作战';
        if (level === 1) return '再觉醒一只小鸡，觉醒鸡伤害提高 25%';
        return '再觉醒一只小鸡，全部觉醒鸡攻击速度提高 30%';
      },
      apply: () => {
        const level = skillLevel('chick-awaken') + 1;
        setSkillLevel('chick-awaken', level);
        awakenOneChick();
      },
    },
    {
      id: 'brucie',
      icon: '🐕',
      rarity: '召唤',
      maxLevel: 3,
      name: '布鲁斯，干活了',
      description: () => {
        const level = skillLevel('brucie');
        if (level === 0) return '每 14 秒召来牧场犬，优先扑倒正在抓鸡的狐狸';
        if (level === 1) return '布鲁斯冷却缩短，撕咬伤害和定身时间提高';
        return '每次同时召来两只布鲁斯，分别控制不同目标';
      },
      apply: () => {
        const level = skillLevel('brucie') + 1;
        setSkillLevel('brucie', level);
        player.brucieCooldown = Math.min(player.brucieCooldown, 1.5);
      },
    },
    {
      id: 'knife-shield',
      icon: '⚔️🛡️',
      rarity: '攻防',
      maxLevel: 3,
      name: '我的刀盾',
      description: () => {
        const level = skillLevel('knife-shield');
        if (level === 0) return '每完成 3 次武器攻击积攒一次盾反，自动挡住下一次碰撞';
        if (level === 1) return '盾反伤害提高，并根据当前武器触发不同反击';
        return '每 2 次攻击即可积攒盾反，最多储存 2 次';
      },
      apply: () => {
        const level = skillLevel('knife-shield') + 1;
        setSkillLevel('knife-shield', level);
        player.knifeShieldCharges = Math.max(player.knifeShieldCharges, 1);
      },
    },
    {
      id: 'rogue-cultivation',
      icon: '🌀🐥',
      rarity: '养成',
      maxLevel: 3,
      name: '养鸡邪修',
      description: () => {
        const level = skillLevel('rogue-cultivation');
        if (level === 0) return '分出 30% 经验喂养一只小鸡；它会越来越强，但仍可能被抓走';
        if (level === 1) return '经验分流提高到 40%，邪修鸡攻击范围与伤害提高';
        return '经验分流提高到 50%，邪修鸡获得小范围冲击攻击';
      },
      apply: () => {
        const level = skillLevel('rogue-cultivation') + 1;
        setSkillLevel('rogue-cultivation', level);
        ensureCultivatedChick();
      },
    },
    {
      id: 'chicken-hill',
      icon: '⛰️🐥',
      rarity: '历练',
      maxLevel: 3,
      name: '翻过鸡鸣坡',
      description: () => {
        const level = skillLevel('chicken-hill');
        if (level === 0) return '定期派一只小鸡外出历练，安全归来后带回经验和治疗';
        if (level === 1) return '历练更频繁，带回的经验和治疗提高';
        return '历练归来的小鸡会直接觉醒，成为战斗鸡';
      },
      apply: () => {
        const level = skillLevel('chicken-hill') + 1;
        setSkillLevel('chicken-hill', level);
        player.scoutCooldown = Math.min(player.scoutCooldown, 3);
      },
    },
    {
      id: 'end-cold-weapons',
      icon: '🔫',
      rarity: '世界线',
      maxLevel: 1,
      minPlayerLevel: 5,
      name: '结束冷兵器时代',
      description: () => {
        if (player.weapon === 'sword') return '长剑转化为左轮：继承扇形与连斩，改为中距离多目标射击';
        if (player.weapon === 'spear') return '长枪转化为步枪：继承穿透、齐射和突进频率，改为直线射击';
        return '大锤转化为霰弹枪：继承击退与眩晕，改为近距离扇形爆发';
      },
      apply: () => activateGunWorldline(),
    },
    {
      id:'cold-mastery',icon:'⚒',rarity:'世界线',maxLevel:1,minPlayerLevel:5,
      name:'守住手里的武器',
      description:()=>({
        sword:'每第 2 击放出剑气，而非第 3 击。贴近狐狸更适合反复清路。',
        spear:'投枪飞行更快，返程伤害提高。改变站位，让回枪穿过追兵。',
        hammer:'抬锤时保留八成移动速度，眩晕更久。适合边撤边保队友。',
      })[player.weapon]+' 本局不再转枪，仍可选超限。',
      apply:()=>{
        if(player.gunMode||player.phase10ColdPledge)return;
        player.phase10ColdPledge=true;setSkillLevel('cold-mastery',1);
        if(player.weapon==='spear'){player.projectileSpeed*=1.19;player.damageBack*=1.19;}
        if(player.weapon==='hammer')player.stunDuration+=.27;
        addParticles(player.x,player.y,'✦',7);
      }
    },
  ];
}

function availableMechanismSkills() {
  return currentSkillDefinitions().filter((skill) => {
    const level = skillLevel(skill.id);
    if((skill.id==='end-cold-weapons'&&player.phase10ColdPledge)||
       (skill.id==='cold-mastery'&&player.gunMode))return false;
    const playerLevelReady = !skill.minPlayerLevel || player.level >= skill.minPlayerLevel;
    return level < skill.maxLevel && playerLevelReady;
  });
}

function randomFrom(items, excludedIds = new Set()) {
  const available = items.filter((item) => !excludedIds.has(item.id));
  const source = available.length ? available : items;
  return source.length ? source[Math.floor(Math.random() * source.length)] : null;
}

// Keep the existing economy: context changes the offer, never its strength.
function stage4bDraftContext() {
  return {
    rescue: foxes.some(fox => !fox.dead && fox.carrying),
    hurt: player.health <= player.maxHealth * 0.45,
    returnTrip: Boolean(phase5.carried || phase5.dropped),
    escort: chicks.some(chick => !chick.atCoop && !chick.lost && !chick.carriedBy),
  };
}

function stage4bCanImprove({ id }) {
  switch (id) {
    case 'armor': return player.armor < 0.6;
    case 'sword-double': return (player.doubleSlashChance || 0) < 0.75;
    case 'revolver-chamber': return !phase14CoverPistol()&&(player.revolverTargets||3)<7;
    case 'rate':
      if (player.attackInterval <= 0.32) return false;
      // Spear must return before the next cast. Reserve one slow frame for
      // rounding instead of offering a faster timer the player cannot use.
      return player.weapon !== 'spear' || player.gunMode ||
        Math.max(0.32, player.attackInterval * 0.9) >= stage4eSpearFlightTime() + 0.033;
    case 'revolver-draw': return player.attackInterval > 0.24;
    case 'rifle-bolt': return player.attackInterval > 0.28;
    default: return true;
  }
}

function stage4bSupportPick(pool, context) {
  const prefer = (id) => pool.find(card => card.id === id);
  if (context.hurt && prefer('health')) return prefer('health');
  if (context.rescue && prefer('speed')) return prefer('speed');
  if (context.returnTrip && prefer('armor')) return prefer('armor');
  return randomFrom(pool);
}

// A banked level has its own milestone. Only an actual, deliberate coop
// claim gets this treatment; ordinary field and synthetic draft contexts
// keep the original rules. Rerolls continue to exhaust the initial hand.
function stage72CoopClaimLevel() {
  if(typeof stage4e2OpeningUpgrade==='boolean'&&stage4e2OpeningUpgrade&&
      typeof homecoming72LiveDraftWindow==='function'&&homecoming72LiveDraftWindow()==='coop')
    return player.level-stage4e2PendingUpgrades;
  return null;
}
function stage72RefitWindow(level=stage72CoopClaimLevel()??player.level) {
  return level>=8&&(level-8)%3===0;
}
function stage72RefitCanOffer(context) {
  const claim=stage72CoopClaimLevel();
  return (claim??player.level)>=8&&
    (!context.hurt&&!context.rescue||claim!==null&&stage72RefitWindow(claim));
}

function buildUpgradeChoices(excludedIds = new Set()) {
  const context = stage4bDraftContext();
  // These mutually exclusive cards appear together in the planned fork;
  // ordinary rerolls cannot randomly reveal one without its alternative.
  const mechanisms = availableMechanismSkills().filter(c=>c.id!=='cold-mastery'&&c.id!=='end-cold-weapons');
  const weapons = weaponUpgrades().filter(stage4bCanImprove);
  const support = commonUpgrades().filter(stage4bCanImprove);
  const chosen = [];
  const used = new Set(excludedIds);
  const fresh = pool => pool.filter(card => !used.has(card.id));
  function take(card) {
    if (!card || used.has(card.id)) return;
    chosen.push(card);
    used.add(card.id);
  }

  // A weapon, a build direction and a practical escape/recovery option. A
  // reroll exhausts unseen cards across all pools before reusing *any* pick.
  const prototype=weapons.find(c=>c.id==='revolver-cover'||c.id==='rifle-anchor'||c.id==='shotgun-recoil');
  const refitWindow=prototype&&stage72RefitWindow()&&!used.has(prototype.id);
  take(refitWindow?prototype:randomFrom(fresh(weapons).filter(c=>c!==prototype)));
  const options = fresh(mechanisms);
  const dog = options.find(card => card.id === 'brucie');
  const shield = options.find(card => card.id === 'knife-shield');
  if (context.rescue && dog) take(dog);
  else if (context.escort && dog && !skillLevel('brucie') && Math.random() < 0.55) take(dog);
  else if (context.returnTrip && shield && !skillLevel('knife-shield') && Math.random() < 0.55) take(shield);
  else take(randomFrom(options));

  const utility = support.filter(card => ['health', 'armor', 'speed'].includes(card.id));
  const covered = chosen.some(card => ['brucie', 'knife-shield'].includes(card.id));
  take(stage4bSupportPick(fresh(covered ? support : utility), context));
  const all = [...support, ...weapons, ...mechanisms];
  while (chosen.length < 3) {
    const card = randomFrom(fresh(all));
    if (!card) break;
    take(card);
  }
  if (chosen.length < 3) {
    used.clear();
    chosen.forEach(card => used.add(card.id));
    while (chosen.length < 3) {
      const card = randomFrom(fresh(all));
      if (!card) break;
      take(card);
    }
  }
  // Surface immediate ways out first, but retain a predictable hand order
  // otherwise. Never move the two mutually exclusive overlimit routes.
  const urgent = context.hurt ? 'health' : context.rescue ? 'brucie' : context.returnTrip ? 'armor' : null;
  const index = chosen.findIndex(card => card.id === urgent);
  if (index > 0) chosen.unshift(chosen.splice(index, 1)[0]);
  return chosen;
}

// One copy source for the draft and codex. The preset worldline has a
// different sword cadence, and revolver locks never exceed the real cap.
function stage4bRingPreview(p=player){
  const beat=p.gunMode||!p.phase10ColdPledge?3:2;
  if(p.gunMode){
    const cap=phase14CoverPistol(p)?3:7,from=phase14RevolverSlots(p),to=Math.min(cap,from+2);
    const range=Math.round(phase14RevolverRange(p)),next=Math.round(phase14RevolverRange(p,1.12));
    return {text:to===from?'每 '+beat+' 轮环斩 · 锁定已满':'锁定 '+from+' → '+to+' 只',
      effect:'每 '+beat+' 轮放出一圈剑气；索敌 '+range+' → '+next+' 步，锁定最多 '+cap+' 只。'};
  }
  const future=p.phase10ColdPledge?'':' 若之后转左轮，最多额外锁定 2 只。';
  return {text:'每 '+beat+' 击环斩 · 剑长 +12%',
    effect:'剑气改为 360° 环斩；普通挥剑距离 +12%。'+future};
}

// Preview the effective, capped change. No clone-and-apply: upgrading may
// spend a level, mutate live projectiles or unlock a one-way worldline.
function stage4bSpearLimitPreview(id, p = player) {
  if (id === 'spear-sun') {
    const volley = p.spearCount || 1;
    const next = Math.min(6, volley + 1);
    const label = p.gunMode ? '弹道' : '投枪';
    const count = volley === next ? label + '已满 6 路' : label + ' ' + volley + ' → ' + next;
    const pierce = p.gunMode ? '单条弹道穿透 +3 只' : '每支长枪穿透 +8 只';
    return {text: count + ' · ' + pierce, effect: p.gunMode
      ? '提高每发基础伤害和侧翼伤害；同轮不会重复打中同一只狐狸。'
      : '强化去程、回程与侧翼，连续穿透时伤害衰减更小。'};
  }
  const before = p.dashEvery || 4;
  const after = Math.min(before, 3);
  const kind = p.gunMode ? '轮射击' : '次投枪';
  const beat = before === after ? '仍每 ' + after + ' ' + kind : '每 ' + before + ' → ' + after + ' ' + kind;
  return {text: beat + ' · 两段位移', effect: '首段距离 +18%。向移动方向穿阵，岩石仍会挡住去路。'};
}

function stage4bHammerLimitPreview(id, p = player) {
  const shotgun = p.gunArchetype === 'shotgun';
  if(id === 'hammer-sky')return {
    text:'伤害 +12% · 延迟再震',
    effect:shotgun?'霰弹在前方留下余爆。移开也会引爆，但不会穿过岩石和倒木。'
      :'在落锤处留下第二次震波。守卫走开也照样触发。'
  };
  const stunRound = n => Math.round(n * 100) / 100;
  const scale = shotgun ? .55 : 1;
  return {text:'眩晕 '+stunRound(p.stunDuration*scale)+' → '+stunRound((p.stunDuration+.42)*scale)+' 秒',
    effect:'击退更强。击败已眩晕的狐狸，周围狐狸也会被震晕。'};
}

function stage4bCardInfo(card) {
  const p = player, id = card.id, rank = skillLevel(id);
  const round = n => Math.round(n * 100) / 100;
  const delta = (label, from, to, unit = '') => label + ' ' + round(from) + ' → ' + round(to) + unit;
  const interval = (scale, floor) => delta('间隔', p.attackInterval, Math.max(floor, p.attackInterval * scale), ' 秒');
  const wave = p.spearCount || 1;
  const double = p.doubleSlashChance || 0;
  const range = p.attackRange;
  const evolved = ({sword:'左轮',spear:'步枪',hammer:'霰弹枪'})[p.weapon];
  const current = p.gunMode ? evolved : WEAPONS[p.weapon].name;
  const dual = (id === 'brucie' && skillLevel('knife-shield') || id === 'knife-shield' && skillLevel('brucie')) && !p.stage4dWatchPartners;
  const tech = (id === 'break-cauldron' && p.gunMode || id === 'end-cold-weapons' && skillLevel('break-cauldron')) && !p.stage4dTechLeap;
  const rankLabel = card.maxLevel > 1 ? ' · ' + (rank + 1) + '/' + card.maxLevel : '';
  const combo = dual ? '守望相助 · 犬援更快，补盾' : tech ? (p.overlimitChosen ? '技术跃迁 · 提速' : '技术跃迁 · 提速补火') : '';
  const detail = typeof card.description === 'function' ? card.description() : card.description;
  const stat = (role, text, effect = detail) => ({role:role + rankLabel, text, effect, combo});
  switch (id) {
    case 'health': return stat('急救', delta('生命', Math.ceil(p.health), Math.ceil(Math.min(p.maxHealth + 25, p.health + 35))), '上限 +25，立即恢复至多 35 点。');
    case 'armor': return stat('抵伤', delta('减伤', p.armor * 100, Math.min(60, p.armor * 100 + 15), '%'), '每次受击都能少掉血，最高减伤 60%。');
    case 'speed': return stat('机动', delta('移速', Math.round(p.speed), Math.round(p.speed * 1.07)), '赶路更快，方便追截叼鸡的狐狸。');
    case 'rate': return stat('快攻', interval(0.9, 0.32), '缩短攻击间隔，最低 0.32 秒。');
    case 'damage': return stat('强攻', current + '伤害 +18%', p.weapon === 'spear' ? '同时提高 12% 突进伤害。' : '提升每击伤害，适合快速击退重型狐狸。');
    case 'brucie': {
      const cd = p.stage4dWatchPartners || dual ? 8 : [14, 10.5, 9][rank];
      return stat('救援', (rank === 2 ? '双犬' : '牧犬') + ' · 每 ' + cd + ' 秒', ['小鸡被叼时会转身追救，绕开岩石和倒木；咬中定身 0.65 秒。','每口伤害 12 → 18，定身延长至 0.9 秒。','两只牧犬分别追敌，每口定身 0.9 秒。'][rank]);
    }
    case 'knife-shield': return stat('格挡', ['每 3 击蓄 1 盾', '反击伤害 +30%', '每 2 击蓄盾 · 存 2 盾'][rank], ['立即补盾。贴身时挡住碰撞，震退周围狐狸。','贴身触发时按武器反击，短暂无敌。','再次提高反击伤害，可连续应对围攻。'][rank]);
    case 'break-cauldron': return stat('蓄势', '集满 20 鼎火开超限', STAGE4C_CAULDRON_RULES + '。');
    case 'tech-riposte': return stat('战技 · 反打',card.tag);
    case 'tech-guard-sword': return stat('战技 · 截招','停步约 0.22 秒 · 每 5 秒一次',detail);
    case 'tech-angle-spear': return stat('战技 · 变线','投出后横移 · 主枪斜向返回',detail);
    case 'tech-cross-hammer': return stat('战技 · 开路','横移蓄力 · 侧向开路',detail);
    case 'tech-escort': return stat('战技 · 护队',card.tag);
    case 'cold-mastery': return stat('打法承诺', current+'专精 · 仍可破鼎');
    case 'end-cold-weapons': return stat('爆发 / 装填', current + ' → ' + evolved, ({sword:'中距离多目标，打完 4 轮要装填。',spear:'远距离贯穿，齐射不叠打同一目标，打完 3 轮要装填。',hammer:'近距离控场，打完 2 轮要装填。'})[p.weapon]+' 本局不可撤销。');
    case 'sword-range': return stat('范围', delta('剑长', range, range * 1.2), '扩大斩击范围，提前截住逼近的狐狸。');
    case 'sword-knock': return stat('控场', '击退 +45%', '挥剑扇面变宽，把围上来的狐狸推开。');
    case 'sword-double': return stat('追击', delta('追加斩', double * 100, Math.min(75, double * 100 + 35), '%'), '一次出手有几率连斩两次，最高 75%。');
    case 'hammer-radius': return stat('范围', '震地半径 +22%', '攻击距离也提高 12%，适合守住路口。');
    case 'hammer-stun': return stat('控场', delta('眩晕', p.stunDuration, p.stunDuration + 0.35, ' 秒'), '延长控制，给队伍留出撤离时间。');
    case 'hammer-force': return stat('强攻', '伤害 +12% · 击退 +45%', '砸开围堵，为后排小鸡清路。');
    case 'spear-volley': case 'rifle-volley':
      return stat('齐射', delta(p.gunMode ? '弹道' : '投枪', wave, wave + 1), '增加一条侧翼攻击路线，扩大正面覆盖。');
    case 'spear-edge': return stat('穿透', '往返伤害 +18%', '每支长枪还能额外穿透一只狐狸。');
    case 'spear-return-force': {
      const before = Math.max(p.attackInterval, stage4eSpearFlightTime());
      const after = Math.max(Math.min(p.attackInterval, Math.max(0.36,p.attackInterval * 0.94)), stage4eSpearFlightTime(p.projectileSpeed * 1.15));
      return stat('回收', '回程 +24% · 枪速 +15%', after < before ? delta('一轮约', before, after, ' 秒') : '提速已达上限，仍可强化回程。');
    }
    case 'spear-dash-growth': return stat('机动', '突进距离与伤害 +15%', '每 3 次投枪触发突进，注意避开岩石。');
    case 'revolver-chamber': return stat('群攻', delta('锁定', p.revolverTargets, p.revolverTargets + 1, ' 只'), '每轮多照顾一个目标，适合应付包夹。');
    case 'revolver-cover': {
      const before=Math.round(phase14RevolverRange(p));
      const next=Math.round(phase14RevolverRange(p,1,true));
      return stat('取舍 · 护航','索敌 '+before+' → '+next+' 步 · 3 轮 / 匣',detail);
    }
    case 'revolver-draw': return stat('快攻', interval(0.86, 0.24), '缩短攻击间隔，最低 0.24 秒。');
    case 'revolver-fan': {
      const before=Math.round(phase14RevolverRange(p));
      const next=Math.round(phase14RevolverRange(p,1.22));
      return stat('范围',delta('索敌',before,next,' 步'),phase14CoverPistol(p)?
        '更早锁定逼近的狐狸；每轮仍最多锁定 3 只，截招距离不变。':'更早锁定两侧逼近的狐狸，不增加锁定数量。');
    }
    case 'shotgun-recoil': return stat('取舍 · 后退','满膛首轮可退蹬 · 这轮弹势变窄',detail);
    case 'rifle-anchor': return stat('取舍 · 换位','每匣 3 → 2 轮 · 首轮可错角',detail);
    case 'rifle-pierce': return stat('穿透', delta('穿透', p.maxPierce, p.maxPierce + 2, ' 只'), '让追兵排成一线，一次穿过更多目标。');
    case 'rifle-bolt': return stat('快攻', interval(0.87, 0.28), '缩短攻击间隔，最低 0.28 秒。');
    case 'rifle-slide': return stat('机动', '滑步距离 +8%', '每 3 次射击触发一次位移。');
    case 'shotgun-caliber': return stat('强攻', '伤害 +18% · 击退 +20%', '贴近时爆发更强，击退包围的狐狸。');
    case 'shotgun-spread': return stat('范围', '覆盖半径 +20%', '向更远处延伸扇形火力。');
    case 'shotgun-stun': return stat('控场', delta('眩晕', p.stunDuration * 0.55, (p.stunDuration + 0.32) * 0.55, ' 秒'), '延长近身控制，方便护送小鸡。');
    case 'sword-ring': {const ring=stage4bRingPreview(p);return stat('超限 · 群攻',ring.text,ring.effect);}
    case 'sword-chase': return stat('超限 · 连击', '追击伤害 58%', '击败后自动追击附近目标，适合追杀残血狐狸。');
    case 'spear-sun': case 'spear-dragon': {
      const route = stage4bSpearLimitPreview(id, p);
      return stat('超限 · ' + (id === 'spear-sun' ? '穿透' : '机动'), route.text, route.effect);
    }
    case 'hammer-sky': case 'hammer-control': {
      const route=stage4bHammerLimitPreview(id,p);
      return stat('超限 · '+(id==='hammer-sky'?'爆发':'控场'),route.text,route.effect);
    }
    default: return stat(card.rarity || '强化', card.name);
  }
}

function stage4bCardArt(id) {
  if (id === 'brucie') return '<img alt="" src="./assets/sprites/brucie.svg">';
  const paths = {
    'tech-guard-sword':'M18 3V33 M10 20H26 M8 8 2 14 8 20 M28 8 34 14 28 20',
    'tech-angle-spear':'M7 8H30L11 31 M12 21 11 31 21 30 M29 3 35 5 33 12Z',
    'tech-cross-hammer':'M9 31 26 14 M18 7 32 19 36 14 24 3Z M5 24H15 M8 20 4 24 8 28',
    'shotgun-recoil':'M5 32 15 22 25 31 M15 22 10 22 M17 19 31 9 36 13 22 24 M24 24 32 24',
    'rifle-anchor':'M6 29 18 20 9 12 22 5 34 14 22 23 30 34 M18 20H32 M30 18 33 20 30 23',
    'knife-shield':'M20 5 34 10 32 22Q30 30 20 35Q9 30 8 22L6 10Z M20 10V30M12 17H28',
    armor:'M20 5 34 10 32 22Q30 30 20 35Q9 30 8 22L6 10Z M12 15 20 20 28 15 M13 22 20 26 27 22',
    health:'M20 34 7 21C-1 10 12 1 20 11C28 1 41 10 33 21Z M20 14V26 M14 20H26',
    speed:'M6 29Q12 9 35 6Q34 30 15 30Z M5 35 27 14 M17 23V16 M22 20H29',
    'break-cauldron':'M8 12H32L34 19Q35 31 20 31Q5 31 6 19Z M12 31 9 35 M28 31 31 35M6 10V5H12V10M28 10V5H34V10 M12 20H28',
    rate:'M13 6H27 M20 6V10 M20 11A12 12 0 1 1 19.9 11 M20 23 26 17',
    damage:'M19 35Q2 32 10 14L15 20Q21 10 18 4Q29 7 28 20L32 16Q39 32 19 35Z M19 33Q13 29 22 22Q27 32 19 33Z',
    'end-cold-weapons':'M6 14H34L29 22H7Z M8 22 6 32 14 32 17 22 M23 22Q23 30 16 28 M27 14 30 9',
  };
  const path = paths[id] || (player.gunMode && paths['end-cold-weapons']);
  if (path) return '<svg viewBox="0 0 40 40"><path d="' + path + '" /></svg>';
  const img = document.querySelector('[data-weapon="' + player.weapon + '"] img');
  return img ? '<img class="draft-weapon" alt="" src="' + img.src + '">' : '';
}

function renderUpgradeChoices(choices) {
  ui.upgradeChoices.replaceChildren();
  stage4bLastChoices = choices.map(card => card.id);
  const overlimit = player.cauldronReady && !player.overlimitChosen;
  const worldline=choices.some(c=>c.id==='cold-mastery')&&choices.some(c=>c.id==='end-cold-weapons');
  const technique=choices.some(c=>c.id==='tech-riposte');
  const context = stage4bDraftContext();
  const title = ui.upgradePanel.querySelector('h2');
  const caption = ui.upgradePanel.querySelector('p');
  title.textContent = overlimit ? '鼎火已满' : worldline?'这局走哪种打法？':technique?'把冷兵器练出新招':'选择本次强化';
  const heading = ui.upgradePanel.querySelector('.upgrade-star');
  heading.textContent = '守卫者 · 等级 ' + player.level + (stage4e2PendingUpgrades ? '　余 ' + (stage4e2PendingUpgrades + 1) + ' 次' : '');
  const line = context.rescue ? '有小鸡被叼走' : context.hurt ? '守卫者负伤' : phase5.dropped ? '拾回落蛋' : context.returnTrip ? '护蛋归巢' : context.escort ? '小队出征' : '外出寻蛋';
  caption.textContent = overlimit ? '两条超限路线只能选一条。选第三项可留到下次升级。'
    : worldline?'专精与转枪只能选一个；也能先选第三项，下次再决定。':technique?'反打和护队任选其一；也可以先选第三项。':line + ' · 生命 ' + Math.ceil(player.health) + '/' + player.maxHealth + ' · 选一项，本局生效';
  ui.rerollButton.replaceChildren((overlimit||worldline||technique) ? '只换第三项　' : '换一批　', ui.rerollCount);
  for (const upgrade of choices) {
    const button = document.createElement('button');
    button.type = 'button';
    const rarity = upgrade.rarity || (upgrade.id.includes('-') ? '武器' : '基础');
    button.dataset.upgrade = upgrade.id;
    button.className = 'upgrade-choice rarity-' + rarity;
    const info = stage4bCardInfo(upgrade);
    button.innerHTML = `
      <span class="upgrade-rarity">${info.role}</span>
      <span class="upgrade-icon" aria-hidden="true">${stage4bCardArt(upgrade.id)}</span>
      <span class="upgrade-name">${upgrade.name}</span>
      <span class="upgrade-delta">${info.text}</span>
      <span class="upgrade-description">${info.effect}</span>
      ${info.combo ? '<span class="upgrade-combo">' + info.combo + '</span>' : ''}
    `;
    button.addEventListener('click', () => {
      if (state !== 'upgrading' || ui.upgradePanel.classList.contains('hidden') || !button.isConnected) return;
      const intervalBefore = player.attackInterval;
      upgrade.apply();
      // Retain the fraction of the attack already earned; no free extra shot.
      if (attackTimer > 0 && player.attackInterval < intervalBefore) {
        attackTimer *= player.attackInterval / intervalBefore;
      }
      ui.upgradePanel.classList.add('hidden');
      state = 'playing';
      previousTime = performance.now();
      playTone(760, 0.12, 0.045);
      updateHud();
    }, { once: true });
    ui.upgradeChoices.append(button);
  }
}

let stage4bDraftFocusTicket = 0;
function stage4bFocusOpenDraft() {
  const ticket = ++stage4bDraftFocusTicket;
  const originalFocus = document.activeElement;
  // Let the new cards paint before touching scroll/focus. With the panel
  // freshly revealed, setting scrollTop inside the combat tick forces a
  // full synchronous layout. The input trap already sees 'upgrading'.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (ticket !== stage4bDraftFocusTicket || state !== 'upgrading' ||
        ui.upgradePanel.classList.contains('hidden')) return;
    const active = document.activeElement;
    if (active !== originalFocus && active !== document.body && active !== ui.upgradePanel) return;
    ui.upgradePanel.scrollTop = 0;
    ui.upgradePanel.focus({preventScroll:true});
  }));
}

showUpgradeChoices = function showStage4bUpgradeChoices() {
  if (state !== 'playing') return;
  state = 'upgrading';
  cameraShake = 0;
  resetJoystick();
  stage4bRerollUsed = false;
  ui.rerollButton.disabled = false;
  ui.rerollCount.textContent = '1/1';
  renderUpgradeChoices(buildUpgradeChoices());
  keys.clear();
  ui.upgradePanel.classList.remove('hidden');
  stage4bFocusOpenDraft();
  playTone(940, 0.12, 0.045);
};

function rerollUpgradeChoices() {
  if (state !== 'upgrading' || ui.upgradePanel.classList.contains('hidden') || stage4bRerollUsed) return;
  stage4bRerollUsed = true;
  ui.rerollButton.disabled = true;
  ui.rerollCount.textContent = '0/1';
  renderUpgradeChoices(buildUpgradeChoices(new Set(stage4bLastChoices)));
  ui.upgradePanel.focus({preventScroll:true});
  playTone(610, 0.08, 0.035, 'triangle');
}

ui.rerollButton.addEventListener('click', rerollUpgradeChoices);
