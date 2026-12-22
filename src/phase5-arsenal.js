// Phase 5C: coins, chicken upgrades, four weapon slots, inventory and shop.
const phase5Arsenal={items:[],serial:1,selectedId:null,category:'火力',tab:'equip',detailId:null,shopOpen:false,chest:null,chestSeed:0};
const phase5ShopButton=document.createElement('button');
phase5ShopButton.id='phase5ShopButton';phase5ShopButton.type='button';
phase5ShopButton.innerHTML='鸡棚 · 出战与装备<kbd class="p5-coop-key" aria-hidden="true">E</kbd>';
phase5ShopButton.setAttribute('aria-keyshortcuts','E');
phase5ShopButton.style.cssText='position:fixed;bottom:40px;left:50%;transform:translateX(-50%);z-index:12;background:#e0bb77;border:2px solid #92724e;color:#352c20;border-radius:12px;padding:10px 15px;font-weight:bold;display:none';
document.querySelector('#app').append(phase5ShopButton);
const phase5ShopPanel=document.createElement('div');
phase5ShopPanel.id='phase5ShopPanel';
phase5ShopPanel.className='p5-shop-panel';
phase5ShopPanel.setAttribute('role','dialog');
phase5ShopPanel.setAttribute('aria-modal','true');
phase5ShopPanel.setAttribute('aria-label','鸡棚整备');
const phase5ShopShade=document.createElement('div');
phase5ShopShade.className='p5-shade';
phase5ShopShade.setAttribute('aria-hidden','true');
phase5ShopShade.hidden=true;
document.querySelector('#app').append(phase5ShopShade,phase5ShopPanel);
const phase5CoinPill=document.createElement('div');
phase5CoinPill.id='phase5CoinPill';phase5CoinPill.className='pill';
phase5CoinPill.innerHTML='<svg class="home72-hud-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#hud-coin"/></svg><span id="phase5CoinValue">0</span>';
const phase5CoinValue=phase5CoinPill.querySelector('#phase5CoinValue');
phase5CoinPill.setAttribute('aria-label','0 金币');
function home72SetCoins(){const coins=String(phase5.gold);if(phase5CoinValue.textContent!==coins){phase5CoinValue.textContent=coins;phase5CoinPill.setAttribute('aria-label',coins+' 金币');}}
document.querySelector('#hud .hud-left')?.append(phase5CoinPill);

