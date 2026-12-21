// Browser-trusted movement in a controlled final-egg setup. Not a full run.
'use strict';
const a=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1100,height:720}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
   window.directTrusted=0;
   addEventListener('keydown',e=>{if(e.isTrusted&&e.key==='a')directTrusted++;});
  });
  await p.goto(pathToFileURL(resolve(process.argv[2])).href);
  const rows=[];
  for(const params of [{speed:250,distance:710},{speed:285,distance:710},
    {speed:320,distance:830},{speed:250,distance:710,full:true},
    {speed:250,distance:710,blocked:true},{speed:285,distance:710,fillDuringTell:true}]){
   await p.evaluate(o=>{
    resetGame();state='playing';
    const home=phase5Coop();
    phase4j={...phase4j,solids:[],mud:[],bushes:[],reachable:null};
    Object.assign(player,{x:home.x+o.distance,y:home.y,speed:o.speed});
    for(let i=0;i<8;i++){const c=phase4hCreateChick();Object.assign(c,home,{atCoop:true});chicks.push(c);}
    if(phase5SafeCount()!==9)throw Error('fixture roster');
    phase5.carried=phase5.eggs.shift();
    phase5.encounter=null;spawnTimer=100;
   },params);
   await p.keyboard.down('a');
   const row=await p.evaluate(o=>{
    const home=phase5Coop(),speedCap=currentFoxLimit,reachTest=phase4jReachable;
    let cue=null,spawn=null,king=null,trailPath=null,peak=0,lastPost=false;
    if(o.full)currentFoxLimit=()=>0;
    if(o.blocked)phase4jReachable=()=>false;
    try{
     for(let i=0;state==='playing'&&i<310;i++){
      update(1/60);
      const act=homecoming72Finale;
      lastPost=!!act?.post;
      peak=Math.max(peak,foxes.length);
      if(act?.post&&cue===null){
       cue=elapsed;
       trailPath=homecoming72LaneClear(act.entry,act.flank,23)&&homecoming72LaneClear(act.flank,home,22);
       if(o.fillDuringTell)currentFoxLimit=()=>0;
      }
      if(act?.spawned&&spawn===null){
       king=act.boss;
       spawn={at:elapsed,gap:Math.hypot(player.x-king.x,player.y-king.y),
         home:Math.hypot(player.x-home.x,player.y-home.y)};
      }
     }
     return {params:o,cue,spawn,trailPath,lastPost,peak,alive:!!king&&!king.dead,won:state==='result'&&phase5SafeCount()===10,
       trusted:directTrusted};
    }finally{currentFoxLimit=speedCap;phase4jReachable=reachTest;}
   },params);
   await p.keyboard.up('a');
   rows.push(row);
  }
  console.log(JSON.stringify(rows));
  for(const [i,r] of rows.entries()){
   a.equal(r.won,true);a.equal(r.trusted,i+1);
   if(r.params.full||r.params.blocked){a.equal(r.cue,null);a.equal(r.spawn,null);}
   else if(r.params.fillDuringTell){a.ok(r.cue>0);a.equal(r.spawn,null);a.equal(r.lastPost,false);}
   else{
    a.ok(r.cue>0&&r.spawn,JSON.stringify(r));
    a.ok(r.spawn.at-r.cue>=1.12-1e-8);a.ok(r.spawn.gap>=156);a.ok(r.spawn.home>155);
    a.equal(r.trailPath,true);a.equal(r.alive,true);
   }
  }
  a.deepEqual(errors,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
