// Phase 4D: stronger, clearer synthesized sound with a shared compressor.
let stage4dMasterGain = null;
let stage4dCompressor = null;
const stage4dSoundLevel=document.querySelector('#soundLevel');
const stage4dSoundValue=document.querySelector('#soundLevelValue');
const stage4dSoundKey='chickenRunSoundLevel';
function stage4dReadSoundLevel(){
  try{
    const raw=localStorage.getItem(stage4dSoundKey);
    if(raw!==null&&/^\d{1,3}$/.test(raw))return clamp(Math.round(Number(raw)/5)*5,10,100);
  }catch{}
  return 100;
}
let stage4dSoundPercent=stage4dReadSoundLevel();
const stage4dVolumeFactor=()=>soundEnabled ? .92*(stage4dSoundPercent/100) : 0;
function stage4dSyncSoundLevel(){
  stage4dSoundLevel.value=String(stage4dSoundPercent);
  stage4dSoundLevel.setAttribute('aria-valuetext',stage4dSoundPercent+'%'+(soundEnabled?'':'，已静音'));
  stage4dSoundValue.textContent=stage4dSoundPercent+'%';
  stage4dSoundValue.classList.toggle('is-muted',!soundEnabled);
  if(stage4dMasterGain)stage4dMasterGain.gain.value=stage4dVolumeFactor();
}
stage4dSoundLevel.addEventListener('input',()=>{
  stage4dSoundPercent=Number(stage4dSoundLevel.value);
  stage4dSyncSoundLevel();
});
stage4dSoundLevel.addEventListener('change',()=>{
  try{localStorage.setItem(stage4dSoundKey,String(stage4dSoundPercent));}catch{}
});
const stage4dUpdateMute=updateSoundButton;
updateSoundButton=function syncMuteAndLevel(){
  stage4dUpdateMute();stage4dSyncSoundLevel();
  if(!soundEnabled){stage4dCancelPendingSounds();stage72MusicStop();}
};
stage4dSyncSoundLevel();

function stage4dEnsureAudioGraph() {
  audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  if (!stage4dMasterGain) {
    stage4dCompressor = audioContext.createDynamicsCompressor();
    stage4dCompressor.threshold.value = -20;
    stage4dCompressor.knee.value = 14;
    stage4dCompressor.ratio.value = 7;
    stage4dCompressor.attack.value = 0.004;
    stage4dCompressor.release.value = 0.16;

    stage4dMasterGain = audioContext.createGain();
    stage4dMasterGain.gain.value = stage4dVolumeFactor();
    stage4dCompressor.connect(stage4dMasterGain);
    stage4dMasterGain.connect(audioContext.destination);
  }
  return audioContext;
}

playTone = function playStage4dTone(frequency = 440, duration = 0.06, volume = 0.035, type = 'sine') {
  if (!soundEnabled) return;
  try {
    const ctx = stage4dEnsureAudioGraph();
    const now = ctx.currentTime;
    const boostedVolume = clamp(volume * 1.9, 0.018, 0.13);
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(45, frequency), now);
    if (type === 'sawtooth' || type === 'square') {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(42, frequency * 0.86), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(boostedVolume, now + Math.min(0.009, duration * 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.035, duration));
    oscillator.connect(gain);
    gain.connect(stage4dCompressor);
    oscillator.start(now);
    oscillator.stop(now + Math.max(0.04, duration) + 0.015);

    if (frequency < 240 && volume >= 0.045) {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(Math.max(42, frequency * 0.52), now);
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.exponentialRampToValueAtTime(boostedVolume * 0.62, now + 0.006);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 1.15);
      sub.connect(subGain);
      subGain.connect(stage4dCompressor);
      sub.start(now);
      sub.stop(now + duration * 1.15 + 0.02);
    }
  } catch {
    // Audio must never interrupt gameplay.
  }
};

// A single short, original foley buffer shared by hammer and firearms. Do not
// draw from gameplay RNG; "sound on" must not alter a seeded expedition.
const stage72FoleyNoise=new WeakMap();
function stage72Noise(ctx){
  let buffer=stage72FoleyNoise.get(ctx);
  if(!buffer){
    buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.16),ctx.sampleRate);
    const pcm=buffer.getChannelData(0);
    let seed=1299;
    for(let i=0;i<pcm.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      pcm[i]=seed/2147483648-1;
    }
    stage72FoleyNoise.set(ctx,buffer);
  }
  return buffer;
}

