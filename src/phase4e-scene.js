// Phase 4E: illustrated farm scenery and lightweight danger tinting.
const stage4eSceneSources = {
  bush: './assets/scenery/bush.svg',
  coop: './assets/scenery/coop.svg',
  coopYard: './assets/scenery/coop-yard.svg',
  pond: './assets/scenery/pond.svg',
  hay: './assets/scenery/hay-bale.svg',
  fence: './assets/scenery/fence.svg',
};

const stage4eSceneImages = Object.create(null);
for (const [key, source] of Object.entries(stage4eSceneSources)) {
  const image = new Image();
  image.decoding = 'async';
  image.src = source;
  stage4eSceneImages[key] = image;
}

function stage4eSceneReady(key) {
  const image = stage4eSceneImages[key];
  return Boolean(image?.complete && image.naturalWidth > 0);
}

function stage4eDrawSceneImage(key, x, y, widthValue, heightValue, rotation = 0, alpha = 1) {
  if (!stage4eSceneReady(key)) return false;
  context.save();
  context.translate(x, y);
  if (rotation !== 0) context.rotate(rotation);
  if (alpha !== 1) context.globalAlpha *= alpha;
  context.drawImage(stage4d2Raster(stage4eSceneImages[key]), -widthValue / 2, -heightValue / 2, widthValue, heightValue);
  context.restore();
  return true;
}

const stage4eGrassTile = document.createElement('canvas');
stage4eGrassTile.width = 96;
stage4eGrassTile.height = 96;
const stage4eGrassContext = stage4eGrassTile.getContext('2d');
// A single small, seamlessly repeated watercolor-paper tile. All brushwork
// is baked once, never drawn as per-frame particles or gameplay decorations.
// Wrap the low-contrast washes across boundaries so no square edges appear.
{
  const g=stage4eGrassContext, size=stage4eGrassTile.width;
  let seed=0x1b932d73;
  const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  function wrapped(x,y,paint){
    for(const ox of [-size,0,size])for(const oy of [-size,0,size]){
      g.save();g.translate(x+ox,y+oy);paint();g.restore();
    }
  }
  for(let i=0;i<11;i++){
    const x=roll()*size,y=roll()*size,rx=7+roll()*13,ry=4+roll()*7,a=(roll()-.5)*1.7;
    wrapped(x,y,()=>{
      g.rotate(a);
      const ink=g.createRadialGradient(0,0,0,0,0,rx);
      ink.addColorStop(0,i%3===0?'rgba(239,220,163,.10)':'rgba(75,107,65,.075)');
      ink.addColorStop(1,'rgba(119,143,82,0)');
      g.scale(1,ry/rx);g.fillStyle=ink;g.beginPath();g.arc(0,0,rx,0,Math.PI*2);g.fill();
    });
  }
  // Paper fibres and a handful of uneven rooted grass leaves. These are
  // deliberately much quieter than actual loot, terrain edges or warnings.
  for(let i=0;i<69;i++){
    const x=roll()*size,y=roll()*size,w=.6+roll()*1.1,h=.35+roll()*.7;
    wrapped(x,y,()=>{g.fillStyle=i%3?'rgba(245,236,203,.10)':'rgba(65,93,55,.075)';g.fillRect(0,0,w,h);});
  }
  for(const [x,y,angle,h] of [[12,63,-.35,5],[44,24,.4,5.9],[73,81,-.15,4.8],[88,15,.3,5.4],[34,76,.12,3.4],[67,47,-.5,3.8]]){
    wrapped(x,y,()=>{
      g.rotate(angle);g.lineCap='round';
      g.strokeStyle='rgba(59,95,57,.22)';g.lineWidth=1.45;
      g.beginPath();g.moveTo(0,h);g.quadraticCurveTo(-.4,h*.4,-2.8,0);
      g.moveTo(0,h);g.quadraticCurveTo(1.4,h*.36,3.4,.6);g.stroke();
      g.strokeStyle='rgba(222,219,157,.24)';g.lineWidth=.9;
      g.beginPath();g.moveTo(0,h-.6);g.quadraticCurveTo(.6,h*.35,.4,-1);g.stroke();
    });
  }
}
const stage4eGrassPattern = context.createPattern(stage4eGrassTile, 'repeat');

