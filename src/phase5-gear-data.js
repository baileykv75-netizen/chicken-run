// Phase 5C/D equipment catalog. Each definition maps to an actual combat or
// economic effect in phase5-arsenal.js; no placeholder equipment listings.
const PHASE5_GEAR = Object.freeze([
  {
    "id": "rotary",
    "name": "连发机铳",
    "category": "火力",
    "icon": "⚙️",
    "cost": 25,
    "cooldown": 0.85,
    "description": "追击扑空或被控的狐狸，首发伤害 +50%；升级增加弹道"
  },
  {
    "id": "storm-spear",
    "name": "雷霆长枪",
    "category": "火力",
    "icon": "⚡",
    "cost": 32,
    "cooldown": 1.65,
    "description": "直线贯穿；二级穿透提高，三级连锁雷击"
  },
  {
    "id": "sniper",
    "name": "猎狐狙击弩",
    "category": "火力",
    "icon": "🎯",
    "cost": 30,
    "cooldown": 2.3,
    "description": "优先狙击精英；二级提高暴击，三级穿甲重击"
  },
  {
    "id": "grenade",
    "name": "爆裂榴弹",
    "category": "火力",
    "icon": "💣",
    "cost": 33,
    "cooldown": 2.65,
    "description": "优先炸开扎堆的狐狸；叼鸡狐可见时先帮营救"
  },
  {
    "id": "hammer",
    "name": "破阵重锤",
    "category": "守护",
    "icon": "🔨",
    "cost": 25,
    "cooldown": 1.6,
    "description": "近战击退；二级扩大冲击，三级附带眩晕"
  },
  {
    "id": "armor",
    "name": "铁壁装甲",
    "category": "守护",
    "icon": "🛡️",
    "cost": 26,
    "cooldown": 0,
    "description": "击退贴近同伴的狐狸，短暂露出破绽；冷却 6 秒，并提供生命与减伤"
  },
  {
    "id": "orbit",
    "name": "旋刃护环",
    "category": "守护",
    "icon": "🌀",
    "cost": 24,
    "cooldown": 1.2,
    "description": "周期近身伤害；二级双倍旋刃，三级范围扩张"
  },
  {
    "id": "thorns",
    "name": "反击刺甲",
    "category": "守护",
    "icon": "🌵",
    "cost": 25,
    "cooldown": 0,
    "description": "受到攻击时反伤；二级眩晕，三级触发反击震波"
  },
  {
    "id": "frost",
    "name": "冰霜法器",
    "category": "控制",
    "icon": "❄️",
    "cost": 26,
    "cooldown": 2.2,
    "description": "冻结一片狐狸并暴露破绽；优先冻结蓄势或呼援，拦不住已扑出的狐狸"
  },
  {
    "id": "pulse",
    "name": "雷电脉冲",
    "category": "控制",
    "icon": "🔋",
    "cost": 28,
    "cooldown": 2.8,
    "description": "近距离优先打断蓄势、突进、扑击或呼援，并暴露破绽"
  },
  {
    "id": "gravity",
    "name": "引力核心",
    "category": "控制",
    "icon": "🪐",
    "cost": 34,
    "cooldown": 4,
    "description": "吸引附近狐狸；二级扩大范围，三级聚集爆发"
  },
  {
    "id": "trap",
    "name": "荆棘陷阱",
    "category": "控制",
    "icon": "🌿",
    "cost": 24,
    "cooldown": 3.2,
    "description": "接敌时在撤退路线上布置绊脚陷阱；三级缠绕"
  },
  {
    "id": "leech",
    "name": "生命汲取器",
    "category": "生存",
    "icon": "🩸",
    "cost": 27,
    "cooldown": 0,
    "description": "装备伤害转为自身治疗；二三级提高恢复效率"
  },
  {
    "id": "heal",
    "name": "治愈核心",
    "category": "生存",
    "icon": "💚",
    "cost": 30,
    "cooldown": 5,
    "description": "仅交战时治疗自身，升级可治疗附近队友"
  },
  {
    "id": "shield",
    "name": "应急护盾",
    "category": "生存",
    "icon": "🔰",
    "cost": 28,
    "cooldown": 0,
    "description": "低血量获得短时护盾；三级护盾触发击退"
  },
  {
    "id": "drone",
    "name": "急救无人机",
    "category": "生存",
    "icon": "🚑",
    "cost": 32,
    "cooldown": 5.5,
    "description": "只在战斗中治疗生命比例最低的友军或守卫"
  },
  {
    "id": "banner",
    "name": "战术指挥旗",
    "category": "战术",
    "icon": "🚩",
    "cost": 29,
    "cooldown": 0,
    "description": "附近小鸡提高输出；二三级扩大增益"
  },
  {
    "id": "lure",
    "name": "诱敌投影仪",
    "category": "战术",
    "icon": "🎭",
    "cost": 25,
    "cooldown": 6,
    "description": "生成诱饵吸引普通狐狸；三级消失后爆炸"
  },
  {
    "id": "radar",
    "name": "追踪雷达",
    "category": "战术",
    "icon": "📡",
    "cost": 23,
    "cooldown": 0,
    "description": "圈出附近精英；探路时可预警画面外的精英，不占小地图"
  },
  {
    "id": "salvager",
    "name": "战利品磁环",
    "category": "战术",
    "icon": "🧲",
    "cost": 24,
    "cooldown": 0,
    "description": "出战时每击败一只狐狸多赚 1 金；鸡棚可查本局收益"
  },
  {
    "id": "echo",
    "name": "分身投影器",
    "category": "奇术",
    "icon": "👥",
    "cost": 35,
    "cooldown": 3,
    "description": "额外投射一击；同一只小鸡最强的火力装备强化伤害"
  },
  {
    "id": "timeslow",
    "name": "时间缓冲器",
    "category": "奇术",
    "icon": "⌛",
    "cost": 31,
    "cooldown": 4.5,
    "description": "让可见的近处狐狸短暂停顿；升级扩大范围"
  },
  {
    "id": "phoenix",
    "name": "凤凰印记",
    "category": "奇术",
    "icon": "🔥",
    "cost": 42,
    "cooldown": 0,
    "description": "每次出征阻止一次致命伤害；触发 28 秒后再次出征才可重装。升级提高恢复"
  },
  {
    "id": "overdrive",
    "name": "过载能源炉",
    "category": "奇术",
    "icon": "☀️",
    "cost": 36,
    "cooldown": 5.5,
    "description": "加速附近小鸡的装备冷却；升级扩大范围并延长持续时间"
  },
  {
    id:'hookbow',name:'牵索弩',category:'控制',icon:'↶',cost:34,cooldown:3.1,
    description:'只钩扑空或被控的狐狸，把它拉进冷兵器的反击距离；不会拖到队友脚下。'
  },
  {
    id:'return-scythe',name:'回镰',category:'火力',icon:'☾',cost:35,cooldown:2.2,
    description:'小鸡投出弧镰，去时扫前方，片刻后折返当前站位，能借走位改变回程刀路。'
  },
  {
    id:'bramble-line',name:'拦逃藤索',category:'控制',icon:'⤳',cost:29,cooldown:8,shopOnly:true,
    description:'只绊住正在叼鸡逃跑的狐狸。每次抓捕只能绊一次，不造成伤害，也不会自动救回小鸡。'
  },
  {
    id:'ford-signal',name:'岔路风旗',category:'控制',icon:'⚑',cost:38,cooldown:7.2,shopOnly:true,routeOnly:true,
    description:'有追兵时，小鸡在撤退路上放一对风旗。穿过旗线的普通狐狸会追错方向；不伤血，也骗不过精英。'
  }
]);
// Rescue gear needs multiple deployed chicks; intentional purchase leaves
// the early random reward pool unchanged.
const PHASE5_LOOT_GEAR=Object.freeze(PHASE5_GEAR.filter(gear=>!gear.shopOnly));
const PHASE5_GEAR_BY_ID = Object.fromEntries(PHASE5_GEAR.map(g=>[g.id,g]));

