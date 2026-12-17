'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await page.locator('#phase6Seed').fill('FARM-MEADOW');
  await page.locator('#startButton').click();
  const report=await page.evaluate(()=>{
   const rng=ChickRoutes.rng('log-follow-fixture');
   const prior=Math.random;Math.random=rng;
   try{
    return [-1,1].map(side=>{
     resetGame();state='playing';
     const chick=chicks[0],item=phase5AddItem('armor',1);
     const equipped=phase5EquipItem(chick,item.uid)&&phase5DispatchChick(chick);
     elapsed=30;foxes=[];phase4j.mud=[];
     const x=1000,y=900;
     phase4j.solids=[{kind:'log',ax:x+side*28,ay:y-60,bx:x+side*28,by:y+60,r:13}];
     Object.assign(player,{x:x+side*160,y});
     Object.assign(chick,{x,y,wanderAngle:0});
     const radius=chick.radius||10;
     const misleadingEndpoint=phase4jClear(x+side*55,y,radius)&&!phase4jLineClear(x,y,x+side*55,y,radius);
     let peak=0,clipped=false,northOrSouth=0;
     for(let i=0;i<150;i++){
      const before={x:chick.x,y:chick.y};
      elapsed+=1/60;updateChicks(1/60);
      peak=Math.max(peak,60*Math.hypot(chick.x-before.x,chick.y-before.y));
      clipped||=!phase4jClear(chick.x,chick.y,radius);
      northOrSouth=Math.max(northOrSouth,Math.abs(chick.y-y));
     }
     const reached=(chick.x-x)*side>=85&&Math.hypot(chick.x-player.x,chick.y-player.y)<90;
     return {equipped,misleadingEndpoint,capped:peak<=player.speed+.01,noClip:!clipped,aroundEnd:northOrSouth>=60,reached};
    });
   }finally{Math.random=prior;}
  });
  const expected={equipped:true,misleadingEndpoint:true,capped:true,noClip:true,aroundEnd:true,reached:true};
  assert.deepEqual(report,[expected,expected]);
  assert.deepEqual(errors,[]);
  console.log('Escorts route around thin logs, no clipping or speed boost',report);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
