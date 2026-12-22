// Optional route play for the evolved spear. One real round, different origin.
// Raw muzzle effect cannot trigger a hit; the segment is clipped at first cover.
const PHASE20_ANCHOR_CARD='rifle-anchor';
const PHASE20_ANCHOR_KIT=Object.freeze({rounds:2,reload:PHASE10_GUN_LOAD.rifle.reload});
function phase20AnchorRifle(p=player){return p?.gunMode&&p.gunArchetype==='rifle'&&p.phase20AnchorRifle;}
function phase20AnchorCard(){
  return {id:PHASE20_ANCHOR_CARD,icon:'◇',rarity:'改装',name:'改装：留影步枪',
    description:'弹匣从 3 轮减至 2 轮。换弹时在原地留下弹影；移开 76 步后，新弹匣首轮可从弹影打出，最多打中两只。弹影没角度就照常从你手里射击。',
    apply:()=>{
      if(!player.gunMode||player.gunArchetype!=='rifle'||phase20AnchorRifle())return;
      player.phase20AnchorRifle=true;
      player.phase10Ammo=Math.min(PHASE20_ANCHOR_KIT.rounds,player.phase10Ammo??PHASE20_ANCHOR_KIT.rounds);
    }
  };
}
const phase20AnchorKitBase=phase10GunKit;
phase10GunKit=function phase20GunKit(){return phase20AnchorRifle()?PHASE20_ANCHOR_KIT:phase20AnchorKitBase();};
const phase20AnchorTriggerBase=performGunAttack;
performGunAttack=function phase20GunCycle(){
  if(!phase20AnchorRifle())return phase20AnchorTriggerBase();
  const old=player.phase10ReloadAt;
  const fired=phase20AnchorTriggerBase();
  if(fired&&player.phase10Ammo===0&&old!==player.phase10ReloadAt){
    // The stock rifle may have moved via a tactical dash; this is the actual
    // start of reload. Doors/menus do not move or refill the reserved round.
    player.phase20Anchor={x:player.x,y:player.y,ready:player.phase10ReloadAt,until:player.phase10ReloadAt+2.1};
  }
  return fired;
};
function phase20AnchorAvailable(a){
  if(!a||elapsed<a.ready||elapsed>=a.until)return false;
  // The gun fills the empty magazine lazily on its next actual trigger.
  // A settled zero-round reload is therefore ready on the HUD/field too.
  const rounds=player.phase10Ammo;
  if(rounds!==PHASE20_ANCHOR_KIT.rounds&&rounds!==0)return false;
  const d=distanceSquared(a,player);
  return d>=76**2&&d<=235**2;
}
function phase20FireFromAnchor(a){
  const range=Math.min(340,stage4bRifleRange()*.72);
  let target=null,best=range**2,hidden=false;
  for(const f of foxes){
    if(f.dead||f.health<=0)continue;
    const d=distanceSquared(a,f);
    if(d>range**2||d<9||!phase4jLineClear(a.x,a.y,f.x,f.y,5))continue;
    const offAngle=!phase4jLineClear(player.x,player.y,f.x,f.y,5);
    if(!target||offAngle&&!hidden||offAngle===hidden&&d<best){target=f;best=d;hidden=offAngle;}
  }
  if(!target)return false;
  const d=normalized(target.x-a.x,target.y-a.y),len=phase14TraceLength(a.x,a.y,d.x,d.y,range);
  const ex=a.x+d.x*len,ey=a.y+d.y*len,hits=[];
  for(const f of foxes){
    if(f.dead||f.health<=0)continue;
    const rx=f.x-a.x,ry=f.y-a.y,front=rx*d.x+ry*d.y,r=(f.radius||14)+6;
    if(front<1||front>len||Math.abs(rx*d.y-ry*d.x)>r||!phase4jLineClear(a.x,a.y,f.x,f.y,5))continue;
    stage4eInsertNearestRifleHit(hits,f,rx*rx+ry*ry,2);
  }
  if(!hits.length)return false;
  const damage=Math.max(25,(player.damageOut+player.damageBack)*.72),before=stage4cBatchDamage;
  let touched=0,offAngleHits=0;
  const origin={x:a.x,y:a.y,echoOwner:player};
  stage4cBatchDamage=true;
  try{
    for(let i=0;i<hits.length;i++){
      const f=hits[i].fox,h=f.health;
      const screened=!phase4jLineClear(player.x,player.y,f.x,f.y,5);
      damageFox(f,damage*(i?.83:1),d,8,0,origin);
      if(f.health<h){touched++;if(screened)offAngleHits++;}
    }
  }finally{stage4cBatchDamage=before;}
  stage4bGunShots.push({x1:a.x,y1:a.y,x2:ex,y2:ey,life:.16,kind:'anchor'});
  phase4lEmit('shot',a.x,a.y,{radius:32,angle:Math.atan2(d.y,d.x),duration:.17,intensity:.8});
  if(touched)phase5RolePing(a,offAngleHits?'弹影 · 绕障命中':'弹影 · 命中','#cfe4df',null,true);
  player.phase20LastAnchorShotAt=elapsed;
  player.phase20AnchorUses=(player.phase20AnchorUses||0)+1;
  player.phase20AnchorContacts=(player.phase20AnchorContacts||0)+touched;
  player.phase20AnchorFlanks=(player.phase20AnchorFlanks||0)+offAngleHits;
  player.spearThrows++;
  if(player.dashEvery>0&&player.spearThrows%player.dashEvery===0)performSpearDash(getSpearDashDirection());
  playStage72ShotCue('anchor');
  return true;
}
const phase20AnchorFireBase=performRifleAttack;
performRifleAttack=function firePhase20Anchor(){
  if(!phase20AnchorRifle())return phase20AnchorFireBase();
  const a=player.phase20Anchor;
  if(phase20AnchorAvailable(a)&&phase20FireFromAnchor(a)){
    player.phase20Anchor=null;return true;
  }
  const ordinary=phase20AnchorFireBase();
  if(ordinary||a&&elapsed>=a.until)player.phase20Anchor=null;
  return ordinary;
};
const phase20AnchorWorldBase=drawWorld;
drawWorld=function drawPhase20Anchor(){
  phase20AnchorWorldBase();
  if(!phase20AnchorRifle())return;
  const a=player.phase20Anchor,c=context;
  if(!a||elapsed>=a.until||!stage4cVisiblePoint(a.x,a.y,25))return;
  const ready=phase20AnchorAvailable(a);
  c.save();c.translate(a.x,a.y);
  c.globalAlpha=Math.min(1,(a.until-elapsed)*3.3);
  c.strokeStyle='#484e44';c.lineWidth=5;c.lineJoin='round';
  c.beginPath();c.moveTo(-12,0);c.lineTo(0,-9);c.lineTo(12,0);c.lineTo(0,9);c.closePath();c.stroke();
  c.strokeStyle=ready?'#c8e3d9':'#d9bb86';c.lineWidth=2.5;c.stroke();
  c.restore();
};
function phase20AnchorIndicator(){
  return phase20AnchorRifle()&&phase20AnchorAvailable(player.phase20Anchor);
}
function phase20AnchorHudLabel(){
  if(!phase20AnchorRifle())return null;
  const mark=phase20AnchorIndicator();
  return '留影铳 · '+phase10GunDisplay(PHASE20_ANCHOR_KIT)+(mark?' ◇':'');
}
