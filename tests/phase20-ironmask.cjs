'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
   const p=await b.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   await p.locator('#startButton').click();
   const proof=await p.evaluate(()=>{
     const m=PHASE20_MASK,home=phase5Coop();
     const egg={route:'short'},far=()=>{
       for(let r=510;r<1050;r+=55)for(let k=0;k<24;k++){
         const angle=k*Math.PI/12;
         player.x=home.x+r*Math.cos(angle);player.y=home.y+r*Math.sin(angle);
         if(phase4jClear(player.x,player.y,player.radius)&&phase20MaskPlan())return;
       }
       throw Error('No free approach for fixed hazard fixture');
     };
     phase5.carried=egg;phase5.runs=5;phase5.deliveries=4;far();
     phase20MaskStep();const early=phase20Mask.attack===null;
     phase5.deliveries=5;player.x=home.x+21;player.y=home.y;
     phase20MaskStep();const near=phase20Mask.attack===null;
     elapsed+=.4;phase5.runs++;far();
     const px=player.x,py=player.y,hp=player.health,existing=foxes.length;
     phase20MaskStep();const a=phase20Mask.attack;
     if(!a)throw Error('Late carrier did not cause a tell');
     const lane=[a.x,a.y,a.vx,a.vy,a.length];
     const lineProtected=phase4jLineClear(a.x,a.y,a.x+a.vx*a.length,a.y+a.vy*a.length,21);
     const nearest=nearestLivingFox(400);
     const excludes=foxes.length===existing&&!foxes.includes(a)&&nearest!==a;
     elapsed=a.at+m.tell-.001;phase20MaskStep();
     const visibleAndSafe=phase6.tacticMessage.includes('铁面狐')&&player.health===hp&&a.body===0;
     phase6Tactic('头狐蓄力 · 横移躲开扇面',1.4,true);phase6UIFrame();
     const overlapReadable=phase6Legend.textContent.includes('铁面狐');
     phase5.carried=null;phase5.dropped={x:px+25,y:py,route:'short'};phase6UIFrame();
     const stillLiveAfterDrop=phase6Legend.textContent.includes('铁面狐');
     phase5.carried=egg;phase5.dropped=null;player.x=px;player.y=py;
     elapsed=a.at+m.tell+m.dash+.01;phase20MaskStep();
     const damaged=hp-player.health;phase6UIFrame();
     const otherWarningResumes=phase6Legend.textContent.includes('头狐蓄力');
     elapsed+=.2;phase20MaskStep();const once=phase20Mask.hits===1&&player.health===hp-damaged;
     elapsed+=20;phase20MaskStep();phase20MaskStep();
     const noRepeat=phase20Mask.attack===null;
     phase5.runs++;far();phase20MaskStep();const b=phase20Mask.attack;
     player.x=b.x+b.vx*132-b.vy*68;player.y=b.y+b.vy*132+b.vx*68;
     elapsed=b.at+m.tell+m.dash+m.exit+.05;phase20MaskStep();
     const dodged=phase20Mask.dodges===1&&phase20Mask.hits===1&&phase20Mask.attack===null;
     const eggKept=phase5.carried===egg&&!phase5.dropped;
     // Keep the real obstacle bins/LOS. Put a rock immediately beyond
     // where an open lane would point; the start is still fully visible.
     phase4j.solids=[];phase4j.bushes=[];far();
     const open=phase20MaskPlan(),r=16,edge=255;
     const rock={kind:'rock',r,x:open.x+open.vx*edge,y:open.y+open.vy*edge};
     phase4j.solids=[rock];
     const clip=phase20MaskPlan();
     const clipped=clip&&clip.length<open.length&&clip.length>=206&&
       phase4jClear(clip.x+clip.vx*clip.length,clip.y+clip.vy*clip.length,m.radius)&&
       !phase4jClear(clip.x+clip.vx*(clip.length+8),clip.y+clip.vy*(clip.length+8),m.radius);
     phase5.runs++;elapsed+=12;phase20MaskStep();
     const laneAtTell=phase20Mask.attack;
     if(!laneAtTell)throw Error('Expected clipped visible tell');
     player.x=rock.x+open.vx*(r+player.radius+3);player.y=rock.y+open.vy*(r+player.radius+3);
     const parkHealth=player.health;
     elapsed+=m.tell+m.dash+m.exit+.02;phase20MaskStep();
     const protectedBehindRock=player.health===parkHealth&&laneAtTell.body===clip.length;
     phase4j.solids=[];far();
     phase5.carried={route:'cover'};
     phase4j.bushes=[{x:player.x,y:player.y,r:45}];
     const brushConceals=phase20MaskPlan()===null;
     phase5.carried={route:'short'};
     const notGlobalImmunity=Boolean(phase20MaskPlan());
     resetGame();
     return {early,near,lane,lineProtected,excludes,visibleAndSafe,overlapReadable,stillLiveAfterDrop,otherWarningResumes,damaged,once,noRepeat,dodged,
       clipped,protectedBehindRock,brushConceals,notGlobalImmunity,clipLengths:[open.length,clip?.length],clean:phase20Mask.tells===0&&phase20Mask.trip===-1,eggKept};
   });
   for(const k of ['early','near','lineProtected','excludes','visibleAndSafe','overlapReadable','stillLiveAfterDrop','otherWarningResumes','once','noRepeat','dodged','clean','eggKept','clipped','protectedBehindRock','brushConceals','notGlobalImmunity'])assert.ok(proof[k],k);
   assert.ok(proof.damaged>=7&&proof.damaged<=32,proof.damaged);
   assert.deepEqual(errors,[]);
   console.log('Iron-mask: late carry only, same fixed clipped lane, no auto-target, warning first, one hit, side dodge, reset',proof);
   await p.close();
   await require('./phase20-mask-mobile.fixture.cjs')(b,pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   await require('./phase20-hunt-mode.fixture.cjs')(b,pathToFileURL(resolve(process.argv[2]||'index.html')).href);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
