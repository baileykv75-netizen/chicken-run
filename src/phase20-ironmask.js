// A late territorial lane hazard, not a health sponge. It never enters the
// foxes target/capture/loot pool. Its route is locked before the tell is drawn.
const PHASE20_MASK=Object.freeze({after:5,tell:1.10,dash:.46,exit:.36,radius:25,standoff:164,reach:286});
const phase20Mask={attack:null,trip:-1,next:0,tells:0,hits:0,dodges:0,covers:0,crossTells:0,crossHits:0};
function phase20MaskReset() {
  phase20Mask.attack=null;phase20Mask.trip=-1;phase20Mask.next=0;
  phase20Mask.tells=phase20Mask.hits=phase20Mask.dodges=phase20Mask.covers=0;
  phase20Mask.crossTells=phase20Mask.crossHits=0;
}
const phase20ResetMaskBase=resetGame;
resetGame=function resetPhase20Mask(){
  phase20MaskReset();phase20ResetMaskBase();
};
// A hot, repeated shortcut can be cut from the side. Project the current
// return movement once, at the tell. No steered or invisible follow-up.
function phase20CrossMaskPlan(px,py,ux,uy,d,yard,home,grid){
  if(phase5.carried.route!=='short'||phase20TrailLevel('short')<2)return null;
  const speed=Math.hypot(player.phase8Vx||0,player.phase8Vy||0);
  const inward=-(player.phase8Vx||0)*ux-(player.phase8Vy||0)*uy;
  if(inward<74||inward<speed*.74||d<yard+105)return null;
  const advance=Math.min(d-yard-12,inward*1.33),radius=PHASE20_MASK.radius;
  const cx=px-ux*advance,cy=py-uy*advance;
  if(!phase4jProbe(grid,cx,cy,radius)||!phase4jLineClear(px,py,cx,cy,player.radius||18))return null;
  // Both passages share the same left/right remedy as the original tell.
  // Start side depends on the map/trip, never on the player's later movement.
  let side=(phase5.runs%2?1:-1);
  for(let i=0;i<2;i++,side=-side){
    const vx=-uy*side,vy=ux*side,offset=120;
    const x=cx-vx*offset,y=cy-vy*offset;
    if(!phase4jProbe(grid,x,y,radius))continue;
    let length=0;
    for(let step=8;step<=240;step+=8){
      if(!phase4jProbe(grid,x+vx*step,y+vy*step,radius))break;
      length=step;
    }
    if(length<160||pointSegmentDistance(home.x,home.y,x,y,x+vx*length,y+vy*length)<=yard)continue;
    return {x,y,vx,vy,length,at:elapsed,body:0,hit:false,reported:false,route:'short',cross:true};
  }
  return null;
}
function phase20MaskPlan() {
  const px=player.x,py=player.y,home=phase5Coop();
  const dx=px-home.x,dy=py-home.y,d=Math.hypot(dx,dy);
  const yard=PHASE4I.deliveryRadius+PHASE20_MASK.radius+(player.radius||18)+69;
  if(d<yard+105)return null;
  if(phase4jBushAt(px,py)&&phase5.carried.route==='cover')return null;
  const ux=dx/d,uy=dy/d,grid=phase4jGeometry();
  const cross=phase20CrossMaskPlan(px,py,ux,uy,d,yard,home,grid);
  if(cross)return cross;
  if(d<yard+PHASE20_MASK.standoff)return null;
  for(const yaw of [0,.44,-.44]){
    const s=Math.sin(yaw),c=Math.cos(yaw),vx=ux*c-uy*s,vy=ux*s+uy*c;
    const x=px-vx*PHASE20_MASK.standoff,y=py-vy*PHASE20_MASK.standoff;
    if(!phase4jProbe(grid,x,y,PHASE20_MASK.radius))continue;
    if(!phase4jLineClear(x,y,px,py,5))continue;
    // Clip both the tell and the body to the same first hard obstacle.
    let length=0;
    for(let r=8;r<=PHASE20_MASK.reach;r+=8){
      const tx=x+vx*r,ty=y+vy*r;
      if(!phase4jProbe(grid,tx,ty,PHASE20_MASK.radius))break;
      length=r;
    }
    if(length<PHASE20_MASK.standoff+42)continue;
    return {x,y,vx,vy,length,at:elapsed,body:0,hit:false,reported:false,route:phase5.carried.route};
  }
  return null;
}
function phase20MaskCallout(plan) {
  return plan.cross?'铁面狐横切归路 · 变速或换边':'铁面狐封路 · 不吃伤害，横移或绕石';
}
function phase20MaskWarning() {
  const a=phase20Mask.attack,m=PHASE20_MASK;
  // Keep the warning tied to the locked physical lane, not the latest
  // combat line. Dropping the egg does not cancel a charge already underway.
  return a&&!a.hit&&elapsed-a.at<m.tell+m.dash?phase20MaskCallout(a):'';
}
function phase20MaskStep() {
  const m=PHASE20_MASK,a=phase20Mask.attack;
  if(a){
    const age=elapsed-a.at;
    if(age<m.tell)return;
    const from=a.body,to=a.length*Math.min(1,(age-m.tell)/m.dash);
    a.body=to;
    // Exact swept segment, robust at low framerate. No stun/egg-steal/direct
    // chick strike, and never more than one contact per telegraph.
    if(!a.hit&&from<to){
      const sx=player.x-a.x,sy=player.y-a.y,r=player.radius||18;
      const t=clamp(sx*a.vx+sy*a.vy,from,to),fx=a.x+a.vx*t,fy=a.y+a.vy*t;
      const hx=player.x-fx,hy=player.y-fy;
      if(hx*hx+hy*hy<=(m.radius+r)**2){
        if(!phase4jLineClear(fx,fy,player.x,player.y,3)){
          if(!a.reported){phase20Mask.covers++;a.reported=true;}
        }else if(player.invulnerableFor<=0){
          a.hit=true;phase20Mask.hits++;if(a.cross)phase20Mask.crossHits++;
          const reduction=player.damageReductionFor>0?.4:1;
          const hit=Math.max(7,Math.min(32,player.maxHealth*.18)*(1-player.armor*.55)*reduction);
          phase8RecordHit(hit,'铁面封路',{phase6Route:a.route});
          player.health-=hit;player.invulnerableFor=.72;cameraShake=Math.max(cameraShake,8);
          let push=Math.sign(sx*(-a.vy)+sy*a.vx);
          if(!push)push=1;
          phase4jMoveEntity(player,player.x-a.vy*push*27,player.y+a.vx*push*27,r);
          playTone(105,.15,.045,'triangle');
          if(player.health<=0)finishGame();
        }
      }
    }
    if(age>=m.tell+m.dash+m.exit){
      if(!a.hit&&!a.reported)phase20Mask.dodges++;
      phase20Mask.attack=null;
    }
    return;
  }
  if(typeof homecoming72FinaleActive==='function'&&homecoming72FinaleActive())return;
  if(phase5.deliveries<(phase6.hunt?3:m.after)||!phase5.carried||phase20Mask.trip===phase5.runs||elapsed<phase20Mask.next)return;
  const plan=phase20MaskPlan();
  if(!plan){phase20Mask.next=elapsed+.36;return;}
  phase20Mask.attack=plan;phase20Mask.trip=phase5.runs;phase20Mask.next=elapsed+11;phase20Mask.tells++;
  if(plan.cross)phase20Mask.crossTells++;
  phase6Tactic(phase20MaskCallout(plan),m.tell+.2,true);
  playTone(148,.18,.032,'triangle');
}
const phase20MaskFoxesBase=updateFoxes;
updateFoxes=function updatePhase20Mask(dt){
  phase20MaskFoxesBase(dt);
  if(state==='playing')phase20MaskStep();
};
function phase20DrawMask() {
  const a=phase20Mask.attack,m=PHASE20_MASK,c=context;
  if(!a||!stage4cVisibleSegment(a.x,a.y,a.x+a.vx*a.length,a.y+a.vy*a.length,62))return;
  const age=elapsed-a.at,tell=age<m.tell,done=age>m.tell+m.dash,angle=Math.atan2(a.vy,a.vx);
  const x=a.x+a.vx*a.body,y=a.y+a.vy*a.body;
  c.save();
  if(!done){
    c.save();c.translate(a.x,a.y);c.rotate(angle);
    c.fillStyle=tell?'rgba(140,60,56,.19)':'rgba(170,85,57,.16)';
    c.fillRect(0,-m.radius,a.length,m.radius*2);
    c.strokeStyle=tell?'#934944':'#ab6347';c.lineWidth=2.5;
    if(tell)c.setLineDash([10,6]);
    c.strokeRect(0,-m.radius,a.length,m.radius*2);
    if(tell){
      c.setLineDash([]);c.strokeStyle='#f4e5ba';c.lineWidth=3;
      c.beginPath();
      for(let i=55;i<a.length;i+=62){c.moveTo(i-12,-7);c.lineTo(i,0);c.lineTo(i-12,7);}
      c.stroke();
    }
    c.restore();
  }
  const fade=done?Math.max(0,1-(age-m.tell-m.dash)/m.exit):1;
  if(!stage4d2DrawImage('foxBrute',x,y,74,57,Math.asin(a.vy)*.26,a.vx<0,fade)){
    c.globalAlpha=fade;c.fillStyle='#5a4741';c.beginPath();c.ellipse(x,y,35,22,angle,0,Math.PI*2);c.fill();
  }
  c.globalAlpha=fade;c.translate(x+a.vx*16,y+a.vy*9-7);c.rotate(angle);
  c.fillStyle='#49494b';c.strokeStyle='#e0cfad';c.lineWidth=1.8;c.lineJoin='round';
  c.beginPath();c.moveTo(-10,-11);c.lineTo(11,-7);c.lineTo(15,0);c.lineTo(11,7);c.lineTo(-10,11);c.lineTo(-6,0);c.closePath();c.fill();c.stroke();
  c.fillStyle='#e6b47c';c.fillRect(1,-5,5,2);c.fillRect(1,3,5,2);
  c.restore();
}
const phase20MaskWorldBase=drawWorld;
drawWorld=function drawPhase20MaskWorld(){phase20MaskWorldBase();phase20DrawMask();};
