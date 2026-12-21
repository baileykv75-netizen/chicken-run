// Phase 4C: particle/audio batching, effect caps, and viewport culling.
let stage4cBatchDamage = false;
let stage4cLowFxMode = false;
let stage4cFrameAverage = 1 / 60;

const stage4cPerformancePlayToneBase = playTone;
playTone = function playStage4cTone(frequency = 440, duration = 0.06, volume = 0.035, type = 'sine') {
  if (stage4cBatchDamage && frequency <= 260) return;
  stage4cPerformancePlayToneBase(frequency, duration, volume, type);
};

const stage4cPerformanceAddParticlesBase = addParticles;
addParticles = function addStage4cParticles(x, y, symbol, count = 4) {
  if (stage4cBatchDamage && symbol === '✦') return;
  const maxParticles = isTouchDevice() ? 150 : 220;
  const remaining = maxParticles - particles.length;
  if (remaining <= 0) return;
  const loadLimited = stage4cLowFxMode || foxes.length >= 18;
  const allowed = Math.min(count, remaining, loadLimited ? 3 : count);
  if (allowed > 0) stage4cPerformanceAddParticlesBase(x, y, symbol, allowed);
};

resolveHammerAttack = function resolveStage4cHammerAttack() {
  const {x:centerX,y:centerY}=phase13HammerLanding(player),side=player.phase20HammerVector;

  hammerSlams.push({
    x: centerX,
    y: centerY,
    radius: phase20HammerRadius(player),
    life: 0.34,
    maxLife: 0.34,
  });

  stage4cBatchDamage = true;
  let hitCount=0,shifted=false;
  const radiusSquared = phase13HammerContactRadius(player) ** 2;
  for (const fox of foxes) {
    if (fox.dead || fox.health <= 0) continue;
    const dx = fox.x - centerX;
    const dy = fox.y - centerY;
    if (dx * dx + dy * dy <= radiusSquared) {
      const hp=fox.health;
      if(side){
        const x=fox.x,y=fox.y;
        damageFox(fox,player.attackDamage*.84,side,player.knockback*1.22,player.stunDuration);
        if(fox.health<hp&&((fox.x-x)*side.x+(fox.y-y)*side.y>4))shifted=true;
      }else damageFox(fox, player.attackDamage, normalized(dx, dy), player.knockback, player.stunDuration);
      if(fox.health<hp)hitCount++;
    }
  }
  stage4cBatchDamage = false;
  if(shifted){
    player.phase11Uses=(player.phase11Uses||0)+1;
    phase5RolePing({x:centerX,y:centerY},'侧步横锤 · 让开一线','#f0d8a4',null,true);
  }

  phase72HammerLandPose(player,player.hammerDirection||player.facing,hitCount);
  if(hitCount&&!stage4cLowFxMode&&!stage4e1LightRendering&&!reduceCameraMotion?.matches)
    cameraShake=Math.max(cameraShake,Math.min(6,3+hitCount*.45));
  // The existing cached shock contour and dust read better than the emoji.
  playStage72HammerCue('land',hitCount);
};

const stage4cPerformanceUpdateEffectsBase = updateEffects;
updateEffects = function updateStage4cEffects(deltaTime) {
  stage4cPerformanceUpdateEffectsBase(deltaTime);
  const particleLimit = isTouchDevice() ? 150 : 220;
  if (particles.length > particleLimit) particles = particles.slice(-particleLimit);
  if (hammerSlams.length > 10) hammerSlams = hammerSlams.slice(-10);
  if (swordSlashes.length > 16) swordSlashes = swordSlashes.slice(-16);
  if (dashTrails.length > 16) dashTrails = dashTrails.slice(-16);
  if (stage4bGunShots.length > 24) stage4bGunShots = stage4bGunShots.slice(-24);
};

function stage4cVisiblePoint(x, y, margin = 100) {
  const halfWidth = width / (2 * camera.zoom) + margin;
  const halfHeight = height / (2 * camera.zoom) + margin;
  return x >= camera.x - halfWidth && x <= camera.x + halfWidth &&
    y >= camera.y - halfHeight && y <= camera.y + halfHeight;
}

function stage4cVisibleSegment(x1, y1, x2, y2, margin = 120) {
  return stage4cVisiblePoint(x1, y1, margin) ||
    stage4cVisiblePoint(x2, y2, margin) ||
    stage4cVisiblePoint((x1 + x2) / 2, (y1 + y2) / 2, margin);
}

