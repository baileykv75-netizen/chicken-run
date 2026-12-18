// The wind-flags don't stun, damage, pull or reveal a remote target. A normal
// fox actually crossing the fixed flag line commits to a clear flank instead
// of chasing straight; turn it into a counterattack at Lv.3 or take the gap.
const PHASE20_FLAG='ford-signal';
let phase20Flag=null,phase20FlagSerial=0,phase20FlagLastPlace=0;
const phase20FlagStats={placed:0,redirected:0,opened:0};
const phase20FlagResetBase=resetGame;
resetGame=function resetPhase20Flag(){
  phase20Flag=null;phase20FlagSerial=0;phase20FlagLastPlace=0;
  phase20FlagStats.placed=phase20FlagStats.redirected=phase20FlagStats.opened=0;
  phase20FlagResetBase();
};
function phase20FlagRunner(f){
  return !f.dead&&f.health>0&&!f.carrying&&!f.phase4gKind&&!phase12RiskLeader(f)&&!f.phase8BruteTell&&
    (!f.target||!f.target.phase5Dummy&&!f.target.atCoop&&!f.target.lost&&!f.target.carriedBy);
}
function phase20PlantFlags(chick,item){
  if(phase20Flag||!phase5.carried||phase5NearCoop()||elapsed<phase20FlagLastPlace+1.5||
     elapsed<(item.phase20FlagTryAt||0))return false;
  item.phase20FlagTryAt=elapsed+.22;
  const dx=player.x-chick.x,dy=player.y-chick.y,d=Math.hypot(dx,dy);
  if(d<36||d>145||((player.phase8Vx||0)*dx+(player.phase8Vy||0)*dy)<63*d)return false;
  const ux=dx/d,uy=dy/d,vx=-uy,vy=ux,half=42+item.level*10;
  const x=chick.x-ux*36,y=chick.y-uy*36,ax=x+vx*half,ay=y+vy*half,bx=x-vx*half,by=y-vy*half;
  if(!phase4jClear(ax,ay,6)||!phase4jLineClear(ax,ay,bx,by,6))return false;
  let incoming=false;
  for(const f of foxes){
    if(!phase20FlagRunner(f))continue;
    const fx=f.x-x,fy=f.y-y,depth=fx*ux+fy*uy;
    if(depth<-14&&depth>-155&&Math.abs(fx*vx+fy*vy)<half+29&&phase4jLineClear(x,y,f.x,f.y,5)){
      incoming=true;break;
    }
  }
  if(!incoming)return false;
  phase20Flag={id:++phase20FlagSerial,owner:chick,x,y,ax,ay,bx,by,ux,uy,vx,vy,half,
    level:item.level,at:elapsed,until:elapsed+2.4,remaining:item.level===1?1:2};
  phase20FlagLastPlace=elapsed;phase20FlagStats.placed++;
  playTone(403,.12,.03,'triangle');
  return true;
}
function phase20FlagTurn(f,a){
  let side=Math.sign((f.x-a.x)*a.vx+(f.y-a.y)*a.vy)||1;
  for(let pass=0;pass<2;pass++,side=-side){
    const tx=f.x+a.vx*side*96,ty=f.y+a.vy*side*96,r=f.radius||14;
    if(!phase4jLineClear(f.x,f.y,tx,ty,r))continue;
    let safe=pointSegmentDistance(player.x,player.y,f.x,f.y,tx,ty)>r+(player.radius||18)+8;
    if(!safe)continue;
    for(const chick of chicks){
      if(chick.lost||chick.atCoop||chick.carriedBy||chick.health<=0)continue;
      if(pointSegmentDistance(chick.x,chick.y,f.x,f.y,tx,ty)<=r+(chick.radius||10)+5){safe=false;break;}
    }
    if(safe)return {x:tx,y:ty,until:elapsed+.7};
  }
  return null;
}
function phase20TickFlags(){
  const a=phase20Flag;
  if(!a)return;
  if(elapsed>=a.until||a.owner.lost||a.owner.atCoop||a.owner.carriedBy||
     a.owner.health<=0||phase5NearCoop()){phase20Flag=null;return;}
  for(const f of foxes){
    if(!phase20FlagRunner(f)||f.phase20FlagSpent===a.id)continue;
    const fx=f.x-a.x,fy=f.y-a.y,depth=fx*a.ux+fy*a.uy;
    const side=fx*a.vx+fy*a.vy;
    if(Math.abs(side)>a.half+28||depth<-171||depth>26)continue;
    const prior=f.phase20FlagSeen===a.id?f.phase20FlagDepth:depth,
      beforeSide=f.phase20FlagSeen===a.id?f.phase20FlagSide:side;
    f.phase20FlagSeen=a.id;f.phase20FlagDepth=depth;f.phase20FlagSide=side;
    if(elapsed<a.at+.22||prior>=0||depth<0)continue;
    const crossing=beforeSide+(side-beforeSide)*(-prior/(depth-prior));
    if(Math.abs(crossing)>a.half)continue;
    f.phase20FlagSpent=a.id;
    const turn=phase20FlagTurn(f,a);
    if(!turn)continue;
    f.phase20WrongFlag=turn;
    if(a.level===3){
      f.phase5OpeningUntil=Math.max(f.phase5OpeningUntil||0,elapsed+.85);
      phase20FlagStats.opened++;
    }
    phase20FlagStats.redirected++;phase13Credit(a.owner,'controls');
    phase5RolePing(f,'走错路','#eed0a0',PHASE20_FLAG,true);
    playTone(440,.14,.038,'triangle');
    if(--a.remaining<=0){phase20Flag=null;break;}
  }
}
const phase20FlagsGearBase=phase10ResolveGear;
phase10ResolveGear=function resolvePhase20Flags(chick,item){
  return item.id===PHASE20_FLAG?phase20PlantFlags(chick,item):phase20FlagsGearBase(chick,item);
};
const phase20FlagsMoveBase=phase4jSteer;
phase4jSteer=function steerPhase20Flags(fox,x,y){
  const detour=fox.phase20WrongFlag;
  if(detour&&elapsed<detour.until&&phase20FlagRunner(fox)){
    return phase20FlagsMoveBase(fox,detour.x,detour.y);
  }
  if(detour)fox.phase20WrongFlag=null;
  return phase20FlagsMoveBase(fox,x,y);
};
const phase20FlagsGearTickBase=phase5UpdateGearCombat;
phase5UpdateGearCombat=function updatePhase20Flags(dt){phase20TickFlags();phase20FlagsGearTickBase(dt);};
const phase20FlagsWorldBase=drawWorld;
drawWorld=function drawPhase20Flags(){
  phase20FlagsWorldBase();
  const a=phase20Flag,c=context;
  if(!a||!stage4cVisibleSegment(a.ax,a.ay,a.bx,a.by,45))return;
  c.save();c.globalAlpha=Math.min(1,(a.until-elapsed)*4);
  c.strokeStyle='#593f34';c.lineWidth=4;c.lineCap='round';
  c.beginPath();c.moveTo(a.ax,a.ay);c.lineTo(a.bx,a.by);c.stroke();
  c.strokeStyle='#eed1a0';c.lineWidth=2;c.setLineDash([6,4]);c.stroke();c.setLineDash([]);
  const wind=1+Math.sin((elapsed-a.at)*13)*2;
  for(const side of [-1,1]){
    const x=side<0?a.ax:a.bx,y=side<0?a.ay:a.by;
    c.strokeStyle='#534234';c.lineWidth=3;c.beginPath();c.moveTo(x,y+3);c.lineTo(x,y-20);c.stroke();
    c.fillStyle='#b97958';c.beginPath();c.moveTo(x,y-19);c.lineTo(x+13,y-16+wind);c.lineTo(x,y-11);c.closePath();c.fill();
  }
  c.restore();
};
