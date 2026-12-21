// The last egg is an evacuation, not a boss-kill gate. The earlier boss
// attack state machine still handles charge, recovery and defeat.
let homecoming72Finale=null,homecoming72SiegeBanked=false;
function homecoming72FinaleActive(){
  const egg=phase5.carried||phase5.dropped;
  return !!(egg && homecoming72Finale && homecoming72Finale.eggId===egg.id);
}
function homecoming72RecallHint(safe){
  if(safe<7||safe>=PHASE5_GOAL||phase5.carried||phase5.dropped||!phase5NearCoop())return '';
  return chicks.some(c=>!c.lost&&!c.atCoop&&!c.carriedBy&&c.equipment?.length&&phase13CoopCanGather(c))
    ?' · 装备鸡已到，在鸡棚选留守才计入归巢':'';
}
function homecoming72Chapter(safe){
  if(safe>=PHASE5_GOAL-1)return '最后归巢';
  if(safe>=6)return '并肩突围';
  if(safe>=3)return '狐群围堵';
  return '初入牧场';
}
const HOME72_SIEGE=Object.freeze({approach:830,inner:155,outer:900,tell:1.12,clearance:160,margin:24});
const homecoming72LaneClear=(from,to,r)=>phase4jLineClear(from.x,from.y,to.x,to.y,r);
function homecoming72FinalePlan(home,from,open,clear,speed=250){
  const aim=Math.atan2(from.y-home.y,from.x-home.x);
  const start=Math.hypot(from.x-home.x,from.y-home.y);
  const stop=start-(HOME72_SIEGE.tell+.05)*speed;
  if(stop<HOME72_SIEGE.inner+HOME72_SIEGE.margin)return null;
  const point=(a,d)=>({x:home.x+Math.cos(a)*d,y:home.y+Math.sin(a)*d});
  // Use a naturally traversable route around the post, not a new hard wall.
  for(const turn of [1,-1]){
    for(const angle of [.9,1.2,1.5]){
      const flank=point(aim+angle*turn,180), entry=point(aim+angle*turn,325);
      if(!open(flank.x,flank.y,30)||!open(entry.x,entry.y,30)||!clear(from,entry,22)||!clear(entry,flank,23)||!clear(flank,home,22))continue;
      for(const postAngle of [-.17,-.34,-.69,-.94]){
        const post=point(aim+postAngle*turn,300);
        const postGap=(post.x-flank.x)**2+(post.y-flank.y)**2;
        // Check the entire straight approach during the tell, including one
        // late frame. A side pad can work even after a closer approach.
        const radial=300*Math.cos(postAngle);
        const side=300*Math.sin(postAngle);
        const along=radial-Math.max(stop,Math.min(start,radial));
        if(along*along+side*side<(HOME72_SIEGE.clearance+HOME72_SIEGE.margin)**2||
           postGap<240**2||!open(post.x,post.y,39))continue;
        return {post,flank,entry};
      }
    }
  }
  return null;
}

// Count escort birds that are actually fit and close enough to come home
// on this trip. Sending the squad out must not erase the climax, but a
// captive, downed or missing bird is not a promised place in the coop.
function homecoming72FinaleRoster(safe){
  let count=safe;
  if(count>=PHASE5_GOAL-1)return count;
  for(const chick of chicks){
    if(chick.atCoop||chick.lost||chick.carriedBy||chick.scouting||!(chick.health>0)||
        !phase5WithinRecallRange(chick))continue;
    if(++count>=PHASE5_GOAL-1)break;
  }
  return count;
}

