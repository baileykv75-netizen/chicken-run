// Phase 4D: current build view, persistent skill codex and combo notifications.
ui.buildButton = document.querySelector('#buildButton');
ui.codexButton = document.querySelector('#codexButton');
ui.pauseCodexButton = document.querySelector('#pauseCodexButton');
ui.buildPanel = document.querySelector('#buildPanel');
ui.closeBuildButton = document.querySelector('#closeBuildButton');
ui.currentBuildList = document.querySelector('#currentBuildList');
ui.comboList = document.querySelector('#comboList');
ui.codexList = document.querySelector('#codexList');
ui.codexCount = document.querySelector('#codexCount');
ui.pauseBuildList = document.querySelector('#pauseBuildList');
ui.buildStats = document.querySelector('#buildStats');
ui.comboToast = document.querySelector('#comboToast');

const STAGE4D_SEEN_KEY = 'chickenRunSeenSkills4d';
let stage4dPanelReturnState = 'menu';
let stage4dToastTimer = 0;

const STAGE4D_COMBOS = {
  'watch-partners': {
    icon: '🐕🛡️', name: '守望相助',
    description: '布鲁斯负责控场，刀盾负责兜底；召唤更勤快，并立即补充一次盾反。',
  },
  'tech-leap': {
    icon: '🔫🏺', name: '技术跃迁',
    description: '枪械攻击间隔缩短 7%；尚未超限时额外获得 5 点鼎火。',
  },
};

const stage4dRetired = new Set(['chick-awaken','rogue-cultivation','chicken-hill','rally','chicken-prodigy','return-trained']);
const stage4dSessionSeen = Object.create(null);
let stage4dPendingSeen = Object.create(null);
let stage4dSaveScheduled = false;
function stage4dReadSeenDisk() {
  const raw = window.localStorage.getItem(STAGE4D_SEEN_KEY);
  try { return JSON.parse(raw || '{}') || {}; }
  catch { return {}; }
}
function stage4dCanonicalSeen(seen) {
  // Older saves may contain cards no longer offered. Keep valid discoveries.
  return Object.fromEntries(Object.entries(seen).filter(([id, card]) =>
    !stage4dRetired.has(id) && card?.id === id &&
    typeof card.name === 'string' && typeof card.rarity === 'string').map(([id,card]) =>
      [id,id==='break-cauldron'?{...card,description:STAGE4C_CAULDRON_DESC}:card]));
}
function stage4dReadSeen() {
  let stored;
  try { stored = stage4dReadSeenDisk(); } catch { stored = {}; }
  return stage4dCanonicalSeen({...stage4dSessionSeen,...stored,...stage4dPendingSeen});
}
function stage4dFlushSeen() {
  stage4dSaveScheduled = false;
  if (!Object.keys(stage4dPendingSeen).length) return;
  try {
    // Read the latest store here, not on the frame that opens the draft.
    const records = stage4dCanonicalSeen({...stage4dReadSeenDisk(),...stage4dPendingSeen});
    window.localStorage.setItem(STAGE4D_SEEN_KEY, JSON.stringify(records));
    stage4dPendingSeen = Object.create(null);
  } catch {
    // Keep discoveries visible for this page and retry on a later draft/exit.
  }
}
function stage4dQueueSeen() {
  if (stage4dSaveScheduled || !Object.keys(stage4dPendingSeen).length) return;
  stage4dSaveScheduled = true;
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(stage4dFlushSeen,{timeout:1200});
  } else {
    window.setTimeout(stage4dFlushSeen,240);
  }
}
window.addEventListener('pagehide',stage4dFlushSeen);

function stage4dDescription(upgrade) {
  try {
    return typeof upgrade.description === 'function' ? upgrade.description() : upgrade.description || '';
  } catch {
    return '';
  }
}

function stage4dRarity(upgrade) {
  if (upgrade.rarity) return upgrade.rarity;
  if (upgrade.id?.includes('sword') || upgrade.id?.includes('spear') || upgrade.id?.includes('hammer')) return '武器';
  return '基础';
}

function stage4dRememberSeen(upgrade) {
  if (!upgrade?.id) return;
  const record = {
    id: upgrade.id,
    icon: upgrade.icon || '✦',
    name: upgrade.name || upgrade.id,
    rarity: stage4dRarity(upgrade),
    description: stage4dDescription(upgrade),
  };
  const prior = stage4dSessionSeen[upgrade.id];
  if (prior && record.icon===prior.icon && record.name===prior.name &&
      record.rarity===prior.rarity && record.description===prior.description) return;
  stage4dSessionSeen[upgrade.id] = stage4dPendingSeen[upgrade.id] = record;
}

