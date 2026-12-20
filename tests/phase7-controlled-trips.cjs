// Controlled third-expedition comparison plus a late-run trace. Uses normal movement at accelerated speed.
// The controlled switch uses the existing equipment functions at the same coop return.
// Does not change player/fox positions, damage rolls, kills or rewards.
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
  const base={seed:process.env.PAIRED_SEED||'FARM-PR-01',name:'same-build',weapon:'sword',gear:process.env.PAIRED_GEAR||'armor',high:true,stopAtThree:true};
  const profiles=[
   {...base, route:'cover'},
   {...base, route:'risk'},
   {...base, route:'risk',compareGear:base.gear==='armor'?'rotary':'armor'},
   {seed:'FARM-PR-01',name:'late-recall',weapon:'hammer',gear:'armor',high:false},
  ];
  const results=[];
  for(const profile of profiles){
    const page=await browser.newPage({offline:true});
    const errors=[];page.on('pageerror',err=>errors.push(String(err)));
    await page.goto(pathToFileURL(path).href);
    await page.fill('#phase6Seed',profile.seed);
    await page.click('[data-weapon="'+profile.weapon+'"]');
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
          const button=document.querySelector(selector);
          if(mode==='recall'){
            late.recallClicks++;
            if(button&&!button.disabled)late.enabled++;
          }
          if(button&&!button.disabled)take(selector);
        }
        take('[data-action="close"]');
      };
      take('#startButton');
      const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
      let count=0,relative,prevGoal='',last=elapsed,lastX=player.x,lastY=player.y,stuck=0,
          move={x:player.x,y:player.y,radius:player.radius, phase4jTurn:1},captures=0,wasTaken=0;
      const trail=[];
      let paidAt=-1,careCount=0;
      let departure=null, previousRun=0, before=false, newCoopState='', lastWarn='', trip3Damage=0, trip3Warnings=0;
      let late={hits:0,coopTicks:0,recallClicks:0, enabled:0,lastDistance:null,states:{}};
      help('starter');

      function readGoal(){
        if(phase5SafeCount()===9&&chicks.some(c=>!c.lost&&!c.atCoop&&!c.carriedBy&&c.equipment?.length)){
          if(phase5NearCoop()){help('recall');if(state!=='playing')return null}
          return phase5Coop();
        }
        if(phase5.dropped)return phase5.dropped;
        const injured=chicks.find(c=>!c.lost&&!c.atCoop&&phase5ChickItems(c).length);
        // Common treatment and recovery before choosing a route keep the
        // paired fixtures comparable without inventing health or gold.
        if(opt.high&&phase5.deliveries<2&&injured&&player.health>player.maxHealth*.43&&
           distance(injured,player)<325&&(injured.carriedBy||injured.health<=0))return injured.carriedBy||injured;
        if(phase5.carried)return phase5Coop();
        if(opt.high&&phase5.deliveries>0&&phase5.deliveries<=2&&paidAt!==phase5.deliveries&&
           injured&&injured.health>0&&injured.health<injured.maxHealth*.70&&phase5NearCoop()){
          if(!phase5WithinRecallRange(injured)&&distance(injured,player)<420)return phase5Coop();
          const cost=phase10FieldCareCost(injured);
          if(cost&&phase5.gold>=cost){
            take('#phase5ShopButton');take('[data-action="care:'+injured.id+'"]');take('[data-action="close"]');
            paidAt=phase5.deliveries;careCount++;
          }
        }
        if(!opt.high&&player.health<player.maxHealth*.43&&phase5.gold>=16&&!phase5NearCoop())return phase5Coop();
        if(!opt.high&&phase5NearCoop()&&player.health<player.maxHealth*.52&&elapsed-last>1){
          help('ration');last=elapsed;
        }
        if(phase5.deliveries===2&&!before&&opt.stopAtThree){
          if(!phase5NearCoop())return phase5Coop();
          const unit=injured;
          if(!unit)throw Error('Controlled comparison lost its escort before departure');
          if(unit.carriedBy)return unit.carriedBy;
          if(!phase5RecallChick(unit)){
            if(elapsed>38)throw Error('Controlled comparison escort never reached coop');
            return phase5Coop();
          }
          before=true;
          const old=phase5ChickItems(unit)[0];
          if(opt.compareGear){
            // Same play before the branch point. Use inventory APIs in this
            // isolated test so gear availability/spending does not confound the fight.
            const extra=phase5AddItem(opt.compareGear);
            if(!phase5SwapGear(unit,extra.uid,old.uid))throw Error('Cannot equip matched comparison item');
          }
          phase5DispatchChick(unit);
          departure={x:Math.round(player.x),y:Math.round(player.y),hp:Math.round(player.health),
            elapsed:Math.round(elapsed*100)/100,gold:phase5.gold,id:unit.id};
        }
        if(opt.stopAtThree&&phase5.deliveries===2){
          return phase5.eggs.find(e=>e.route===opt.route);
        }
        const routes=opt.high?(phase5.deliveries<2?['short','cover','risk']:['risk','cover','short']):
          (phase5.deliveries<2?['short','cover','risk']:['cover','short','risk']);
        return routes.map(r=>phase5.eggs.find(e=>e.route===r)).find(Boolean);
      }
      try {
        for(let i=0;i<13000&&state!=='result';i++){
          if(state==='upgrading'){
            const choice=document.querySelector('#upgradeChoices button, #upgradeChoices [role="button"]');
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
          let direction=!target.carriedBy&&target.health===0&&distance(target,player)<45?{x:0,y:0}:phase4jSteer(move,target.x,target.y);
          if(stuck>22){move.phase4jTurn*=-1;move.phase4jPath=move.phase4jWaypoint=null;stuck=0}
          // The joystick accepts a normalized movement vector; no direct position mutation.
          joystick.x=direction.x;joystick.y=direction.y;
          const hp0=player.health,n0=phase5SafeCount();
          const d0=phase5RunStats.eggDrops;
          update(.033);count++;
          const nearHome=phase5NearCoop();
          const safe=phase5SafeCount();
          const now=Math.round(elapsed*100)/100;
          const kind=(name,value)=>{if(trail.length<45)trail.push([now,name,value]);};
          if(phase5.runs!==previousRun){previousRun=phase5.runs;if(previousRun>=3)kind('pickup',phase5.carried?.route)}
          if(phase5.runs>=3&&phase5.encounter?.warning&&lastWarn!==phase5.runs+':'+phase5.encounter.next){
            lastWarn=phase5.runs+':'+phase5.encounter.next;kind('warning',phase5.encounter.next);
            if(phase5.runs===3)trip3Warnings++;
          }
          if(phase5.runs>=3&&player.health<hp0){
            kind('hit',Math.round(hp0-player.health));
            if(phase5.runs===3)trip3Damage+=hp0-player.health;
          }
          if(d0!==phase5RunStats.eggDrops)kind('drop',phase5RunStats.eggDrops);
          if(safe!==n0)kind('delivered',safe);
          if(safe===9||n0===9){
            const team=chicks.filter(c=>!c.atCoop&&phase5ChickItems(c).length>0);
            const unit=team.find(c=>!c.lost&&!c.carriedBy);
            const range=unit?distance(unit,player):null;
            late.lastDistance=range===null?null:Math.round(range);
            const condition=unit?(range<=260?'within-range':'out-of-range'):
              (team.some(u=>u.carriedBy)?'captured':team.some(u=>u.lost)?'lost':'no-equipped-escort');
            late.states[condition]=(late.states[condition]||0)+1;
            if(nearHome)late.coopTicks++;
            if(player.health<hp0)late.hits++;
            const logKey=[nearHome,condition].join('/');
            if(logKey!==newCoopState){newCoopState=logKey;kind('late-'+logKey,late.lastDistance)}
          }
          if(opt.stopAtThree&&phase5.deliveries>=3)break;
          const n=chicks.filter(c=>c.carriedBy).length;
          if(n>wasTaken)captures+=n-wasTaken;
          wasTaken=n;
          if(Math.hypot(player.x-lastX,player.y-lastY)<.6)stuck++;else stuck=0;
          lastX=player.x;lastY=player.y;
        }
        return {
          profile:opt.name,seed:opt.seed,weapon:opt.weapon,gear:opt.compareGear||opt.gear,route:opt.route,departure,late,trail,
          trip3:{damage:Math.round(trip3Damage),warnings:trip3Warnings},
          result:opt.stopAtThree&&phase5.deliveries>=3?'trip-complete':state==='result'?(phase5SafeCount()===10?'win':'loss'):'incomplete',
          safe:phase5SafeCount(),taken:captures, damage:phase5RunStats.heaviestHit,
          dropped:phase5RunStats.eggDrops,routes:phase5RunStats.routes,
          rescues:phase5RunStats.rescued+phase5RunStats.revives,careCount,
          roles:{...phase5RoleStats},seconds:Math.round(elapsed),ticks:count};
      } finally {Math.random=previousRand;joystick.x=joystick.y=0;}
    },profile);
    assert.deepEqual(errors,[]);
    results.push(outcome);console.log(JSON.stringify(outcome));
    await page.close();
  }
  assert.deepEqual(results[0].departure,results[1].departure,'route comparison must start from identical state');
  assert.deepEqual(results[1].departure,results[2].departure,'gear comparison must start from equivalent state');
  assert(results[0].departure,'controlled trips must reach the branch point');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
