'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},offline:true,isMobile:true,hasTouch:true});
  const faults=[];p.on('pageerror',e=>faults.push(e.message));
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.tap('#startButton');
  const t=await p.evaluate(()=>{
    const home=phase5Coop();
    const scout=(slot=2)=>({x:home.x+980,y:home.y,radius:13,speed:155,health:150,maxHealth:150,dead:false,
      type:'normal',phase5Ambush:true,phase6Run:42,phase6Order:{slot,role:'flank',gapSide:-1}});
    phase4j.mud=[];phase4j.solids=[{kind:'rock',x:home.x+879,y:home.y,r:34}];
    phase4j.reachable=phase4jNavBuild();
    Object.assign(player,{x:home.x+785,y:home.y});
    Object.assign(phase5,{runs:42,deliveries:6,carried:{route:'cover'}});
    let f=scout(), reported=null;
    const go=fox=>phase4jSteer(fox,player.x,player.y);
    const first=go(f);
    const blind=first.x===0&&first.y===0;
    const wouldEnd=f.phase6BlindUntil;
    elapsed=wouldEnd-.02; const before=go(f);
    const full=before.x===0&&before.y===0&&!f.phase6Post;
    // Long-range navigation already holds a clear first waypoint. The route
    // will be skipped at exactly the blind boundary without an explicit handoff.
    f.phase8Nav={tx:player.x,ty:player.y,when:elapsed,distance:195**2,path:[{x:f.x,y:f.y+55},{x:f.x-25,y:f.y+70}]};
    elapsed=wouldEnd+.01;
    const seek=go(f),post=f.phase6Post;
    const tell=phase6.tacticMessage.includes('绕掩体')&&Math.abs(seek.y)>.6;
    const doesNotWarp=f.x===home.x+980&&f.y===home.y;
    if(post){
      for(let i=0;i<21;i++){
       const d=go(f);phase4jMoveEntity(f,f.x+d.x*f.speed*.033,f.y+d.y*f.speed*.033,f.radius);
       elapsed+=.033;
      }
      reported={shift:Math.round(Math.hypot(f.x-(home.x+980),f.y-home.y)),still:f.phase6Post===post,
        onExpectedSide:Math.sign(f.y-home.y)===Math.sign(post.y-home.y),x:post.x,y:post.y};
    }
    const saved=player.y;player.y-=99;go(f);
    const fixed=f.phase6Post===post;
    elapsed=(post?.until||elapsed)+.01;go(f);const expires=!f.phase6Post;
    player.y=saved;
    for(let i=0;i<6;i++){elapsed+=.35;go(f);}
    const once=!f.phase6Post;
    function attempt({slot=2,early=false,step=0,drop=false,chick=false}){
      elapsed+=5;phase5.deliveries=early?4:6;phase5.carried={route:'cover'};
      const a=scout(slot);if(chick)a.target={x:player.x,y:player.y};
      go(a);elapsed=a.phase6BlindUntil+.01;player.y+=step;
      if(drop){phase5.dropped=phase5.carried;phase5.carried=null;}
      go(a);phase5.dropped=null;player.y-=step;return !a.phase6Post;
    }
    const early=attempt({early:true}),other=attempt({slot:1}),left=attempt({step:100}),drop=attempt({drop:true}),chick=attempt({chick:true});
    return {blind,full,tell,doesNotWarp,reported,fixed,expires,once,early,other,left,drop,chick};
  });
  const {reported,...flags}=t;
  assert.deepEqual(flags,Object.fromEntries(Object.keys(flags).map(k=>[k,true])));
  assert(reported.shift>=70&&reported.still&&reported.onExpectedSide,JSON.stringify(t));
  assert.deepEqual(faults,[]);
  console.log(t);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
