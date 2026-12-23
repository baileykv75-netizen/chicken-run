// Stage 4E.1 performance pass: lower mobile raster cost and avoid needless DOM/effect work.
const stage4e1TouchDevice = isTouchDevice();
const stage4e1VisualKey = 'chicken-run-light-rendering';
const stage4e1VisualToggle = document.getElementById('lightEffects');
let stage4e1LightRendering = false;
let stage4e1AutoScale = false;
// Desktop filtering can be the bottleneck at DPR 1 even when there are no
// pixels left to shed. Keep the raster resolution, warnings and art intact.
let stage72SmoothingLow=false,stage72SmoothTime=0,stage72SmoothCount=0,stage72SmoothMisses=0;
let stage72SmoothSlowWindows=0,stage72SmoothFastWindows=0;
function stage72ResetSmoothingWindows(){
  stage72SmoothTime=stage72SmoothCount=stage72SmoothMisses=0;
  stage72SmoothSlowWindows=stage72SmoothFastWindows=0;
}
function stage72ApplySmoothing(){
  const quality=stage4e1LightRendering||stage4e1AutoScale||stage4e1TouchDevice||stage72SmoothingLow?'medium':'high';
  if(context.imageSmoothingQuality!==quality)context.imageSmoothingQuality=quality;
}
function stage72ObserveSmoothing(ms,active){
  if(!active||document.hidden||stage4e1TouchDevice||stage4e1LightRendering||!(ms>0&&ms<1100)){
    if(stage72SmoothCount||stage72SmoothSlowWindows||stage72SmoothFastWindows)stage72ResetSmoothingWindows();
    return;
  }
  // Bound a single hitch and require two sustained half-second windows.
  // Recovery requires six genuinely smooth windows, so filtering doesn't
  // bounce between adjacent frames. No change to the simulation or DPR.
  stage72SmoothTime+=Math.min(ms,50);
  stage72SmoothCount++;
  if(ms>=25)stage72SmoothMisses++;
  if(stage72SmoothTime<500||stage72SmoothCount<8)return;
  const ratio=stage72SmoothMisses/stage72SmoothCount,avg=stage72SmoothTime/stage72SmoothCount;
  stage72SmoothSlowWindows=ratio>=.45&&avg>22.5?stage72SmoothSlowWindows+1:0;
  stage72SmoothFastWindows=ratio<=.08&&avg<20?stage72SmoothFastWindows+1:0;
  stage72SmoothTime=stage72SmoothCount=stage72SmoothMisses=0;
  if(!stage72SmoothingLow&&stage72SmoothSlowWindows>=2||stage72SmoothingLow&&stage72SmoothFastWindows>=6){
    stage72SmoothingLow=!stage72SmoothingLow;
    stage72ResetSmoothingWindows();stage72ApplySmoothing();
  }
}
let stage4e1FrameTime = 0, stage4e1SlowFrames = 0, stage4e1Samples = 0;
let stage4e1SlowWindows = 0, stage4e1SmoothWindows = 0;
try { stage4e1LightRendering = localStorage.getItem(stage4e1VisualKey) === '1'; } catch (_) {
  // Sandboxed and private offline sessions can still use the toggle.
}
if (stage4e1VisualToggle) {
  stage4e1VisualToggle.checked = stage4e1LightRendering;
  stage4e1VisualToggle.addEventListener('change', () => {
    stage4e1LightRendering = stage4e1VisualToggle.checked;
    stage4e1AutoScale = false;
    stage72SmoothingLow=false;stage72ResetSmoothingWindows();
    stage4e1ResetFrameWindows();
    try { localStorage.setItem(stage4e1VisualKey, stage4e1LightRendering ? '1' : '0'); } catch (_) {}
    resizeCanvas();
    lastPaintState = null;
  });
}

const phase72ViewToggle=document.querySelector('#phase72WideView');
if(phase72ViewToggle){
  phase72ViewToggle.checked=phase72WideView;
  phase72ViewToggle.addEventListener('change',()=>{
    phase72WideView=phase72ViewToggle.checked;
    try{localStorage.setItem(PHASE72_VIEW_STORAGE,phase72WideView?'1':'0');}catch(_){}
    // Resize updates visual bounds; do not snap or change the logical spawn
    // viewport. A paused scene is repainted with the selected perspective.
    resizeCanvas();
    if(camera.zoom===camera.spawnZoom){camera.x=camera.spawnX;camera.y=camera.spawnY;clampCamera();}
    lastPaintState=null;
  });
}
function stage4e1ResetFrameWindows() {
  stage4e1FrameTime = stage4e1SlowFrames = stage4e1Samples = 0;
  stage4e1SlowWindows = stage4e1SmoothWindows = 0;
}