function phase5EnsureChick(chick) {
  if (!chick) return;
  chick.trainingLevel??=1;
  chick.equipment??=[];
  chick.maxHealth??=100;
  chick.health??=chick.maxHealth;
}
function phase5FindItem(uid) { return phase5Arsenal.items.find(item=>item.uid===uid); }
function phase5ChickItems(chick) {
  return (chick?.equipment||[]).map(phase5FindItem).filter(Boolean);
}
function phase5ChickHas(chick,id) {
  return phase5ChickItems(chick).filter(item=>item.id===id);
}
function phase5GearValue(item){
  const type=PHASE5_GEAR_BY_ID[item.id];
  return type.cost+(item.level>=2?25:0)+(item.level>=3?55:0);
}
function phase5ChickHpLimit(chick){
  phase5EnsureChick(chick);
  const base=[0,100,160,240][chick.trainingLevel]||100;
  const armor=phase5ChickHas(chick,'armor').reduce((sum,i)=>sum+30*i.level,0);
  return base+armor;
}
function phase5RefreshChickHp(chick){
  phase5EnsureChick(chick);
  const previousMax=chick.maxHealth||100;
  const fraction=Math.max(0,Math.min(1,chick.health/previousMax));
  chick.maxHealth=phase5ChickHpLimit(chick);
  // Preserve injury percentage, not the stale absolute 100 HP after promotion.
  // Also prevents equip/unequip armor from becoming a free healing exploit.
  chick.health=Math.min(chick.maxHealth,Math.round(chick.maxHealth*fraction));
}
function phase5AddItem(id,level=1){
  if(!PHASE5_GEAR_BY_ID[id])return null;
  const item={uid:phase5Arsenal.serial++,id,level:Math.max(1,Math.min(3,level)),cooldown:0,ownerId:null};
  phase5Arsenal.items.push(item);
  return item;
}
function phase5RemoveLostGear(){
  for(const chick of chicks){
    if(!chick.lost||chick.phase5GearRemoved)continue;
    const equipped=new Set(chick.equipment||[]);
    phase5Arsenal.items=phase5Arsenal.items.filter(item=>!equipped.has(item.uid));
    chick.equipment=[];chick.phase5GearRemoved=true;
  }
}
function phase5ChickById(id){
  return chicks.find(chick=>!chick.lost&&chick.id===id);
}
function phase5SelectedChick(){
  const selected=phase5ChickById(phase5Arsenal.selectedId);
  return selected&&selected.atCoop?selected:chicks.find(chick=>chick.atCoop&&!chick.lost)||null;
}
function phase5BuyGear(id){
  const type=PHASE5_GEAR_BY_ID[id];
  if(!type||(type.routeOnly&&!phase5.fordSignalUnlocked)||phase5.gold<type.cost)return false;
  phase5.gold-=type.cost;phase5AddItem(id);
  return true;
}
function phase5SellGear(uid){
  const item=phase5FindItem(uid);
  if(!item)return false;
  const owner=chicks.find(c=>(c.equipment||[]).includes(uid));
  if(owner&&!owner.atCoop)return false;
  if(owner){owner.equipment=owner.equipment.filter(x=>x!==uid);phase5RefreshChickHp(owner);}
  phase5.gold+=Math.floor(phase5GearValue(item)*.65);
  phase5Arsenal.items=phase5Arsenal.items.filter(x=>x!==item);
  return true;
}
function phase5UpgradeGear(uid){
  const item=phase5FindItem(uid);
  const owner=chicks.find(c=>(c.equipment||[]).includes(uid));
  if(!item||item.level>=3||owner&&!owner.atCoop)return false;
  const cost=item.level===1?25:55;
  if(phase5.gold<cost)return false;
  // A chick cannot keep using a weapon that would exceed its training level.
  if(owner&&(owner.trainingLevel||1)<=item.level)return false;
  phase5.gold-=cost;item.level++;if(owner)phase5RefreshChickHp(owner);
  return true;
}
function phase5UpgradeChick(chick){
  if(!chick||!chick.atCoop)return false;
  phase5EnsureChick(chick);
  const cost=chick.trainingLevel===1?35:chick.trainingLevel===2?75:null;
  if(cost===null||phase5.gold<cost)return false;
  phase5.gold-=cost;chick.trainingLevel++;
  phase5RefreshChickHp(chick);
  // Leveling raises max HP but does not restore HP.
  return true;
}
function phase5EquipItem(chick,uid){
  const item=phase5FindItem(uid);
  if(!chick||!chick.atCoop||!item)return false;
  phase5EnsureChick(chick);
  if(item.ownerId===chick.id){
    chick.equipment=chick.equipment.filter(x=>x!==uid);
    item.ownerId=null;phase5RefreshChickHp(chick);return true;
  }
  if(item.ownerId!==null||item.level>chick.trainingLevel||chick.equipment.length>=4)return false;
  chick.equipment.push(uid);item.ownerId=chick.id;
  phase5RefreshChickHp(chick);return true;
}
function phase13FullCarePrice(chick){
  return Math.max(2,Math.ceil((chick.maxHealth-chick.health)/5));
}
function phase13CarePrice(chick){
  const full=phase13FullCarePrice(chick);
  return Math.max(2,full-(chick.phase13Herbs?PHASE13_HERB_DISCOUNT:0));
}
function phase13UseCare(chick,cost){
  if(phase5.gold<cost)return false;
  const full=phase13FullCarePrice(chick);
  phase5.gold-=cost;
  chick.health=chick.maxHealth;
  if(cost<full)chick.phase13Herbs=false;
  return true;
}
function phase10FieldCareCost(chick){
  if(!chick||chick.lost||chick.carriedBy||chick.atCoop||chick.health<=0||
      chick.health>=chick.maxHealth||!phase5NearCoop()||!phase5WithinRecallRange(chick))return 0;
  return phase13CarePrice(chick);
}
function phase10FieldCare(chick){
  const cost=phase10FieldCareCost(chick);
  return !!cost&&phase13UseCare(chick,cost);
}
function phase5HealChick(chick){
  if(!chick||!chick.atCoop)return false;
  phase5RefreshChickHp(chick);
  const missing=Math.ceil(chick.maxHealth-chick.health);
  if(missing<=0)return false;
  return phase13UseCare(chick,phase13CarePrice(chick));
}
function phase5ShopCard(text,action,disabled=false,style=''){
  return '<button type="button" class="p5-action '+style+'" data-action="'+action+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
}
// Painted in the same warm ink and brass as the guardian. Native paths are
// packaged with the game; no dependency on platform-specific emoji fonts.
const phase5Sketches = {
  rotary:'<path fill="#c8814c" d="M6 24l11-8 5 6-6 5-2 10-7-2 3-7z"/><path fill="#8b9d95" d="M11 13l17-8 6 13-17 8z"/><path fill="#f7bf55" d="M25 6l5-2 6 13-5 2zM11 13l4-2 6 13-4 2z"/><path d="M18 15l8-4m-6 8 8-4"/>',
  'storm-spear':'<path fill="#ad7547" d="M5 32L26 9l5 5L9 36z"/><path fill="#a5cbc7" d="M18 16l5-9 14-4-5 14-9 5 1-6z"/><path fill="#ffe279" d="M14 6h6l-6 7h5L6 25l4-10H6z"/>',
  sniper:'<path fill="#b77c45" d="M7 31L29 8l4 4-22 23z"/><path d="M9 9l-1 23 24-1"/><path fill="#d7a05d" d="M9 9Q27 8 32 31L21 19z"/><path fill="#e3ebd9" d="M25 7l11-4-5 11z"/>',
  grenade:'<path d="M21 12Q18 2 29 7"/><circle fill="#78957f" cx="18" cy="24" r="12"/><path fill="#d3af69" d="M11 12l3-5 11 1 1 5z"/><path d="M8 22l21-3M10 30l18-3M15 14l3 20m3-20 3 18"/><path fill="#ffd26b" d="M30 2l2 4 5 1-4 3 1 4-5-3-4 1 3-5z"/>',
  hammer:'<path fill="#c78c53" d="M6 32l20-24 5 4-20 24z"/><path fill="#a5b0a6" d="M11 13l8-10 17 14-8 10z"/><path fill="#dbab59" d="M15 16l8-10 4 3-8 10zM24 23l8-10 4 4-8 10z"/>',
  armor:'<path fill="#859e9c" d="M5 11l9-5q6 8 12 0l9 5-4 8v13l-11 4-11-4V19z"/><path fill="#c0d2c3" d="M3 11l9-5 3 9-10 4zM37 11l-9-5-3 9 10 4z"/><path fill="#ffd370" d="M13 21l7-4 7 4-7 10z"/>',
  orbit:'<circle cx="20" cy="20" r="13" fill="#b4cdbc"/><circle cx="20" cy="20" r="7" fill="#fff4cf"/><path fill="#e7b85a" d="M17 10L9 4l19-1-5 7zM27 24l10-4-9 15-3-6zM11 22l-2 10-6-15 7 1z"/>',
  thorns:'<path fill="#8b9d95" d="M11 10L19 6l10 4 5 18-15 8-13-8z"/><path fill="#f3cc7d" d="M6 20l-3-9 11 6zM34 20l3-9-11 6zM16 21l4-9 4 9-4 6zM6 28l-3-5 9 2zM34 28l3-5-9 2z"/>',
  hookbow:'<path d="M7 26L31 8M14 12Q28 10 33 23M14 12L33 23M24 22l7 8q4 4 6 0" fill="none" stroke="#658a8a" stroke-width="3"/>',
  'ford-signal':'<path d="M9 34V8m22 26V13M9 9l12 1-4 5-8 1m22-3-10 1 4 5 6 1M9 24l22 3" fill="none"/><path d="m10 10 9 1-3 3-6 1m20-1-7 1 3 3 4 1" fill="#b58159" stroke="none"/>',
  'bramble-line':'<path d="M5 29q4 6 11 1t5-15q-2-7 5-9t9 6q-1 6-8 7l-9 1q-9 1-9-4t7-4" fill="none" stroke="#6d865a" stroke-width="3" stroke-linecap="round"/><path d="M26 23q0 8 9 7-1-7-9-7Z" fill="#b3995e"/>',
  'return-scythe':'<path d="M25 5C10 4 6 18 14 26c6 6 13 5 21-2-6 2-10 1-13-3-5-5-3-10 3-16z" fill="#aabaaf"/><path d="M17 26L9 37" stroke="#9a6a47" stroke-width="4"/>',
  frost:'<path fill="#79c3cd" d="M20 3l5 10 10-2-5 9 5 9-10-2-5 10-5-10-10 2 5-9-5-9 10 2z"/><path stroke="#fff8db" d="M20 11v18M12 16l16 8m0-8-16 8"/><circle fill="#f5ffff" cx="20" cy="20" r="4"/>',
  pulse:'<circle fill="#8daab0" cx="20" cy="20" r="14"/><path fill="#ffe06e" d="M21 3h11L21 16l10 1-19 20 5-14-9-1z"/>',
  gravity:'<circle cx="20" cy="20" r="9" fill="#a28ab0"/><ellipse cx="20" cy="20" rx="18" ry="6" transform="rotate(-28 20 20)"/><ellipse cx="20" cy="20" rx="18" ry="6" transform="rotate(44 20 20)"/><circle cx="32" cy="12" r="4" fill="#ffd15e"/>',
  trap:'<path fill="#928d76" d="M4 11l9 7-1-8 9 8 9-8-2 9 8-8-3 17-14 6-12-6z"/><path fill="#b1be92" d="M6 29l4-8 4 7 5-7 5 7 6-7 3 8-14 5z"/>',
  leech:'<path fill="#d56858" d="M20 3C15 12 7 17 7 24a13 12 0 0 0 26 0c0-7-8-12-13-21z"/><path stroke="#ffeab5" d="M13 24q0 6 6 6"/><path d="M20 15v11m-5-6h10"/>',
  heal:'<path fill="#c96555" d="M20 35Q-4 18 7 9q6-6 13 2 8-8 14-2 9 10-14 26z"/><path fill="#fff5d0" d="M17 13h6v5h5v5h-5v5h-6v-5h-5v-5h5z"/>',
  shield:'<path fill="#84b7aa" d="M20 4l15 6q0 20-15 26Q5 30 5 10z"/><path fill="#f7d784" d="M20 10l9 4q-2 12-9 16-7-4-9-16z"/><path d="M20 10v20"/>',
  drone:'<path d="M3 8h12m10 0h12M9 9v9l5 3m17-12v9l-5 3M14 27l-4 6m16-6 4 6"/><rect x="8" y="14" width="24" height="16" rx="5" fill="#8fbbb0"/><path stroke="#fff7dd" stroke-width="3.5" d="M20 18v8m-4-4h8"/>',
  banner:'<path fill="#b97e50" d="M9 4h4v32H9z"/><path fill="#d6714a" d="M13 7q6-4 13 0l10 1-6 7 5 8-10-1q-5-4-12 0z"/><path fill="#ffdd71" d="M21 9l4 5-4 4-4-4z"/><circle cx="11" cy="5" r="3" fill="#f4bd62"/>',
  lure:'<path fill="#8ba39a" d="M7 27h26l3 7H4z"/><path fill="#ffd578" d="M14 22Q8 6 20 5q9 0 9 7l5 3-6 3-1 4z"/><path d="M23 11h1M8 15l-4-1m4 6-4 2"/>',
  radar:'<circle cx="20" cy="20" r="16" fill="#75a18d"/><circle cx="20" cy="20" r="10" stroke="#d2dfb1"/><path d="M4 20h32M20 4v32"/><path fill="#d6e7aa" d="M20 20V4q8 0 12 6z"/><circle cx="13" cy="26" r="3.4" fill="#ffbc5b"/>',
  salvager:'<path fill="#cf7657" d="M5 6h9v15q6 9 12 0V6h9v17q-15 24-30 0z"/><path fill="#abd0c9" d="M5 6h9v7H5zM26 6h9v7h-9z"/><circle cx="20" cy="13" r="5" fill="#ffd269"/>',
  echo:'<path fill="#a0b4ab" d="M4 26V12a9 9 0 0 1 18 0v14l-5-4-4 4-4-4z"/><path fill="#b49ac8" d="M16 34V18a10 10 0 0 1 20 0v16l-5-4-5 4-5-4z"/><path d="M22 18v3m8-3v3M10 11v3"/>',
  timeslow:'<path fill="#b1d2c3" d="M8 7h24l-9 13 9 13H8l9-13z"/><path fill="#e7ae51" d="M6 4h28v4H6zM6 32h28v4H6zM12 31l8-7 8 7zM14 14h12l-6 6z"/>',
  phoenix:'<path fill="#d77148" d="M19 36l-3-9Q3 24 3 6l10 11 5 1q-3-10 5-13l6 5-6 1 1 7L37 6q0 19-14 22z"/><path fill="#ffda70" d="M20 30l-7-11 7 4 7-4z"/>',
  overdrive:'<path fill="#917868" d="M12 4h16l5 8-3 21H10L7 12z"/><path fill="#ffc058" d="M7 9h26v5H7zM7 29h26v5H7z"/><path fill="#f89d45" d="M15 28q-4-7 3-9l1-5 7 8-1 6z"/>',
};
function phase5Sketch(id){
  return '<svg class="p5-gear-symbol" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="#503d2f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+phase5Sketches[id]+'</svg>';
}
function phase5Coins(amount){
  return '<span class="p5-coins"><i aria-hidden="true"></i>'+amount+'</span>';
}
function phase5GearImage(item){
  const gear=PHASE5_GEAR_BY_ID[item.id];
  return '<span class="p5-gear-image p5-quality-'+item.level+'" aria-label="'+gear.name+' '+item.level+'级">'+phase5Sketch(item.id)+'<span class="p5-gear-level">Lv.'+item.level+'</span></span>';
}
// Original database IDs have a 0 → 10 gap. Lost chicks stay in the run's
// arrival list; a survivor's visible number therefore never changes.
function phase5RosterNumber(chick){return chicks.indexOf(chick)+1;}
function phase5RoleName(item){
  return ({rotary:'追击',armor:'护卫',pulse:'破冲',frost:'冻控','bramble-line':'营救','ford-signal':'带队撤离'})[item.id]||
    PHASE5_GEAR_BY_ID[item.id].category;
}
function phase5RoleLine(chick){
  const roles=[...new Set(phase5ChickItems(chick).map(phase5RoleName))];
  return roles.length?'<small class="p5-build">'+roles.map(role=>'<span>'+role+'</span>').join(' · ')+'</small>':'';
}
function phase5SwapGear(chick,incomingUid,outgoingUid){
  const next=phase5FindItem(incomingUid),prev=phase5FindItem(outgoingUid);
  if(!chick||chick.lost||!chick.atCoop||!next||!prev||next.ownerId!==null||
    prev.ownerId!==chick.id||next.level>(chick.trainingLevel||1))return false;
  const slot=chick.equipment.indexOf(prev.uid);
  if(slot<0)return false;
  // One refresh: do not round HP twice or disturb any of the other slots.
  chick.equipment[slot]=next.uid;prev.ownerId=null;next.ownerId=chick.id;
  phase5RefreshChickHp(chick);
  return true;
}
function phase5GearCompare(item,owner){
  const chick=phase5SelectedChick();
  if(owner||!chick||phase5Arsenal.tab!=='equip')return '';
  if(item.level>chick.trainingLevel)return '<p>需要小鸡 Lv.'+item.level+'，请先升级或换一只小鸡。</p>';
  const held=phase5ChickItems(chick);
  if(held.length<4)return '<div class="p5-actions">'+
    phase5ShopCard('给 #'+phase5RosterNumber(chick)+' 装上','equip:'+item.uid,false,'p5-primary')+'</div>';
  const armorHp=i=>i.id==='armor'?i.level*30:0;
  return '<p><b>四槽已满，选择要换下的装备：</b></p><div class="p5-compare">'+held.map(prev=>{
    const delta=armorHp(item)-armorHp(prev);
    return phase5ShopCard('换下 '+PHASE5_GEAR_BY_ID[prev.id].name+' Lv.'+prev.level+
      '<small>'+phase5RoleName(prev)+' → '+phase5RoleName(item)+' · 生命上限 '+
      (delta>0?'+':'')+(delta||'不变')+'</small>','swap:'+item.uid+':'+prev.uid);
  }).join('')+'</div>';
}
function phase5ShopItemInfo(item){
  const gear=PHASE5_GEAR_BY_ID[item.id];
  return phase5GearImage(item)+'<span class="p5-gear-name">'+gear.name+'<small class="p5-build">'+phase5RoleName(item)+'</small></span>';
}
// Readout only. Damage numbers are base values before a banner or other buff.
const PHASE5_GEAR_LEVEL_EFFECTS = {
  rotary:[
    '单发 13，优先追打扑空或被控的狐狸；命中破绽时首发伤害 +50%',
    '连发 2 次，每发 17；命中破绽时首发伤害 +50%',
    '连发 4 次，每发 21；命中破绽时首发伤害 +50%'
  ],
  'storm-spear':[
    '沿直线贯穿至多 4 只狐狸，每只受 34 伤害',
    '沿直线贯穿至多 6 只狐狸，每只受 46 伤害',
    '贯穿至多 8 只，每只受 58 伤害；可向周围再弹射一次电击'
  ],
  sniper:[
    '优先瞄准精英，射程 550，基础伤害 43',
    '优先瞄准精英，射程 630，基础伤害 61，暴击率 24%',
    '优先瞄准精英，射程 710，暴击率 36%，命中附带短暂眩晕'
  ],
  grenade:[
    '优先炸开扎堆的狐狸，半径 81，每只受 26 伤害',
    '爆炸半径 104，伤害 37',
    '爆炸半径 127，伤害 48；地面继续燃烧 2.8 秒'
  ],
  hammer:[
    '击退身边 85 步内的狐狸，造成 30 伤害',
    '击退范围扩大至 105 步，伤害 43',
    '击退范围扩大至 125 步，伤害 56，眩晕 0.27 秒'
  ],
  armor:[
    '生命上限 +30，减伤 4.5%；替 110 步内的队友击退贴身狐狸',
    '生命上限 +60，减伤 9%；护卫范围扩大至 130 步',
    '生命上限 +90，减伤 13.5%；护卫范围 150 步，生命不足时可自保'
  ],
  orbit:[
    '旋刃扫过周身 66 步，造成 16 伤害',
    '双刃扫过周身，两次伤害分别为 23 和 18',
    '双刃最远扫到 96 步，两次伤害分别为 30 和 24'
  ],
  thorns:[
    '受到攻击时反击，对袭击者造成 19 伤害并击退',
    '反击造成 30 伤害，附带 0.16 秒眩晕',
    '反击造成 41 伤害；冲击波对周围其他狐狸再造成 11 伤害'
  ],
  hookbow:[
    '拉近一只露出破绽的狐狸，最远拉近 72 步，不穿地形、不钩叼鸡狐。',
    '拉近距离提高到 90 步，留出 0.23 秒反打停顿。',
    '拉近距离提高到 108 步，且能停顿 0.28 秒；不牵动首领。'
  ],
  'return-scythe':[
    '掷出 194 步，出镰 15 伤害，约 0.48 秒后回到小鸡当前站位，回程 23 伤害。',
    '范围 218 步，出镰 19 伤害、回程 29 伤害。',
    '范围 242 步，出镰 23 伤害、回程 35 伤害；刀路更宽。'
  ],
  'ford-signal':[
    '撤退时自动布下旗线，维持 2.4 秒。第一只从后方真正穿线的普通狐跑向侧方约 0.7 秒。地形不通就不诱导。',
    '旗线加宽，可分走两只追狐；冷却约 6.34 秒。',
    '引开的狐狸露出短暂破绽，可以放心撤，也可以回身配合小鸡反打。'
  ],
  'bramble-line':[
    '可见的 182 步内，寻找叼鸡狐；守卫离狐狸不超过 240 步。绊慢 55%，持续 1.05 秒。',
    '小鸡射程增至 204 步，绊慢持续 1.32 秒；冷却 7.04 秒。',
    '小鸡射程增至 226 步，绊慢持续 1.59 秒；同一次抓捕仍只生效一次。'
  ],
  frost:[
    '范围冻结 0.39 秒，打断蓄势，留下 1.2 秒破绽；拦不住已扑出的狐狸',
    '打断蓄势，冻结 0.47 秒并造成 12 伤害，留下 1.2 秒破绽',
    '打断蓄势，冻结 0.56 秒并造成 15 伤害，留下 1.2 秒破绽'
  ],
  pulse:[
    '电击 2 只，每只 18 伤害；打断蓄势或突进，留下 1.2 秒破绽',
    '电击 3 只，每只 27 伤害；能打断蓄势或突进',
    '电击 4 只，每只 36 伤害；能打断蓄势或突进'
  ],
  gravity:[
    '聚拢目标周围 145 步内的狐狸；不会拉向身边的伙伴，无有效牵引不耗冷却',
    '牵引范围增至 175 步，拉力增强；遇到伙伴会停下',
    '牵引范围增至 205 步；即使拉不动，范围内可触及的狐狸仍受 14 伤害'
  ],
  trap:[
    '留下持续 5 秒的陷阱，每半秒绊住狐狸一次',
    '陷阱持续 6 秒，每半秒绊住狐狸并造成 13 伤害',
    '陷阱持续 7 秒，每半秒缠住狐狸 0.46 秒并造成 16 伤害'
  ],
  leech:[
    '将自身装备实际造成伤害的 5% 转为生命',
    '伤害转化为生命的比例提高至 7.5%',
    '伤害转化为生命的比例提高至 10%'
  ],
  heal:[
    '交战时为自己恢复 11 点生命',
    '交战时为 190 步内的受伤小鸡各恢复 14 点生命',
    '交战时为 225 步内的受伤小鸡各恢复 18 点生命'
  ],
  shield:[
    '受击后生命不超过 35% 时，获得 1.25 秒保护，冷却 9 秒',
    '低血量受击时获得 1.6 秒保护，冷却 7 秒',
    '低血量受击时获得 1.95 秒保护并击退近身狐狸，冷却 5 秒'
  ],
  drone:[
    '交战时为 215 步内生命比例最低的队友或守卫恢复 22 点生命',
    '优先救急，治疗范围 265 步，恢复 34 点生命',
    '优先救急，治疗范围 315 步，恢复 46 点生命'
  ],
  banner:[
    '自身及 170 步内小鸡的装备伤害 +6%',
    '自身及 210 步内小鸡的装备伤害 +12%',
    '自身及 250 步内小鸡的装备伤害 +18%'
  ],
  lure:[
    '诱饵持续 2.8 秒，只吸引 155 步内可见且没叼着小鸡的普通狐狸',
    '诱饵持续 3.5 秒，吸引范围扩大至 185 步',
    '诱饵持续 4.2 秒，消失时爆炸并造成 19 伤害'
  ],
  radar:[
    '侦测 550 步内的精英；无行进或救援标记时预警画面外来敌',
    '战场侦测范围增至 750 步',
    '战场侦测范围增至 950 步'
  ],
  salvager:[
    '出战时，每击退一只狐狸额外获得 1 金',
    '出战时，每击退一只狐狸额外获得 2 金',
    '出战时，每击退一只狐狸额外获得 3 金'
  ],
  echo:[
    '在 340 步内额外攻击，造成 17 伤害；配火力装备时至少造成 25 伤害',
    '额外攻击造成 25 伤害；配火力装备时至少造成 37 伤害',
    '额外攻击造成 33 伤害；配火力装备时至少造成 49 伤害'
  ],
  timeslow:[
    '让身边 130 步内的狐狸停顿 0.37 秒；不会在狐狸已被控住时空耗冷却',
    '让身边 165 步内的狐狸停顿 0.49 秒；可接在冻结结束前',
    '让身边 200 步内的狐狸停顿 0.61 秒；同类装备不能连续定住同一目标'
  ],
  phoenix:[
    '挡住一次致命伤，保留 32 生命并获得 1.25 秒保护',
    '挡住一次致命伤，保留 49 生命并获得 1.5 秒保护',
    '挡住一次致命伤，保留 66 生命并获得 1.75 秒保护'
  ],
  overdrive:[
    '接敌时，自身及 150 步内小鸡的装备冷却加快 65%，持续 1.5 秒',
    '装备冷却加快 65%，范围 200 步，持续 2 秒',
    '装备冷却加快 65%，范围 250 步，持续 2.5 秒'
  ],
};
function phase5GearTiming(item,gear){
  const cooldown=Number((gear.cooldown*(item.level>=2?.88:1)).toFixed(2));
  if(cooldown)return '基础冷却 '+cooldown+' 秒';
  if(item.id==='armor')return '同一只小鸡每 6 秒护卫一次';
  if(item.id==='phoenix')return '触发 28 秒后重新出战可再用';
  if(item.id==='banner')return '增伤上限 70%；助攻只记实际打出的额外伤害';
  if(item.id==='leech')return '吸取比例上限 32%';
  return '被动效果';
}
function phase5ChickMoveSpeed(chick){
  const count=phase5ChickItems(chick).length;
  return count?Math.min(player.speed,170+12*count):ENDLESS_CONFIG.chickSpeed;
}
function phase14GearPairHint(id){
  if(id!=='gravity'&&id!=='grenade')return '';
  const paired=id==='gravity'?'爆裂榴弹':'引力核心';
  return '<p><b>小队搭配：</b>把'+paired+'交给另一只出战小鸡；聚拢后炸到原本够不着的狐狸会记一次接力。</p>';
}
function phase5GearDetails(item){
  if(!item)return '';
  const gear=PHASE5_GEAR_BY_ID[item.id],owner=chicks.find(c=>(c.equipment||[]).includes(item.uid));
  const cost=item.level===1?25:55;
  const effects=PHASE5_GEAR_LEVEL_EFFECTS[item.id]||[];
  const inField=owner&&!owner.atCoop;
  const needsLevel=owner&&owner.trainingLevel<=item.level;
  const label=item.level>=3?'已满级':inField?'先留守':needsLevel?'需小鸡 Lv.'+(item.level+1):'强化 '+phase5Coins(cost);
  return '<section class="p5-detail" role="dialog" aria-modal="true" aria-label="'+gear.name+'详情"><div class="p5-detail-header">'+phase5GearImage(item)+
    '<div><b>'+gear.name+' · Lv.'+item.level+'</b><p>'+gear.category+'装备 · '+(owner?'已装备于小鸡 #'+phase5RosterNumber(owner):'未装备')+'</p></div>'+
    phase5ShopCard('收起','detail:none')+'</div>'+
    '<p><b>当前 Lv.'+item.level+'：</b>'+(effects[item.level-1]||gear.description)+'</p>'+
    (item.level<3?'<p><b>下一级：</b>'+effects[item.level]+'</p>':'')+
    phase14GearPairHint(item.id)+
    '<div class="p5-detail-stats"><span>'+phase5GearTiming(item,gear)+'</span><span>首件队形移速 182；之后 +12 / 件。掉队时追到守卫移速，不超速</span></div>'+
    phase5GearCompare(item,owner)+
    '<div class="p5-detail-actions">'+phase5ShopCard(label,'upgrade:'+item.uid,item.level>=3||phase5.gold<cost||inField||needsLevel,'p5-primary')+
    phase5ShopCard('出售 '+phase5Coins(Math.floor(phase5GearValue(item)*.65)),'sell:'+item.uid,owner&&!owner.atCoop)+'</div></section>';
}
const phase5ChickPortrait='<img class="p5-portrait" src="./assets/sprites/chick.svg" alt="" draggable="false">';
function phase5RosterEntry(chick,selected,home){
  const captured=!home&&!!chick.carriedBy;
  const canRecall=!home&&!captured&&phase13CoopCanGather(chick);
  const downed=chick.health<=0;
  const status=captured?'被狐狸叼走':downed?'倒地':'生命 '+Math.ceil(chick.health||0);
  const receipt=phase13EscortReceipt(chick);
  const report=receipt?'<small class="p5-escort-credit">本局 '+receipt+'</small>':'';
  const info=phase5ChickPortrait+'<span><b>#'+phase5RosterNumber(chick)+' '+phase72ChickName(chick)+' · Lv.'+(chick.trainingLevel||1)+'</b>'+
    '<small>'+status+' · 装备 '+(chick.equipment||[]).length+'/4</small>'+
    (chick.phase13Herbs?'<small class="p5-escort-credit">林隙草药 · 治疗最多省 '+PHASE13_HERB_DISCOUNT+' 金</small>':'')+
    phase5RoleLine(chick)+report+'</span>';
  if(!home){
    const care=phase10FieldCareCost(chick);
    const note=captured?'返回牧场，打倒叼鸡狐':!canRecall?
      (chick.health<=0?'回牧场赶走狐狸，再靠近扶起':'回牧场等它跟上'):'';
    return '<div class="p5-chick-card"><span class="p5-name">'+info+'</span><span class="p5-roster-actions">'+
      phase5ShopCard(captured?'待救援':downed?(canRecall?'接回鸡棚':'待扶起'):canRecall?'留守':'未到棚','recall:'+chick.id,!canRecall)+
      (care?phase5ShopCard('治伤 '+phase5Coins(care),'care:'+chick.id,phase5.gold<care):'')+
      '</span>'+(note?'<small class="p5-arrival-note">'+note+'</small>':'')+'</div>';
  }
  return '<div class="p5-chick-card'+(selected===chick?' p5-selected':'')+'" draggable="true" data-drag-chick="'+chick.id+'">'+
    '<button type="button" class="p5-name" aria-pressed="'+(selected===chick)+'" data-action="select:'+chick.id+'">'+info+'</button>'+
    phase5ShopCard(downed?'先治疗':'出战','deploy:'+chick.id,downed,'p5-primary')+'</div>';
}
// After an equipped escort is lost, give the existing roster and economy a
// short way back into squad play. This does not make a new chick or free kit.
const PHASE13_RESERVE_TYPES=[['armor','击退护卫'],['frost','冻结打断'],['rotary','追击破绽']];
function phase13ReservePlan(preferred){
  if(!phase5RunStats.gearLost||chicks.some(c=>!c.atCoop&&!c.lost&&c.equipment?.length))return null;
  const home=chicks.filter(c=>c.atCoop&&!c.lost);
  if(home.length>=9)return null; // Never nudge players to undo the final delivery.
  const ready=home.filter(c=>c.health>0);
  const armed=ready.find(c=>c.equipment?.length);
  if(armed)return {chick:armed,armed:true,bag:[]};
  const chick=ready.includes(preferred)?preferred:ready.find(c=>c.health/c.maxHealth>=.6)||ready[0];
  if(!chick)return null;
  const bag=phase5Arsenal.items.filter(i=>i.ownerId===null&&i.level<=(chick.trainingLevel||1))
    .sort((a,b)=>b.level-a.level||a.uid-b.uid);
  return {chick,armed:false,bag};
}
function phase13ReserveCard(selected){
  const plan=phase13ReservePlan(selected);
  if(!plan)return '';
  const {chick,armed,bag}=plan;
  const name=phase5EscortName(chick);
  const buttons=armed?phase5ShopCard('确认 '+name+' 出战','reserve:deploy:'+chick.id,false,'p5-primary'):
    bag.length?bag.slice(0,3).map(item=>phase5ShopCard(
      '装上 '+PHASE5_GEAR_BY_ID[item.id].name+' Lv.'+item.level,'reserve:equip:'+item.uid,false,'p5-primary')).join(''):
    PHASE13_RESERVE_TYPES.map(([id,role])=>{
      const type=PHASE5_GEAR_BY_ID[id];
      return phase5ShopCard('<b>'+type.name+'</b><small>'+role+' · '+type.cost+' 金</small>',
        'reserve:buy:'+id,phase5.gold<type.cost,'p5-primary');
    }).join('');
  const note=armed?'替补已带装备。出战后，暂时少计一只归巢。':bag.length?
    '优先用背包里的现有装备，不花金币；装好再决定是否出战。':
    '按原价购买并装上，或省下金币给守卫补给。买好不会自动出战。';
  return '<section class="p5-reserve" aria-label="替补护航"><div><b>替补护航 · '+name+'</b><p>'+note+
    '</p></div><div class="p5-reserve-actions">'+buttons+'</div></section>';
}
function phase13ReserveAction(action,selected){
  const plan=phase13ReservePlan(selected);
  if(!plan)return null;
  const [_,kind,arg]=action.split(':');
  const {chick,armed,bag}=plan;
  if(kind==='deploy'){
    return armed&&Number(arg)===chick.id&&phase5DispatchChick(chick)?'recall:'+chick.id:null;
  }
  if(armed)return null;
  if(kind==='equip'){
    const item=bag.slice(0,3).find(i=>i.uid===Number(arg));
    if(!item||!phase5EquipItem(chick,item.uid))return null;
  }else if(kind==='buy'){
    const type=PHASE5_GEAR_BY_ID[arg];
    if(bag.length||!PHASE13_RESERVE_TYPES.some(([id])=>id===arg)||phase5.gold<type.cost)return null;
    const item=phase5AddItem(arg);
    if(!phase5EquipItem(chick,item.uid)){
      phase5Arsenal.items=phase5Arsenal.items.filter(i=>i!==item);
      return null;
    }
    phase5.gold-=type.cost;
  }else return null;
  phase5Arsenal.selectedId=chick.id;
  return 'reserve:deploy:'+chick.id;
}
function phase5ShopRoster(selected,survivors,lateTip){
  const deployed=chicks.filter(c=>!c.atCoop&&!c.lost);
  let html='<section class="p5-roster"><div class="p5-roster-grid"><div class="p5-roster-col">'+
    '<div class="p5-section-head"><b>留守 · '+survivors.length+'</b><small>点小鸡整备</small></div><div class="p5-chicks p5-drag-source">';
  for(const chick of survivors){
    phase5EnsureChick(chick);
    html+=phase5RosterEntry(chick,selected,true);
  }
  if(!survivors.length)html+='<div class="p5-roster-empty">暂时没有留守小鸡</div>';
  html+='</div></div><div class="p5-roster-col p5-drop-zone" data-drop-roster="deployed">'+
    '<div class="p5-section-head"><b>出战 · '+deployed.length+'</b><small>到棚可治伤或留守</small></div><div class="p5-chicks">';
  for(const chick of deployed)html+=phase5RosterEntry(chick,selected,false);
  if(!deployed.length)html+='<div class="p5-roster-empty">点「出战」<span class="p5-drag-hint">或拖到这里</span></div>';
  html+='</div></div></div>';
  if(!lateTip)html+='<p class="p5-squad-hint">带装备的小鸡回棚后会继续出战。点「留守」就能换装，不会卸掉武器。</p>';
  html+='</section>';
  return html;
}
function phase5ShopWorkbench(selected,held,available){
  if(!selected)return '<div class="p5-empty p5-no-chick">'+phase5ChickPortrait+'<b>先让一只小鸡留守</b>在出战队伍里选「留守」，就能为它更换装备。</div>';
  phase5RefreshChickHp(selected);
  const cost=selected.trainingLevel===1?35:selected.trainingLevel===2?75:0;
  const hp=Math.max(0,Math.ceil(selected.health)),max=selected.maxHealth;
  const healCost=phase13CarePrice(selected);
  let html='<div class="p5-chick-status">'+phase5ChickPortrait+'<div class="p5-vitals">'+
    '<div class="p5-status-title"><b>#'+phase5RosterNumber(selected)+' '+phase72ChickName(selected)+' · Lv.'+selected.trainingLevel+'</b>'+
    '<small>移速 '+Math.round(phase5ChickMoveSpeed(selected))+' / 守卫 '+Math.round(player.speed)+'</small></div>'+
    '<div class="p5-hp-row"><span>生命 '+hp+'/'+max+'</span><div class="p5-hp-track"><i style="width:'+Math.max(0,Math.min(100,Math.round(hp/max*100)))+'%"></i></div></div>'+
    '</div><div class="p5-actions">'+
    phase5ShopCard(cost?'升级小鸡 '+phase5Coins(cost):'小鸡满级','level',!cost||phase5.gold<cost,'p5-primary')+
    phase5ShopCard(hp>=max?'生命已满':'治疗 '+phase5Coins(healCost),'heal',hp>=max||phase5.gold<healCost)+'</div></div>';
  const advice=typeof phase8LoadoutAdvice==='function'&&phase8LoadoutAdvice(selected);
  if(advice)html+='<p class="p5-advice">'+String(advice).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</p>';
  if(!phase6.starter&&!held.length){
    html+='<section class="p5-start-kit"><div class="p5-section-head"><b>首件装备</b><small>任选一件，买完直接装上</small></div><div class="p5-kit-options">';
    for(const [id,role] of [['rotary','追击破绽'],['frost','冻结打断'],['armor','击退护卫']]){
      html+=phase5ShopCard(phase5Sketch(id)+'<span><b>'+PHASE5_GEAR_BY_ID[id].name+'</b><small>'+role+'</small></span>'+phase5Coins(25),'starter:'+id,phase5.gold<25);
    }
    html+='</div></section>';
  }
  html+='<div class="p5-section-head"><b>已装备 · '+held.length+'/4</b><small>四件同时生效 · 品级不能超过小鸡等级</small></div><div class="p5-slots">';
  for(let i=0;i<4;i++){
    const item=held[i];
    if(!item){
      html+='<div class="p5-slot p5-vacant"><span class="p5-slot-index">'+(i+1)+'</span><span class="p5-placeholder">空位</span></div>';
      continue;
    }
    const price=item.level===1?25:55;
    const label=item.level>=3?'满级':selected.trainingLevel<=item.level?'需 Lv.'+(item.level+1):'强化 '+phase5Coins(price);
    html+='<div class="p5-slot"><button type="button" class="p5-gear-preview p5-slot-name" data-action="detail:'+item.uid+'">'+phase5ShopItemInfo(item)+'</button>'+
      '<div class="p5-slot-buttons">'+phase5ShopCard(label,'upgrade:'+item.uid,item.level>=3||phase5.gold<price||selected.trainingLevel<=item.level)+
      phase5ShopCard('卸下','equip:'+item.uid)+'</div></div>';
  }
  html+='</div><div class="p5-section-head"><b>背包 · '+available.length+' 件</b><small>点图标查看技能或换装</small></div><div class="p5-inventory">';
  if(!available.length)html+='<div class="p5-empty">背包还是空的。去「购买装备」挑一件，或出门找宝箱。</div>';
  for(const item of available){
    const locked=item.level>selected.trainingLevel;
    html+='<div class="p5-inventory-row"><button type="button" class="p5-gear-preview" data-action="detail:'+item.uid+'">'+phase5ShopItemInfo(item)+'</button>'+
      phase5ShopCard(locked?'需 Lv.'+item.level:held.length>=4?'换装':'装上',(held.length>=4?'detail:':'equip:')+item.uid,locked,'p5-primary')+'</div>';
  }
  return html+'</div>';
}
// Preview is intentionally independent of the bag. Inspecting a weapon never
// allocates an item, advances its serial, spends gold or changes the loadout.
let phase5PreviewId=null;
function phase5PreviewGear(type){
  const rows=PHASE5_GEAR_LEVEL_EFFECTS[type.id];
  const item={id:type.id,level:1};
  const shortfall=type.cost-phase5.gold;
  const timing=type.cooldown?
    '冷却：Lv.1 '+Number(type.cooldown.toFixed(2))+' 秒 · Lv.2/3 '+Number((type.cooldown*.88).toFixed(2))+' 秒':
    phase5GearTiming(item,type);
  return '<section class="p5-detail" role="dialog" aria-modal="true" aria-label="'+type.name+'预览">'+
    '<div class="p5-detail-header">'+phase5GearImage(item)+'<div><b>'+type.name+'</b><p>'+type.category+' · 购买后放入背包</p></div>'+
    phase5ShopCard('收起','detail:none')+'</div>'+
    rows.map((row,i)=>'<p class="p5-tier-effect"><b class="p5-quality-'+(i+1)+'">Lv.'+(i+1)+'</b><span>'+row+'</span></p>').join('')+
    phase14GearPairHint(type.id)+
    '<div class="p5-detail-stats"><span>'+timing+'</span><span>强化花费 25 / 55 金</span></div>'+
    '<div class="p5-detail-actions">'+phase5ShopCard('购买 '+phase5Coins(type.cost),'buy:'+type.id,shortfall>0,'p5-primary')+
    '<small>'+(shortfall>0?'还差 '+shortfall+' 金':'购买后剩余 '+(phase5.gold-type.cost)+' 金')+'</small></div></section>';
}
function phase5ShopProduct(type){
  const count=phase5Arsenal.items.filter(item=>item.id===type.id).length;
  const owned=count?'<small class="p5-quantity">已有 '+count+'</small>':'';
  return '<div class="p5-product"><button type="button" class="p5-product-preview" data-action="preview:'+type.id+'" aria-label="查看'+type.name+'各级效果">'+
    phase5GearImage({id:type.id,level:1})+'<span class="p5-product-copy"><b>'+type.name+'</b>'+owned+
    '<span class="p5-description">'+type.description+'</span></span></button>'+
    phase5ShopCard('购买 '+phase5Coins(type.cost),'buy:'+type.id,phase5.gold<type.cost,'p5-primary')+'</div>';
}
function phase5ShopRender(detailOnly=false,focusAction=null){
  if(!phase5Arsenal.shopOpen)return;
  const tab=phase5Arsenal.tab;
  const preview=tab==='buy'&&PHASE5_GEAR_BY_ID[phase5PreviewId];
  const detail=preview||phase5FindItem(phase5Arsenal.detailId);
  const overlay=detail?'<div class="p5-curtain">'+(preview?phase5PreviewGear(preview):phase5GearDetails(detail))+'</div>':'';
  const focus=focusAction||(phase5ShopPanel.querySelector('.p5-detail')&&!detail?
    phase5ShopPanel.dataset.detailOrigin:document.activeElement?.dataset.action);
  // Reading a card does not mutate the roster. Preserve the actual list nodes
  // and their scroll positions; buying, selling, swapping, etc. still rebuild.
  const pages=detailOnly&&phase5ShopPanel.querySelector('.p5-pages');
  if(pages){
    pages.querySelector('.p5-curtain')?.remove();
    if(overlay)pages.insertAdjacentHTML('beforeend',overlay);
    phase5ShopFocus(detail,focus);
    return;
  }
  const selected=phase5SelectedChick();
  if(selected)phase5Arsenal.selectedId=selected.id;
  const survivors=chicks.filter(c=>c.atCoop&&!c.lost);
  const held=selected?phase5ChickItems(selected):[];
  const available=phase5Arsenal.items.filter(item=>item.ownerId===null)
    .sort((a,b)=>b.level-a.level||a.id.localeCompare(b.id)||a.uid-b.uid);
  const rationCost=Math.max(2,Math.ceil((player.maxHealth-player.health)/5));
  let html='<div class="p5-paper-mark" aria-hidden="true"><img src="./assets/scenery/fence.svg" alt=""><img src="./assets/scenery/hay-bale.svg" alt="">'+phase5ChickPortrait+'</div>'+
    '<div class="p5-top"><h2><img src="./assets/scenery/coop.svg" alt="">鸡棚整备</h2>'+
    '<div class="p5-summary"><strong>'+phase5Coins(phase5.gold)+'</strong><span>归巢 '+phase5SafeCount()+'/10</span><span>装备 '+phase5Arsenal.items.length+' 件</span>'+
    phase5ShopCard(player.health>=player.maxHealth?'守卫满血':'守卫补给 '+phase5Coins(rationCost),'ration',player.health>=player.maxHealth||phase5.gold<rationCost)+'</div>'+
    phase5ShopCard('返回牧场','close',false,'p5-close')+'</div><nav class="p5-tabs" aria-label="鸡棚功能">';
  for(const [key,label] of [['equip','装备小鸡'],['buy','购买装备'],['sell','出售装备']])
    html+=phase5ShopCard(label,'tab:'+key,false,tab===key?'p5-active':'');
  html+='</nav><div class="p5-body" data-page="'+tab+'">';
  if(tab==='equip'){
    const lateTip=phase72SquadBenchTip(chicks.filter(c=>!c.atCoop&&!c.lost));
    if(lateTip)html+='<p class="p5-squad-hint p5-squad-late">'+lateTip+'</p>';
    html+=phase13ReserveCard(selected)+'<div class="p5-spread">'+phase5ShopRoster(selected,survivors,lateTip)+
      '<section class="p5-bench">'+phase5ShopWorkbench(selected,held,available)+'</section></div>';
  }else if(tab==='buy'){
    html+='<div class="p5-section-head"><b>一级武器</b><small>点图看各级效果 · 买入后到背包装备</small></div><div class="p5-categories">';
    for(const category of ['火力','守护','控制','生存','战术','奇术'])
      html+=phase5ShopCard(category,'category:'+category,false,phase5Arsenal.category===category?'p5-active':'');
    html+='</div><div class="p5-catalog">';
    for(const type of PHASE5_GEAR)if(type.category===phase5Arsenal.category&&(!type.routeOnly||phase5.fordSignalUnlocked))html+=phase5ShopProduct(type);
    html+='</div>';
  }else{
    html+='<div class="p5-section-head"><b>出售装备</b><small>返还约 65% 金币 · 出战中的装备需先留守</small></div><div class="p5-sell-list">';
    if(!phase5Arsenal.items.length)html+='<div class="p5-empty">没有可出售的装备。</div>';
    for(const item of phase5Arsenal.items){
      const owner=chicks.find(c=>(c.equipment||[]).includes(item.uid));
      const canSell=!owner||owner.atCoop;
      html+='<div class="p5-inventory-row"><button type="button" class="p5-gear-preview" data-action="detail:'+item.uid+'">'+phase5ShopItemInfo(item)+'</button>'+
        '<small class="p5-sub">'+(owner?'小鸡 #'+phase5RosterNumber(owner)+(canSell?'':' · 出战中'):'背包中')+'</small>'+
        phase5ShopCard('出售 '+phase5Coins(Math.floor(phase5GearValue(item)*.65)),'sell:'+item.uid,!canSell)+'</div>';
    }
    html+='</div>';
  }
  html+='</div>';
  html+=overlay;
  // Actions rebuild the view, not the player's place in the roster or bag.
  const scrolls=[...phase5ShopPanel.querySelectorAll('.p5-body,.p5-chicks,.p5-inventory,.p5-detail')].map(el=>el.scrollTop);
  const sameTab=phase5ShopPanel.querySelector('.p5-body')?.dataset.page===tab;
  phase5ShopPanel.innerHTML='<div class="p5-pages">'+html+'</div>';
  if(sameTab)phase5ShopPanel.querySelectorAll('.p5-body,.p5-chicks,.p5-inventory,.p5-detail').forEach((el,i)=>{el.scrollTop=scrolls[i]||0;});
  phase5ShopFocus(detail,focus);
}
function phase5ShopFocus(detail,focus){
  phase5ShopPanel.querySelectorAll('.p5-top,.p5-tabs,.p5-body').forEach(node=>{node.inert=!!detail;});
  if(detail){
    phase5ShopPanel.querySelector('.p5-detail [data-action="detail:none"]').focus({preventScroll:true});
  }else if(focus){
    const target=[...phase5ShopPanel.querySelectorAll('button:not(:disabled)')].find(el=>el.dataset.action===focus);
    (target||phase5ShopPanel.querySelector('.p5-tabs .p5-active'))?.focus({preventScroll:true});
  }
}
function phase5ShopClose(restoreFocus=false){
  if(!phase5Arsenal.shopOpen)return;
  phase5Arsenal.shopOpen=false;phase5Arsenal.detailId=null;phase5ShopShade.hidden=true;phase5PreviewId=null;
  phase5ShopPanel.style.display='none';
  state='playing';previousTime=performance.now();
  if(restoreFocus&&phase5NearCoop()){
    // E can open this modal before the first live frame reveals its opener.
    phase5ShopButton.style.display='block';
    phase5ShopButton.focus({preventScroll:true});
  }
}
// Escape closes this modal instead of inadvertently resuming the game behind it.
window.addEventListener('keydown',ev=>{
  if(ev.key==='Enter'&&ev.repeat&&(phase5Arsenal.shopOpen||ev.target===phase5ShopButton)){
    // Opening and closing move focus between two buttons. A repeated
    // native Enter from the same press must not activate the next one.
    ev.preventDefault();ev.stopImmediatePropagation();return;
  }
  if(!phase5Arsenal.shopOpen){
    if(ev.key.toLowerCase()!=='e'||ev.repeat||ev.defaultPrevented||ev.isComposing||
        ev.altKey||ev.ctrlKey||ev.metaKey||ev.target?.closest?.('input,textarea,select,[contenteditable]')||
        state!=='playing'||!phase5NearCoop())return;
    ev.preventDefault();ev.stopImmediatePropagation();
    // Use the same open action, distance check, and focus as the touch control.
    phase5ShopButton.click();
    return;
  }
  if(ev.key==='Escape'){
    ev.preventDefault();ev.stopImmediatePropagation();
    if(phase5ShopPanel.querySelector('.p5-detail')){phase5Arsenal.detailId=null;phase5PreviewId=null;phase5ShopRender(true);return;}
    phase5ShopClose(true);
  }else if(ev.key===' '){
    ev.stopImmediatePropagation();
    if(!ev.target?.closest?.('#phase5ShopPanel button:not(:disabled)'))ev.preventDefault();
  }else if(ev.key==='Tab'){
    const scope=phase5ShopPanel.querySelector('.p5-detail')||phase5ShopPanel;
    const buttons=scope.querySelectorAll('button:not(:disabled)');
    const first=buttons[0],last=buttons[buttons.length-1];
    if(!scope.contains(document.activeElement)||document.activeElement===(ev.shiftKey?first:last)){
      ev.preventDefault();(ev.shiftKey?last:first)?.focus();
    }
  }else if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(ev.key.toLowerCase())){
    ev.stopImmediatePropagation();
  }
},true);
phase5ShopButton.addEventListener('click',()=>{
  if(state!=='playing'||!phase5NearCoop())return;
  phase5Arsenal.shopOpen=true;state='paused';phase5ShopShade.hidden=false;
  phase5ShopPanel.style.display='block';resetJoystick();keys.clear();phase5ShopRender();
  phase5ShopPanel.querySelector('.p5-close')?.focus();
});
// Mouse drag on desktop; click buttons remain the fallback on touch screens.
let phase5DragChickId=null;
phase5ShopPanel.addEventListener('dragstart',ev=>{
  const card=ev.target.closest('[data-drag-chick]');
  if(!card)return;
  phase5DragChickId=Number(card.dataset.dragChick);
  phase5ShopPanel.querySelector('.p5-drop-zone')?.classList.add('p5-dragging');
  ev.dataTransfer?.setData('text/plain',String(phase5DragChickId));
  if(ev.dataTransfer)ev.dataTransfer.effectAllowed='move';
});
phase5ShopPanel.addEventListener('dragover',ev=>{
  if(!ev.target.closest('[data-drop-roster="deployed"]'))return;
  ev.preventDefault();
  if(ev.dataTransfer)ev.dataTransfer.dropEffect='move';
});
phase5ShopPanel.addEventListener('drop',ev=>{
  if(!ev.target.closest('[data-drop-roster="deployed"]'))return;
  ev.preventDefault();
  if(phase5DragChickId===null)return;
  const id=phase5DragChickId;
  phase5ShopPanel.querySelector('.p5-drop-zone')?.classList.remove('p5-dragging');
  phase5DragChickId=null;
  if(Number.isFinite(id)&&phase5DispatchChick(phase5ChickById(id))){
    phase5ShopRender();
  }
});
phase5ShopPanel.addEventListener('dragend',()=>{
  phase5DragChickId=null;
  phase5ShopPanel.querySelector('.p5-drop-zone')?.classList.remove('p5-dragging');
});
phase5ShopPanel.addEventListener('click',ev=>{
  const action=ev.target.matches('.p5-curtain')?'detail:none':ev.target.closest('[data-action]')?.dataset.action;
  if(!action)return;
  if(action==='close'){phase5ShopClose(ev.detail===0);return;}
  phase5PreviewId=action.startsWith('preview:')?action.slice(8):null;
  if(phase5PreviewId||action.startsWith('detail:')&&action!=='detail:none')phase5ShopPanel.dataset.detailOrigin=action;
  const selected=phase5SelectedChick();
  let focusAction=null;
  if(action.startsWith('select:'))phase5Arsenal.selectedId=Number(action.slice(7));
  else if(action.startsWith('tab:'))phase5Arsenal.tab=action.slice(4);
  else if(action.startsWith('category:'))phase5Arsenal.category=action.slice(9);
  else if(action.startsWith('reserve:')&&phase5Arsenal.tab==='equip')focusAction=phase13ReserveAction(action,selected);
  else if(action.startsWith('starter:')&&selected&&!phase6.starter&&phase5.gold>=25&&!phase5ChickItems(selected).length){
    const id=action.slice(8);
    if(['rotary','frost','armor'].includes(id)){
      const item=phase5AddItem(id);
      if(phase5EquipItem(selected,item.uid)){phase5.gold-=25;phase6.starter=true;}
      else phase5Arsenal.items=phase5Arsenal.items.filter(i=>i!==item);
    }
  }
  else if(action.startsWith('buy:'))phase5BuyGear(action.slice(4));
  else if(action.startsWith('equip:'))phase5EquipItem(selected,Number(action.slice(6)));
  else if(action.startsWith('swap:')){
    const [,incoming,outgoing]=action.split(':');
    if(phase5SwapGear(selected,Number(incoming),Number(outgoing)))phase5Arsenal.detailId=null;
  }
  else if(action.startsWith('detail:'))phase5Arsenal.detailId=action.slice(7)==='none'?null:Number(action.slice(7));
  else if(action.startsWith('deploy:'))phase5DispatchChick(phase5ChickById(Number(action.slice(7))));
  else if(action.startsWith('recall:')){
    const chick=phase5ChickById(Number(action.slice(7)));
    if(phase5RecallChick(chick)){
      phase5Arsenal.selectedId=chick.id;
      focusAction='select:'+chick.id;
    }
  }
  else if(action.startsWith('care:'))phase10FieldCare(phase5ChickById(Number(action.slice(5))));
  else if(action.startsWith('sell:'))phase5SellGear(Number(action.slice(5)));
  else if(action.startsWith('upgrade:'))phase5UpgradeGear(Number(action.slice(8)));
  else if(action==='ration'&&player.health<player.maxHealth){
    const cost=Math.max(2,Math.ceil((player.maxHealth-player.health)/5));
    if(phase5.gold>=cost){phase5.gold-=cost;player.health=player.maxHealth;}
  }
  else if(action==='level')phase5UpgradeChick(selected);
  else if(action==='heal')phase5HealChick(selected);
  if(action.startsWith('tab:')||action.startsWith('equip:')||action.startsWith('sell:'))phase5Arsenal.detailId=null;
  phase5ShopRender(action.startsWith('detail:')||action.startsWith('preview:'),focusAction);
});
const phase5ArsenalResetBase=resetGame;
resetGame=function resetPhase5Arsenal(){
  phase5ShopPanel.replaceChildren();
  delete phase5ShopPanel.dataset.detailOrigin;
  phase5DragChickId=null;
  phase5Arsenal.items=[];phase5Arsenal.serial=1;phase5Arsenal.selectedId=null;phase5Arsenal.detailId=null;
  phase5Arsenal.chest=null;phase5Arsenal.chestSeed=0;
  phase5ShopShade.hidden=true;phase5PreviewId=null;
  phase5Arsenal.shopOpen=false;phase5Arsenal.tab='equip';phase5Arsenal.category='火力';phase5ShopPanel.style.display='none';
  phase5ArsenalResetBase();
  phase5.gold=25;
  for(const chick of chicks)phase5RefreshChickHp(chick);
  home72SetCoins();
};
// Treasure chests are discoverable and continuously replenished when opened.
function phase5SpawnChest(){
  const random=phase6.random.loot;
  if(phase5Arsenal.chest||!player)return false;
  const coop=phase5Coop();
  for(let tries=0;tries<65;tries++){
    const x=120+random()*(world.width-240);
    const y=120+random()*(world.height-240);
    if(Math.hypot(x-coop.x,y-coop.y)<360)continue;
    if(!phase4jReachable(x,y,42))continue;
    phase5Arsenal.chest={x,y};return true;
  }
  return false;
}
const phase5ArsenalUpdateBase=update;
update=function updatePhase5Arsenal(dt){
  phase5ArsenalUpdateBase(dt);
  if(state!=='playing')return;
  for(const chick of chicks)phase5EnsureChick(chick);
  phase5RemoveLostGear();
  const visibility=phase5NearCoop()?'block':'none';
  if(phase5ShopButton.style.display!==visibility)phase5ShopButton.style.display=visibility;
  home72SetCoins();
  if(!phase5Arsenal.chest)phase5SpawnChest();
  const chest=phase5Arsenal.chest;
  if(chest&&Math.hypot(chest.x-player.x,chest.y-player.y)<37){
    // A found item goes into coop inventory; it cannot be equipped in the field.
    const random=PHASE5_LOOT_GEAR[Math.floor(phase6.random.loot()*PHASE5_LOOT_GEAR.length)];
    const level=phase6.random.loot()<Math.min(.25,phase5SafeCount()*.017)?2:1;
    phase5AddItem(random.id,level);
    phase5Arsenal.chest=null;phase5Arsenal.chestSeed++;
    phase4iMessage('宝箱：获得 '+random.name+' Lv.'+level+'，回鸡棚整备！');
    addParticles(player.x,player.y,'★',7);
  }
  if(typeof phase5UpdateGearCombat==='function')phase5UpdateGearCombat(dt);
};
// One small world-space stamp, created only on first sight. Text, hardware
// and timber are rasterised once rather than on every animation frame.
let phase5ChestStamp=null;
function phase5PaintChest(){
  const stamp=document.createElement('canvas');
  stamp.width=120;stamp.height=128;
  const c=stamp.getContext('2d'),ink='#543a29',gold='#e8b657';
  c.setTransform(2,0,0,2,60,86);c.lineJoin='round';c.lineCap='round';
  function plank(x,y,w,h,r,color,stroke=ink,weight=1.8){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=weight;c.stroke();}
  }
  c.beginPath();c.ellipse(0,13,23,5,0,0,Math.PI*2);c.fillStyle='#36503456';c.fill();
  plank(-17,-4,34,18,3,'#b37345',ink,2.4);
  plank(-16,6,32,1.5,0,'#87512f',null);
  plank(-18,-13,36,14,[7,7,2,2],'#d99755',ink,2.4);
  plank(-13,-10,26,2,1,'#f3bf76',null);
  for(const x of [-13,8])plank(x,-13,5,27,1.5,gold,ink,1.4);
  plank(-18,-3,36,5,1.5,gold);
  plank(-4,-4,8,10,2,'#ffe190');
  plank(-1.2,-1.5,2.4,4.5,1,ink,null);
  c.beginPath();c.moveTo(19,-21);c.lineTo(20.5,-16);c.lineTo(25,-14);
  c.lineTo(20.5,-12.5);c.lineTo(19,-8);c.lineTo(17.5,-12.5);
  c.lineTo(13,-14);c.lineTo(17.5,-16);c.closePath();
  c.fillStyle='#fff7af';c.fill();c.strokeStyle='#a36b32';c.lineWidth=1;c.stroke();
  c.font='bold 14px "Microsoft YaHei",sans-serif';c.textAlign='center';
  c.lineWidth=3.5;c.strokeStyle='#fff4c9';c.strokeText('装备',0,-23);
  c.fillStyle=ink;c.fillText('装备',0,-23);
  return stamp;
}
const phase5ArsenalDrawBase=drawWorld;
drawWorld=function drawPhase5ArsenalWorld(){
  phase5ArsenalDrawBase();
  const chest=phase5Arsenal.chest;
  if(!chest||!stage4cVisiblePoint(chest.x,chest.y,64))return;
  if(!phase5ChestStamp)phase5ChestStamp=phase5PaintChest();
  context.drawImage(phase5ChestStamp,chest.x-30,chest.y-43,60,64);
};
// Treasure chests deliberately remain absent from the minimap.
// They render only on the world canvas so exploration can surprise the player.
