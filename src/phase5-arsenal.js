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
function phase5GearImage(item){
  const gear=PHASE5_GEAR_BY_ID[item.id];
  return '<span class="p5-gear-image p5-quality-'+item.level+'" aria-label="'+gear.name+' '+item.level+'级"><span class="p5-gear-symbol">'+gear.icon+'</span><span class="p5-gear-level">Lv.'+item.level+'</span></span>';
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
    '<div class="p5-detail-actions">'+phase5ShopCard(item.level<3?'强化 · 🪙'+cost:'已满级','upgrade:'+item.uid,item.level>=3||phase5.gold<cost||owner&&owner.trainingLevel<=item.level,'p5-primary')+
    phase5ShopCard('出售 · 🪙'+Math.floor(phase5GearValue(item)*.65),'sell:'+item.uid,owner&&!owner.atCoop)+'</div></section>';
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
  let html='<div class="p5-top"><div><h2>鸡棚整备</h2><p>给小鸡配武器，整备好了再出发</p></div>'+phase5ShopCard('✕ 关闭','close',false,'p5-close')+'</div>';
  html+='<div class="p5-summary"><strong>🪙 '+phase5.gold+' <span>金币</span></strong><span>🏠 归巢 '+phase5SafeCount()+'/10</span><span>🎒 装备 '+phase5Arsenal.items.length+'件</span>'+phase5ShopCard('守卫补给 · 🪙'+rationCost,'ration',player.health>=player.maxHealth||phase5.gold<rationCost)+'</div>';
  html+='<nav class="p5-tabs" aria-label="鸡棚功能">';
  for(const [key,label] of [['equip','① 装备小鸡'],['buy','② 购买武器'],['sell','③ 出售装备']])
    html+=phase5ShopCard(label,'tab:'+key,false,tab===key?'p5-active':'');
  html+='</nav>';
  if(tab==='equip'&&selected&&!phase6.starter&&!held.length){
    html+='<section class="p5-start-kit"><strong>第一套护送装备 · 任选一件，购买后直接装上</strong><div>'+
      phase5ShopCard('⚙ 追击破绽 · 25','starter:rotary',phase5.gold<25)+
      phase5ShopCard('❄ 冻结打断 · 25','starter:frost',phase5.gold<25)+
      phase5ShopCard('🛡 击退护卫 · 25','starter:armor',phase5.gold<25)+'</div></section>';
  }
  if(tab==='equip'){
    const deployed=chicks.filter(c=>!c.atCoop&&!c.lost&&!c.carriedBy);
    html+='<section class="p5-roster"><div class="p5-section-head"><b>出战队伍 · '+deployed.length+'只</b><small>点击出战，或拖动小鸡到右侧</small></div>';
    html+='<p class="p5-squad-hint">装备小鸡返巢后保持出战和武器配置；想让它留守时点「← 留守」。无装备的小鸡到家会自动归巢。</p>';
    html+='<div class="p5-roster-grid"><div class="p5-roster-col"><b>🏠 鸡棚留守</b><div class="p5-chicks p5-drag-source">';
    for(const chick of survivors){
      phase5EnsureChick(chick);
      const armCount=(chick.equipment||[]).length;
      html+='<div class="p5-chick-card" draggable="true" data-drag-chick="'+chick.id+'">'+
        '<span>🐥 #'+chick.id+' · Lv.'+chick.trainingLevel+'<small>装备 '+armCount+'/4 · '+Math.round(chick.health)+' HP</small>'+phase5RoleLine(chick)+'</span>'+
        phase5ShopCard('出战 →','deploy:'+chick.id,false,'p5-primary')+'</div>';
    }
    if(!survivors.length)html+='<small>鸡棚里没有小鸡</small>';
    html+='</div></div><div class="p5-roster-col p5-drop-zone" data-drop-roster="deployed"><b>⚔️ 野外出战</b><div class="p5-chicks">';
    for(const chick of deployed){
      html+='<div class="p5-chick-card"><span>🐥 #'+chick.id+' · Lv.'+(chick.trainingLevel||1)+
      '<small>装备 '+(chick.equipment||[]).length+'/4 · '+Math.round(chick.health||0)+' HP</small>'+phase5RoleLine(chick)+'</span>'+
      phase5ShopCard(Math.hypot(chick.x-player.x,chick.y-player.y)<=260?'← 留守':'尚未到棚','recall:'+chick.id,Math.hypot(chick.x-player.x,chick.y-player.y)>260)+'</div>';
    }
    if(!deployed.length)html+='<div class="p5-roster-empty">把小鸡放到这里出战</div>';
    html+='</div></div></div></section>';
    html+='<div class="p5-section-head"><b>选择小鸡</b><small>只有留守鸡棚的小鸡可以整备</small></div>';
    html+='<div class="p5-chicks p5-chick-selector">';
    for(const chick of survivors){
      phase5EnsureChick(chick);
      html+=phase5ShopCard('🐥 #'+chick.id+' <small>Lv.'+chick.trainingLevel+'</small>','select:'+chick.id,false,selected===chick?'p5-active':'');
    }
    html+='</div>';
    if(!selected)html+='<div class="p5-empty">当前没有留守的小鸡，请先带小鸡返回鸡棚。</div>';
    else{
      phase5RefreshChickHp(selected);
      const cost=selected.trainingLevel===1?35:selected.trainingLevel===2?75:0;
      const hp=Math.max(0,Math.ceil(selected.health)), max=selected.maxHealth;
      const healCost=Math.max(2,Math.ceil((max-hp)/5));
      html+='<div class="p5-chick-status"><div class="p5-status-title"><b>🐥 小鸡 #'+selected.id+' · Lv.'+selected.trainingLevel+'</b><span>武器 '+held.length+'/4</span></div>';
      html+='<div class="p5-chick-movespeed">移动速度 '+Math.round(phase5ChickMoveSpeed(selected))+' / 玩家 '+Math.round(player.speed)+' · '+(held.length?'装备 '+held.length+'件':'尚未装备')+'</div>';
      html+='<div class="p5-hp-row"><span>生命 '+hp+'/'+max+'</span><div class="p5-hp-track"><i style="width:'+Math.max(0,Math.min(100,Math.round(hp/max*100)))+'%"></i></div></div>';
      html+='<div class="p5-actions">';
      html+=phase5ShopCard(cost?'升级小鸡 · 🪙'+cost:'已满级','level',!cost||phase5.gold<cost,'p5-primary');
      html+=phase5ShopCard(hp>=max?'生命已满':'付费治疗 · 🪙'+healCost,'heal',hp>=max||phase5.gold<healCost);
      html+='</div></div>';
      html+='<div class="p5-section-head"><b>已装备 '+held.length+'/4</b><small>四件武器可同时生效</small></div>';
      html+='<div class="p5-slots">';
      for(let i=0;i<4;i++){
        const item=held[i];
        html+='<div class="p5-slot"><span class="p5-slot-index">'+(i+1)+'</span>';
        if(item){
          html+='<button type="button" class="p5-gear-preview p5-slot-name" data-action="detail:'+item.uid+'">'+phase5ShopItemInfo(item)+'</button>';
          const price=item.level===1?25:55;
          html+='<div class="p5-slot-buttons">'+phase5ShopCard('强化'+(item.level<3?' 🪙'+price:''),'upgrade:'+item.uid,item.level>=3||phase5.gold<price||selected.trainingLevel<=item.level)+phase5ShopCard('卸下','equip:'+item.uid)+'</div>';
        }else html+='<span class="p5-placeholder">空装备槽</span>';
        html+='</div>';
      }
      html+='</div><div class="p5-section-head"><b>背包 · 未穿戴 '+available.length+'件</b><small>点击图标查看技能或替换装备</small></div>';
      html+='<div class="p5-inventory">';
      if(!available.length)html+='<div class="p5-empty">背包为空。可以去「购买武器」选购，或去野外开箱。</div>';
      for(const item of available) {
        html+='<div class="p5-inventory-row"><button type="button" class="p5-gear-preview" data-action="detail:'+item.uid+'">'+phase5ShopItemInfo(item)+'</button>';
        const locked=item.level>selected.trainingLevel;
        html+=phase5ShopCard(locked?'需要小鸡Lv.'+item.level:held.length>=4?'换装':'装上',(held.length>=4?'detail:':'equip:')+item.uid,locked,'p5-primary');
        html+='</div>';
      }
      html+='</div>';
    }
  } else if(tab==='buy'){
    html+='<div class="p5-section-head"><b>购买一级武器</b><small>购买后进入背包，回「装备小鸡」安装</small></div>';
    html+='<div class="p5-categories">';
    for(const category of ['火力','守护','控制','生存','战术','奇术'])
      html+=phase5ShopCard(category,'category:'+category,false,phase5Arsenal.category===category?'p5-active':'');
    html+='</div><div class="p5-catalog">';
    for(const type of PHASE5_GEAR.filter(g=>g.category===phase5Arsenal.category)){
      html+='<div class="p5-product"><div class="p5-product-title"><b>'+type.icon+' '+type.name+'</b><strong>🪙 '+type.cost+'</strong></div>';
      html+='<p>'+type.description+'</p>';
      html+=phase5ShopCard('购买','buy:'+type.id,phase5.gold<type.cost,'p5-primary');
      html+='</div>';
    }
    html+='</div>';
  } else {
    html+='<div class="p5-section-head"><b>出售装备</b><small>返还累计投入约65%的金币；已穿戴的装备也可出售</small></div>';
    html+='<div class="p5-sell-list">';
    if(!phase5Arsenal.items.length)html+='<div class="p5-empty">当前没有可出售的装备。</div>';
    for(const item of phase5Arsenal.items){
      const owner=chicks.find(c=>(c.equipment||[]).includes(item.uid));
      const canSell=!owner||owner.atCoop;
      html+='<div class="p5-inventory-row"><span>'+phase5ShopItemInfo(item)+'<small class="p5-sub">'+(owner?'已装备：小鸡 #'+owner.id:'背包中')+'</small></span>';
      html+=phase5ShopCard('出售 · 🪙'+Math.floor(phase5GearValue(item)*.65),'sell:'+item.uid,!canSell);
      html+='</div>';
    }
    html+='</div>';
  }
  const detail=phase5FindItem(phase5Arsenal.detailId);
  if(detail)html+=phase5GearDetails(detail);
  phase5ShopPanel.innerHTML=html;
}
function phase5ShopClose(){
  if(!phase5Arsenal.shopOpen)return;
  phase5Arsenal.shopOpen=false;
  phase5ShopPanel.style.display='none';
  state='playing';previousTime=performance.now();
}
// Escape closes this modal instead of inadvertently resuming the game behind it.
window.addEventListener('keydown',ev=>{
  if(!phase5Arsenal.shopOpen)return;
  if(ev.key==='Escape'){
    ev.preventDefault();ev.stopImmediatePropagation();phase5ShopClose();phase5ShopButton.focus();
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
  const action=ev.target.closest('[data-action]')?.dataset.action;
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
  phase5ShopRender();
  if(action.startsWith('detail:')&&phase5Arsenal.detailId!==null)
    phase5ShopPanel.querySelector('.p5-detail')?.scrollIntoView({block:'nearest'});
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
  phase5ShopButton.style.display=phase5NearCoop()?'block':'none';
  phase5CoinPill.textContent='🪙 '+phase5.gold;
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
