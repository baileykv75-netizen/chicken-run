// Phase 5C: coins, chicken upgrades, four weapon slots, inventory and shop.
const phase5Arsenal={items:[],serial:1,selectedId:null,category:'火力',tab:'equip',detailId:null,shopOpen:false,chest:null,chestSeed:0};
const phase5ShopButton=document.createElement('button');
phase5ShopButton.id='phase5ShopButton';phase5ShopButton.type='button';
phase5ShopButton.textContent='鸡棚 · 出战与装备';
phase5ShopButton.style.cssText='position:fixed;bottom:40px;left:50%;transform:translateX(-50%);z-index:12;background:#e0bb77;border:2px solid #92724e;color:#352c20;border-radius:12px;padding:10px 15px;font-weight:bold;display:none';
document.querySelector('#app').append(phase5ShopButton);
const phase5ShopPanel=document.createElement('div');
phase5ShopPanel.id='phase5ShopPanel';
phase5ShopPanel.className='p5-shop-panel';
phase5ShopPanel.setAttribute('role','dialog');
phase5ShopPanel.setAttribute('aria-modal','true');
phase5ShopPanel.setAttribute('aria-label','鸡棚整备');
document.querySelector('#app').append(phase5ShopPanel);
const phase5CoinPill=document.createElement('div');
phase5CoinPill.id='phase5CoinPill';phase5CoinPill.className='pill';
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
  if(!type||phase5.gold<type.cost)return false;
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
function phase5HealChick(chick){
  if(!chick||!chick.atCoop)return false;
  phase5RefreshChickHp(chick);
  const missing=Math.ceil(chick.maxHealth-chick.health);
  if(missing<=0)return false;
  const cost=Math.max(2,Math.ceil(missing/5));
  if(phase5.gold<cost)return false;
  phase5.gold-=cost;chick.health=chick.maxHealth;return true;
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
function phase5RoleName(item){
  return ({rotary:'追击',armor:'护卫',pulse:'破冲',frost:'冻控'})[item.id]||
    PHASE5_GEAR_BY_ID[item.id].category;
}
function phase5RoleLine(chick){
  const roles=[...new Set(phase5ChickItems(chick).map(phase5RoleName))];
  return roles.length?'<small class="p5-build">'+roles.join(' · ')+'</small>':'';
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
    phase5ShopCard('给 #'+chick.id+' 装上','equip:'+item.uid,false,'p5-primary')+'</div>';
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
const PHASE5_GEAR_LEVEL_EFFECTS = {
  "rotary": [
    "单发 13；对扑空或被冰、电击中的目标首发 +50%",
    "双发，每发 17；优先追击破绽，首发 +50%",
    "四发，每发 21；优先追击破绽，首发 +50%"
  ],
  "storm-spear": [
    "贯穿最多4名直线目标",
    "贯穿最多6名直线目标",
    "贯穿最多8名目标并连锁电击"
  ],
  "sniper": [
    "优先狙击精英狐狸",
    "增加暴击概率",
    "更高暴击与远距离穿甲重击"
  ],
  "grenade": [
    "投掷小范围炸弹",
    "爆炸范围增大",
    "留下持续灼烧区"
  ],
  "hammer": [
    "近距离范围击退",
    "范围和击退增强",
    "群体重击附加短暂眩晕"
  ],
  "armor": [
    "生命上限 +30，减伤 4.5%；为 110 内队友击退近身狐狸，每 6 秒一次",
    "生命上限 +60，减伤 9%；护卫范围 130，同鸡共用 6 秒冷却",
    "生命上限 +90，减伤 13.5%；护卫范围 150，低血量时每次出战自保一次"
  ],
  "orbit": [
    "周期性近身旋刃",
    "两轮旋刃同时攻击",
    "增加旋刃范围和伤害"
  ],
  "thorns": [
    "被攻击时反击",
    "反击附带 0.16 秒眩晕",
    "受击触发范围反击波"
  ],
  "frost": [
    "范围冻结 0.25 秒，打断冲锋蓄力，留下 1.2 秒破绽",
    "冻结 0.33 秒，打断蓄力，造成 12 伤害，留下 1.2 秒破绽",
    "冻结 0.48 秒，打断蓄力，造成 15 伤害，留下 1.2 秒破绽"
  ],
  "pulse": [
    "电击 2 只；打断蓄力或突进，留下 1.2 秒破绽",
    "电击 3 只；打断冲锋，留下 1.2 秒破绽",
    "电击 4 只；打断冲锋，留下 1.2 秒破绽"
  ],
  "gravity": [
    "牵引狐狸至集结点",
    "增加牵引范围",
    "聚怪时产生额外伤害"
  ],
  "trap": [
    "周期性放置减速陷阱",
    "陷阱可造成伤害",
    "更大的陷阱和更强缠绕"
  ],
  "leech": [
    "攻击命中时吸取少量生命",
    "提高伤害回血比例",
    "进一步提高吸血比例"
  ],
  "heal": [
    "战斗中每次恢复自身 11 点生命",
    "战斗中治疗周围受伤小鸡各 14 点",
    "战斗中大范围治疗小鸡各 18 点"
  ],
  "shield": [
    "低血量触发短暂防护",
    "提高防护持续并缩短冷却",
    "触发时击退近身狐狸"
  ],
  "drone": [
    "战斗中治疗周围生命比例最低的友军 22 点",
    "战斗中治疗 34 点，范围 265",
    "战斗中治疗 46 点，范围 315"
  ],
  "banner": [
    "为附近小鸡提高攻击伤害",
    "扩大范围与伤害增益",
    "更大的范围和增益"
  ],
  "lure": [
    "制造诱饵吸引普通狐狸",
    "延长诱饵持续时间",
    "诱饵消失时发生爆炸"
  ],
  "radar": [
    "在战场上圈出 550 内的精英狐狸",
    "战场侦测范围增至 750",
    "战场侦测范围增至 950"
  ],
  "salvager": [
    "击败狐狸额外获得1金币",
    "击败狐狸额外获得2金币",
    "击败狐狸额外获得3金币"
  ],
  "echo": [
    "复制火力武器的额外攻击",
    "复制攻击伤害提高",
    "进一步提高复制攻击伤害"
  ],
  "timeslow": [
    "短暂延缓附近敌人",
    "延缓持续更久、范围更大",
    "进一步延长控制和扩大范围"
  ],
  "phoenix": [
    "每次出征一次致命防护",
    "防护后保留更多生命",
    "进一步增强致命防护恢复"
  ],
  "overdrive": [
    "周期加速附近队友装备冷却",
    "更长加速持续时间",
    "更大的加速范围和持续时间"
  ]
};
function phase5ChickMoveSpeed(chick){
  const count=phase5ChickItems(chick).length;
  return count?Math.min(player.speed,170+12*count):ENDLESS_CONFIG.chickSpeed;
}
function phase5GearDetails(item){
  if(!item)return '';
  const gear=PHASE5_GEAR_BY_ID[item.id],owner=chicks.find(c=>(c.equipment||[]).includes(item.uid));
  const cost=item.level===1?25:55;
  const effects=PHASE5_GEAR_LEVEL_EFFECTS[item.id]||[];
  return '<section class="p5-detail"><div class="p5-detail-header">'+phase5GearImage(item)+
    '<div><b>'+gear.name+' · Lv.'+item.level+'</b><p>'+gear.category+'装备 · '+(owner?'已装备于小鸡 #'+owner.id:'未装备')+'</p></div>'+
    phase5ShopCard('收起','detail:none')+'</div>'+
    '<p><b>当前 Lv.'+item.level+'：</b>'+(effects[item.level-1]||gear.description)+'</p>'+
    (item.level<3?'<p><b>下一级：</b>'+effects[item.level]+'</p>':'')+
    '<div class="p5-detail-stats"><span>移动速度 +12 / 件，最高与守卫持平</span><span>最多同时装备4件</span><span>装备满级 Lv.3</span>'+
    (gear.cooldown>0?'<span>当前冷却 '+Number((gear.cooldown*(item.level>=2?.88:1)).toFixed(2))+'秒</span>':'<span>被动效果</span>')+'</div>'+
    phase5GearCompare(item,owner)+
    '<div class="p5-detail-actions">'+phase5ShopCard(item.level<3?'强化 '+phase5Coins(cost):'已满级','upgrade:'+item.uid,item.level>=3||phase5.gold<cost||owner&&owner.trainingLevel<=item.level,'p5-primary')+
    phase5ShopCard('出售 '+phase5Coins(Math.floor(phase5GearValue(item)*.65)),'sell:'+item.uid,owner&&!owner.atCoop)+'</div></section>';
}
const phase5ChickPortrait='<img class="p5-portrait" src="./assets/sprites/chick.svg" alt="" draggable="false">';
function phase5RosterEntry(chick,selected,home){
  const canRecall=!home&&phase5WithinRecallRange(chick);
  const info=phase5ChickPortrait+'<span><b>#'+chick.id+' · Lv.'+(chick.trainingLevel||1)+'</b>'+
    '<small>生命 '+Math.ceil(chick.health||0)+' · 装备 '+(chick.equipment||[]).length+'/4</small>'+phase5RoleLine(chick)+'</span>';
  if(!home)return '<div class="p5-chick-card"><span class="p5-name">'+info+'</span>'+
    phase5ShopCard(canRecall?'留守':'未到棚','recall:'+chick.id,!canRecall)+'</div>';
  return '<div class="p5-chick-card'+(selected===chick?' p5-selected':'')+'" draggable="true" data-drag-chick="'+chick.id+'">'+
    '<button type="button" class="p5-name" aria-pressed="'+(selected===chick)+'" data-action="select:'+chick.id+'">'+info+'</button>'+
    phase5ShopCard('出战','deploy:'+chick.id,false,'p5-primary')+'</div>';
}
function phase5ShopRoster(selected,survivors){
  const deployed=chicks.filter(c=>!c.atCoop&&!c.lost&&!c.carriedBy);
  let html='<section class="p5-roster"><div class="p5-roster-grid"><div class="p5-roster-col">'+
    '<div class="p5-section-head"><b>留守 · '+survivors.length+'</b><small>点小鸡整备</small></div><div class="p5-chicks p5-drag-source">';
  for(const chick of survivors){
    phase5EnsureChick(chick);
    html+=phase5RosterEntry(chick,selected,true);
  }
  if(!survivors.length)html+='<div class="p5-roster-empty">暂时没有留守小鸡</div>';
  html+='</div></div><div class="p5-roster-col p5-drop-zone" data-drop-roster="deployed">'+
    '<div class="p5-section-head"><b>出战 · '+deployed.length+'</b><small>到棚可召回</small></div><div class="p5-chicks">';
  for(const chick of deployed)html+=phase5RosterEntry(chick,selected,false);
  if(!deployed.length)html+='<div class="p5-roster-empty">点「出战」<span class="p5-drag-hint">或拖到这里</span></div>';
  html+='</div></div></div><p class="p5-squad-hint">带装备的小鸡回棚后会继续出战。点「留守」就能换装，不会卸掉武器。</p></section>';
  return html;
}
function phase5ShopWorkbench(selected,held,available){
  if(!selected)return '<div class="p5-empty p5-no-chick">'+phase5ChickPortrait+'<b>先让一只小鸡留守</b>在出战队伍里选「留守」，就能为它更换装备。</div>';
  phase5RefreshChickHp(selected);
  const cost=selected.trainingLevel===1?35:selected.trainingLevel===2?75:0;
  const hp=Math.max(0,Math.ceil(selected.health)),max=selected.maxHealth;
  const healCost=Math.max(2,Math.ceil((max-hp)/5));
  let html='<div class="p5-chick-status">'+phase5ChickPortrait+'<div class="p5-vitals">'+
    '<div class="p5-status-title"><b>小鸡 #'+selected.id+' · Lv.'+selected.trainingLevel+'</b>'+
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
  if(!available.length)html+='<div class="p5-empty">背包还是空的。去「购买武器」挑一件，或出门找宝箱。</div>';
  for(const item of available){
    const locked=item.level>selected.trainingLevel;
    html+='<div class="p5-inventory-row"><button type="button" class="p5-gear-preview" data-action="detail:'+item.uid+'">'+phase5ShopItemInfo(item)+'</button>'+
      phase5ShopCard(locked?'需 Lv.'+item.level:held.length>=4?'换装':'装上',(held.length>=4?'detail:':'equip:')+item.uid,locked,'p5-primary')+'</div>';
  }
  return html+'</div>';
}
function phase5ShopRender(){
  if(!phase5Arsenal.shopOpen)return;
  const selected=phase5SelectedChick();
  if(selected)phase5Arsenal.selectedId=selected.id;
  const survivors=chicks.filter(c=>c.atCoop&&!c.lost);
  const held=selected?phase5ChickItems(selected):[];
  const available=phase5Arsenal.items.filter(item=>item.ownerId===null)
    .sort((a,b)=>b.level-a.level||a.id.localeCompare(b.id)||a.uid-b.uid);
  const tab=phase5Arsenal.tab;
  const rationCost=Math.max(2,Math.ceil((player.maxHealth-player.health)/5));
  let html='<div class="p5-top"><h2><img src="./assets/scenery/coop.svg" alt="">鸡棚整备</h2>'+
    '<div class="p5-summary"><strong>'+phase5Coins(phase5.gold)+'</strong><span>归巢 '+phase5SafeCount()+'/10</span><span>装备 '+phase5Arsenal.items.length+' 件</span>'+
    phase5ShopCard(player.health>=player.maxHealth?'守卫满血':'守卫补给 '+phase5Coins(rationCost),'ration',player.health>=player.maxHealth||phase5.gold<rationCost)+'</div>'+
    phase5ShopCard('返回牧场','close',false,'p5-close')+'</div><nav class="p5-tabs" aria-label="鸡棚功能">';
  for(const [key,label] of [['equip','装备小鸡'],['buy','购买武器'],['sell','出售装备']])
    html+=phase5ShopCard(label,'tab:'+key,false,tab===key?'p5-active':'');
  html+='</nav><div class="p5-body" data-page="'+tab+'">';
  if(tab==='equip'){
    html+='<div class="p5-spread">'+phase5ShopRoster(selected,survivors)+
      '<section class="p5-bench">'+phase5ShopWorkbench(selected,held,available)+'</section></div>';
  }else if(tab==='buy'){
    html+='<div class="p5-section-head"><b>一级武器</b><small>买入后到「装备小鸡」安装</small></div><div class="p5-categories">';
    for(const category of ['火力','守护','控制','生存','战术','奇术'])
      html+=phase5ShopCard(category,'category:'+category,false,phase5Arsenal.category===category?'p5-active':'');
    html+='</div><div class="p5-catalog">';
    for(const type of PHASE5_GEAR.filter(g=>g.category===phase5Arsenal.category)){
      html+='<div class="p5-product">'+phase5GearImage({id:type.id,level:1})+'<div><b>'+type.name+'</b><p>'+type.description+'</p></div>'+
        phase5ShopCard('购买 '+phase5Coins(type.cost),'buy:'+type.id,phase5.gold<type.cost,'p5-primary')+'</div>';
    }
    html+='</div>';
  }else{
    html+='<div class="p5-section-head"><b>出售装备</b><small>返还约 65% 金币 · 出战中的装备需先留守</small></div><div class="p5-sell-list">';
    if(!phase5Arsenal.items.length)html+='<div class="p5-empty">没有可出售的装备。</div>';
    for(const item of phase5Arsenal.items){
      const owner=chicks.find(c=>(c.equipment||[]).includes(item.uid));
      const canSell=!owner||owner.atCoop;
      html+='<div class="p5-inventory-row"><button type="button" class="p5-gear-preview" data-action="detail:'+item.uid+'">'+phase5ShopItemInfo(item)+'</button>'+
        '<small class="p5-sub">'+(owner?'小鸡 #'+owner.id+(canSell?'':' · 出战中'):'背包中')+'</small>'+
        phase5ShopCard('出售 '+phase5Coins(Math.floor(phase5GearValue(item)*.65)),'sell:'+item.uid,!canSell)+'</div>';
    }
    html+='</div>';
  }
  html+='</div>';
  const detail=phase5FindItem(phase5Arsenal.detailId);
  if(detail)html+='<div class="p5-curtain">'+phase5GearDetails(detail)+'</div>';
  // Actions rebuild the view, not the player's place in the roster or bag.
  const scrolls=[...phase5ShopPanel.querySelectorAll('.p5-body,.p5-chicks,.p5-inventory,.p5-detail')].map(el=>el.scrollTop);
  const sameTab=phase5ShopPanel.querySelector('.p5-body')?.dataset.page===tab;
  const focus=document.activeElement?.dataset.action;
  phase5ShopPanel.innerHTML='<div class="p5-pages">'+html+'</div>';
  if(sameTab)phase5ShopPanel.querySelectorAll('.p5-body,.p5-chicks,.p5-inventory,.p5-detail').forEach((el,i)=>{el.scrollTop=scrolls[i]||0;});
  if(detail){
    phase5ShopPanel.querySelector('.p5-body').inert=true;
    phase5ShopPanel.querySelector('.p5-detail [data-action="detail:none"]').focus({preventScroll:true});
  }else if(focus){
    const target=[...phase5ShopPanel.querySelectorAll('button:not(:disabled)')].find(el=>el.dataset.action===focus);
    (target||phase5ShopPanel.querySelector('.p5-tabs .p5-active'))?.focus({preventScroll:true});
  }
}
function phase5ShopClose(){
  if(!phase5Arsenal.shopOpen)return;
  phase5Arsenal.shopOpen=false;phase5Arsenal.detailId=null;
  phase5ShopPanel.style.display='none';
  state='playing';previousTime=performance.now();
}
// Escape closes this modal instead of inadvertently resuming the game behind it.
window.addEventListener('keydown',ev=>{
  if(!phase5Arsenal.shopOpen)return;
  if(ev.key==='Escape'){
    ev.preventDefault();ev.stopImmediatePropagation();
    if(phase5ShopPanel.querySelector('.p5-detail')){phase5Arsenal.detailId=null;phase5ShopRender();return;}
    phase5ShopClose();phase5ShopButton.focus();
  }else if(ev.key===' '){
    ev.preventDefault();ev.stopImmediatePropagation();
  }
},true);
phase5ShopButton.addEventListener('click',()=>{
  if(state!=='playing'||!phase5NearCoop())return;
  phase5Arsenal.shopOpen=true;state='paused';
  phase5ShopPanel.style.display='block';resetJoystick();keys.clear();phase5ShopRender();
  phase5ShopPanel.querySelector('.p5-close')?.focus();
});
// Mouse drag on desktop; click buttons remain the fallback on touch screens.
let phase5DragChickId=null;
phase5ShopPanel.addEventListener('dragstart',ev=>{
  const card=ev.target.closest('[data-drag-chick]');
  if(!card)return;
  phase5DragChickId=Number(card.dataset.dragChick);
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
  const id=Number(ev.dataTransfer?.getData('text/plain')||phase5DragChickId);
  phase5DragChickId=null;
  if(Number.isFinite(id)&&phase5DispatchChick(phase5ChickById(id))){
    phase5ShopRender();
  }
});
phase5ShopPanel.addEventListener('dragend',()=>{phase5DragChickId=null;});
phase5ShopPanel.addEventListener('click',ev=>{
  const action=ev.target.matches('.p5-curtain')?'detail:none':ev.target.closest('[data-action]')?.dataset.action;
  if(!action)return;
  if(action==='close'){phase5ShopClose();return;}
  const selected=phase5SelectedChick();
  if(action.startsWith('select:'))phase5Arsenal.selectedId=Number(action.slice(7));
  else if(action.startsWith('tab:'))phase5Arsenal.tab=action.slice(4);
  else if(action.startsWith('category:'))phase5Arsenal.category=action.slice(9);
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
  else if(action.startsWith('recall:'))phase5RecallChick(phase5ChickById(Number(action.slice(7))));
  else if(action.startsWith('sell:'))phase5SellGear(Number(action.slice(5)));
  else if(action.startsWith('upgrade:'))phase5UpgradeGear(Number(action.slice(8)));
  else if(action==='ration'&&player.health<player.maxHealth){
    const cost=Math.max(2,Math.ceil((player.maxHealth-player.health)/5));
    if(phase5.gold>=cost){phase5.gold-=cost;player.health=player.maxHealth;}
  }
  else if(action==='level')phase5UpgradeChick(selected);
  else if(action==='heal')phase5HealChick(selected);
  if(action.startsWith('tab:')||action.startsWith('equip:')||action.startsWith('sell:'))phase5Arsenal.detailId=null;
  phase5ShopRender();
});
const phase5ArsenalResetBase=resetGame;
resetGame=function resetPhase5Arsenal(){
  phase5Arsenal.items=[];phase5Arsenal.serial=1;phase5Arsenal.selectedId=null;phase5Arsenal.detailId=null;
  phase5Arsenal.chest=null;phase5Arsenal.chestSeed=0;
  phase5Arsenal.shopOpen=false;phase5Arsenal.tab='equip';phase5Arsenal.category='火力';phase5ShopPanel.style.display='none';
  phase5ArsenalResetBase();
  phase5.gold=25;
  for(const chick of chicks)phase5RefreshChickHp(chick);
  phase5CoinPill.textContent='🪙 '+phase5.gold;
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
  const coins='🪙 '+phase5.gold;
  if(phase5CoinPill.textContent!==coins)phase5CoinPill.textContent=coins;
  if(!phase5Arsenal.chest)phase5SpawnChest();
  const chest=phase5Arsenal.chest;
  if(chest&&Math.hypot(chest.x-player.x,chest.y-player.y)<37){
    // A found item goes into coop inventory; it cannot be equipped in the field.
    const random=PHASE5_GEAR[Math.floor(phase6.random.loot()*PHASE5_GEAR.length)];
    const level=phase6.random.loot()<Math.min(.25,phase5SafeCount()*.017)?2:1;
    phase5AddItem(random.id,level);
    phase5Arsenal.chest=null;phase5Arsenal.chestSeed++;
    phase4iMessage('宝箱：获得 '+random.name+' Lv.'+level+'，回鸡棚整备！');
    addParticles(player.x,player.y,'★',7);
  }
  if(typeof phase5UpdateGearCombat==='function')phase5UpdateGearCombat(dt);
};
const phase5ArsenalDrawBase=drawWorld;
drawWorld=function drawPhase5ArsenalWorld(){
  phase5ArsenalDrawBase();
  const chest=phase5Arsenal.chest;
  if(!chest)return;
  context.save();context.translate(chest.x,chest.y);
  context.fillStyle='#98734c';context.strokeStyle='#5b503b';context.lineWidth=3;
  context.fillRect(-17,-11,34,25);context.strokeRect(-17,-11,34,25);
  context.fillStyle='#e6c17a';context.fillRect(-3,-10,6,25);
  context.fillStyle='#4d392d';context.font='bold 13px sans-serif';
  context.textAlign='center';context.fillText('装备',0,-23);context.restore();
};
// Treasure chests deliberately remain absent from the minimap.
// They render only on the world canvas so exploration can surprise the player.
