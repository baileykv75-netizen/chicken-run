// Diagnostic. Drives normal movement and menu actions at accelerated simulation speed.
// Does not change player/fox/chick stats, Objective positions, cooldowns, kills or rewards.
// An open-loop scripted strategy cannot measure difficulty, real controls or human enjoyment.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const path=resolve(process.argv[2]||'chicken-run-offline.html');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const matrix=process.argv.includes('--matrix');
  const profiles=matrix?['FARM-PR-01','FARM-PR-02','FARM-WEEKEND'].flatMap(seed=>
   [['sword','rotary'],['spear','frost'],['hammer','armor']].flatMap(([weapon,gear])=>
    ['short','cover','risk'].map(route=>({seed,name:route,weapon,gear,route,high:route==='risk',tactical:true})))):[
   {seed:'FARM-PR-01',name:'稳护',weapon:'hammer',gear:'armor',high:false,tactical:true},
   {seed:'FARM-PR-01',name:'快攻',weapon:'sword',gear:'rotary',high:true},
   {seed:'FARM-PR-02',name:'稳护',weapon:'spear',gear:'frost',high:false,tactical:true},
   {seed:'FARM-PR-02',name:'快攻',weapon:'sword',gear:'rotary',high:true},
  ];
  const results=[];
  for(const profile of profiles){
    const page=await browser.newPage({offline:true});
    const errors=[];page.on('pageerror',err=>errors.push(String(err)));
    await page.goto(pathToFileURL(path).href);
    await page.fill('#phase6Seed',profile.seed);
    await page.click('[data-weapon="'+profile.weapon+'"]');
    await page.click('#startButton');
    const outcome=await page.evaluate(opt=>{
      const rng=ChickRoutes.rng(opt.seed+':pilot');
      const previousRand=Math.random;Math.random=rng;
      const take=(q)=>document.querySelector(q)?.click();
      const help=(mode)=>{
        if(!phase5NearCoop()||state!=='playing')return;
        take('#phase5ShopButton');
        if(!phase5Arsenal.shopOpen)return;
        if(mode==='starter'){
          take('[data-action="starter:'+opt.gear+'"]');
          take('[data-action^="deploy:"]');
        }else{
          const selector=mode==='recall'?'[data-action^="recall:"]':'[data-action="ration"]';
          if(document.querySelector(selector)&&!document.querySelector(selector).disabled)take(selector);
        }
        take('[data-action="close"]');
      };
      const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
      let count=0,relative,prevGoal='',last=elapsed,lastX=player.x,lastY=player.y,stuck=0,
          move={x:player.x,y:player.y,radius:player.radius, phase4jTurn:1},captures=0,wasTaken=0;
      let finalWait=-Infinity;
      help('starter');
      function readGoal(){
        const escort=chicks.find(c=>!c.lost&&!c.atCoop&&!c.carriedBy&&c.equipment?.length);
        if(phase5SafeCount()===9&&escort&&!phase5.carried&&!phase5.dropped){
          if(phase5NearCoop()){
            if(phase5WithinRecallRange(escort)){
              help('recall');if(phase5SafeCount()===10)return phase5Coop();
            }else if(!Number.isFinite(finalWait))finalWait=elapsed;
          }
          if(!opt.tactical||(!Number.isFinite(finalWait)&&escort.health>0)||elapsed-finalWait<3)return phase5Coop();
        }
        if(phase5.dropped)return phase5.dropped;
        if(phase5.carried)return phase5Coop();
        if(!opt.high&&player.health<player.maxHealth*.43&&phase5.gold>=16&&!phase5NearCoop())return phase5Coop();
        if(!opt.high&&phase5NearCoop()&&player.health<player.maxHealth*.52&&elapsed-last>1){
          help('ration');last=elapsed;
        }
        const routes=opt.route&&phase5.deliveries>=2?
          (opt.tactical&&player.health<.52*player.maxHealth?['short','cover','risk']:[opt.route,'cover','short','risk']):
          opt.high?(phase5.deliveries<2?['short','cover','risk']:['risk','cover','short']):
          (phase5.deliveries<2?['short','cover','risk']:['cover','short','risk']);
        return routes.map(r=>phase5.eggs.find(e=>e.route===r)).find(Boolean);
      }
      try {
        for(let i=0;i<13000&&state!=='result';i++){
          if(state==='upgrading'){
            const cards=[...ui.upgradeChoices.querySelectorAll('.upgrade-choice')];
            const focus=[
              ...(player.health<player.maxHealth*.50?['health']:[]),
              ...(foxes.some(f=>f.carrying)?['brucie']:[]),
              'sword-ring','hammer-sky','spear-sun','knife-shield','brucie',
              ...(player.armor<.25?['armor']:[]),'break-cauldron','end-cold-weapons',
              'rate','spear-volley','sword-double','hammer-force','damage','armor','health'
            ];
            const choice=(opt.tactical?focus.map(id=>cards.find(c=>c.dataset.upgrade===id)).find(Boolean):null)||cards[0];
            if(!choice)break;choice.click();continue;
          }
          if(state!=='playing')break;
          if(i%6===0||!relative){
            relative=readGoal();
            if(!relative)break;
            const tag=relative.id||'coop';
            if(tag!==prevGoal){move.phase4jPath=move.phase4jWaypoint=null;prevGoal=tag}
            move.x=player.x;move.y=player.y;
          }
          const chick=chicks.find(c=>c.carriedBy&&!c.lost);
          if(!opt.high&&chick&&distance(chick,player)<400)relative=chick.carriedBy;
          move.x=player.x;move.y=player.y;
          let target=relative;
          if(!opt.high&&phase5.carried?.route==='cover'&&relative===phase5Coop())target=relative;
          let direction=phase4jSteer(move,target.x,target.y);
          if(stuck>22){move.phase4jTurn*=-1;move.phase4jPath=move.phase4jWaypoint=null;stuck=0}
          // The joystick accepts a normalized movement vector; no direct position mutation.
          joystick.x=direction.x;joystick.y=direction.y;
          update(.033);count++;
          const n=chicks.filter(c=>c.carriedBy).length;
          if(n>wasTaken)captures+=n-wasTaken;
          wasTaken=n;
          if(Math.hypot(player.x-lastX,player.y-lastY)<.6)stuck++;else stuck=0;
          lastX=player.x;lastY=player.y;
        }
        return {
          profile:opt.name,seed:opt.seed,weapon:opt.weapon,gear:opt.gear,
          result:state==='result'?(phase5SafeCount()===10?'win':'loss'):'incomplete',
          safe:phase5SafeCount(),taken:captures, damage:phase5RunStats.heaviestHit,
          dropped:phase5RunStats.eggDrops,routes:phase5RunStats.routes,
          rescues:phase5RunStats.rescued+phase5RunStats.revives,
          roles:{...phase5RoleStats},hits:phase5RunStats.hits||{},tells:phase5RunStats.foxTells||{},escortHits:phase5RunStats.chickStrikes||{},health:Math.round(player.health),
          seconds:Math.round(elapsed),ticks:count,terminal:[Math.round(player.x),Math.round(player.y)]};
      } finally {Math.random=previousRand;joystick.x=joystick.y=0;}
    },profile);
    assert.deepEqual(errors,[]);
    results.push(outcome);console.log(JSON.stringify(outcome));
    await page.close();
  }
  assert(results.some(r=>r.result==='win'),'script must complete at least one run');
  if(matrix){
   for(const weapon of ['sword','spear','hammer'])assert(results.some(r=>r.weapon===weapon&&r.result==='win'),'matrix needs a completed '+weapon+' run');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