function stage72HammerVoice(ctx,bus,at,kind,contacts=0){
  const isWind=kind==='wind';
  const hit=!isWind&&contacts>0;
  const body=ctx.createOscillator(),presence=ctx.createGain();
  const tail=isWind?.13:hit?.19:.11;
  body.type=isWind?'triangle':'sine';
  body.frequency.setValueAtTime(isWind?116:hit?127:94,at);
  body.frequency.exponentialRampToValueAtTime(isWind?176:hit?51:62,at+tail*.66);
  presence.gain.setValueAtTime(.0001,at);
  presence.gain.exponentialRampToValueAtTime(isWind?.034:hit?.17:.079,at+(isWind?.07:.004));
  presence.gain.exponentialRampToValueAtTime(.0001,at+tail);
  body.connect(presence);presence.connect(bus);
  body.start(at);body.stop(at+tail+.008);
  const buffer=stage72Noise(ctx);
  const grit=ctx.createBufferSource(),band=ctx.createBiquadFilter(),grain=ctx.createGain();
  grit.buffer=buffer;band.type='bandpass';band.Q.value=isWind?.9:.68;
  band.frequency.setValueAtTime(isWind?460:hit?1030:490,at);
  band.frequency.exponentialRampToValueAtTime(isWind?820:hit?340:205,at+(isWind?.085:.05));
  grain.gain.setValueAtTime(.0001,at);
  grain.gain.exponentialRampToValueAtTime(isWind?.048:hit?.24:.12,at+(isWind?.063:.002));
  grain.gain.exponentialRampToValueAtTime(.0001,at+(isWind?.115:hit?.09:.065));
  grit.connect(band);band.connect(grain);grain.connect(bus);
  grit.start(at);grit.stop(at+.13);
}
function playStage72HammerCue(kind,contacts=0){
  if(!soundEnabled||document.hidden)return;
  try{
    const ctx=stage4dEnsureAudioGraph();
    stage72HammerVoice(ctx,stage4dCompressor,ctx.currentTime,kind,contacts);
  }catch{
    // Unsupported audio must not affect damage, inputs or the cooldown.
  }
}

// Original short field foley. One reusable texture, two bounded voices
// per trigger (never per pellet or target), with contrasting silhouettes
// in time and frequency instead of different pitches of the same square wave.
const stage72ShotProfiles=Object.freeze({
  // pitch, landing pitch, body length/gain, color sweep, snap length/gain
  revolver:[310,126,.056,.058,2850,1210,.055,.30],
  cover:[490,205,.044,.049,3650,1950,.041,.26],
  rifle:[204,86,.093,.079,2180,860,.079,.33],
  anchor:[245,91,.082,.069,2620,1060,.065,.30],
  shotgun:[125,46,.145,.14,1580,390,.121,.36],
  suppress:[370,137,.067,.066,3070,880,.059,.32],
});
function stage72ShotVoice(ctx,bus,at,kind){
  const [pitch,low,bodyTime,weight,bright,dark,snapTime,bite]=stage72ShotProfiles[kind];
  const body=ctx.createOscillator(),bodyGain=ctx.createGain();
  body.type='triangle';
  body.frequency.setValueAtTime(pitch,at);
  body.frequency.exponentialRampToValueAtTime(low,at+bodyTime*.57);
  bodyGain.gain.setValueAtTime(.0001,at);
  bodyGain.gain.exponentialRampToValueAtTime(weight,at+.004);
  bodyGain.gain.exponentialRampToValueAtTime(.0001,at+bodyTime);
  body.connect(bodyGain);bodyGain.connect(bus);
  body.start(at);body.stop(at+bodyTime+.005);

  const grit=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
  grit.buffer=stage72Noise(ctx);
  filter.type='bandpass';filter.Q.value=.67;
  filter.frequency.setValueAtTime(bright,at);
  filter.frequency.exponentialRampToValueAtTime(dark,at+snapTime*.73);
  env.gain.setValueAtTime(.0001,at);
  env.gain.exponentialRampToValueAtTime(bite,at+.0017);
  env.gain.exponentialRampToValueAtTime(bite*.20,at+snapTime*.33);
  env.gain.exponentialRampToValueAtTime(.0001,at+snapTime);
  grit.connect(filter);filter.connect(env);env.connect(bus);
  grit.start(at);grit.stop(at+snapTime+.004);
}
function playStage72ShotCue(kind){
  if(!soundEnabled||document.hidden)return;
  try{
    const ctx=stage4dEnsureAudioGraph();
    stage72ShotVoice(ctx,stage4dCompressor,ctx.currentTime,kind);
  }catch{
    // Unsupported or blocked audio must not affect weapon transactions.
  }
}