function stage4dRecordAcquired(upgrade) {
  if (!player || !upgrade?.id) return;
  player.stage4dAcquired ||= Object.create(null);
  player.stage4dAcquiredMeta ||= Object.create(null);
  player.stage4dAcquired[upgrade.id] = (player.stage4dAcquired[upgrade.id] || 0) + 1;
  player.stage4dAcquiredMeta[upgrade.id] = {
    id: upgrade.id,
    icon: upgrade.icon || '✦',
    name: upgrade.name || upgrade.id,
    rarity: stage4dRarity(upgrade),
    description: stage4dDescription(upgrade),
  };
}

function stage4dAnnounceCombo(comboId) {
  const combo = STAGE4D_COMBOS[comboId];
  if (!combo || !ui.comboToast) return;
  window.clearTimeout(stage4dToastTimer);
  ui.comboToast.innerHTML = `<span>${combo.icon}</span><strong>组合解锁：${combo.name}</strong><small>${combo.description}</small>`;
  ui.comboToast.classList.remove('hidden');
  requestAnimationFrame(() => ui.comboToast.classList.add('show'));
  playStage4dSound('combo');
  stage4dToastTimer = window.setTimeout(() => {
    ui.comboToast.classList.remove('show');
    stage4dToastTimer = window.setTimeout(() => ui.comboToast.classList.add('hidden'), 220);
  }, 3100);
}

function stage4dUnlockCombo(comboId, applyEffect) {
  if (!player) return;
  player.stage4dCombos ||= Object.create(null);
  if (player.stage4dCombos[comboId]) return;
  player.stage4dCombos[comboId] = true;
  applyEffect?.();
  stage4dAnnounceCombo(comboId);
}

function stage4dDetectCombos() {
  if (!player?.skillLevels) return;
  if (skillLevel('brucie') > 0 && skillLevel('knife-shield') > 0) {
    stage4dUnlockCombo('watch-partners', () => {
      player.stage4dWatchPartners = true;
      player.brucieCooldown = Math.min(player.brucieCooldown, 4);
      player.knifeShieldCharges = Math.max(1, player.knifeShieldCharges || 0);
    });
  }
  if (skillLevel('break-cauldron') > 0 && skillLevel('end-cold-weapons') > 0) {
    stage4dUnlockCombo('tech-leap', () => {
      player.stage4dTechLeap = true;
      player.attackInterval = Math.max(0.2, player.attackInterval * 0.93);
      stage4cChargeCauldron(5);
    });
  }
}

function stage4dSkillCard(record, count = 1) {
  // Codex text may come from an older local save, not just live definitions.
  const plain = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const level = count > 1 ? `<b>×${count}</b>` : '';
  return `<article class="build-skill-card"><span class="build-skill-icon">${plain(record.icon || '✦')}</span><div><strong>${plain(record.name || record.id)}${level}</strong><small>${plain(record.rarity || '技能')} · ${plain(record.description || '本局已获得')}</small></div></article>`;
}

function stage4dCurrentRecords() {
  if (!player) return [];
  const records = [];
  const counts = player.stage4dAcquired || {};
  const metadata = player.stage4dAcquiredMeta || {};
  for (const [id, count] of Object.entries(counts)) {
    const record = { ...metadata[id], id, count };
    if (id === 'brucie' && player.stage4dWatchPartners) {
      record.description = '守望相助：每 8 秒召来' + (count >= 3 ? '两只' : '一只') + '牧犬，优先扑向叼鸡的狐狸。';
    }
    records.push(record);
  }
  return records.sort((a, b) => (a.rarity || '').localeCompare(b.rarity || '') || a.name.localeCompare(b.name));
}

function stage4dWeaponSummary() {
  if (!player) return '尚未开始本局';
  const weaponName = player.gunMode
    ? player.gunArchetype==='revolver' ? (phase14CoverPistol()?'护航手铳':'左轮')
      : player.gunArchetype==='rifle' ? (player.phase20AnchorRifle?'留影步枪':'步枪')
      : player.phase20Recoil?'退蹬霰弹':'霰弹枪'
    : player.phase11Technique==='tech-cross-hammer'?'侧步横锤':player.phase11Technique==='tech-angle-spear'?'牵线回枪':player.phase11Technique==='tech-guard-sword'?'守锋截斩':WEAPONS[player.weapon].name;
  const routeNames = {
    'sword-ring': '无死角', 'sword-chase': '追光',
    'spear-sun': '贯日', 'spear-dragon': '游龙',
    'hammer-sky': '天崩', 'hammer-control': '镇场',
  };
  const route = player.overlimitRoute ? ` · 超限：${routeNames[player.overlimitRoute] || player.overlimitRoute}` : '';
  return `${WEAPONS[player.weapon].icon} ${weaponName}${route} · Lv.${player.level}`;
}

