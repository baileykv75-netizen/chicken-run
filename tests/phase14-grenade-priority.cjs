'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await b.newPage({viewport:{width:390,height:844},offline:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const frame=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:frame(fn);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  await page.locator('#startButton').click();
  const outcomes=await page.evaluate(()=>{
   function fixture(kind,level=1){
    resetGame();soundEnabled=false;elapsed=15;
    const owner=chicks[0];
    owner.trainingLevel=3;
    const gear=phase5AddItem('grenade',level);
    if(!phase5EquipItem(owner,gear.uid)||!phase5DispatchChick(owner))throw Error('dispatch failed');
    Object.assign(owner,{x:1500,y:1300});
    Object.assign(player,{x:1500,y:1300});Object.assign(camera,{x:1500,y:1300});
    const make=(x,y)=>({x,y,radius:12,speed:0,health:400,maxHealth:400,
        phase4gKind:null,stunnedFor:0,hitFlash:0,type:'normal',xp:0,dead:false,carrying:null});
    const close=make(1580,1300);
    let group=[make(1712,1288),make(1740,1300),make(1716,1320),make(1744,1329)];
    let rescue=null;
    phase4j.solids=[];
    if(kind==='occluded')
      phase4j.solids=[{kind:'rock',x:1650,y:1300,r:46}];
    if(kind==='splashScreen'){
      group=[make(1727,1290),make(1768,1290),make(1780,1295)];
      phase4j.solids=[{kind:'rock',x:1747,y:1290,r:11}];
    }
    if(kind==='rescue'||kind==='occludedRescue'){
      rescue=make(1610,1110);
      rescue.carrying=phase4hCreateChick();rescue.carrying.carriedBy=rescue;
      if(kind==='occludedRescue')phase4j.solids=[{kind:'rock',x:1555,y:1205,r:27}];
    }
    if(kind==='single'||kind==='empty')group=[];
    phase4jInvalidateGeometry();
    foxes=kind==='empty'?[]:[close,...group,...(rescue?[rescue]:[])];
    const proofPoint=group[0]?{x:group[0].x,y:group[0].y}:null;
    const worked=phase5GearActive(owner,gear);
    const ping=phase5RolePings.find(p=>p.label==='爆裂榴弹 · 炸开狐群');
    return {worked,close:400-close.health,group:group.map(f=>400-f.health),
      rescue:rescue?400-rescue.health:null,credit:phase5RoleStats.damage,
      ping:!!ping,fire:phase5BurnZones.map(({x,y,r,life})=>({x,y,r,life})),point:proofPoint};
   }
   return Object.fromEntries([['pack',1],['single',1],['empty',1],['occluded',1],['splashScreen',1],
    ['rescue',1],['occludedRescue',1],['tier3',3]].map(([n,level])=>[n,fixture(n,level)]));
  });
  console.log(outcomes);
  const {pack,single,empty,occluded,splashScreen,rescue,occludedRescue,tier3}=outcomes;
  assert.deepEqual([pack.worked,pack.close,pack.group,pack.credit,pack.ping],[true,0,[26,26,26,26],104,true]);
  assert.deepEqual([single.worked,single.close,single.credit,single.ping],[true,26,26,false]);
  assert.deepEqual([empty.worked,empty.credit,empty.ping],[false,0,false]);
  assert.deepEqual([occluded.close,occluded.group,occluded.ping],[26,[0,0,0,0],false]);
  assert.deepEqual([splashScreen.close,splashScreen.group,splashScreen.ping],[26,[0,0,0],false]);
  assert.deepEqual([rescue.rescue,rescue.close,rescue.group,rescue.ping],[26,0,[0,0,0,0],false]);
  assert.deepEqual([occludedRescue.rescue,occludedRescue.group],[0,[26,26,26,26]]);
  assert.deepEqual([tier3.group,tier3.ping,tier3.fire],[[48,48,48,48],true,[{...tier3.point,r:88,life:2.8}]]);
  assert.deepEqual(errors,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
