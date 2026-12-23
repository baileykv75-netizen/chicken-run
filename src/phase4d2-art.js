// Phase 4D-2: lightweight SVG sprite art pass with vector fallbacks.
const stage4d2SpriteSources = {
  egg: './assets/sprites/egg.svg',
  guardian: './assets/sprites/guardian.svg',
  chick: './assets/sprites/chick.svg',
  chickAwakened: './assets/sprites/chick-awakened.svg',
  foxNormal: './assets/sprites/fox-normal.svg',
  foxSwift: './assets/sprites/fox-swift.svg',
  foxBrute: './assets/sprites/fox-brute.svg',
  brucie: './assets/sprites/brucie.svg',
  sword: './assets/sprites/sword.svg',
  spear: './assets/sprites/spear.svg',
  hammer: './assets/sprites/hammer.svg',
  guardianStrideA: './assets/sprites/guardian-stride-a.svg',
  guardianStrideB: './assets/sprites/guardian-stride-b.svg',
  chickStrideA: './assets/sprites/chick-stride-a.svg',
  chickStrideB: './assets/sprites/chick-stride-b.svg',
  chickAwakenedStrideA: './assets/sprites/chick-awakened-stride-a.svg',
  chickAwakenedStrideB: './assets/sprites/chick-awakened-stride-b.svg',
  foxNormalStrideA: './assets/sprites/fox-normal-stride-a.svg',
  foxNormalStrideB: './assets/sprites/fox-normal-stride-b.svg',
  foxSwiftStrideA: './assets/sprites/fox-swift-stride-a.svg',
  foxSwiftStrideB: './assets/sprites/fox-swift-stride-b.svg',
  foxBruteStrideA: './assets/sprites/fox-brute-stride-a.svg',
  foxBruteStrideB: './assets/sprites/fox-brute-stride-b.svg',
};

const stage4d2Sprites = Object.create(null);
for (const [key, source] of Object.entries(stage4d2SpriteSources)) {
  const image = new Image();
  image.decoding = 'async';
  image.src = source;
  stage4d2Sprites[key] = image;
}

function stage4d2Ready(key) {
  const image = stage4d2Sprites[key];
  return Boolean(image?.complete && image.naturalWidth > 0);
}

// Reuse the decoded SVG at the game's maximum 2x pixel density. Each bundled
// actor/scenery image owns at most one small surface, independent of pack size.
const stage4d2RasterCache = new WeakMap();
function stage4d2Raster(image) {
  const cached = stage4d2RasterCache.get(image);
  if (cached) return cached;
  const tile = document.createElement('canvas');
  const scale = Math.min(2, 512 / Math.max(image.naturalWidth, image.naturalHeight));
  tile.width = Math.ceil(image.naturalWidth * scale);
  tile.height = Math.ceil(image.naturalHeight * scale);
  const pen = tile.getContext('2d');
  if (!pen) return image;
  pen.drawImage(image, 0, 0, tile.width, tile.height);
  stage4d2RasterCache.set(image, tile);
  return tile;
}

function stage4d2DrawImage(key, x, y, widthValue, heightValue, rotation = 0, flipX = false, alpha = 1) {
  if (!stage4d2Ready(key)) return false;
  context.save();
  context.translate(x, y);
  // Retain the original translation path (fractional Canvas sampling);
  // skip only identity operations, never the transform of a moving sprite.
  if (rotation !== 0) context.rotate(rotation);
  if (flipX) context.scale(-1, 1);
  if (alpha !== 1) context.globalAlpha *= alpha;
  context.drawImage(stage4d2Raster(stage4d2Sprites[key]), -widthValue / 2, -heightValue / 2, widthValue, heightValue);
  context.restore();
  return true;
}

