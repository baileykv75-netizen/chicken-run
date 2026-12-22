// Seed/corridor test in the browser, separate from the scripted win matrix.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  const failures=[];page.on('pageerror',error=>failures.push(String(error)));
  await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  const result=await page.evaluate(count=>{
   const missing=[],blocked=[],ranges=[],labels={},shapes=new Set();
   let total=0,paths=0,segments=0,minDistance=Infinity,replacements=0,openingCover=0;
   for(let i=0;i<count;i++){
    const seed=phase6Input.value='HOMECOMING-QA-'+i.toString(36).toUpperCase();
    resetGame();state='playing';
    const home=phase5Coop(),orig=phase8Landmarks(),eggs=phase5.eggs;
    shapes.add(orig.map(a=>[Math.round(a.x/16),Math.round(a.y/16)]).join('/'));
    if(eggs.length!==3||orig.length!==4)missing.push({seed,counts:[eggs.length,orig.length]});
    const distances=eggs.map(e=>Math.hypot(e.x-home.x,e.y-home.y));
    for(let k=0;k<eggs.length;k++){
     const egg=eggs[k];
     total++;
     const road=phase8PlanTravel(home,egg.x,egg.y,19);
     if(!road?.length||!phase4jReachable(egg.x,egg.y,42)){
      blocked.push({seed,route:egg.route,point:[egg.x,egg.y]});continue;
     }
     paths++;
     const track=[home,...road,egg];
     for(let j=1;j<track.length;j++){
      const a=track[j-1],b=track[j];segments++;
      if(!phase4jLineClear(a.x,a.y,b.x,b.y,19))blocked.push({seed,route:egg.route,edge:j});
     }
     if(egg.route==='cover'&&!phase4jReachable(egg.x,egg.y,138))openingCover++;
     if(egg.landmark)labels[egg.landmark]=(labels[egg.landmark]||0)+1;
     for(let j=0;j<k;j++)minDistance=Math.min(minDistance,Math.hypot(egg.x-eggs[j].x,egg.y-eggs[j].y));
    }
    if(distances.some((d,j)=>j&&d<=distances[j-1]))ranges.push({seed,distances});
    const living=eggs.slice();
    for(let turn=1;turn<=8;turn++) {
      const removed=living.splice((i+turn)%3,1)[0];
      const refill=ChickRoutes.plan({
        seed,round:turn,world,coop:home,clear:phase4jReachable,existing:living,
        landmarks:phase8Landmarks(),spacing:800,
      });
      if(refill.length!==1||refill[0].route!==removed?.route){
        missing.push({seed,turn,requested:removed?.route});break;
      }
      replacements++;
      const egg=refill[0];
      if(!phase8PlanTravel(home,egg.x,egg.y,19))blocked.push({seed,route:egg.route,turn});
      for(const old of living)minDistance=Math.min(minDistance,Math.hypot(egg.x-old.x,egg.y-old.y));
      living.push(egg);
    }
   }
   return {missing,blocked,ranges,labels,total,paths,segments,replacements,minDistance,openingCover,shapes:shapes.size};
  },Number(process.env.SEEDS||120));
  console.log(JSON.stringify(result,null,2));
  assert.deepEqual(failures,[]);
  assert.deepEqual(result.missing,[]);
  assert.deepEqual(result.blocked,[]);
  assert.deepEqual(result.ranges,[]);
  assert.ok(result.minDistance>=800);
  assert.equal(result.paths,result.total);
  const samples=Number(process.env.SEEDS||120);
 assert.equal(result.shapes,samples);
 assert.equal(result.replacements,samples*8);
 // The middle route should actually visit both of its biomes, not just show
 // four labels while revisiting the same cover every game.
 if(samples>=100){
   assert.ok(result.labels['穿篱径']>=.30*samples);
   assert.ok(result.labels['浅泥湾']>=.30*samples);
   assert.ok(result.openingCover>=.98*samples,'opening middle eggs should remain near actual geometry');
 }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