function stage4e1ApplyRasterScale() {
  const maximumScale = stage4e1LightRendering || stage4e1AutoScale ? 1 : stage4e1TouchDevice ? 1.5 : 2;
  const nextScale = Math.min(window.devicePixelRatio || 1, maximumScale);
  const pixelsWide = Math.round(width * nextScale);
  const pixelsHigh = Math.round(height * nextScale);
  if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
  if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
  deviceScale = nextScale;
  context.setTransform(deviceScale, 0, 0, deviceScale, 0, 0);
  context.imageSmoothingEnabled = true;
  stage72ApplySmoothing();
}

// Missed display frames, not simulation dt (which is capped). Use two
// sustained windows to lower pixel density and six smooth windows to recover.
// Never change world size, camera bounds, combat ticks, or the saved preference.
function stage4e1ObserveFrame(ms, active) {
  stage72ObserveSmoothing(ms,active);
  if (!active || document.hidden || stage4e1LightRendering ||
      !(ms > 0 && ms < 1100) || (window.devicePixelRatio || 1) <= 1) {
    if (stage4e1Samples || stage4e1SlowWindows || stage4e1SmoothWindows) stage4e1ResetFrameWindows();
    return;
  }
  // Consecutive visible 250–500 ms frames mean severe load, not an
  // interruption. Give each a bounded vote so one hitch cannot flip quality.
  stage4e1FrameTime += Math.min(ms,200);
  stage4e1Samples++;
  if (ms >= 38) stage4e1SlowFrames++;
  const severe = stage4e1FrameTime >= 120 * stage4e1Samples;
  if (stage4e1FrameTime < 940 || stage4e1Samples < (severe ? 8 : 12)) return;
  const slow = stage4e1SlowFrames / stage4e1Samples;
  // Screen rates near 30 Hz aren't a stall; don't degrade at steady 33 ms and
  // don't bounce back to quality while a slow device is still at its limit.
  const average = stage4e1FrameTime / stage4e1Samples;
  stage4e1SlowWindows = slow >= .55 ? stage4e1SlowWindows + 1 : 0;
  stage4e1SmoothWindows = slow <= .08 && average < 23 ? stage4e1SmoothWindows + 1 : 0;
  stage4e1FrameTime = stage4e1SlowFrames = stage4e1Samples = 0;
  if (!stage4e1AutoScale && stage4e1SlowWindows >= 2 ||
      stage4e1AutoScale && stage4e1SmoothWindows >= 6) {
    stage4e1AutoScale = !stage4e1AutoScale;
    stage4e1ResetFrameWindows();
    stage4e1ApplyRasterScale();
  }
}

resizeCanvas = function resizeStage4e1Canvas() {
  width = window.innerWidth;
  height = window.innerHeight;
  stage4e1ApplyRasterScale();
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  updateWorldSize();
  clampCamera();
};

const stage4e1UpdateHudBase = updateHud;
let stage4e1LastHudUpdate = -Infinity;
let stage4e1LastLevel = -1;
let stage4e1LastDanger = -1;
let stage4e1LastAlive = -1;
let stage4e1LastWeapon = '';

updateHud = function updateStage4e1ThrottledHud(force = false) {
  if (!player) {
    stage4e1UpdateHudBase();
    return;
  }

  let alive = 0;
  for (const chick of chicks) {
    if (!chick.lost) alive += 1;
  }

  const now = performance.now();
  const urgent = force ||
    state !== 'playing' ||
    player.level !== stage4e1LastLevel ||
    dangerLevel !== stage4e1LastDanger ||
    alive !== stage4e1LastAlive ||
    player.weapon !== stage4e1LastWeapon;

  if (!urgent && now - stage4e1LastHudUpdate < 100) return;

  stage4e1LastHudUpdate = now;
  stage4e1LastLevel = player.level;
  stage4e1LastDanger = dangerLevel;
  stage4e1LastAlive = alive;
  stage4e1LastWeapon = player.weapon;
  stage4e1UpdateHudBase();
};

const stage4e1AddParticlesBase = addParticles;
addParticles = function addStage4e1AdaptiveParticles(x, y, symbol, count = 4) {
  const heavyLoad = stage4e1LightRendering || stage4e1AutoScale || stage4cLowFxMode ||
    (stage4e1TouchDevice && (foxes.length >= 18 || spearShots.length >= 4));

  if (!heavyLoad) {
    stage4e1AddParticlesBase(x, y, symbol, count);
    return;
  }

  let allowed = count;
  if (symbol === '✦' || symbol === '💨') allowed = Math.min(1, count);
  else if (symbol === '💥') allowed = Math.min(3, count);
  else allowed = Math.min(2, count);

  if (allowed > 0) stage4e1AddParticlesBase(x, y, symbol, allowed);
};

// Apply the reduced mobile pixel ratio immediately; future resize events use this override too.
resizeCanvas();
