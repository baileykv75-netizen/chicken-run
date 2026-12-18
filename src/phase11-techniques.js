// Optional sidegrades on the existing cold weapon path. Both reuse enemy
// openings and keep the original equipment, attack loops and break-cauldron.
const PHASE11_RIPOSTE={
  sword:[124,52,'回锋连斩','朝受击狐狸身后补一记穿过相邻敌人的短剑气。'],
  spear:[222,25,'贯阵回刺','沿投枪方向补一记窄而长的贯刺，适合把狐狸引到一条线上。'],
  hammer:[106,0,'余震护步','以受击狐狸为中心震退附近的两只追兵，适合逆势转身清出口。'],
};
function phase11TechniqueCards(){
  const spec=PHASE11_RIPOSTE[player.weapon];
  return [
    {id:'tech-riposte',name:spec[2],icon:'✦',rarity:'战技',tag:'截住追兵',
      description:'击中有 ✧ 破绽的狐狸后，'+spec[3]+' 每 4 秒最多一次；没有第二个目标不消耗。'},
    {id:'tech-escort',name:'替队友断后',icon:'◇',rarity:'战技',tag:'照看小队',
      description:'击中破绽时，优先截停正扑向小鸡的狐狸，否则震退最近的追鸡狐狸。每 6 秒最多一次。'},
  ].map(tech=>({...tech,apply:()=>{
    if(player.phase10ColdPledge&&!player.gunMode&&!player.phase11Technique)
      player.phase11Technique=tech.id;
  }}));
}

const phase11DraftBase=buildUpgradeChoices;
buildUpgradeChoices=function phase11Draft(excluded=new Set()){
  const base=phase11DraftBase(excluded);
  if(player.level<8||(player.level-8)%3!==0||!player.phase10ColdPledge||player.gunMode||
      player.phase11Technique||(player.cauldronReady&&!player.overlimitChosen))return base;
  const context=stage4bDraftContext();
  if(context.hurt||context.rescue)return base;
  const optional=base.find(c=>['armor','health','speed'].includes(c.id))||base[0];
  const techniques=phase11TechniqueCards();
  if(player.weapon==='hammer'&&!excluded.has('tech-cross-hammer')){
    techniques.push({id:'tech-cross-hammer',name:'侧步横锤',icon:'↔',rarity:'战技',tag:'横移换落点',
      description:'蓄力开始时向狐狸侧面跑，锤圈移向跑动的一侧，统一向外推开狐狸。横锤范围和伤害较小；直走、后退或停住仍砸普通宽圈。',
      apply:()=>{
        if(player.weapon==='hammer'&&player.phase10ColdPledge&&!player.gunMode&&!player.phase11Technique)
          player.phase11Technique='tech-cross-hammer';
      }
    });
    return techniques;
  }
  return [...techniques,optional].filter(Boolean);
};

function phase11Opening(fox){return phase5Exposed(fox)||fox.stunnedFor>.15;}

const phase11DamageBase=damageFox;
damageFox=function phase11Damage(fox,amount,direction,knockback,stun=0,source=player){
  const kind=player?.phase11Technique;
  const eligible=(kind==='tech-riposte'||kind==='tech-escort')&&state==='playing'&&(source===player||source?.echoOwner===player)&&!player.gunMode&&
    !fox.dead&&!fox.carrying&&!(player.phase11ReadyAt>elapsed)&&
    phase11Opening(fox)&&!phase5Charging(fox)&&
    distanceSquared(fox,player)<=290**2;
  const before=fox.health,origin=eligible?{x:fox.x,y:fox.y}:null;
  phase11DamageBase(fox,amount,direction,knockback,stun,source);
  if(!origin||!(fox.health<before))return;
  const used=kind==='tech-riposte'?phase11Riposte(fox,origin):
    kind==='tech-escort'?phase11Escort(fox,origin):false;
  if(used)player.phase11Uses=(player.phase11Uses||0)+1;
};

function phase11Riposte(original,origin){
  const [reach,width]=PHASE11_RIPOSTE[player.weapon];
  const radial=player.weapon==='hammer';
  const d=normalized(origin.x-player.x,origin.y-player.y);
  const tip={x:origin.x+d.x*reach,y:origin.y+d.y*reach};
  const others=phase5HostileFoxes(origin.x,origin.y,reach+15).filter(f=>{
    if(f===original||f.carrying||f.phase4gKind==='boss'||!phase4jLineClear(origin.x,origin.y,f.x,f.y,5))return false;
    if(radial)return distanceSquared(origin,f)<reach**2;
    if((f.x-origin.x)*d.x+(f.y-origin.y)*d.y<4)return false;
    return pointSegmentDistance(f.x,f.y,origin.x,origin.y,tip.x,tip.y)<width+(f.radius||14);
  }).sort((a,b)=>distanceSquared(a,origin)-distanceSquared(b,origin)).slice(0,2);
  if(!others.length)return;
  player.phase11ReadyAt=elapsed+4;
  for(const f of others){
    const dir=normalized(f.x-origin.x,f.y-origin.y);
    phase11DamageBase(f,radial?10:player.weapon==='spear'?20:17,dir,radial?47:14,radial?.34:.07,origin);
  }
  phase4lEmit(radial?'slam':player.weapon==='spear'?'spear':'slash',origin.x,origin.y,
    {radius:radial?71:reach*.54,angle:Math.atan2(d.y,d.x)});
  phase5RolePing(origin,PHASE11_RIPOSTE[player.weapon][2],'#f8dec0',null);
  return true;
}

