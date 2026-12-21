'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
   const p=await browser.newPage({offline:true});
   const faults=[],network=[];
   p.on('pageerror',e=>faults.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2])).href);
   await p.locator('#startButton').click();
   await p.waitForFunction(()=>stage4d2Ready('guardian'));
   const result=await p.evaluate(()=>{
     const gunShapes=[],poses=[];
     const make=dx=>({x:1400+dx,y:1300,radius:12,speed:0,health:10000,maxHealth:10000,stunnedFor:0,hitFlash:0,
        type:'normal',xp:1,dead:false,carrying:null});
     phase4j.solids=[];phase4jInvalidateGeometry();soundEnabled=false;
     for(const [weapon,kind] of [['sword','revolver'],['spear','rifle'],['hammer','shotgun']]){
       elapsed+=20;
       Object.assign(player,{weapon,x:1400,y:1300,speed:205,gunMode:false,facing:{x:0,y:-1}});
       activateGunWorldline();
       foxes=[make(115)];const ammo=player.phase10Ammo;
       const before=phase72GunVisual(player,false,false);
       const fired=performGunAttack();
       const first=phase72GunVisual(player,false,false);
       const precise=[player.x,player.y,player.speed,player.phase10Ammo];
       const motionOff=phase72GunVisual(player,false,true)===null&&phase72GunVisual(player,true,false)===null;
       elapsed+=.075;
       const faded=phase72GunVisual(player,false,false);
       elapsed+=.15;
       const finished=phase72GunVisual(player,false,false);
       foxes=[];const noTarget=performGunAttack();
       const noFalse=phase72GunVisual(player,false,false);
       // Read the actual silhouette pixels, not the profile constants.
       const canvas=Object.assign(document.createElement('canvas'),{width:60,height:27}),ctx=canvas.getContext('2d');
       ctx.translate(5,10);phase72DrawHeldGun(ctx,kind);
       const data=ctx.getImageData(0,0,60,27).data;
       let xmax=0,ink=0;
       for(let y=0;y<27;y++)for(let x=0;x<60;x++)if(data[(y*60+x)*4+3]>180){xmax=Math.max(x,xmax);ink++;}
       gunShapes.push({kind,xmax,ink});
       poses.push({kind,before,first,faded,finished,fired,ammo,precise,noTarget,noFalse,motionOff});
     }
     player.phase15LastShotAt=elapsed;player.phase20LastAnchorShotAt=elapsed;
     const ghost=phase72GunVisual(player,false,false);
     return {gunShapes,poses,ghost};
   });
   for(const q of result.poses){
     assert(q.fired&&!q.before&&!q.finished&&!q.noTarget&&!q.noFalse&&q.motionOff,q.kind);
     assert.equal(q.first.angle,0);
     assert(q.faded?.setback>0&&q.faded.setback<q.first.setback,q.kind);
     assert.deepEqual(q.precise,[1400,1300,205,q.ammo-1],q.kind);
   }
   assert(result.poses[2].first.setback>result.poses[1].first.setback&&result.poses[1].first.setback>result.poses[0].first.setback);
   assert(result.gunShapes[0].xmax<result.gunShapes[2].xmax&&result.gunShapes[2].xmax<result.gunShapes[1].xmax);
   assert.deepEqual(faults,[]);assert.deepEqual(network,[]);assert.equal(result.ghost,null);
   console.log('Distinct firearm silhouettes, true-discharge recoil, quiet anchor, no pose on failed shot or reduced motion.',result);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