let stage4eGradientCache = null;
let stage4eGradientCacheKey = '';

function stage4eBackgroundGradient(pressure) {
  const pressureStep = Math.round(pressure * 20) / 20;
  const key = `${world.width}:${world.height}:${pressureStep}`;
  if (stage4eGradientCache && stage4eGradientCacheKey === key) return stage4eGradientCache;

  const gradient = context.createLinearGradient(0, 0, 0, world.height);
  gradient.addColorStop(0, `hsl(${93 - pressureStep * 9} 35% ${70 - pressureStep * 5}%)`);
  gradient.addColorStop(1, `hsl(${104 - pressureStep * 7} 32% ${59 - pressureStep * 5}%)`);
  stage4eGradientCache = gradient;
  stage4eGradientCacheKey = key;
  return gradient;
}

// Grass repeats horizontally; bake the gradient and texture into one 96-unit
// strip, not a 4200 x 3300 world bitmap. Split tall strips for mobile canvas
// limits. Only the palette and pixel density invalidate this tiny static layer.
let stage4eGround = null;
function stage4ePaintGround(pressure, left, top, right, bottom) {
  const scale = deviceScale * camera.zoom > 1.25 ? 2 : 1;
  const gradient = stage4eBackgroundGradient(pressure);
  const step = stage4eGrassTile.width;
  if (!stage4eGround || stage4eGround.scale !== scale || stage4eGround.gradient !== gradient) {
    const strips = [];
    for (let y = 0; y < world.height; y += 1920) {
      const h = Math.min(1920, world.height - y);
      const image = document.createElement('canvas');
      image.width = step * scale;
      image.height = h * scale;
      const pen = image.getContext('2d', {alpha:false});
      if (!pen) return false;
      pen.setTransform(scale, 0, 0, scale, 0, -y * scale);
      pen.fillStyle = gradient;
      pen.fillRect(0, y, step, h);
      if (stage4eGrassPattern) {
        pen.fillStyle = stage4eGrassPattern;
        pen.fillRect(0, y, step, h);
      }
      strips.push({image, y, h});
    }
    stage4eGround = {scale, gradient, strips};
  }
  context.save();
  context.imageSmoothingEnabled = false;
  for (const {image, y, h} of stage4eGround.strips) {
    if (y + h <= top || y >= bottom) continue;
    for (let x = Math.floor(left / step) * step; x < right; x += step) {
      context.drawImage(image, x, y, step, h);
    }
  }
  context.restore();
  return true;
}

function stage4eVisibleBounds(margin = 160) {
  const halfWidth = width / (2 * camera.zoom) + margin;
  const halfHeight = height / (2 * camera.zoom) + margin;
  return {
    left: camera.x - halfWidth,
    right: camera.x + halfWidth,
    top: camera.y - halfHeight,
    bottom: camera.y + halfHeight,
  };
}

function stage4eDrawVisibleFences(bounds) {
  if (!stage4eSceneReady('fence')) return;
  const spacing = 190;
  const horizontalStart = Math.max(0, Math.floor(bounds.left / spacing) * spacing);
  const horizontalEnd = Math.min(world.width, bounds.right + spacing);

  if (bounds.top < 96) {
    for (let x = horizontalStart; x <= horizontalEnd; x += spacing) {
      stage4eDrawSceneImage('fence', x + spacing / 2, 43, spacing + 10, 62);
    }
  }
  if (bounds.bottom > world.height - 96) {
    for (let x = horizontalStart; x <= horizontalEnd; x += spacing) {
      stage4eDrawSceneImage('fence', x + spacing / 2, world.height - 43, spacing + 10, 62, Math.PI);
    }
  }

  const verticalStart = Math.max(0, Math.floor(bounds.top / spacing) * spacing);
  const verticalEnd = Math.min(world.height, bounds.bottom + spacing);
  if (bounds.left < 96) {
    for (let y = verticalStart; y <= verticalEnd; y += spacing) {
      stage4eDrawSceneImage('fence', 43, y + spacing / 2, spacing + 10, 62, Math.PI / 2);
    }
  }
  if (bounds.right > world.width - 96) {
    for (let y = verticalStart; y <= verticalEnd; y += spacing) {
      stage4eDrawSceneImage('fence', world.width - 43, y + spacing / 2, spacing + 10, 62, -Math.PI / 2);
    }
  }
}

