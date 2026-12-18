'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const p=await b.newPage({viewport:{width:1000,height:720},offline:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const native=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:native(f);});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await p.locator('#startButton').click();
  const result=await p.evaluate(()=>{
   const fixture=(route='short',n=6)=>{
    foxes=[]; Object.assign(player,{x:1450,y:1410,health:100,maxHealth:100});
    phase5.runs=8; phase5.deliveries=n; phase5.cleanPush=0;phase5.cleanPushAt=-Infinity;
    phase5.encounter={route};phase5.carried={route};phase5.dropped=null;phase5.counterPacks=0;
    phase4f.pressure=67;phase6.tacticUntil=0;phase6.tacticImmediate=false;elapsed=70;
   };
   const sample=({kills=6,damage=0,loss=0}={})=>{
    phase4f.killed=kills;phase4f.damage=damage;phase4f.lost=loss;
    elapsed+=5;phase5AdjustPressure();
   };
   const add=(pack=1,slot=2,type='normal',first=false)=>{
    const before=foxes.length;
    if(!phase5SpawnThreat(type,true,{x:1800,y:1410},{pack,slot,type,first}))throw Error('spawn cap');
    const f=foxes.at(-1);
    return [f.phase4gKind||null,f.health,f.speed,f.xp,foxes.length-before,!!f.phase20CounterPack];
   };
   fixture();
   fixture();sample();const one=add();sample();
   const ready=phase5.cleanPush;
   const other=[add(0),add(1,2,'swift'),add(1,2,'normal',true)];
   const mark=add(), baseline=add(0), second=add(2), tells=[phase5.counterPacks,phase6.tacticMessage];
   fixture('cover');sample();sample();const cover=add(2);
   fixture();sample();sample();sample({damage:20});const hurt=add();
   fixture();sample();sample();player.health=45;const low=add();
   fixture();sample();sample();elapsed+=12;const expired=add();
   fixture('risk',3);sample();sample();const early=add();
   return {baseline,one,ready,other,mark,second,tells,cover,hurt,low,expired,early};
  });
  for(const key of ['one','second','hurt','low','expired','early'])assert.equal(result[key][0],null,JSON.stringify(result));
  assert.ok(result.other.every(v=>!v[0]));
  assert.equal(result.ready,2);
  assert.equal(result.mark[0],'charger');assert.equal(result.cover[0],'stalker');
  assert.deepEqual(result.mark.slice(1,5),result.baseline.slice(1,5));
  assert.equal(result.mark[5],true);
  assert.match(result.tells[1],/看长线/);
  assert.equal(result.tells[0],1);
  assert.deepEqual(errors,[]);
  console.log('Late reinforcements: normal HP/XP/body count, counter changes only after two clean samples, relief and cap preserved',JSON.stringify(result));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
