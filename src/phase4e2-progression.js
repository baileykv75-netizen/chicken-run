// Earn experience in the field; draft earned choices between expeditions.
let stage4e2PendingUpgrades = 0;
let stage4e2OpeningUpgrade = false;
let stage4e2InTick = false;
let homecoming72FieldDraftUsed = false;
const homecoming72Draft = document.querySelector('#homecoming72Draft');

function homecoming72DraftWindow({carried=false, dropped=false, nearCoop=false, fieldDraftUsed=false, deliveries=0}={}) {
  if (carried || dropped) return '';
  if (nearCoop) return 'coop';
  return !fieldDraftUsed && deliveries===0 ? 'opening' : '';
}

function homecoming72LiveDraftWindow() {
  if (typeof phase5NearCoop!=='function') return '';
  return homecoming72DraftWindow({carried:!!phase5.carried,dropped:!!phase5.dropped,
    nearCoop:phase5NearCoop(),fieldDraftUsed:homecoming72FieldDraftUsed,deliveries:phase5.deliveries});
}

function homecoming72SyncDraft() {
  if (!homecoming72Draft) return;
  const banked=stage4e2PendingUpgrades;
  const ready=state==='playing' && banked>0 && homecoming72LiveDraftWindow()==='coop';
  const previous=homecoming72Draft.dataset.pending;
  if (homecoming72Draft.hidden!==!ready) homecoming72Draft.hidden=!ready;
  if(ready && previous!==String(banked)){
    homecoming72Draft.dataset.pending=String(banked);
    homecoming72Draft.textContent='选择强化 · '+banked+' 项';
  }
}

homecoming72Draft?.addEventListener('click',()=>stage4e2OpenNextUpgrade(true));

// Bind after all classic scripts have composed update(). A level earned during
// an attack must not suppress a later hit, death, egg drop or delivery in that
// same tick, nor render stale health. One opening pick; bank remaining picks.
window.addEventListener('DOMContentLoaded', () => {
  const runTick = update;
  update = function updateAndResolveRewards(dt) {
    stage4e2InTick = true;
    try {
      runTick(dt);
    } finally {
      stage4e2InTick = false;
    }
    if (stage4e2PendingUpgrades) stage4e2OpenNextUpgrade();
    homecoming72SyncDraft();
  };
}, { once:true });

function stage4e2NextExperienceRequirement(currentRequirement) {
  return Math.max(4, Math.ceil(currentRequirement * 1.18 + 0.7));
}

function stage4e2ExperienceMultiplier() {
  const dangerBonus = Math.min(0.35, Math.max(0, dangerLevel - 1) * 0.035);
  const early=typeof phase5NearCoop==='function' && phase5.deliveries<2;
  return early ? 1.14 + Math.min(.08,dangerBonus) : 1.5 + dangerBonus;
}

const stage4e2CreatePlayerBase = createPlayer;
createPlayer = function createStage4e2Player() {
  const next = stage4e2CreatePlayerBase();
  next.experienceNeeded = 4;
  return next;
};

const stage4e2ResetGameBase = resetGame;
resetGame = function resetStage4e2Progression() {
  stage4e2PendingUpgrades = 0;
  stage4e2OpeningUpgrade = false;
  homecoming72FieldDraftUsed=false;
  stage4e2ResetGameBase();
  homecoming72SyncDraft();
};

function stage4e2OpenNextUpgrade(fromCoop=false) {
  if (
    stage4e2InTick ||
    stage4e2OpeningUpgrade ||
    stage4e2PendingUpgrades <= 0 ||
    state !== 'playing'
  ) return;

  const window=homecoming72LiveDraftWindow();
  if (fromCoop ? window!=='coop' : window!=='opening') return;
  stage4e2OpeningUpgrade = true;
  if (!fromCoop) homecoming72FieldDraftUsed=true;
  stage4e2PendingUpgrades -= 1;
  try { showUpgradeChoices(); }
  finally {
    stage4e2OpeningUpgrade = false;
    homecoming72SyncDraft();
  }
}

gainExperience = function gainStage4e2Experience(amount) {
  if (!player || !Number.isFinite(amount) || amount <= 0) return;

  const boostedAmount = amount * stage4e2ExperienceMultiplier();
  const cultivationLevel = skillLevel('rogue-cultivation');
  let playerAmount = boostedAmount;

  if (cultivationLevel > 0) {
    const target = ensureCultivatedChick();
    const share = cultivationLevel === 1 ? 0.3 : cultivationLevel === 2 ? 0.4 : 0.5;
    const diverted = boostedAmount * share;
    if (target && !target.lost) {
      player.cultivationExp += diverted;
      target.cultivationPower = 1 + Math.sqrt(player.cultivationExp) * 0.42;
      playerAmount -= diverted;
    }
  }

  player.experience += playerAmount;
  let levelsEarned = 0;

  while (player.experience >= player.experienceNeeded) {
    player.experience -= player.experienceNeeded;
    player.level += 1;
    player.experienceNeeded = stage4e2NextExperienceRequirement(player.experienceNeeded);
    stage4e2PendingUpgrades += 1;
    levelsEarned += 1;
  }

  updateHud(true);

  if (levelsEarned > 0) {
    addParticles(player.x, player.y - 18, '⭐', Math.min(4, levelsEarned + 1));
    stage4e2OpenNextUpgrade();
    homecoming72SyncDraft();
  }
};

// The first successful escort is worth the first choice even if the
// player evaded the foxes. Do not layer a payout on top of combat levels.
function homecoming72FirstEscortPractice() {
  if (phase5.deliveries !== 1 || player.level !== 1) return false;
  const missing = player.experienceNeeded - player.experience;
  if (missing <= 0) return false;
  gainExperience((missing + 1e-8) / stage4e2ExperienceMultiplier());
  return player.level === 2;
}

const stage4e2DefeatFoxBase = defeatFox;
defeatFox = function defeatStage4e2Fox(fox) {
  const defeatedBefore = foxesDefeated;
  stage4e2DefeatFoxBase(fox);
  if (foxesDefeated <= defeatedBefore) return;

  // A small recurring payout makes dense waves produce visible progression bursts.
  if (foxesDefeated % 8 === 0) {
    const bonus = 2 + Math.min(2, Math.floor(Math.max(0, dangerLevel - 1) / 5));
    gainExperience(bonus);
    addParticles(fox.x, fox.y, '⭐', 3);
    playTone(980, 0.09, 0.04, 'triangle');
  }
};

// The card dismisses independently. Another draft always needs a new,
// deliberate click in the coop, never the click that picked this card.
ui.upgradeChoices.addEventListener('click', (event) => {
  if (event.target.closest('.upgrade-choice')) homecoming72SyncDraft();
});
