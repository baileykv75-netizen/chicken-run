'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true});
  await page.addInitScript(()=>{const f=requestAnimationFrame.bind(window);window.requestAnimationFrame=n=>n.name==='gameLoop'?0:f(n);});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
  await page.locator('#startButton').click();
  const result=await page.evaluate(()=>{
   function scene(mode){
    resetGame();soundEnabled=false;elapsed=20;setSkillLevel('brucie',1);player.brucieCooldown=20;
    const x=1000,y=1000,w=(mode==='far-wall'?245:mode==='short-window'?88:mode==='near-wall'?122:146),ad=mode==='far-wall'?118:73;
    const fox=(x,y)=>({x,y,radius:14,health:140,maxHealth:140,dead:false,carrying:null,invulnerableFor:0,stunnedFor:0,hitFlash:0,xp:0,type:'normal'});
    const ordinary=fox(x-95,y),carrier=fox(x+w,y);foxes=[ordinary,carrier];
    const c=chicks[0];Object.assign(c,{atCoop:false,x:carrier.x,y:carrier.y+14,health:0,carriedBy:null});
    const dog={x,y,radius:10,life:mode==='short-window'?.61:4,biteCooldown:.25,target:ordinary,phase:0};
    stage4bDogs=[dog];
    phase4j.mud=[];
    phase4j.solids=['near-wall','far-wall'].includes(mode)?[{kind:'log',ax:x+ad,ay:y-53,bx:x+ad,by:y+53,r:12}]:[];
    phase4jInvalidateGeometry();
    elapsed+=1/60; updateBrucie(1/60);
    // Introduce the grab only after the dog has started chasing the roam fox.
    if(mode!=='no-grab'){carrier.carrying=c;if(mode!=='fake-grab')c.carriedBy=carrier;}
    if(mode==='covered-by-partner'){
      stage4bDogs.push({x:x+w+75,y:y+55,radius:10,life:4,biteCooldown:20,target:carrier,phase:0});
    }
    let switched=false,covered=false,bite=null;
    const start=elapsed;
    for(let i=0;i<150;i++){
     if(!stage4bDogs.includes(dog))break;
     elapsed+=1/60;
     updateBrucie(1/60);
     switched||=dog.target===carrier;
     covered||=!phase4jClear(dog.x,dog.y,10);
     if(carrier.health<140){bite=elapsed-start;break;}
    }
    return {switched,covered,bite,damage:140-carrier.health,free:!c.carriedBy,hp:c.health};
   }
   return Object.fromEntries(['open','near-wall','far-wall','short-window','covered-by-partner','fake-grab','no-grab'].map(m=>[m,scene(m)]));
  });
  console.log(JSON.stringify(result));
  for(const k of ['open','near-wall']){
   const s=result[k];
   assert.ok(s.switched&&!s.covered&&s.bite>=.23,k);
   assert.deepEqual([s.damage,s.free,s.hp],[12,true,18],k);
  }
  assert.ok(result['near-wall'].bite>result.open.bite);
  for(const k of ['far-wall','short-window','covered-by-partner','fake-grab','no-grab']){
   assert.deepEqual([result[k].switched,result[k].covered,result[k].damage],[false,false,0],k);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
