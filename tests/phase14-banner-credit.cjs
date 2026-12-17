'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await b.newPage({viewport:{width:390,height:844},offline:true});
  const faults=[];page.on('pageerror',e=>faults.push(e.message));
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  await page.locator('#startButton').click();
  const report=await page.evaluate(()=>{
   function fixture({mode='normal',health=490,level=1,qty=1}={}){
    resetGame();elapsed=12;soundEnabled=false;
    phase4j.solids=[];phase4jInvalidateGeometry();
    const gunner=chicks[0],flags=[];
    function issue(c,id,rank){
      c.trainingLevel=3;
      if(!phase5EquipItem(c,phase5AddItem(id,rank).uid))throw Error(id+' equip failed');
    }
    function unit(c,x,y,dispatch=true){
      if(dispatch&&!phase5DispatchChick(c))throw Error('dispatch failed');
      if(dispatch)Object.assign(c,{x,y});
      return c;
    }
    issue(gunner,'rotary',1);
    for(let i=0;i<qty;i++){
      const wing=mode==='self'?gunner:phase4hCreateChick();
      if(wing!==gunner){
       Object.assign(wing,{...phase5Coop(),atCoop:true,health:100,maxHealth:100});
       chicks.push(wing);
      }
      issue(wing,'banner',level);flags.push(wing);
    }
    unit(gunner,1500,1300);
    flags.forEach((w,i)=>{
     if(w!==gunner)unit(w,mode==='far'?1880:1470,1260+i*15,mode!=='stowed');
     if(mode==='down')w.health=0;
     if(mode==='held')w.carriedBy={};
    });
    Object.assign(player,{x:1500,y:1300});Object.assign(camera,{x:1500,y:1300});
    if(mode==='blocked'){phase4j.solids=[{kind:'rock',x:1540,y:1300,r:13}];phase4jInvalidateGeometry();}
    const f={x:1580,y:1300,radius:12,speed:0,health,maxHealth:health,stunnedFor:0,hitFlash:0,type:'normal',xp:0,dead:false,carrying:null};
    foxes=[f];const actual=phase5Deal(gunner,f,100,0);
    const r=n=>Math.round((n||0)*1e5)/1e5;
    const n=phase5RolePings.filter(x=>x.label==='战术指挥旗 · 助攻').length;
    const bank=phase10BankSquadTrip(),nothing=phase10BankSquadTrip();
    return {actual:r(actual),boost:r(phase5RoleStats.boosted),pings:n,relay:phase13TeamRelays,
      total:r(phase5RoleStats.damage),alloc:flags.map(w=>r(phase13EscortCredits.get(w)?.boosted)),
      shown:bank.includes('旗阵加伤'),secondBank:nothing,footer:phase13EscortReceipt(flags[0]||gunner)};
   }
   return {normal:fixture(),bypass:fixture({mode:'blocked'}),stowed:fixture({mode:'stowed'}),
    down:fixture({mode:'down'}),held:fixture({mode:'held'}),far:fixture({mode:'far'}),
    self:fixture({mode:'self',level:2}),stacks:fixture({level:3,qty:4}),
    partial:fixture({level:3,health:105}),overkill:fixture({level:3,health:95})};
  });
  console.log(report);
  const {normal,self,stacks,partial,overkill}=report;
  assert.deepEqual([normal.actual,normal.boost,normal.total,normal.alloc[0]],[106,6,106,6]);
  assert.equal(normal.pings,1);
  assert.equal(normal.shown,true);
  assert.equal(normal.secondBank,'');
  assert.match(normal.footer,/旗阵加伤 6/);
  assert.deepEqual([self.actual,self.boost,self.relay],[112,12,0]);
  assert.deepEqual([stacks.actual,stacks.boost,stacks.total],[170,70,170]);
  assert.deepEqual(stacks.alloc,[17.5,17.5,17.5,17.5]);
  assert.deepEqual([partial.actual,partial.boost,overkill.actual,overkill.boost],[105,5,95,0]);
  for(const [name,amount] of [['bypass',0],['stowed',100],['down',100],['held',100],['far',100]]){
   const entry=report[name];assert.equal(entry.actual,amount,name);
   assert.equal(entry.boost,0,name);assert.equal(entry.pings,0,name);assert.equal(entry.shown,false,name);
  }
  assert.deepEqual(faults,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