// Two rising chirps, closer to a chick calling back than an item chime.
// Both are scheduled on the existing bus, so muting also cuts the tail.
function playStage72RescueCall(){
  if(!soundEnabled||document.hidden)return;
  try{
    const ctx=stage4dEnsureAudioGraph(),now=ctx.currentTime;
    for(const [offset,start,peak,end,volume] of [
      [0,710,984,851,.038],[.096,823,1190,1025,.049],
    ]){
      const at=now+offset,voice=ctx.createOscillator(),gain=ctx.createGain();
      voice.type='triangle';
      voice.frequency.setValueAtTime(start,at);
      voice.frequency.exponentialRampToValueAtTime(peak,at+.032);
      voice.frequency.exponentialRampToValueAtTime(end,at+.074);
      gain.gain.setValueAtTime(.0001,at);
      gain.gain.exponentialRampToValueAtTime(volume,at+.012);
      gain.gain.exponentialRampToValueAtTime(.004,at+.052);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.077);
      voice.connect(gain);gain.connect(stage4dCompressor);
      voice.start(at);voice.stop(at+.081);
    }
  }catch{
    // The release and its visual cue work even without Web Audio.
  }
}

// A small original home motif: two chick peeps over a wooden pluck for a
// hatch; the same interval resolves into a fuller cadence for ten safe.
function stage72HomeVoice(ctx,bus,at,victory){
  const notes=victory
    ? [[0,392,.26,.037],[.15,494,.24,.033],[.31,587,.25,.035],
       [.48,659,.22,.032],[.66,587,.21,.032],[.84,784,.54,.044],
       [.84,392,.60,.028],[.84,247,.57,.023],[.84,294,.55,.019]]
    : [[0,392,.21,.025],[.105,494,.21,.021]];
  let final=null,latest=0;
  function voice(offset,frequency,duration,volume,type,bend=1){
    const start=at+offset,end=start+duration;
    const osc=ctx.createOscillator(),env=ctx.createGain();
    osc.type=type;
    osc.frequency.setValueAtTime(frequency,start);
    if(bend!==1){
      osc.frequency.exponentialRampToValueAtTime(frequency*bend,start+duration*.33);
      osc.frequency.exponentialRampToValueAtTime(frequency*1.05,end-.008);
    }
    env.gain.setValueAtTime(.0001,start);
    env.gain.exponentialRampToValueAtTime(volume,start+.013);
    env.gain.exponentialRampToValueAtTime(.0001,end);
    osc.connect(env);env.connect(bus);
    osc.start(start);osc.stop(end+.008);
    if(end>latest){latest=end;final=osc;}
  }
  for(const note of notes)voice(...note,'triangle');
  if(!victory){
    voice(.025,750,.084,.030,'sine',1.34);
    voice(.142,855,.086,.034,'sine',1.37);
  }
  return final;
}
let stage72HomeCueBus=null;
function stage72CancelHomeCue(){
  if(!stage72HomeCueBus)return;
  stage72HomeCueBus.disconnect();
  stage72HomeCueBus=null;
}
function playStage72HomeCue(victory=false){
  if(!soundEnabled||document.hidden)return;
  try{
    const ctx=stage4dEnsureAudioGraph();
    stage72CancelHomeCue();
    const bus=ctx.createGain();
    bus.connect(stage4dCompressor);
    stage72HomeCueBus=bus;
    const tail=stage72HomeVoice(ctx,bus,ctx.currentTime,victory);
    tail.onended=()=>{if(stage72HomeCueBus===bus)stage72CancelHomeCue();};
  }catch{
    stage72CancelHomeCue();
    // Keep the result and hatch readable on browsers with no audio.
  }
}