// Distance-driven footfalls, sampled only for visible draws. The simulation
// never reads this state; it does not add update work, random draws or layers.
const phase72StrideMemory=new WeakMap();
const PHASE72_STILL_FOX=new Set(['windup','stalkTell','callTell','chargeTell','swipeTell','recover']);
function phase72StrideFrame(key,actor,active,step,low=stage4e1LightRendering,reduced=!!reduceCameraMotion?.matches){
  if(low||reduced||!active||state!=='playing'){
    phase72StrideMemory.delete(actor);
    return key;
  }
  let pose=phase72StrideMemory.get(actor);
  if(!pose){pose={x:actor.x,y:actor.y,at:elapsed,distance:0,frame:key};phase72StrideMemory.set(actor,pose);return key;}
  if(elapsed===pose.at)return pose.frame;
  const dx=actor.x-pose.x,dy=actor.y-pose.y,dt=elapsed-pose.at;
  const d=Math.hypot(dx,dy);
  pose.x=actor.x;pose.y=actor.y;pose.at=elapsed;
  // A gap from off-screen culling, pause/reset, or a teleport is not a step.
  if(dt<=0||dt>.25||d>64||d<.12){
    pose.distance=0;pose.frame=key;return key;
  }
  pose.distance=(pose.distance+d)%(step*2);
  const next=key+(pose.distance<step?'StrideA':'StrideB');
  pose.frame=stage4d2Ready(next)?next:key;
  return pose.frame;
}