function homecoming72StepFinale(){
  const egg=phase5.carried||phase5.dropped;
  if(homecoming72Finale&&(!egg||homecoming72Finale.eggId!==egg.id))homecoming72Finale=null;
  if(!phase5.carried || phase5NearCoop() || homecoming72SiegeBanked)return;
  if(!homecoming72Finale){
    const safe=phase5SafeCount();
    if(safe>=PHASE5_GOAL||homecoming72FinaleRoster(safe)<PHASE5_GOAL-1)return;
    homecoming72Finale={eggId:egg.id,post:null,flank:null,readyAt:0,spawned:false,retryAt:0};
    phase6Tactic(safe===PHASE5_GOAL-1?'最后一颗蛋 · 带它平安回鸡棚':
      '这一趟能凑齐十只 · 护住小队，带蛋回家',3.1,true);
    playTone(174,.34,.05,'triangle');
  }
  const act=homecoming72Finale;
  if(act.spawned){
    if(act.boss?.dead){act.flank=null;}
    return;
  }
  const home=phase5Coop();
  const reach=distanceSquared(player,home);
  const prior=phase4gAlive(phase4g.boss)?phase4g.boss:null;
  const full=!prior&&foxes.length>=currentFoxLimit();
  if(!act.post){
    if(reach>HOME72_SIEGE.approach**2 || reach<HOME72_SIEGE.inner**2 || elapsed<act.retryAt || full)return;
    act.retryAt=elapsed+.24;
    const plan=homecoming72FinalePlan(home,player,phase4jReachable,homecoming72LaneClear,player.speed);
    if(!plan)return;
    Object.assign(act,plan,{readyAt:elapsed+HOME72_SIEGE.tell});
    phase6Tactic('赤尾狐王要封门 · 琥珀色脚印可绕回鸡棚',3.0,true);
    playTone(129,.20,.058,'triangle');
    return;
  }
  if(reach>HOME72_SIEGE.outer**2 || reach<HOME72_SIEGE.inner**2 ||
     (elapsed>=act.readyAt && (full || distanceSquared(act.post,player)<HOME72_SIEGE.clearance**2))){
    Object.assign(act,{post:null,flank:null,entry:null,retryAt:elapsed+.45});
    phase6Tactic('最后一颗蛋 · 看准空档，带蛋回家',2.0,true);
    return;
  }
  if(elapsed<act.readyAt)return;
  const king=prior||phase4hBossSpawnBase(act.post);
  if(!king){
    Object.assign(act,{post:null,flank:null,entry:null,retryAt:elapsed+.45});
    phase6Tactic('最后一颗蛋 · 看准空档，带蛋回家',2.0,true);
    return;
  }
  act.boss=king;
  act.spawned=true;
  if(!prior)king.phase4gCooldown=1.35;
  phase6Tactic('最后突围 · 从琥珀色脚印绕回，不必击败狐王',3.6,true);
}
// A successful bank closes only this siege, not its live enemies. A copy
// of the same egg made by the drop/re-pick path keeps its mission id.
const homecoming72OldDeliver=phase5Deliver;
phase5Deliver=function homecoming72Deliver(){
  const banked=phase5.deliveries;
  homecoming72OldDeliver();
  if(phase5.deliveries!==banked){
    if(homecoming72Finale?.spawned)homecoming72SiegeBanked=true;
    homecoming72Finale=null;
  }
};
const homecoming72OldDirector=updateDirector;
updateDirector=function homecoming72Director(dt){
  if(state==='playing')homecoming72StepFinale();
  homecoming72OldDirector(dt);
};
const homecoming72OldReset=resetGame;
resetGame=function homecoming72Reset(){
  homecoming72Finale=null;homecoming72SiegeBanked=false;
  homecoming72OldReset();
};
// Point toward the beginning of the checked footprint path while it is
// offscreen. This is a bearing, not a replacement waypoint or a safe zone.
function homecoming72EntryBearing(act){
  if(!phase5.carried||!act?.entry||!act.flank)return null;
  const {entry,flank}=act;
  for(let i=0;i<5;i++){
    const t=i/4;
    if(phase4jVisible({x:entry.x+(flank.x-entry.x)*t,y:entry.y+(flank.y-entry.y)*t},-12/camera.zoom))return null;
  }
  const dx=entry.x-player.x,dy=entry.y-player.y,d=Math.hypot(dx,dy);
  if(d<98/camera.zoom)return null;
  for(const screen of [82,58]){
    const lead=screen/(d*camera.zoom);
    const mark={x:player.x+dx*lead,y:player.y+dy*lead,angle:Math.atan2(dy,dx)};
    if(phase4jVisible(mark,-26/camera.zoom))return mark;
  }
  return null;
}
function homecoming72Footprint(c,x,y,angle,scale=1){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  c.lineWidth=4;c.strokeStyle='#614f3b';
  c.beginPath();c.moveTo(-7,-6);c.lineTo(3,0);c.lineTo(-7,6);c.stroke();
  c.lineWidth=2;c.strokeStyle='#fae2a9';c.stroke();
  c.restore();
}
const homecoming72OldWorld=drawWorld;
drawWorld=function homecoming72World(){
  homecoming72OldWorld();
  if(!homecoming72FinaleActive())return;
  const {flank,entry,post,spawned}=homecoming72Finale;
  if(!flank)return;
  const c=context;
  c.save();
  if(!spawned&&phase4jVisible(post,84)){
    c.strokeStyle='#a65b51';c.lineWidth=3;c.setLineDash([8,8]);
    c.beginPath();c.arc(post.x,post.y,67,0,Math.PI*2);c.stroke();c.setLineDash([]);
  }
  const lead=homecoming72EntryBearing(homecoming72Finale);
  if(lead){
    const scale=1.3/camera.zoom,sep=9/camera.zoom;
    const x=Math.cos(lead.angle)*sep,y=Math.sin(lead.angle)*sep;
    homecoming72Footprint(c,lead.x-x,lead.y-y,lead.angle,scale);
    homecoming72Footprint(c,lead.x+x,lead.y+y,lead.angle,scale);
  }
  const count=5,dx=(flank.x-entry.x)/(count-1),dy=(flank.y-entry.y)/(count-1);
  for(let n=0;n<count;n++){
    const x=entry.x+dx*n,y=entry.y+dy*n;
    if(!phase4jVisible({x,y},21))continue;
    homecoming72Footprint(c,x,y,Math.atan2(dy,dx));
  }
  c.restore();
};
