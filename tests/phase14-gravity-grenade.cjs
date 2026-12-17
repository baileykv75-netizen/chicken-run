'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:390,height:844}});
  await page.addInitScript(()=>{const frame=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:frame(fn);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  await page.locator('#startButton').click();
  const report=await page.evaluate(()=>{
   function trial(mode){
    resetGame();soundEnabled=false;elapsed=20;
    Object.assign(player,{x:1000,y:1050});
    const emitter=chicks[0],burst=mode==='same'?emitter:phase4hCreateChick();
    if(burst!==emitter){chicks.push(burst);burst.atCoop=true;}
    const gravity=phase5AddItem('gravity'),grenade=phase5AddItem('grenade');
    if(!phase5EquipItem(emitter,gravity.uid)||!phase5EquipItem(burst,grenade.uid)||!phase5DispatchChick(emitter)||
      burst!==emitter&&!phase5DispatchChick(burst))throw Error('two real loadout slots');
    Object.assign(emitter,{x:1000,y:1160});
    Object.assign(burst,{x:1000,y:1000});
    const make=(x,health=200)=>({x,y:1000,radius:12,speed:0,health,maxHealth:health,
        phase4gKind:null,stunnedFor:0,hitFlash:0,type:'normal',xp:0,dead:false,carrying:null});
    const center=make(1160);
    const other=make(mode==='inside'?1225:1253);
    foxes=[center,other];
    phase4j.solids=[];phase4j.mud=[];phase4jInvalidateGeometry();
    const orig=other.x;
    let used=false;
    if(mode!=='noPull')used=phase5GearActive(emitter,gravity);
    const shifted=other.x;
    if(mode==='stale')elapsed+=1/60;
    if(mode==='stowed')emitter.atCoop=true;
    if(mode==='walled'){
      phase4j.solids=[{kind:'rock',x:1180,y:1000,r:12}];
      phase4jInvalidateGeometry();
    }
    const hit=phase5GearActive(burst,grenade);
    const amount=200-other.health;
    const first=phase13TeamRelays;
    const report=phase13LastRelay;
    const signal=phase5RolePings.some(r=>r.label==='爆裂榴弹 · 聚阵接力');
    if(mode==='paired'){
      // A second volley on the same foxes cannot reuse the consumed pull.
      other.x=shifted;center.x=1160;phase5GearActive(burst,grenade);
    }
    return {used,orig,shifted,hit,amount,first,report,signal,final:phase13TeamRelays};
   }
   return Object.fromEntries(['paired','same','stale','inside','stowed','walled','noPull'].map(m=>[m,trial(m)]));
  });
  console.log(JSON.stringify(report));
  const yes=report.paired;
  assert.ok(yes.orig-yes.shifted>=6);
  assert.deepEqual([yes.used,yes.hit,yes.amount,yes.first,yes.signal,yes.final,yes.report],
   [true,true,26,1,true,1,{from:'gravity',to:'grenade'}]);
  for(const name of ['same','stale','inside','stowed','walled','noPull'])
    assert.deepEqual([report[name].first,report[name].signal,report[name].report],[0,false,null],name);
  assert.equal(report.walled.amount,0);
  assert.equal(report.noPull.amount,0);
  // Real shop on the exact small-screen build: both previews teach the
  // pairing without charging or overflowing the pane.
  const menu=await browser.newPage({offline:true,viewport:{width:320,height:640}});
  menu.setDefaultTimeout(5000);
  await menu.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  await menu.locator('#startButton').click();
  await menu.waitForFunction(()=>state==='playing'&&elapsed>0);
  await menu.locator('#phase5ShopButton').click();
  const action=id=>menu.locator('[data-action="'+id+'"]').click();
  await action('tab:buy');
  const gold=await menu.evaluate(()=>phase5.gold);
  for(const [id,category,line] of [['gravity','控制','爆裂榴弹'],['grenade','火力','引力核心']]){
    await action('category:'+category);await action('preview:'+id);
    const panel=menu.locator('.p5-detail');
    const text=await panel.locator('p').allTextContents();
    assert.ok(text.some(t=>t.includes('小队搭配')&&t.includes(line)));
    const size=await panel.evaluate(p=>[p.scrollWidth,p.clientWidth]);
    assert.ok(size[0]<=size[1]+1);
    await action('detail:none');
  }
  assert.equal(await menu.evaluate(()=>phase5.gold),gold);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
