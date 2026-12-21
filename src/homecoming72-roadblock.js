// First midgame shortcut: commit the existing two lead foxes to one
// crossing. A checked side lane keeps this an optional fight, not a gate.
const PHASE72_ROAD = Object.freeze({hold:2.7, tell:.95, minGap:225, maxGap:555});
function phase72RoadEligible(){
  const safe=phase5SafeCount();
  return safe>=3&&safe<=5&&!phase5.roadblockUsed;
}
function phase72RoadPlan(playerAt,home,open,clear,speed=205){
  const dx=home.x-playerAt.x,dy=home.y-playerAt.y,dist=Math.hypot(dx,dy);
  if(dist<520)return null;
  const x=dx/dist,y=dy/dist;
  const at=(forward,side)=>({x:playerAt.x+x*forward-y*side,y:playerAt.y+y*forward+x*side});
  // Hold actual pads astride the shortcut, not an invisible barrier. All
  // vertices of the optional lane must connect at egg-carrier clearance.
  // Reserve the same 225-unit spawn clearance after the full warning
  // even on a straight return. A post too close is routinely cancelled
  // by the very behavior this encounter is supposed to ask players to vary.
  const room=Math.ceil(PHASE72_ROAD.minGap+PHASE72_ROAD.tell*speed+24);
  for(const step of [room,room+36,room+72]){
    if(step+119+95>=dist)continue;
    const lead=at(step,-25),wing=at(step,45);
    if(!open(lead.x,lead.y,29)||!open(wing.x,wing.y,29)||!clear(playerAt,lead,22))continue;
    for(const side of [1,-1]){
      const entry=at(step-184,side*126),bend=at(step-20,side*172),exit=at(step+119,side*151);
      if([entry,bend,exit].every(p=>open(p.x,p.y,25))&&clear(playerAt,entry,24)&&
         clear(entry,bend,24)&&clear(bend,exit,24)&&clear(exit,home,24))
        return {lead,wing,entry,bend,exit};
    }
  }
  return null;
}
function phase72RoadAnnounce(incoming,event){
  if(!phase5.carried||incoming.route!=='short'||incoming.next!==0||!event.first||
      !phase72RoadEligible()||player.health<player.maxHealth*.42)return null;
  return phase72RoadPlan(player,phase5Coop(),phase4jReachable,
    (a,b,r)=>phase4jLineClear(a.x,a.y,b.x,b.y,r),player.speed);
}
function phase72RoadWing(incoming,event){
  if(!incoming.road||incoming.next!==1||event.first||event.pack!==0||
      elapsed>=incoming.road.until)return null;
  const p=incoming.road.wing,d=distanceSquared(player,p);
  return d>=PHASE72_ROAD.minGap**2&&d<PHASE72_ROAD.maxGap**2?p:null;
}
function phase72RoadHold(fox,point,road){
  if(fox.phase4gKind||fox.carrying)return;
  fox.phase6Post={x:point.x,y:point.y,until:road.until};
}
const phase72RoadWorld=drawWorld;
drawWorld=function paintPhase72Road(){
  phase72RoadWorld();
  const team=phase5.encounter;
  if(!team||(!phase5.carried&&!phase5.dropped))return;
  const road=team.warning?.road??team.road;
  if(!road||(road.until!==undefined&&elapsed>=road.until))return;
  const c=context;
  c.save();c.lineCap='round';c.lineJoin='round';
  if(phase4jVisible(road.lead,80)){
    c.strokeStyle='#815147';c.lineWidth=3;c.setLineDash([6,7]);
    c.beginPath();c.moveTo(road.lead.x,road.lead.y);c.lineTo(road.wing.x,road.wing.y);c.stroke();c.setLineDash([]);
  }
  for(const [a,b] of [[road.entry,road.bend],[road.bend,road.exit]]){
    if(!phase4jVisible(a,18))continue;
    c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    c.beginPath();c.moveTo(-7,-5);c.lineTo(1,0);c.lineTo(-7,5);
    c.strokeStyle='#514b34';c.lineWidth=4;c.stroke();
    c.strokeStyle='#ffe6aa';c.lineWidth=2;c.stroke();c.restore();
  }
  c.restore();
};