// Read the actual loadout. Advice should teach a combat decision, not advertise
// more gear or imply that a passive is doing something it cannot do.
function phase8LoadoutAdvice(chick){
  if(!chick)return '';
  const ids=new Set(phase5ChickItems(chick).map(item=>item.id));
  const has=id=>ids.has(id);
  if(has('ford-signal'))return '让守卫先转身跑，小鸡跟上后会在追兵前摆下风旗。沿路撤，别跟着被引开的狐狸转弯。';
  if(has('bramble-line'))return has('armor')?
    '装甲保住护卫，藤索绊慢叼鸡狐。护卫要跟得上；狐狸一慢，就追上去救。':
    '另一只小鸡被叼走时，藤索才有用。可给护卫配铁壁装甲，让它跟紧；绊慢后要自己追上去救。';
  if(has('hookbow')&&(has('frost')||has('pulse')))return '打断 → 拉回：用冰霜或脉冲留出破绽，牵索弩把狐狸拉回冷兵器反击距离。';
  if(has('return-scythe'))return '回镰去回都能打。投出后横移，小鸡跟位；淡色虚线显示畅通的回程刀路。';
  if(has('hookbow'))return '牵索弩只拉已经扑空、被击晕的目标，不会把正在冲锋的狐狸拖进人堆。';
  const control=has('frost')||has('pulse');
  if(has('rotary')&&control)return has('pulse')?
    '打断 → 追击：带进脉冲范围，再让机铳打露出破绽的狐狸。':
    '先控后打：冰霜能打掉蓄势，别等狐狸扑出；机铳首发会吃到破绽加成。';
  if(has('rotary')&&has('armor'))return '护卫 → 反打：装甲击退贴近的狐狸，机铳随即追打露出的破绽。';
  if(has('armor')&&(has('drone')||has('heal')))return '稳护撤退：装甲帮队友争取距离，治疗要在战斗中触发；鸡棚不会自动回血。';
  if(has('rotary'))return '接一件控制或铁壁装甲，机铳会优先追打被控或扑空的敌人。';
  if(control)return '控制不是纯加伤：冰霜拦蓄势，脉冲也能打断近身突进；机铳能接上追击。';
  if(has('armor'))return '铁壁装甲会掩护贴近的小队成员；尽量让护卫鸡跟在身边。';
  if(!ids.size)return '先给小鸡装一件并派出战；守护适合撤回，控制适合反制精英。';
  return '';
}