const stage4eDrawBackgroundFallback = drawBackground;
drawBackground = function drawStage4eBackground() {
  if (!player && state !== 'menu') {
    stage4eDrawBackgroundFallback();
    return;
  }

  const danger = typeof dangerLevel === 'number' ? dangerLevel : 1;
  const pressure = clamp((danger - 1) / 10, 0, 1);
  const bounds = stage4eVisibleBounds();
  const visibleLeft = Math.max(0, bounds.left);
  const visibleRight = Math.min(world.width, bounds.right);
  const visibleTop = Math.max(0, bounds.top);
  const visibleBottom = Math.min(world.height, bounds.bottom);
  const visibleWidth = Math.max(0, visibleRight - visibleLeft);
  const visibleHeight = Math.max(0, visibleBottom - visibleTop);

  if (visibleWidth <= 0 || visibleHeight <= 0) return;

  context.save();
  context.beginPath();
  context.rect(visibleLeft, visibleTop, visibleWidth, visibleHeight);
  context.clip();

  // The original clip and scenery lookahead stay intact. The tiled ground
  // and flower strokes need only cover the actual canvas, plus the maximum
  // camera shake in world units and a small fractional-pixel guard.
  const screen = stage4eVisibleBounds((Math.max(0, cameraShake) + 4) / camera.zoom);
  const tileLeft = Math.max(visibleLeft, screen.left);
  const tileTop = Math.max(visibleTop, screen.top);
  const tileRight = Math.min(visibleRight, screen.right);
  const tileBottom = Math.min(visibleBottom, screen.bottom);
  if (tileLeft < tileRight && tileTop < tileBottom &&
      !stage4ePaintGround(pressure, tileLeft, tileTop, tileRight, tileBottom)) {
    context.fillStyle = stage4eBackgroundGradient(pressure);
    context.fillRect(visibleLeft, visibleTop, visibleWidth, visibleHeight);
    if (stage4eGrassPattern) {
      context.fillStyle = stage4eGrassPattern;
      context.fillRect(visibleLeft, visibleTop, visibleWidth, visibleHeight);
    }
  }

  context.save();
  context.globalAlpha = 0.28;
  context.strokeStyle = '#e6c58b';
  context.lineWidth = 82;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(world.width * 0.03, world.height * 0.53);
  context.bezierCurveTo(
    world.width * 0.26,
    world.height * 0.34,
    world.width * 0.68,
    world.height * 0.7,
    world.width * 0.97,
    world.height * 0.47,
  );
  context.stroke();
  context.globalAlpha = 0.12;
  context.strokeStyle = '#9f713f';
  context.lineWidth = 5;
  context.setLineDash([13, 20]);
  context.stroke();
  context.restore();

  const safeX = world.width / 2;
  const safeY = world.height / 2;
  if (
    safeX + 285 >= bounds.left && safeX - 285 <= bounds.right &&
    safeY + 210 >= bounds.top && safeY - 210 <= bounds.bottom
  ) {
    context.save();
    context.fillStyle = 'rgba(255,241,174,.18)';
    context.beginPath();
    context.ellipse(safeX, safeY, 285, 210, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  const sceneItems = [
    ['coop', world.width * 0.18, world.height * 0.22, 185, 143],
    ['pond', world.width * 0.75, world.height * 0.28, 225, 141],
  ];
  for (const [key, x, y, itemWidth, itemHeight] of sceneItems) {
    if (x + itemWidth < bounds.left || x - itemWidth > bounds.right || y + itemHeight < bounds.top || y - itemHeight > bounds.bottom) continue;
    if(key==='coop')stage4eDrawSceneImage('coopYard',x,y,280,250);
    const drawn = stage4eDrawSceneImage(key, x, y, itemWidth, itemHeight);
    if (!drawn) {
      if (key === 'coop') drawCoop();
      else drawPond();
    }
  }

  const hayPositions = [
    [world.width * 0.22, world.height * 0.67, -0.08],
    [world.width * 0.78, world.height * 0.62, 0.05],
    [world.width * 0.64, world.height * 0.82, -0.12],
    [world.width * 0.36, world.height * 0.38, 0.1],
    [world.width * 0.83, world.height * 0.42, -0.04],
  ];
  for (const [x, y, rotation] of hayPositions) {
    if (x < bounds.left - 80 || x > bounds.right + 80 || y < bounds.top - 60 || y > bounds.bottom + 60) continue;
    if (!stage4eDrawSceneImage('hay', x, y, 92, 61, rotation)) {
      context.save();
      context.translate(x, y);
      roundedRectangle(-24, -14, 48, 28, 8, '#e9bd4d');
      context.restore();
    }
  }

  stage4eDrawVisibleFences(bounds);

  context.save();
  context.globalAlpha = 0.48;
  const decorationStep = stage4cLowFxMode || foxes.length >= 20 ? 2 : 1;
  for (let index = 0; index < decorations.length; index += decorationStep) {
    const decoration = decorations[index];
    const extent = decoration.size + 8; // includes the optional flower stem
    if (decoration.x < bounds.left || decoration.x > bounds.right || decoration.y < bounds.top || decoration.y > bounds.bottom ||
        decoration.x + extent < screen.left || decoration.x - extent > screen.right ||
        decoration.y + extent < screen.top || decoration.y - extent > screen.bottom) continue;
    context.fillStyle = decoration.variant > 0.66 ? '#fff2ad' : decoration.variant > 0.33 ? '#f3a9c0' : '#d6e98e';
    context.beginPath();
    context.arc(decoration.x, decoration.y, decoration.size, 0, Math.PI * 2);
    context.fill();
    if (!stage4cLowFxMode && decoration.size > 3.3) {
      context.strokeStyle = 'rgba(74,112,57,.5)';
      context.lineWidth = 1.2;
      context.beginPath();
      context.moveTo(decoration.x, decoration.y + decoration.size);
      context.lineTo(decoration.x - 1, decoration.y + decoration.size + 7);
      context.stroke();
    }
  }
  context.restore();

  if (pressure > 0.02) {
    context.fillStyle = `rgba(92,48,76,${0.025 + pressure * 0.09})`;
    context.fillRect(visibleLeft, visibleTop, visibleWidth, visibleHeight);
  }

  context.restore();
};

const stage4eUpdateHudBase = updateHud;
let stage4ePaintedDanger;
updateHud = function updateStage4eHud() {
  stage4eUpdateHudBase();
  const danger = typeof dangerLevel === 'number' ? dangerLevel : 1;
  if (stage4ePaintedDanger === danger) return;
  stage4ePaintedDanger = danger;
  document.documentElement.style.setProperty('--danger-pressure', String(clamp((danger - 1) / 10, 0, 1)));
  if (ui.waveNotice) ui.waveNotice.dataset.danger = String(danger);
};
// Prime only the bounded sprite cache while the start screen is idle. Loading
// or starting immediately still uses the normal lazy path; no timer competes
// with live input, and no part of the world or its RNG is touched here.
if (typeof window.requestIdleCallback === 'function') {
  const queue = [
    stage4d2Sprites.guardian, stage4d2Sprites.chick, stage4eSceneImages.coop,
    stage4d2Sprites.foxNormal, stage4d2Sprites.foxSwift, stage4d2Sprites.egg, stage4eSceneImages.coopYard,
    stage4d2Sprites.sword, stage4d2Sprites.spear, stage4d2Sprites.hammer,
    stage4eSceneImages.bush, stage4eSceneImages.hay, stage4eSceneImages.pond,
    stage4eSceneImages.fence,
  ];
  const warmRanchArt = deadline => {
    if (state !== 'menu' || document.hidden || !queue.length) return;
    if (deadline.timeRemaining() >= 7) {
      const image = queue.shift();
      if (image.complete && image.naturalWidth) stage4d2Raster(image);
    }
    if (queue.length) window.requestIdleCallback(warmRanchArt);
  };
  window.addEventListener('load', () => {
    if (state === 'menu' && !document.hidden) window.requestIdleCallback(warmRanchArt);
  }, {once:true});
}