function stage4dRenderPauseSummary() {
  if (!ui.pauseBuildList) return;
  const records = stage4dCurrentRecords().slice(0, 5);
  ui.pauseBuildList.innerHTML = player
    ? `<strong class="pause-weapon-line">${stage4dWeaponSummary()}</strong>${records.length ? records.map((item) => stage4dSkillCard(item, item.count)).join('') : '<p class="empty-build">本局尚未获得技能。</p>'}`
    : '<p class="empty-build">本局尚未开始。</p>';
}

function stage4dRenderBuildPanel() {
  if(typeof phase72PaintBadges==='function')phase72PaintBadges();
  if (ui.buildStats) ui.buildStats.textContent = stage4dWeaponSummary();
  const current = stage4dCurrentRecords();
  ui.currentBuildList.innerHTML = current.length
    ? current.map((item) => stage4dSkillCard(item, item.count)).join('')
    : '<p class="empty-build">本局尚未获得技能；升级后会在这里形成你的构筑。</p>';

  const activeCombos = player?.stage4dCombos || {};
  const comboIds = Object.keys(activeCombos).filter((id) => activeCombos[id] && STAGE4D_COMBOS[id]);
  ui.comboList.innerHTML = comboIds.length
    ? comboIds.map((id) => stage4dSkillCard({ ...STAGE4D_COMBOS[id], rarity: '组合' })).join('')
    : '<p class="empty-build">组合尚未触发。机制技能之间存在隐藏联动。</p>';

  const seen = Object.values(stage4dReadSeen());
  ui.codexCount.textContent = String(seen.length);
  ui.codexList.innerHTML = seen.length
    ? seen.sort((a, b) => a.rarity.localeCompare(b.rarity) || a.name.localeCompare(b.name)).map((record) => stage4dSkillCard(record)).join('')
    : '<p class="empty-build">升级界面见过的技能会自动记录在这里。</p>';
}

// The skill ledger can be consulted while choosing a card. It must always
// return to its caller, never resume a hidden simulation beneath either panel.
function stage4dOpenBuildPanel(source = 'menu') {
  if (!ui.buildPanel.classList.contains('hidden')) return;
  if (source === 'paused' && ui.pausePanel.classList.contains('hidden')) return;
  stage4dPanelReturnState = source;
  keys.clear();
  if (source === 'playing') pauseGame();
  if (source === 'playing' || source === 'paused') ui.pausePanel.classList.add('hidden');
  if (source === 'upgrading') ui.upgradePanel.classList.add('hidden');
  if (source === 'menu') ui.startPanel.classList.add('hidden');
  stage4dRenderBuildPanel();
  ui.buildPanel.classList.remove('hidden');
  ui.buildPanel.scrollTop = 0;
  ui.closeBuildButton.focus({preventScroll:true});
  playStage4dSound('panel');
}

function stage4dCloseBuildPanel() {
  if (ui.buildPanel.classList.contains('hidden')) return;
  ui.buildPanel.classList.add('hidden');
  state = stage4dPanelReturnState;
  if (state === 'playing') {
    previousTime = performance.now();
  } else if (state === 'upgrading') {
    ui.upgradePanel.classList.remove('hidden');
    ui.upgradePanel.focus({preventScroll:true});
  } else if (state === 'paused') {
    stage4dRenderPauseSummary();
    ui.pausePanel.classList.remove('hidden');
    ui.pauseCodexButton.focus({preventScroll:true});
  } else {
    ui.startPanel.classList.remove('hidden');
    ui.codexButton.focus({preventScroll:true});
  }
  playStage4dSound('panel');
}