// Four silhouettes are cached once and clipped by the caller's normal chick
// culling. No per-frame vector construction or new text over combat.
const phase72RoleMarks=new Map();
function phase72RoleMark(role){
  let stamp=phase72RoleMarks.get(role);
  if(stamp)return stamp;
  stamp=document.createElement('canvas');
  stamp.width=36;stamp.height=36;
  const c=stamp.getContext('2d');
  c.scale(3,3);
  c.lineWidth=1.15;c.lineJoin='round';c.lineCap='round';
  c.strokeStyle='#523e31';c.beginPath();
  if(role==='guard'){
    c.fillStyle='#c89e67';c.moveTo(1.5,3);c.quadraticCurveTo(6,3,10.5,1.6);
    c.lineTo(10,7);c.quadraticCurveTo(9,9.5,6,11);c.quadraticCurveTo(2,9,1.5,3);
  }else if(role==='frost'){
    c.fillStyle='#a9ccd5';c.moveTo(6,1);c.lineTo(10.5,6);c.lineTo(6,11);c.lineTo(1.5,6);
  }else if(role==='rescue'){
    c.fillStyle='#a0af78';c.moveTo(1,3);c.lineTo(11,3);c.lineTo(10,8);c.lineTo(7,10);
    c.lineTo(4,8);c.lineTo(1,9);
  }else{
    c.fillStyle='#bd8267';c.moveTo(2,2);c.lineTo(10,2);c.lineTo(11,7);c.lineTo(7,7);
    c.lineTo(5,10);c.lineTo(4,7);c.lineTo(1,7);
  }
  c.closePath();c.fill();c.stroke();
  c.strokeStyle='#fbebc2';c.beginPath();
  if(role==='guard'){c.moveTo(6,4);c.lineTo(6,8);}
  else if(role==='frost'){c.moveTo(4,6);c.lineTo(8,6);c.moveTo(6,4);c.lineTo(6,8);}
  else if(role==='rescue'){c.moveTo(4,5);c.lineTo(6,7);c.lineTo(8,5);}
  else{c.moveTo(4,4.5);c.lineTo(7,4.5);}
  c.stroke();
  phase72RoleMarks.set(role,stamp);
  return stamp;
}
// Perches lie in front of and beside the coop, not across its doorway.
const PHASE72_YARD=Object.freeze([
  [49,63],[-49,63],[29,87],[-29,87],[74,47],[-74,47],
  [84,19],[-84,19],[94,-13],[-94,-13],
]);
const PHASE72_YARD_POSE={x:0,y:0,squash:0,flip:false};
function phase72YardPose(chick,low=stage4cLowFxMode||stage4e1LightRendering,reduced=!!reduceCameraMotion?.matches){
  const perch=chick.atCoop&&PHASE72_YARD[chick.phase72YardSlot];
  if(!perch)return null;
  const phase=elapsed*1.03+chick.phase72YardSlot*1.41;
  const roam=!(low||reduced||!(chick.health>0));
  const walk=roam?Math.sin(phase):0;
  const nibble=roam?Math.max(0,Math.cos(phase*.82)-.91)*.65:0;
  // Reusable draw tuple. Individual idle tempo, never a new actor or timer.
  const pose=PHASE72_YARD_POSE;
  pose.x=world.width*.18+perch[0]+walk*5;
  pose.y=world.height*.22+perch[1]+Math.abs(walk)*2+nibble*19;
  pose.squash=nibble;
  pose.flip=roam?Math.cos(phase)>0:perch[0]>0;
  return pose;
}
const stage4d2DrawChickFallback = drawChick;
drawChick = function drawStage4d2Chick(chick) {
  if (chick.lost || chick.scouting || chick.carriedBy) return;
  const yard=phase72YardPose(chick);
  const x=yard?.x??chick.x,y=yard?.y??chick.y;
  const bob = yard?0:Math.sin(chick.phase || elapsed * 5) * 1.5;
  const cultivated = Boolean(chick.cultivated);
  const awakened = Boolean(chick.awakened);
  if (cultivated) {
    context.save();
    context.strokeStyle = 'rgba(126,82,190,.68)';
    context.lineWidth = 2.2;
    context.beginPath();
    context.arc(x, y + 3, 16 + Math.sin(elapsed * 4) * 1.5, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }
  const key = awakened ? 'chickAwakened' : 'chick';
  const size = yard?25:awakened ? 33 : 29;
  const brace=!chick.atCoop&&chick.phase20FirePoseUntil>elapsed?
    Math.min(1,(chick.phase20FirePoseUntil-elapsed)/.12):0;
  const kickX=brace?(chick.phase20FireX||0)*brace:0,kickY=brace?(chick.phase20FireY||0)*brace:0;
  // A short spring on the existing sprite when safely back on its feet.
  // No collider/position change, extra draw or animation in reduced-motion.
  const relief=chick.phase72ReliefUntil-elapsed;
  const lift=relief>0&&chick.health>0&&!reduceCameraMotion?.matches&&!stage4cLowFxMode&&!stage4e1LightRendering?
    Math.sin(Math.PI*Math.min(1,relief/.6)):0;
  const flip=yard?yard.flip:chick.phase8Vx < -5;
  const stride=phase72StrideFrame(key,chick,!yard&&chick.health>0&&!brace&&!lift,11);
  if (!stage4d2DrawImage(stride,x-kickX*3,y-1+bob-kickY*1.8-lift*6,
    size*(1+brace*.04-lift*.025),size*(1-brace*.06+lift*.09-(yard?.squash||0)),kickX*-.13,flip)) stage4d2DrawChickFallback(chick);
  // Shoulder stamp follows the body, not its hitbox. Number/role text remains
  // in the roster where it can be read without covering a fight.
  if(chick.equipment?.length&&chick.health>0){
    const role=phase8CombatLoadout(chick).visualRole;
    if(role)context.drawImage(phase72RoleMark(role),x+(flip?3:-15)-kickX*3,y+1+bob-kickY*1.8-lift*6,12,12);
  }
  const freed=chick.phase72FreedUntil-elapsed;
  if(freed>0&&chick.health>0&&!yard){
    // Open brackets follow the freed bird, not the point of impact. They're
    // still readable in light mode and don't look like an immunity shield.
    const still=reduceCameraMotion?.matches||stage4cLowFxMode||stage4e1LightRendering;
    const dx=still?17:17+5*(1-Math.min(1,freed/.68));
    const tau=still?1:Math.min(1,freed/.17);
    context.save();
    context.globalAlpha*=tau;context.lineCap='round';context.lineJoin='round';
    context.beginPath();
    context.moveTo(chick.x-dx+4,chick.y-8);
    context.lineTo(chick.x-dx,chick.y-2);
    context.lineTo(chick.x-dx+3,chick.y+1);
    context.moveTo(chick.x+dx-4,chick.y-8);
    context.lineTo(chick.x+dx,chick.y-2);
    context.lineTo(chick.x+dx-3,chick.y+1);
    context.lineWidth=4.4;context.strokeStyle='#665237';context.stroke();
    context.lineWidth=2.2;context.strokeStyle='#ffe3a0';context.stroke();
    context.restore();
  }
  if ((chick.protectedFor || 0) > 0) {
    context.save();
    context.strokeStyle = 'rgba(118,188,255,.75)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y + 1, 17, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }
};

// Reweight the original hit blink into a short visible body reaction. The one
// cached sprite draw still carries the outline; no extra stroke/tint pass.
function phase20DrawFoxPose(key,fox,widthValue,heightValue,tilt,left,legacyAlpha){
  const still=fox.stunnedFor>0||fox.phase8BruteTell||fox.phase4jPickupFor>0||fox.hitFlash>0||
    PHASE72_STILL_FOX.has(fox.phase4gMode);
  const stride=phase72StrideFrame(key,fox,!still,fox.type==='brute'?23:18);
  if(!(fox.hitFlash>0&&fox.phase20Pose>0))
    return stage4d2DrawImage(stride,fox.x,fox.y,widthValue,heightValue,tilt,left,fox.hitFlash>0?legacyAlpha:1);
  const recoil=Math.min(1,fox.hitFlash/.114)*fox.phase20Pose;
  const dx=(fox.phase20PoseX||0)*recoil,dy=(fox.phase20PoseY||0)*recoil;
  return stage4d2DrawImage(key,fox.x+dx*2.2,fox.y+dy*1.35,
    widthValue*(1+recoil*.047),heightValue*(1-recoil*.065),tilt+.06*dx,left,1-recoil*.10);
}
const stage4d2DrawFoxFallback = drawFox;
drawFox = function drawStage4d2Fox(fox) {
  if (fox.dead || fox.health <= 0) return;
  const target = fox.carrying ? (fox.phase4jEscapeFacing || nearestWorldEdgeVector(fox.x, fox.y)) : fox.target || player;
  const angle = fox.carrying
    ? Math.atan2(target.y, target.x)
    : Math.atan2(target.y - fox.y, target.x - fox.x);
  const key = fox.type === 'swift' ? 'foxSwift' : fox.type === 'brute' ? 'foxBrute' : 'foxNormal';
  const widthValue = fox.type === 'brute' ? 57 : fox.type === 'swift' ? 49 : 51;
  const heightValue = fox.type === 'brute' ? 44 : 36;
  const left=Math.cos(angle)<0;
  const drawn=phase20DrawFoxPose(key,fox,widthValue,heightValue,(left?-1:1)*Math.asin(Math.sin(angle))*.28,left,.55);
  if(!drawn)stage4d2DrawFoxFallback(fox);

  // Two small tracks identify the foxes actually running on the call's
  // timer. Do not mask their hit flash, health, stun or carrying cue.
  if(!fox.carrying&&fox.phase4gHasteFor>0&&!(fox.stunnedFor>0)){
    const back=Math.cos(angle)<0?1:-1;
    context.save();context.lineCap='round';
    context.beginPath();
    context.moveTo(fox.x+back*13,fox.y+12);context.lineTo(fox.x+back*26,fox.y+15);
    context.moveTo(fox.x+back*15,fox.y+18);context.lineTo(fox.x+back*23,fox.y+20);
    context.strokeStyle='#ece3c3';context.lineWidth=4.6;context.stroke();
    context.strokeStyle='#5b7f70';context.lineWidth=2.6;context.stroke();
    context.restore();
  }

  if(!drawn)return;
  if (fox.carrying) {
    stage4d2DrawImage('chick', fox.x - Math.sin(angle) * 13, fox.y + Math.cos(angle) * 13 - 5, 25, 25, angle + Math.PI / 2);
    context.save();
    context.fillStyle = '#d84242';
    context.font = '900 17px sans-serif';
    context.textAlign = 'center';
    context.fillText('!', fox.x, fox.y - heightValue * 0.7);
    context.restore();
  }

  if (fox.stunnedFor > 0) {
    context.save();
    context.fillStyle = '#ffe66d';
    context.font = '14px sans-serif';
    context.textAlign = 'center';
    context.fillText('✦  ✦', fox.x, fox.y - heightValue * 0.65);
    context.restore();
  }

  if (fox.health < fox.maxHealth && fox.health > 0) {
    const barWidth = fox.type === 'brute' ? 42 : 34;
    roundedRectangle(fox.x - barWidth / 2, fox.y - heightValue * 0.68 - 8, barWidth, 4, 3, 'rgba(61,41,31,.25)');
    roundedRectangle(
      fox.x - barWidth / 2,
      fox.y - heightValue * 0.68 - 8,
      barWidth * clamp(fox.health / fox.maxHealth, 0, 1),
      4,
      3,
      '#e65d5d',
    );
  }
};

// A short directional cue shares the weapon feedback space below the HP bar.
// It uses the same movement intent and strike count as the actual auto-dash.
function phase13DrawSpearStep() {
  if (state !== 'playing' || player.weapon !== 'spear' || !(player.dashEvery > 0) ||
      ((player.spearThrows || 0) + 1) % player.dashEvery !== 0 ||
      (player.gunMode && phase13ReloadProgress() !== null)) return;
  const dir = getSpearDashDirection();
  context.save();
  context.translate(player.x, player.y + 42);
  context.rotate(Math.atan2(dir.y, dir.x));
  context.lineCap = context.lineJoin = 'round';
  context.beginPath();
  if (player.doubleDash) {
    context.moveTo(-11, -5); context.lineTo(-5, 0); context.lineTo(-11, 5);
  }
  context.moveTo(-2, -5); context.lineTo(4, 0); context.lineTo(-2, 5);
  context.strokeStyle = '#523c29'; context.lineWidth = 5; context.stroke();
  context.strokeStyle = '#f2d89b'; context.lineWidth = 2.6; context.stroke();
  context.restore();
}

// Render-only posture. The recovery hold is less than three 60 fps frames;
// movement, foxes, stamina/cooldowns and hits never pause.
function phase72HammerLandPose(p,d,contacts){
  p.phase72HammerPose={at:elapsed,x:d.x,angle:Math.atan2(d.y,d.x),contacts};
}
function phase72HammerVisual(p,low=stage4cLowFxMode||stage4e1LightRendering,reduced=!!reduceCameraMotion?.matches){
  if(low||reduced||state!=='playing'||p.gunMode||p.weapon!=='hammer')return null;
  const land=p.phase72HammerPose;
  const tactic=p.home72TacticCharge;
  if(!tactic&&land&&elapsed-land.at<.21){
    const fade=1-clamp((elapsed-land.at-(land.contacts?.037:0))/.17,0,1);
    return {angle:land.angle,sink:3.2*fade,lean:land.x*.11*fade,
      swing:(land.contacts?.64:.46)*fade,squash:.07*fade};
  }
  const load=tactic?clamp(1-(tactic.finish-elapsed)/.35,0,1):
    p.hammerWindup>0&&p.hammerWindupBase>0?clamp(1-p.hammerWindup/p.hammerWindupBase,0,1):null;
  if(load===null)return null;
  const aim=tactic?.aim||p.hammerDirection||p.facing;
  const lift=.28+.72*Math.sin(load*Math.PI*.5);
  return {angle:Math.atan2(aim.y,aim.x),sink:-lift*2.5,lean:-aim.x*lift*.14,
    swing:-lift*1.17,squash:-lift*.028};
}
// Draw an individual silhouette and a short local recovery for each weapon.
// The ghost rifle muzzle leaves the physical gun alone. No camera or
// position change, no effect at all for the existing reduced-motion mode.
function phase72GunVisual(p,low=stage4cLowFxMode||stage4e1LightRendering,reduced=!!reduceCameraMotion?.matches){
  const now=elapsed-p.phase15LastShotAt;
  if(!p.gunMode||state!=='playing'||low||reduced||!(now>=0&&now<.178)||
     p.phase20LastAnchorShotAt===p.phase15LastShotAt||!p.phase72GunAim)return null;
  const tail=p.gunArchetype==='shotgun'?.178:p.gunArchetype==='rifle'?.14:.106;
  const weight=(1-clamp(now/tail,0,1))**2;
  if(!weight)return null;
  const d=p.phase72GunAim;
  return {angle:Math.atan2(d.y,d.x),
    setback:weight*(p.gunArchetype==='shotgun'?6:p.gunArchetype==='rifle'?4.2:2.8),
    pitch:(d.x<0?1:-1)*weight*(p.gunArchetype==='shotgun'?.17:.11)};
}
// Register only genuine successful automatic/tactical attacks. This state is
// for drawing; collision, damage, cooldown and AI never read it.
function phase72StampCold(kind,aim,extra=false){
  if(!player||player.gunMode||state!=='playing')return;
  const sign=((player.swordRhythm||0)+(extra?1:0))%2?1:-1;
  player.phase72ColdPose={kind,weapon:player.weapon,at:elapsed,angle:Math.atan2(aim.y,aim.x),x:aim.x,sign};
}
const PHASE72_COLD_TAIL={slash:.18,intercept:.14,sweep:.23,throw:.18,thrust:.19};
function phase72ColdVisual(p,low=stage4e1LightRendering,reduced=!!reduceCameraMotion?.matches){
  const stamp=p?.phase72ColdPose,tail=PHASE72_COLD_TAIL[stamp?.kind],age=elapsed-stamp?.at;
  if(!stamp||!tail||low||reduced||state!=='playing'||p.gunMode||p.weapon!==stamp.weapon||!(age>=0&&age<tail))return null;
  const t=age/tail,swing=Math.sin(Math.PI*t),fade=(1-t)**2;
  const cut=stamp.kind==='slash'||stamp.kind==='intercept'||stamp.kind==='sweep';
  const arc=stamp.kind==='sweep'?.92:stamp.kind==='intercept'?.32:.66;
  return {kind:stamp.kind,angle:stamp.angle,
    swing:cut?stamp.sign*swing*arc:0,
    lean:cut?stamp.sign*swing*.12:stamp.x*fade*.16,
    reach:cut?2.6*fade:(stamp.kind==='thrust'?9:5)*fade,
    sink:cut?swing*.8:-fade*1.4,
    squash:cut?swing*.028:-fade*.025,
    showHeld:stamp.kind!=='throw'};
}
// The real projectile is visible while the held spear is away. A tactical
// thrust can still be shown, irrespective of the automatic throw's return.
function phase72SpearInHand(p,pose,low=stage4e1LightRendering,reduced=!!reduceCameraMotion?.matches){
  if(p.weapon!=='spear'||p.gunMode||low||reduced||state!=='playing')return true;
  if(pose)return pose.showHeld;
  return !p.spearBusy;
}

function phase72DrawHeldGun(c,kind){
  const pistol=kind==='revolver',shell=kind==='shotgun',tip=pistol?27:shell?39:43;
  c.lineJoin='round';c.lineCap='round';
  c.fillStyle='#8c6646';c.strokeStyle='#453f36';c.lineWidth=1.65;
  c.beginPath();
  if(pistol){c.moveTo(10,0);c.lineTo(20,1);c.lineTo(16,9);c.lineTo(9,9);c.lineTo(11,3);}
  else{c.moveTo(1,0);c.lineTo(15,-3);c.lineTo(27,-1);c.lineTo(27,4);c.lineTo(12,5);c.lineTo(2,7);}
  c.closePath();c.fill();c.stroke();
  c.fillStyle='#59615b';
  c.beginPath();c.moveTo(10,-4);c.lineTo(tip,-(shell?3:2));
  c.lineTo(tip,shell?3:1.7);c.lineTo(10,3);c.closePath();c.fill();c.stroke();
  c.strokeStyle='#b9a988';c.lineWidth=1;
  c.beginPath();c.moveTo(pistol?17:23,-1.7);c.lineTo(tip-3,-1.2);c.stroke();
  if(shell){c.strokeStyle='#564335';c.beginPath();c.moveTo(27,2);c.lineTo(tip-1,2);c.stroke();}
  if(pistol){c.fillStyle='#77765f';c.fillRect(13,-3,5,4);}
}
const stage4d2DrawPlayerFallback = drawPlayer;
drawPlayer = function drawStage4d2Player() {
  if (!player) return;
  const posture=phase72HammerVisual(player);
  const kick=phase72GunVisual(player);
  const cold=phase72ColdVisual(player);
  const angle=posture?.angle??kick?.angle??cold?.angle??Math.atan2(player.facing.y,player.facing.x);
  const blinkAlpha = player.invulnerableFor > 0 && Math.floor(elapsed * 14) % 2 === 0 ? 0.45 : 1;
  const bob = Math.sin(elapsed * (player.moving?.x || player.moving?.y ? 10 : 4)) * (player.moving?.x || player.moving?.y ? 1.8 : 0.7);

  const sink=posture?.sink??cold?.sink??0,squash=posture?.squash??cold?.squash??0;
  const stride=phase72StrideFrame('guardian',player,!posture&&!kick&&!cold,15);
  if (!stage4d2DrawImage(stride,player.x,player.y-2+bob+sink,
    48*(1+squash*.55),48*(1-squash),posture?.lean??cold?.lean??0,false,blinkAlpha)) {
    stage4d2DrawPlayerFallback();
    phase13DrawReload();
    phase13DrawSpearStep();
    return;
  }

  context.save();
  context.translate(player.x, player.y - 1 + bob + sink);
  context.rotate(angle);
  context.globalAlpha *= blinkAlpha;
  if (player.gunMode) {
    if(kick){context.translate(-kick.setback,0);context.rotate(kick.pitch);}
    if(phase14CoverPistol())phase14DrawCoverGun();
    else phase72DrawHeldGun(context,player.gunArchetype);
  } else {
    const weaponKey = player.weapon === 'spear' ? 'spear' : player.weapon === 'hammer' ? 'hammer' : 'sword';
    const weaponWidth = player.weapon === 'spear' ? 58 : player.weapon === 'hammer' ? 46 : 44;
    const weaponHeight = player.weapon === 'hammer' ? 34 : 18;
    if(posture){
      // The actual grip in hammer.svg is (10,37) on a 64×44 viewbox.
      // Compensate for its diagonal rest angle before applying the swing.
      context.translate(7,0);
      context.rotate(.54+posture.swing*(Math.cos(angle)>=0?1:-1));
    }
    if(cold){context.translate(cold.reach,0);context.rotate(cold.swing);}
    if (phase72SpearInHand(player,cold)&&stage4d2Ready(weaponKey)) context.drawImage(stage4d2Raster(stage4d2Sprites[weaponKey]),
      posture?-weaponWidth*10/64:4,posture?-weaponHeight*37/44:-weaponHeight/2,weaponWidth,weaponHeight);
  }
  context.restore();

  const healthRatio = clamp(player.health / player.maxHealth, 0, 1);
  roundedRectangle(player.x - 22, player.y + 27, 44, 6, 4, 'rgba(61,41,31,.22)');
  roundedRectangle(player.x - 22, player.y + 27, 44 * healthRatio, 6, 4, healthRatio > 0.35 ? '#e86464' : '#ffb23e');
  phase13DrawReload();
  phase13DrawSpearStep();
};

if (typeof drawStage4bDog === 'function') {
  const stage4d2DrawDogFallback = drawStage4bDog;
  drawStage4bDog = function drawStage4d2Dog(dog) {
    const bob = Math.sin(dog.phase || 0) * 2;
    if (!stage4d2DrawImage('brucie', dog.x, dog.y + bob, 46, 38)) stage4d2DrawDogFallback(dog);
  };
}