// Short, quiet acoustic cues for decisive teammate actions. Keep the fox
// tells in the low register and avoid delayed notes or looping combat noise.
function playStage4dEscortCue(kind){
  if(kind==='guard'){
    playTone(438,.045,.016,'triangle');
    playTone(655,.075,.012,'sine');
  }else if(kind==='interrupt'){
    playTone(1120,.06,.018,'triangle');
    playTone(1660,.04,.009,'sine');
  }else if(kind==='snare'){
    playTone(555,.085,.015,'triangle');
    playTone(848,.04,.01,'sine');
  }else if(kind==='frost-bind'){
    // A quiet glass click, below interrupts and separate from fox warnings.
    playTone(930,.036,.011,'triangle');
    playTone(1370,.060,.010,'sine');
  }else if(kind==='scythe-return'){
    // Quiet two-tone scrape distinct from the louder danger cues.
    playTone(730,.055,.012,'triangle');
    playTone(395,.088,.01,'sine');
  }
}

const stage4dPendingNotes=new Set();
function stage4dCancelPendingSounds(){
  for(const handle of stage4dPendingNotes)window.clearTimeout(handle);
  stage4dPendingNotes.clear();
}
const stage4dResetCueBase=resetGame;
resetGame=function stage4dResetCueState(){
  stage4dCancelPendingSounds();stage72MusicStop(true);
  return stage4dResetCueBase();
};

function playStage4dSound(name) {
  if (!soundEnabled) return;
  const sequences = {
    panel: [[620, 0, 0.055, 0.035, 'triangle']],
    upgrade: [[660, 0, 0.075, 0.045, 'triangle'], [920, 65, 0.09, 0.04, 'sine']],
    combo: [[520, 0, 0.1, 0.05, 'triangle'], [700, 80, 0.11, 0.05, 'triangle'], [980, 165, 0.16, 0.055, 'sine']],
    wave: [[150, 0, 0.18, 0.07, 'sawtooth'], [225, 90, 0.16, 0.055, 'square']],
    level: [[760, 0, 0.09, 0.045, 'triangle'], [1020, 72, 0.14, 0.05, 'sine']],
  };
  for (const [frequency, delay, duration, volume, type] of sequences[name] || []) {
    const handle=window.setTimeout(()=>{
      stage4dPendingNotes.delete(handle);
      playTone(frequency,duration,volume,type);
    },delay);
    stage4dPendingNotes.add(handle);
  }
}

const stage4dTriggerWaveAudioBase = triggerWave;
triggerWave = function triggerStage4dWave() {
  stage4dTriggerWaveAudioBase();
  playStage4dSound('wave');
};

const stage4dShowUpgradeAudioBase = showUpgradeChoices;
showUpgradeChoices = function showStage4dUpgradeChoices() {
  stage4dShowUpgradeAudioBase();
  if (state === 'upgrading') playStage4dSound('level');
};