function phase11EscortThreat(fox,ward){
  if(fox.phase4gKind==='stalker'&&['stalkTell','pounce'].includes(fox.phase4gMode))
    return fox.phase8PounceTarget===ward&&!fox.phase8PounceLanded?2:0;
  // Foxes facing the guardian, a practice dummy, or recovering from a
  // missed lunge are not grounds to spend the escort cooldown.
  if(fox.phase8BruteTell||
     ['windup','dash','callTell','recover'].includes(fox.phase4gMode))return 0;
  if(!fox.phase4gKind)return fox.target===ward?1:0;
  if(fox.phase10Patrol||(fox.phase4gKind==='charger'&&fox.phase5Ambush&&phase5.carried))return 0;
  return phase4gChickTarget(fox)===ward?1:0;
}
function phase11Escort(original,origin){
  let target=null,ward=null,best=84**2,urgency=0;
  for(const c of chicks){
    if(c.lost||c.atCoop||c.carriedBy||c.health<=0||distanceSquared(c,player)>210**2)continue;
    for(const f of phase5HostileFoxes(c.x,c.y,84)){
      const gap=distanceSquared(f,c);
      if(f===original||f.carrying||f.phase4gKind==='boss'||f.stunnedFor>.1||gap>=84**2||
         distanceSquared(f,origin)>190**2)continue;
      const threat=phase11EscortThreat(f,c);
      if(!threat||threat<urgency||(threat===urgency&&gap>=best)||
         !phase4jLineClear(origin.x,origin.y,f.x,f.y,5)||
         !phase4jLineClear(c.x,c.y,f.x,f.y,6))continue;
      target=f;ward=c;best=gap;urgency=threat;
    }
  }
  if(!target)return;
  player.phase11ReadyAt=elapsed+6;
  const dir=normalized(target.x-ward.x,target.y-ward.y);
  phase11DamageBase(target,6,dir,52,.37,origin);
  if(!target.dead){
    if(urgency===2){
      // Cancel the committed lunge rather than pause its hit box mid-dash.
      target.phase4gMode='recover';target.phase4gClock=0;target.phase4gTelegraph=null;
      target.phase8PounceTarget=null;
    }
    target.phase5OpeningUntil=Math.max(target.phase5OpeningUntil||0,elapsed+.75);
  }
  phase4lEmit('spear',ward.x,ward.y,{radius:27,angle:Math.atan2(dir.y,dir.x)});
  phase5RolePing(ward,'替队友断后','#e9e6a5',null);
  return true;
}

// A wounded armed escort can duck sideways toward its guardian. This only
// changes walking direction: ordinary collision, speed, HP and capture rules
// still apply. The same move does not save a solo chick far from its guardian.
function phase11EscortDodge(chick,gap,follow) {
  if(chick.health<=0||chick.health>=chick.maxHealth*.4||gap>165||gap<30){
    chick.phase11Duck=null;
    return null;
  }
  const prior=chick.phase11Duck;
  if(prior&&elapsed<prior.until){
    return phase4jClear(chick.x+prior.x*35,chick.y+prior.y*35,chick.radius||10)?prior:null;
  }
  if((chick.phase11DuckAt||0)>elapsed)return null;
  chick.phase11DuckAt=elapsed+.22;
  let threat=null,best=84**2;
  for(const f of foxes){
    if(f.dead||f.health<=0||f.carrying||f.stunnedFor>.15||phase5Exposed(f))continue;
    const gap2=distanceSquared(f,chick);
    if(gap2<best&&(f.target===chick||gap2<54**2)&&phase4jLineClear(chick.x,chick.y,f.x,f.y,5)){
      threat=f;best=gap2;
    }
  }
  if(!threat)return null;
  const away=normalized(chick.x-threat.x,chick.y-threat.y);
  let route=null,score=-Infinity;
  for(const direction of [-1,1]){
    const step=normalized(follow.x*.89-away.y*.73*direction+away.x*.38,
      follow.y*.89+away.x*.73*direction+away.y*.38);
    const x=chick.x+step.x*59,y=chick.y+step.y*59;
    if((x-player.x)**2+(y-player.y)**2>=gap*gap+18**2||
       (x-threat.x)**2+(y-threat.y)**2<=best+15**2||
       !phase4jLineClear(chick.x,chick.y,x,y,chick.radius||10))continue;
    const value=(x-threat.x)**2+(y-threat.y)**2-((x-player.x)**2+(y-player.y)**2);
    if(value>score){score=value;route=step;}
  }
  if(!route)return null;
  chick.phase11DuckAt=elapsed+4;
  chick.phase11Duck={...route,until:elapsed+.28};
  phase5RolePing(chick,'贴向守卫','#e7d7ac',null);
  return chick.phase11Duck;
}

const phase11FieldDraw=drawWorld;
drawWorld=function phase11DrawWorld(){
  phase11FieldDraw();
  if(!player?.phase11Technique||player.phase11Technique==='tech-cross-hammer'||player.gunMode||(player.phase11ReadyAt||0)>elapsed)return;
  // The older elite recovery marker is already visible, so don't stamp it
  // twice. Once a technique is ready, add that same symbol to gear-created openings.
  let drawn=0;
  context.save();
  context.font='bold 16px system-ui,sans-serif';context.textAlign='center';
  context.lineWidth=2;context.strokeStyle='#342e23';context.fillStyle='#f6d297';
  for(const f of foxes){
    if(f.dead||f.carrying||f.phase4gMode==='recover'||f.phase12MissUntil>elapsed||!phase11Opening(f)||phase5Charging(f)||
       distanceSquared(f,player)>290**2||!phase4jVisible(f,20))continue;
    const y=f.y-(f.radius||13)-17;
    context.strokeText('✧',f.x,y);context.fillText('✧',f.x,y);
    if(++drawn>=3)break;
  }
  context.restore();
}