// Cache the painted glyph, not the effect. Drawing a different fractional
// canvas font for every spark can force glyph rasterization mid-fight. Scale
// the same 40px stamp to the original size; keep order, alpha and timing.
const STAGE4C_PARTICLE_TILE=64, STAGE4C_PARTICLE_FONT=40, STAGE4C_PARTICLE_BASELINE=47;
const stage4cParticleStamps=new Map();
let stage4cParticleSheet=null,stage4cParticleInk=null;
function stage4cParticleStamp(symbol,paint){
  if(typeof paint!=='string')return null;
  const key=paint+'|'+symbol;
  const cached=stage4cParticleStamps.get(key);
  if(cached)return cached;
  if(stage4cParticleStamps.size>=64)return null;
  if(!stage4cParticleSheet){
    stage4cParticleSheet=document.createElement('canvas');
    stage4cParticleSheet.width=stage4cParticleSheet.height=8*STAGE4C_PARTICLE_TILE;
    stage4cParticleInk=stage4cParticleSheet.getContext('2d');
    if(stage4cParticleInk){
      stage4cParticleInk.textAlign='center';
      stage4cParticleInk.textBaseline='alphabetic';
      stage4cParticleInk.font=STAGE4C_PARTICLE_FONT+'px sans-serif';
    }
  }
  if(!stage4cParticleInk)return null;
  const i=stage4cParticleStamps.size,x=i%8*STAGE4C_PARTICLE_TILE,y=(i>>3)*STAGE4C_PARTICLE_TILE;
  // Never let a wide fallback grapheme spill into a neighbouring tile.
  if(stage4cParticleInk.measureText(symbol).width>STAGE4C_PARTICLE_TILE-4)return null;
  stage4cParticleInk.fillStyle=paint;
  stage4cParticleInk.fillText(symbol,x+STAGE4C_PARTICLE_TILE/2,y+STAGE4C_PARTICLE_BASELINE);
  const stamp={x,y};
  stage4cParticleStamps.set(key,stamp);
  return stamp;
}
// Warm only the four common above-35%-health stamps during menu idle
// time. The browser may skip this entirely; it cannot delay starting a run.
function phase13WarmParticleAtlas(){
  if(typeof window.requestIdleCallback!=='function')return;
  const symbols=['!','✦','💨','❄'];
  let next=0,tries=0;
  function warmParticleStep(deadline){
    if(state!=='menu'||document.hidden)return;
    if(deadline.timeRemaining()>=10)
      stage4cParticleStamp(symbols[next++],'#e86464');
    if(next<symbols.length&&++tries<12)window.requestIdleCallback(warmParticleStep);
  }
  window.requestIdleCallback(warmParticleStep);
}
phase13WarmParticleAtlas();
function stage4cDrawParticles(){
  if(!particles.length)return;
  context.save();
  const paint=context.fillStyle;
  context.textAlign='center';
  const baseline=context.textBaseline;
  for(const particle of particles){
    if(!stage4cVisiblePoint(particle.x,particle.y,40))continue;
    context.globalAlpha=clamp(particle.life/.55,0,1);
    const stamp=baseline==='alphabetic'?stage4cParticleStamp(particle.symbol,paint):null;
    if(!stamp){
      context.font=particle.size+'px sans-serif';
      context.fillText(particle.symbol,particle.x,particle.y);
      continue;
    }
    const k=particle.size/STAGE4C_PARTICLE_FONT,w=STAGE4C_PARTICLE_TILE*k;
    context.drawImage(stage4cParticleSheet,stamp.x,stamp.y,STAGE4C_PARTICLE_TILE,STAGE4C_PARTICLE_TILE,
      particle.x-w/2,particle.y-STAGE4C_PARTICLE_BASELINE*k,w,w);
  }
  context.restore();
}

drawWorld = function drawStage4cOptimizedWorld() {
  drawBackground();

  for (const effect of dashTrails) {
    if (stage4cVisibleSegment(effect.x1, effect.y1, effect.x2, effect.y2)) drawDashTrail(effect);
  }
  for (const chick of chicks) {
    if (stage4cVisiblePoint(chick.x, chick.y, chick.atCoop ? 145 : 70)) drawChick(chick);
  }
  for (const fox of foxes) {
    if (stage4cVisiblePoint(fox.x, fox.y, 80)) drawFox(fox);
    else if (fox.phase4gKind) phase4gDrawEdgeTell(fox);
  }
  if (player) drawPlayer();
  for (const shot of spearShots) {
    if (stage4cVisiblePoint(shot.x, shot.y, 80)) drawSpearShot(shot);
  }
  for (const effect of swordSlashes) {
    if (stage4cVisiblePoint(effect.x, effect.y, effect.radius + 40)) drawSwordSlash(effect);
  }
  for (const effect of hammerSlams) {
    if (stage4cVisiblePoint(effect.x, effect.y, effect.radius + 40)) drawHammerSlam(effect);
  }
  stage4cDrawParticles();
  for (const dog of stage4bDogs) {
    if (stage4cVisiblePoint(dog.x, dog.y, 60)) drawStage4bDog(dog);
  }
  for (const shot of stage4bGunShots) {
    if (stage4cVisibleSegment(shot.x1, shot.y1, shot.x2, shot.y2)) drawStage4bGunShot(shot);
  }
};

const stage4cPerformanceUpdateBase = update;
update = function updateStage4cPerformance(deltaTime) {
  stage4cFrameAverage = stage4cFrameAverage * 0.94 + deltaTime * 0.06;
  stage4cLowFxMode = stage4cFrameAverage > 0.026;
  stage4cPerformanceUpdateBase(deltaTime);
};
