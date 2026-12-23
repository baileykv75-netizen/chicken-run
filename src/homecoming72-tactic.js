// One optional, positional action on top of automatic attacks and followers.
const home72TacticButton=document.querySelector('#home72Tactic');
const home72TacticLabel=home72TacticButton.querySelector('strong');
const home72TacticStatus=home72TacticButton.querySelector('small');
const HOME72_TACTICS={
  sword:{name:'开路斩',detail:'朝移动方向横扫，推开前方追兵',cooldown:7},
  spear:{name:'穿阵刺',detail:'朝移动方向突进；岩石和倒木仍会挡路',cooldown:8},
  hammer:{name:'震地',detail:'短暂蓄力后震开近身追兵，能打断蓄势',cooldown:9},
  gun:{name:'掩护射击',detail:'耗一发弹药，压住前方正在蓄势的一只狐狸',cooldown:10},
};
const home72TacticKind=()=>player?.gunMode?'gun':player?.weapon;
const home72TacticReloading=()=>player.phase10Ammo===0&&elapsed<(player.phase10ReloadAt||0);
const home72TacticOpen=()=>state==='playing'&&player?.health>0&&
  !phase5Arsenal.shopOpen&&ui.buildPanel.classList.contains('hidden');
const home72TacticLive=f=>!f.dead&&f.health>0;
const home72TacticWindup=f=>!f.carrying&&phase5Windup(f)&&f.phase4gKind!=='boss';
const home72TacticAim=()=>{
  const move=getMovementInput();
  return Math.hypot(move.x,move.y)>.08?normalized(move.x,move.y):player.lastMoveDirection||player.facing;
};
function home72TacticPush(f,d,amount){
  if(f.dead||f.carrying||f.phase4gKind==='boss')return;
  const r=f.radius||15;
  for(let n=0;n<amount;n+=5){
    if(!phase4jClear(f.x+d.x*5,f.y+d.y*5,r))break;
    f.x+=d.x*5;f.y+=d.y*5;
  }
}
function home72TacticBreak(f){
  if(!home72TacticWindup(f))return false;
  if(f.phase8BruteTell){
    f.phase8BruteReady=elapsed+(f.phase8BruteTell.profile||PHASE8_BRUTE).recovery;
    f.phase8BruteTell=null;
  }else{
    f.phase4gMode='recover';f.phase4gClock=0;f.phase4gCooldown=Math.max(f.phase4gCooldown||0,2.6);
    f.phase4gTelegraph=null;f.phase4gChargeStart=null;f.phase8PounceTarget=null;
  }
  phase13EscortOpening(f,null,Math.max(f.phase5OpeningUntil||0,elapsed+.72),null);
  return true;
}
function home72TacticHit(fox,dir,{damage,push,stun,interrupt=false}){
  const boss=fox.phase4gKind==='boss';
  if(interrupt)home72TacticBreak(fox);
  const before=fox.health;
  damageFox(fox,damage*(boss ? .55 : 1),dir,0,boss?0:fox.carrying&&!interrupt?Math.min(stun,.09):stun);
  home72TacticPush(fox,dir,push);
  return fox.health<before;
}
function home72TacticSpend(kind){
  player.home72TacticAt=elapsed+HOME72_TACTICS[kind].cooldown;
  home72TacticSay();
}
function home72TacticSay(){
  const kind=home72TacticKind(),data=HOME72_TACTICS[kind],available=home72TacticOpen();
  const hidden=!data||!available;
  if(home72TacticButton.hidden!==hidden)home72TacticButton.hidden=hidden;
  if(!data||!available)return;
  const seconds=Math.max(0,Math.ceil((player.home72TacticAt||0)-elapsed));
  const reloading=kind==='gun'&&home72TacticReloading();
  const status=player.home72TacticCharge?'蓄力':seconds?seconds+' 秒':reloading?'装填中':'就绪';
  if(home72TacticLabel.textContent!==data.name){
    home72TacticLabel.textContent=data.name;
    home72TacticButton.title=data.detail+'（Q）';
    home72TacticButton.setAttribute('aria-label',data.name+'（Q）：'+data.detail);
  }
  if(home72TacticStatus.textContent!==status)home72TacticStatus.textContent=status;
  const disabled=seconds>0||reloading||!!player.home72TacticCharge;
  if(home72TacticButton.disabled!==disabled)home72TacticButton.disabled=disabled;
}
function home72TacticCast(){
  if(!home72TacticOpen()||elapsed<(player.home72TacticAt||0)||player.home72TacticCharge)return false;
  const kind=home72TacticKind();
  if(!HOME72_TACTICS[kind])return false;
  const d=home72TacticAim(),angle=Math.atan2(d.y,d.x),x=player.x,y=player.y;
  if(kind==='hammer'){
    player.home72TacticCharge={finish:elapsed+.35,aim:d};
    playStage72HammerCue('wind');
  }else if(kind==='spear'){
    let travel=0;
    // Short samples stop at the first obstacle: no axis slide or wall skipping.
    const reach=phase4jMudAt(x,y)?72:108;
    for(let n=6;n<=reach;n+=6){
      if(!phase4jClear(x+d.x*n,y+d.y*n,player.radius))break;
      travel=n;
    }
    if(travel<24){
      if(elapsed>=(player.home72BlockedCue||0)){
        player.home72BlockedCue=elapsed+.36;
        playTone(106,.075,.019,'triangle');
      }
      return false;
    }
    const endX=x+d.x*travel,endY=y+d.y*travel;
    const targets=foxes.filter(f=>home72TacticLive(f)&&
      (f.x-x)*d.x+(f.y-y)*d.y>=0&&
      pointSegmentDistance(f.x,f.y,x,y,endX,endY)<(f.radius||13)+10&&
      phase4jLineClear(x,y,f.x,f.y,6))
      .sort((a,b)=>(a.x-x)**2+(a.y-y)**2-((b.x-x)**2+(b.y-y)**2)).slice(0,4);
    for(const f of targets)home72TacticHit(f,d,{damage:14,push:13,stun:.22});
    player.x=endX;player.y=endY;player.facing=d;
    phase72StampCold('thrust',d);
    phase4lEmit('spear',x+d.x*travel*.40,y+d.y*travel*.40,{radius:travel*.55,angle,intensity:1.2});
    playTone(347,.095,.034,'triangle');
  }else if(kind==='sword'){
    const targets=foxes.filter(f=>{
      if(!home72TacticLive(f))return false;
      const dx=f.x-x,dy=f.y-y,gap=Math.hypot(dx,dy);
      return gap<=115&&(gap<20||dx*d.x+dy*d.y>gap*.50)&&phase4jLineClear(x,y,f.x,f.y,5);
    }).sort((a,b)=>(a.x-x)**2+(a.y-y)**2-((b.x-x)**2+(b.y-y)**2)).slice(0,5);
    for(const f of targets){
      const dir=normalized(f.x-x,f.y-y);
      home72TacticHit(f,dir,{damage:16,push:36,stun:.35});
    }
    phase72StampCold('sweep',d);
    phase4lEmit('slash',x+d.x*18,y+d.y*18,{radius:96,angle,intensity:1.18});
    playTone(427,.105,.034,'triangle');
  }else{
    const kit=phase10GunKit();
    if(home72TacticReloading())return false;
    let target=null,dist=230;
    for(const f of foxes){
      if(!home72TacticLive(f)||!home72TacticWindup(f))continue;
      const dx=f.x-x,dy=f.y-y,len=Math.hypot(dx,dy);
      if(len>=dist||dx*d.x+dy*d.y<=len*.40||!phase4jLineClear(x,y,f.x,f.y,5))continue;
      target=f;dist=len;
    }
    if(!target){
      if(elapsed>=(player.home72BlockedCue||0)){player.home72BlockedCue=elapsed+.36;playTone(106,.075,.019,'triangle');}
      return false;
    }
    const dir=normalized(target.x-x,target.y-y);
    // Same ammo/reload pool as automatic fire; the round buys time, not damage.
    const remaining=player.phase10Ammo||kit.rounds;
    player.phase10Ammo=remaining-1;
    player.phase15LastShotAt=elapsed;
    player.phase72GunAim=dir;
    if(player.phase10Ammo===0){
      player.phase10ReloadAt=elapsed+kit.reload;
      if(phase14CoverPistol())player.phase14CoverReady=false;
    }
    home72TacticBreak(target);
    target.stunnedFor=Math.max(target.stunnedFor||0,.25);
    phase4lEmit('shot',x,y,{angle:Math.atan2(dir.y,dir.x),radius:38});
    phase4lEmit('hit',target.x,target.y,{radius:27});
    playStage72ShotCue('suppress');
  }
  home72TacticSpend(kind);
  return true;
}
function home72TacticLand(){
  if(!player?.home72TacticCharge||elapsed+1e-6<player.home72TacticCharge.finish)return;
  const aim=player.home72TacticCharge.aim||player.facing;
  player.home72TacticCharge=null;
  if(!home72TacticOpen()||home72TacticKind()!=='hammer')return;
  const x=player.x,y=player.y;
  const targets=foxes.filter(f=>home72TacticLive(f)&&(f.x-x)**2+(f.y-y)**2<=128**2&&phase4jLineClear(x,y,f.x,f.y,5))
    .sort((a,b)=>(a.x-x)**2+(a.y-y)**2-((b.x-x)**2+(b.y-y)**2)).slice(0,7);
  let contacts=0;
  for(const f of targets)
    if(home72TacticHit(f,normalized(f.x-x,f.y-y),{damage:19,push:39,stun:.56,interrupt:true}))contacts++;
  phase72HammerLandPose(player,aim,contacts);
  phase4lEmit('slam',x,y,{radius:128,intensity:contacts?1.22:1});
  playStage72HammerCue('land',contacts);
  if(contacts&&!stage4cLowFxMode&&!stage4e1LightRendering&&!reduceCameraMotion?.matches)cameraShake=Math.max(cameraShake,3);
}
const home72TacticUpdateBase=update;
update=function updateHome72Tactic(dt){
  home72TacticUpdateBase(dt);
  if(home72TacticOpen())home72TacticLand();
  home72TacticSay();
};
const home72TacticHudBase=updateHud;
updateHud=function updateHome72TacticHud(force){
  home72TacticHudBase(force);
  home72TacticSay();
};
const home72TacticDrawBase=drawWorld;
drawWorld=function drawHome72Tactic(){
  home72TacticDrawBase();
  const charge=player?.home72TacticCharge;
  if(!charge||!home72TacticOpen())return;
  const t=clamp(1-(charge.finish-elapsed)/.35,0,1);
  context.save();
  context.translate(player.x,player.y);
  context.globalAlpha=.52+t*.28;
  context.strokeStyle='#f3d099';context.lineWidth=2.5;
  context.beginPath();context.ellipse(0,2,128,128,0,0,2*Math.PI);context.stroke();
  context.strokeStyle='#fff3c4';context.lineWidth=4;
  context.beginPath();context.ellipse(0,2,128,87,0,-Math.PI/2,-Math.PI/2+2*Math.PI*t);context.stroke();
  context.restore();
};
window.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.isComposing||event.key.toLowerCase()!=='q'||event.ctrlKey||event.altKey||event.metaKey||
     event.target?.isContentEditable||event.target?.closest?.('input,textarea,select,[contenteditable]')||!home72TacticOpen())return;
  event.preventDefault();
  if(!event.repeat)home72TacticCast();
});
home72TacticButton.addEventListener('click',home72TacticCast);
