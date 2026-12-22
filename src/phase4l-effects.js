// Phase 4L: lightweight Canvas 2D adaptations of patch-gg/pixelfx recipes.
// Source concepts: melee/sword-slash, melee/thrust, melee/hammer-smash,
// impacts/hit-spark, impacts/blunt-hit, impacts/bullet-impact,
// spawn-and-death/poof and spawn-and-death/egg-hatch.
// MIT licensed upstream: https://github.com/patch-gg/pixelfx
// This is a Canvas-oriented adaptation, not a bundled copy of pixelfx's runtime.
// Crucial: visual-only changes; NO health, timing, damage, hitbox or attack modifications.
const PHASE4L = Object.freeze({
  desktopCap: 58, mobileCap: 24, lowFxCap: 15,
  palettes: {
    sword: ['#c5d9d7','#e4e3ce','#f7eaca'],
    spear: ['#8bb9ad','#c8ded1','#f3eed8'],
    hammer: ['#aa9584','#d3b89b','#efe0bd'],
    gun: ['#bf9976','#e3c69b','#f6e1ae'],
    hit: ['#c09f83','#e6c7aa','#fff0c9'],
    escortSteel: ['#a98d65','#ebc47d','#fff4bd'],
    escortControl: ['#55958d','#9fe4db','#e8fff2'],
    escortHeavy: ['#a46658','#e79766','#fff0ce'],
    death: ['#a8a99c','#c9c6b5','#eee1c5'],
    hatch: ['#d1b78a','#f6dda1','#fff0d1'],
    danger: ['#9f6d66','#bb8277','#e2b9a0'],
  },
});
let phase4lEffects = [];
let phase4lSerial = 0;
let phase4lPrevEggDeliveries = -1;
let phase4lPrevGrabbed = new Set(),phase20GrabScratch=new Set();
function phase4lQualityCap() {
  if (typeof stage4cLowFxMode !== 'undefined' && stage4cLowFxMode) return PHASE4L.lowFxCap;
  if (typeof isTouchDevice === 'function' && isTouchDevice()) return PHASE4L.mobileCap;
  return PHASE4L.desktopCap;
}
function phase4lVisible(x,y,margin=150) {
  if (typeof stage4cVisiblePoint === 'function') return stage4cVisiblePoint(x,y,margin);
  return player && Math.abs(x-camera.x)<width/(2*camera.zoom)+margin
    && Math.abs(y-camera.y)<height/(2*camera.zoom)+margin;
}
function phase4lEmit(kind,x,y,options={}) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !phase4lVisible(x,y)) return false;
  const routine=kind==='hit'||kind==='shot'||kind==='guardContact'||kind==='breakContact'||kind==='controlContact';
  const impact=options.impact||null;
  if(routine){
    // Multiple pellets or two adjacent allies can hit the same point on the
    // same tick. One impact still reads, and the health calculation is separate.
    for(let i=phase4lEffects.length-1;i>=0;i--){
      const prior=phase4lEffects[i];
      if(prior.age>.065)break;
      if(prior.kind!==kind||(prior.x-x)**2+(prior.y-y)**2>=12**2)continue;
      // Coalesce pellets and equivalent contacts, not another role's
      // readable silhouette on the same fox (nor a muzzle flash with a hit).
      const before=prior.impact;
      if(!!before!==!!impact)continue;
      if(impact){
        if(before.family!==impact.family||before.palette!==impact.palette||before.shape!==impact.shape)continue;
        if(impact.force>(before.force||0)){
          // Carry the chosen impact's own geometry, but do not restart its
          // lifetime or seed; frequent same-style pellets still cost one cue.
          prior.impact=impact;
          prior.x=x;prior.y=y;prior.angle=options.angle||0;
          prior.radius=Math.max(8,Math.min(options.radius||35,150));
        }
      }
      return false;
    }
  }
  const cap=phase4lQualityCap();
  while(phase4lEffects.length>=cap){
    const easy=phase4lEffects.findIndex(e=>e.kind==='hit'||e.kind==='shot'||e.kind==='death'||e.kind==='guardContact'||e.kind==='breakContact'||e.kind==='controlContact');
    // Hit flourishes do not push out a readable danger ring or egg hatch.
    if(easy<0&&routine)return false;
    phase4lEffects.splice(easy<0?0:easy,1);
  }
  const duration=kind==='slam'?.37:kind==='hatch'?.62:kind==='death'?.46:
    kind==='warning'?.4:kind==='guardContact'?.29:kind==='breakContact'?.24:kind==='shot'?.18:kind==='spear'?.26:.24;
  const intensity=typeof stage4cLowFxMode !== 'undefined' && stage4cLowFxMode?.68:1;
  phase4lEffects.push({kind,x,y,duration,age:0,angle:options.angle||0,
    radius:Math.max(8,Math.min(options.radius||35,150)),intensity,impact,
    seed:++phase4lSerial,angleOffset:(phase4lSerial%2?1:-1)*.1});
  return true;
}
function phase4lArc(ctx,r,a0,a1,color,lineWidth,alpha) {
  if(alpha<=0)return;
  ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=lineWidth;
  ctx.lineCap='round';ctx.beginPath();ctx.arc(0,0,r,a0,a1);ctx.stroke();
}
function phase4lBurst(ctx,e,colors,amount,radius,t,spread=Math.PI*2,angle=0) {
  for(let i=0;i<amount;i++){
    // Deterministic seeded spokes, no per-frame random flicker.
    const seed=((i*37+e.seed*17)%113)/113;
    const a=angle+(seed-.5)*spread;
    const distance=radius*(.2+.8*t)*(0.7+((i*13)%7)/20);
    const x=Math.cos(a)*distance,y=Math.sin(a)*distance*.67;
    const len=(2.5+(i%3)*1.8)*(1-t);
    ctx.globalAlpha=(1-t)*e.intensity*.75;
    ctx.strokeStyle=colors[i%colors.length];ctx.lineWidth=i%4===0?2.3:1.5;
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.lineTo(x+Math.cos(a)*len,y+Math.sin(a)*len);ctx.stroke();
  }
}
// A contact silhouette is one Canvas path, even when it has two jaws.
function phase20ContactPath(c,shape,l,h){
  c.beginPath();
  if(shape==='clamp'){
    c.moveTo(-l,-h);c.lineTo(-l*.47,-h);c.lineTo(-l*.20,0);
    c.lineTo(-l*.47,h);c.lineTo(-l,h);c.lineTo(-l*.60,0);c.closePath();
    c.moveTo(l,h);c.lineTo(l*.47,h);c.lineTo(l*.20,0);
    c.lineTo(l*.47,-h);c.lineTo(l,-h);c.lineTo(l*.60,0);c.closePath();
  }else if(shape==='crush'){
    c.moveTo(-l,-h*.38);c.lineTo(-l*.54,-h*.83);c.lineTo(l*.09,-h*.56);
    c.lineTo(l*.48,-h);c.lineTo(l,0);c.lineTo(l*.36,h);
    c.lineTo(-l*.21,h*.59);c.lineTo(-l,h*.37);c.closePath();
  }else{
    c.moveTo(-l,0);c.lineTo(-2,-h);c.lineTo(l*.76,0);
    c.lineTo(2,h);c.closePath();
  }
}
function phase20PaintContact(e,pal,t,lean){
  const c=context,data=e.impact,fade=(1-t)*e.intensity,shape=data.shape;
  // Terminal draw inside the world-effect transform; caller already saves it.
  c.rotate(e.angle);
  const l=(10+data.force*7)*(1-.48*t),h=l*(shape==='edge'?.46:shape==='clamp'?.63:.68);
  if(!lean){
    c.globalAlpha=fade*.67;c.fillStyle='#3a3329';
    phase20ContactPath(c,shape,l+2,h+2);c.fill();
  }
  c.globalAlpha=fade*.92;c.fillStyle=pal[2];
  phase20ContactPath(c,shape,l+1,shape==='crush'?h*.68:h*.53);c.fill();
  // Control keeps the two jaws even on low FX; don't paint redundant rings.
  // A real heavy hit keeps its broken, expanding ring.
  if(!lean&&data.force>=1.45&&shape!=='clamp'){
    const r=e.radius*(.32+.70*t);
    phase4lArc(c,r,-.93,.16,pal[1],Math.max(1.2,3.2*(1-t)),fade*.78);
    phase4lArc(c,r,Math.PI-.7,Math.PI+.28,pal[0],1.65,fade*.83);
  }
}
function phase4lDrawEffect(e) {
  const t=Math.min(1,e.age/e.duration);
  const pal=PHASE4L.palettes[e.impact?.palette||(e.kind==='slash'?'sword':
    e.kind==='spear'?'spear':e.kind==='slam'?'hammer':
    e.kind==='shot'?'gun':e.kind==='death'?'death':
    e.kind==='hatch'?'hatch':e.kind==='warning'?'danger':'hit')];
  context.save();context.translate(e.x,e.y);
  const fade=(1-t)*e.intensity;
  // Keep silhouette, contact, safe hatch, and danger arcs. Drop only debris
  // under load or in the explicit lightweight mode, without changing lifetime.
  const lean=e.intensity<1||stage4e1LightRendering||stage4e1AutoScale||stage4cLowFxMode||(stage4e1TouchDevice&&phase4lEffects.length>=11);
  if(e.kind==='slash'){
    // pixelfx sword-slash: head sweeps rapidly, rim lingers and cools.
    context.rotate(e.angle);
    const start=-1.38,head=Math.min(1,t/.36)*2.8,tail=Math.max(0,t-.17)/.83*2.8;
    const r=e.radius*.86;
    if(head>tail){
      phase4lArc(context,r,start+tail,start+head,pal[0],8*(1-t*.65),fade*.28);
      phase4lArc(context,r,start+tail,start+head,pal[2],3.2*(1-t*.6),fade*.83);
    }
    if(t<.65)phase4lBurst(context,e,pal,lean?1:5,r*.8,t,1.5,start+head);
  }else if(e.kind==='spear'){
    context.rotate(e.angle);
    const len=e.radius*(.35+1.45*Math.min(1,t/.5));
    context.globalAlpha=fade*.85;context.strokeStyle=pal[2];
    context.lineWidth=4*(1-t*.7);context.lineCap='round';
    context.beginPath();context.moveTo(5,0);context.lineTo(len,0);context.stroke();
    context.strokeStyle=pal[0];context.lineWidth=1.4;
    context.beginPath();context.moveTo(10,5);context.lineTo(len*.93,5);context.stroke();
    phase4lBurst(context,e,pal,lean?1:5,Math.min(70,len),t,1.3,0);
  }else if(e.kind==='slam'){
    // pixelfx hammer-smash/ground-slam: quick shock ring with heavy dust.
    const radius=e.radius*(.12+.92*Math.sqrt(t));
    context.save();context.scale(1,.49);
    phase4lArc(context,radius,0,Math.PI*2,pal[1],8*(1-t),fade*.65);
    phase4lArc(context,radius*.78,0,Math.PI*2,pal[2],2.8,fade*.65);
    context.restore();
    phase4lBurst(context,e,pal,lean?2:12,e.radius*.8,t);
  }else if(e.kind==='controlContact'&&e.impact){
    // A real non-damaging opening needs a readable clamp, not damage sparks.
    phase20PaintContact(e,pal,t,lean);
  }else if(e.kind==='hit'||e.kind==='shot'){
    // pixelfx hit-spark / bullet-impact: short bright core + tapered debris.
    const radius=e.radius*(.28+.9*t);
    if(e.impact){
      // Paint a distinct contact mark and fewer fragments to keep the per-hit
      // draw budget close to the old spark, even during full auto bursts.
      // A crowded/flow frame keeps both companion silhouettes. The extra
      // fragment is decoration; paint just the real contact for each chick.
      if(!lean||e.impact.family!=='escort'){
        phase4lBurst(context,e,pal,lean?1:e.impact.force>=1.45?5:4,radius,t,
          e.impact.shape==='edge'?1.18:2.18,e.angle);
      }
      phase20PaintContact(e,pal,t,lean);
      context.restore();
      return;
    }
    phase4lBurst(context,e,pal,lean?3:e.kind==='shot'?9:6,radius,t,
      e.kind==='shot'?Math.PI*1.6:Math.PI*2,e.angle+Math.PI);
    context.globalAlpha=fade*.85;context.fillStyle=pal[2];context.beginPath();
    context.ellipse(0,0,Math.max(.4,5*(1-t)),Math.max(.4,3*(1-t)),0,0,Math.PI*2);context.fill();
  }else if(e.kind==='guardContact'||e.kind==='breakContact'){
    const guard=e.kind==='guardContact',light=lean;
    const size=e.radius*(.64+t*.44);
    context.rotate(e.angle);
    context.beginPath();
    if(guard){
      // The plate faces the real blocked approach, not the screen.
      context.moveTo(0,-size*.72);context.quadraticCurveTo(size*.62,-size*.62,size*.77,0);
      context.quadraticCurveTo(size*.62,size*.62,0,size*.72);
    }else{
      // A broken bracket reads as a canceled strike, not another gun spark.
      context.moveTo(-size,-size*.56);context.lineTo(-size*.42,0);context.lineTo(-size,size*.56);
      context.moveTo(size,-size*.56);context.lineTo(size*.42,0);context.lineTo(size,size*.56);
    }
    context.globalAlpha=fade*.88;context.lineCap='round';context.lineJoin='round';
    if(!light){context.strokeStyle=guard?'#70583f':'#3c655e';context.lineWidth=5.8;context.stroke();}
    context.strokeStyle=guard?'#f2d498':'#d8f5eb';context.lineWidth=light?3:2.8;context.stroke();
    if(!light)phase4lBurst(context,e,guard?PHASE4L.palettes.escortSteel:PHASE4L.palettes.escortControl,
      3,size*.9,t,1.25,0);
  }else if(e.kind==='death'){
    // pixelfx poof: drifting soft fragments, no animated character substitution.
    for(let i=0;i<9;i+=(lean?3:1)){
      const a=(i/9)*Math.PI*2+e.seed*.4,r=e.radius*(.2+.75*t)*(i%3===0?.8:1);
      const x=Math.cos(a)*r,y=Math.sin(a)*r*.58-9*t;
      context.globalAlpha=fade*.6;context.fillStyle=pal[i%pal.length];
      context.beginPath();context.arc(x,y,2.5+(i%3)*1.3,0,Math.PI*2);context.fill();
    }
  }else if(e.kind==='hatch'){
    // pixelfx egg-hatch: outward pale shell-light and small rising flecks.
    context.save();context.scale(1,.67);
    phase4lArc(context,e.radius*(.3+.9*t),0,Math.PI*2,pal[1],4*(1-t)+.8,fade*.65);
    context.restore();
    phase4lBurst(context,e,pal,9,e.radius,t);
  }else if(e.kind==='warning'){
    const radius=e.radius*(.82+.17*Math.sin(t*Math.PI));
    context.save();context.scale(1,.65);
    phase4lArc(context,radius,0,Math.PI*2,pal[1],2.2,fade*.6);
    context.restore();
  }
  context.restore();
}
const phase4lBaseUpdateEffects=updateEffects;
updateEffects=function phase4lUpdateEffects(dt) {
  phase4lBaseUpdateEffects(dt);
  let live=0;
  for(const e of phase4lEffects){
    e.age+=dt;
    if(e.age<e.duration)phase4lEffects[live++]=e;
  }
  phase4lEffects.length=live;
  // The original gameplay logic is unaffected by this visual state inspection.
  if (!player || state!=='playing') return;
  const carrier=typeof phase4i!=='undefined' ? phase4i?.egg?.carrier : null;
  const deliveries=phase4i?.deliveries??-1;
  if(phase4lPrevEggDeliveries>=0&&!phase4i?.egg&&deliveries>phase4lPrevEggDeliveries){
    const coop=phase4iCoop();phase4lEmit('hatch',coop.x,coop.y,{radius:46});
  }
  phase4lPrevEggDeliveries=deliveries;
  // Avoid allocating even in a quiet frame. The previous capture snapshot
  // remains unchanged until every current chick has been checked.
  const nowGrabbed=phase20GrabScratch;
  nowGrabbed.clear();
  for(const chick of chicks) {
    if(!chick.lost&&chick.carriedBy){
      nowGrabbed.add(chick.id);
      if(!phase4lPrevGrabbed.has(chick.id))
        phase4lEmit('warning',chick.x,chick.y,{radius:28});
    }
  }
  phase20GrabScratch=phase4lPrevGrabbed;phase4lPrevGrabbed=nowGrabbed;
};
const phase4lBaseDamageFox=damageFox;
damageFox=function phase4lDamageFox(fox,amount,direction,knockback,stun=0,source=player){
  const before=fox?.health;
  phase4lBaseDamageFox(fox,amount,direction,knockback,stun,source);
  if(Number.isFinite(before)&&fox.health<before){
    const guardian=source===player||source?.echoOwner===player;
    const gun=guardian&&!!player?.gunMode;
    const gear=typeof phase10GearContext==='undefined'?null:phase10GearContext;
    const escort=(!guardian&&gear)||(source!==player&&Number.isInteger(source?.id)&&chicks.includes(source));
    const control=escort&&(gear==='frost'||gear==='pulse'||gear==='hookbow'||gear==='bramble-line');
    const heavy=escort?(gear==='grenade'||gear==='hammer'||gear==='gravity'):guardian&&player?.weapon==='hammer'&&!gun;
    const palette=escort?(control?'escortControl':heavy?'escortHeavy':'escortSteel'):
      gun?'gun':guardian&&player?.weapon==='spear'?'spear':heavy?'hammer':'hit';
    const lost=before-Math.max(0,fox.health);
    const force=lost>=30||heavy?1.7:control||stun>=.28?1.48:1;
    // Read-only sprite pose; hitboxes, outlines, warnings and camera stay put.
    fox.phase20Pose=force;
    fox.phase20PoseX=direction?.x||0;
    fox.phase20PoseY=direction?.y||0;
    phase4lEmit(gun?'shot':'hit',fox.x,fox.y,{
      radius:gun?22+force*4:Math.min(42,22+(fox.radius||14)*.35+force*3),
      angle:direction?Math.atan2(direction.y,direction.x):0,
      impact:{palette,force,shape:control?'clamp':heavy?'crush':gun||palette==='spear'||escort?'edge':'point',family:escort?'escort':'guardian'}});
  }
};
const phase4lBaseDefeatFox=defeatFox;
defeatFox=function phase4lDefeatFox(fox){
  const wasAlive=fox&&!fox.dead&&fox.health<=0;
  phase4lBaseDefeatFox(fox);
  if(wasAlive&&fox.dead)phase4lEmit('death',fox.x,fox.y,
    {radius:fox.phase4gKind==='boss'?65:fox.type==='brute'?44:29});
};
const phase4lBaseWeaponAttack=performWeaponAttack;
performWeaponAttack=function phase4lWeaponAttack(){
  const ok=phase4lBaseWeaponAttack();
  if(ok&&player&&state==='playing'){
    const d=player.facing||{x:1,y:0},a=Math.atan2(d.y,d.x);
    if(player.gunMode) {
      if(player.phase20LastAnchorShotAt===elapsed)return ok;
      const gun=player.gunArchetype||'revolver';
      const step=player.phase20RecoilOrigin;
      const origin=step?.at===elapsed?step:player;
      phase4lEmit('shot',origin.x+d.x*23,origin.y+d.y*23,
        {angle:a,radius:gun==='shotgun'?34:23});
    }else if(player.weapon==='sword'){
      if(player.phase20SwordInterceptAt===elapsed)return ok;
      phase4lEmit('slash',player.x+d.x*18,player.y+d.y*18,{angle:a,radius:Math.min(84,player.attackRange*.72)});
    }else if(player.weapon==='spear'){
      phase4lEmit('spear',player.x+d.x*20,player.y+d.y*20,{angle:a,radius:48});
    }
    // Hammer impact is attached to resolveHammerAttack, not the wind-up.
  }
  return ok;
};
const phase4lBaseHammerResolve=resolveHammerAttack;
resolveHammerAttack=function phase4lHammerImpact(){
  const {x,y}=phase13HammerLanding(player),r=phase20HammerRadius(player);
  try{phase4lBaseHammerResolve();}
  finally{player.phase20HammerVector=null;}
  phase4lEmit('slam',x,y,{radius:Math.min(135,r||95)});
};
function phase13DrawHammerTell(){
  if(state!=='playing'||!player||player.gunMode||player.weapon!=='hammer'||
      !(player.hammerWindup>0)||!(player.hammerWindupBase>0))return;
  const {x,y}=phase13HammerLanding(player);
  const radius=phase13HammerContactRadius(player);
  const progress=clamp(1-player.hammerWindup/player.hammerWindupBase,0,1);
  // A gentle ground mark, beneath actors and red enemy tells. The radius
  // is the existing hit test's footprint; the moving inside arc is time.
  context.save();
  context.strokeStyle='#45563a';context.globalAlpha=.65;context.lineWidth=4;
  context.setLineDash([13,9]);
  context.beginPath();context.arc(x,y,radius,0,Math.PI*2);context.stroke();
  context.strokeStyle=player.phase20HammerVector?'#f3c386':'#fff1c1';context.globalAlpha=.84;context.lineWidth=2;
  context.stroke();
  context.setLineDash([]);
  context.lineCap='round';
  context.beginPath();context.arc(x,y,radius-6,-Math.PI/2,
    -Math.PI/2+progress*Math.PI*2);context.stroke();
  context.restore();
}
const phase13HammerBackground=drawBackground;
drawBackground=function drawPhase13HammerGround(){
  phase13HammerBackground();
  phase13DrawHammerTell();
};
const phase4lBaseDrawWorld=drawWorld;
drawWorld=function phase4lDrawWorld(){
  phase4lBaseDrawWorld();
  // Existing boss telegraph shapes stay intact; a restrained pulse reinforces
  // the dangerous wind-up without inventing a new mechanic.
  for(const fox of foxes){
    if(!fox.phase4gKind || fox.dead || !phase4lVisible(fox.x,fox.y,160))continue;
    if(!['chargeTell','swipeTell','windup'].includes(fox.phase4gMode))continue;
    context.save();
    context.translate(fox.x,fox.y);
    const pulse=.4+.3*Math.sin(elapsed*11)**2;
    const r=fox.phase4gKind==='boss'?Math.min(90,(fox.radius||35)*2.3):38;
    context.globalAlpha=pulse;
    context.strokeStyle=PHASE4L.palettes.danger[1];
    context.lineWidth=2;context.setLineDash([7,9]);
    context.beginPath();context.arc(0,0,r,0,Math.PI*2);context.stroke();
    context.setLineDash([]);context.restore();
  }
  for(const effect of phase4lEffects){
    if(phase4lVisible(effect.x,effect.y,160))phase4lDrawEffect(effect);
  }
};
const phase4lBaseReset=resetGame;
resetGame=function phase4lReset(){
  phase4lEffects.length=0;phase4lPrevEggDeliveries=-1;
  phase4lPrevGrabbed.clear();phase20GrabScratch.clear();phase4lSerial=0;
  phase4lBaseReset();
};