ui.upgradePanel.tabIndex = -1;
ui.upgradePanel.setAttribute('role','dialog');
ui.upgradePanel.setAttribute('aria-label','选择本次强化');
ui.buildPanel.setAttribute('role','dialog');
ui.buildPanel.setAttribute('aria-label','构筑与技能图鉴');
ui.buildPanel.setAttribute('aria-modal','true');
window.addEventListener('keydown', event => {
  const reading = !ui.buildPanel.classList.contains('hidden');
  if (!reading && state !== 'upgrading') return;
  const key = event.key;
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  const confirm = key === ' ' || key === 'Enter';
  const move = ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(key);
  if (!confirm && !move && key !== 'Escape' && key !== 'Tab' && !['w','a','s','d'].includes(key.toLowerCase())) return;
  event.stopImmediatePropagation();
  if (reading) {
    if (move || (confirm && ui.buildPanel.contains(document.activeElement))) return;
    event.preventDefault();
    if (key === 'Escape' && !event.repeat) stage4dCloseBuildPanel();
    if (key === 'Tab') {
      const items=[...ui.buildPanel.querySelectorAll('button:not(:disabled),summary')];
      const index=items.indexOf(document.activeElement);
      const next=index<0?(event.shiftKey?items.length-1:0):(index+(event.shiftKey?-1:1)+items.length)%items.length;
      items[next]?.focus();
    }
    return;
  }
  event.preventDefault();
  // A mid-fight Space/Escape or held movement key must not spend a level.
  if (key === 'Escape') return;
  if (confirm) {
    if (event.repeat) return;
    const target = document.activeElement;
    if (target === ui.buildButton || (ui.upgradePanel.contains(target) && target.matches('button'))) target.click();
    return;
  }
  if (!move && key !== 'Tab') return;
  const controls = [...ui.upgradePanel.querySelectorAll('button:not(:disabled)')];
  if (key === 'Tab') controls.push(ui.buildButton);
  const previous = controls.indexOf(document.activeElement);
  const back = key === 'ArrowLeft' || key === 'ArrowUp' || (key === 'Tab' && event.shiftKey);
  const index = previous < 0 ? (back ? controls.length-1 : 0) : (previous+(back?-1:1)+controls.length)%controls.length;
  controls[index]?.focus();
}, true);

const stage4dResetBase = resetGame;
resetGame = function resetStage4dBuildState() {
  window.clearTimeout(stage4dToastTimer);
  ui.comboToast?.classList.add('hidden');
  ui.comboToast?.classList.remove('show');
  ui.buildPanel.classList.add('hidden');
  ui.upgradePanel.classList.add('hidden');
  keys.clear();
  stage4dResetBase();
  player.stage4dAcquired = Object.create(null);
  player.stage4dAcquiredMeta = Object.create(null);
  player.stage4dCombos = Object.create(null);
};

const stage4dRenderUpgradeBase = renderUpgradeChoices;
renderUpgradeChoices = function renderStage4dUpgradeChoices(choices) {
  const wrapped = choices.map((upgrade) => {
    // Resolve dynamic text before applying; afterwards it describes NEXT rank.
    const snapshot = { ...upgrade, description: stage4dDescription(upgrade) };
    stage4dRememberSeen(snapshot);
    const originalApply = upgrade.apply;
    return {
      ...upgrade,
      apply: () => {
        originalApply();
        stage4dRecordAcquired(snapshot);
        stage4dDetectCombos();
        playStage4dSound('upgrade');
      },
    };
  });
  stage4dQueueSeen();
  stage4dRenderUpgradeBase(wrapped);
};

const stage4dPauseBase = pauseGame;
pauseGame = function pauseStage4dGame() {
  stage4dPauseBase();
  if (state === 'paused') stage4dRenderPauseSummary();
};

const stage4dBrucieBase = updateBrucie;
updateBrucie = function updateStage4dBrucie(deltaTime) {
  stage4dBrucieBase(deltaTime);
  if (player?.stage4dWatchPartners) player.brucieCooldown = Math.min(player.brucieCooldown, 8);
};

ui.buildButton.addEventListener('click', () => {
  if (['playing','paused','upgrading'].includes(state)) stage4dOpenBuildPanel(state);
});
ui.codexButton.addEventListener('click', () => stage4dOpenBuildPanel('menu'));
ui.pauseCodexButton.addEventListener('click', () => stage4dOpenBuildPanel('paused'));
ui.closeBuildButton.addEventListener('click', stage4dCloseBuildPanel);
ui.pauseButton.addEventListener('click', () => window.setTimeout(stage4dRenderPauseSummary, 0));
window.addEventListener('keydown', (event) => {
  if ((event.key === 'Escape' || event.key === ' ') && state === 'paused') {
    window.setTimeout(stage4dRenderPauseSummary, 0);
  }
});

stage4dRenderBuildPanel();