// Original, quiet two-stem score. Audio buffers are decoded once per audio
// context; both looping sources stay in phase and only gains change in play.
// The update loop never synthesizes notes, runs timers, or consumes game RNG.
const STAGE72_MUSIC_SOURCES=['./assets/audio/pasture.mp3','./assets/audio/pursuit.mp3'];
const stage72MusicPreference='chickenRunPastureMusic';
const stage72MusicToggle=document.querySelector('#pastureMusic');
let stage72MusicEnabled=true;
try{stage72MusicEnabled=localStorage.getItem(stage72MusicPreference)!=='0';}catch{}
stage72MusicToggle.checked=stage72MusicEnabled;
const stage72MusicBuffers=new WeakMap(),stage72MusicUnavailable=new WeakSet();
let stage72MusicLive=null,stage72MusicPending=null,stage72MusicEpoch=0,stage72MusicOffset=0;
function stage72MusicWanted(){
  return stage72MusicEnabled&&soundEnabled&&!document.hidden&&state==='playing';
}
function stage72MusicMode(){
  return phase5.carried||phase5.dropped?'pursuit':'pasture';
}
function stage72MusicDecode(ctx){
  if(!stage72MusicBuffers.has(ctx)){
    const pending=Promise.all(STAGE72_MUSIC_SOURCES.map(async url=>{
      const response=await fetch(url);
      if(!response.ok)throw Error('soundtrack unavailable');
      return ctx.decodeAudioData(await response.arrayBuffer());
    })).catch(()=>{stage72MusicUnavailable.add(ctx);return null;});
    stage72MusicBuffers.set(ctx,pending);
  }
  return stage72MusicBuffers.get(ctx);
}
function stage72MusicMix(live,mode,immediate=false){
  if(live.mode===mode&&!immediate)return;
  live.mode=mode;
  const t=live.ctx.currentTime;
  for(const [i,gain] of live.gains.entries()){
    const level=i===(mode==='pursuit'?1:0)?1:0;
    gain.gain.cancelScheduledValues(t);
    if(immediate){gain.gain.value=level;gain.gain.setValueAtTime(level,t);}
    else gain.gain.setTargetAtTime(level,t,.24);
  }
}
function stage72MusicStop(reset=false){
  if(reset===true)stage72MusicOffset=0;
  if(!stage72MusicLive&&stage72MusicPending===null)return;
  stage72MusicEpoch++;stage72MusicPending=null;
  const live=stage72MusicLive;stage72MusicLive=null;
  if(!live)return;
  try{
    const t=live.ctx.currentTime;
    if(reset!==true)stage72MusicOffset=(live.offset+Math.max(0,t-live.start))%live.duration;
    live.bus.gain.cancelScheduledValues(t);
    live.bus.gain.setTargetAtTime(0,t,.016);
    let remaining=live.sources.length;
    for(const source of live.sources){
      source.onended=()=>{source.disconnect();if(--remaining===0){live.gains.forEach(g=>g.disconnect());live.bus.disconnect();}};
      source.stop(t+.085);
    }
  }catch{try{live.bus.disconnect();live.sources.forEach(s=>s.disconnect());}catch{}}
}
function stage72MusicTick(){
  if(!stage72MusicWanted()){stage72MusicStop();return;}
  if(stage72MusicLive){stage72MusicMix(stage72MusicLive,stage72MusicMode());return;}
  // The existing Start/unmute gesture supplies the context and graph. If
  // Web Audio cannot play, remain silent rather than repeatedly waking it.
  const ctx=audioContext;
  if(stage72MusicPending!==null||!ctx||ctx.state!=='running'||stage72MusicUnavailable.has(ctx)||!stage4dCompressor)return;
  const epoch=++stage72MusicEpoch;
  stage72MusicPending=epoch;
  stage72MusicDecode(ctx).then(buffers=>{
    if(stage72MusicPending===epoch)stage72MusicPending=null;
    if(epoch!==stage72MusicEpoch||!stage72MusicWanted()||!buffers||ctx!==audioContext)return;
    const bus=ctx.createGain();
    bus.gain.value=.21;bus.connect(stage4dCompressor);
    const sources=[],gains=[];
    try{
      for(const buffer of buffers){
        const source=ctx.createBufferSource(),gain=ctx.createGain();
        source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(bus);
        sources.push(source);gains.push(gain);
      }
      const duration=Math.min(...buffers.map(b=>b.duration)),offset=stage72MusicOffset%duration,start=ctx.currentTime+.025;
      for(const source of sources)source.loopEnd=duration;
      const live={ctx,bus,sources,gains,mode:null,start,offset,duration};stage72MusicLive=live;
      stage72MusicMix(live,stage72MusicMode(),true);
      for(const source of sources)source.start(start,offset);
    }catch{
      bus.disconnect();for(const source of sources){try{source.stop();source.disconnect();}catch{}}
      stage72MusicLive=null;stage72MusicUnavailable.add(ctx);
    }
  }).catch(()=>{if(stage72MusicPending===epoch)stage72MusicPending=null;});
}
stage72MusicToggle.addEventListener('change',()=>{
  stage72MusicEnabled=stage72MusicToggle.checked;
  try{localStorage.setItem(stage72MusicPreference,stage72MusicEnabled?'1':'0');}catch{}
  if(!stage72MusicEnabled)stage72MusicStop();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stage72MusicStop();});
window.addEventListener('pagehide',stage72MusicStop);
