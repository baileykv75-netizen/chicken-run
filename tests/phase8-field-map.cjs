// Real Canvas 2D test. Compare the entire bitmap at its native resolution,
// not one pixel at a CSS coordinate on what may be a HiDPI canvas.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

async function checkSelection(page,touch){
  const hit=async point=>touch?page.touchscreen.tap(point.x,point.y):page.mouse.click(point.x,point.y);
  const focus=()=>page.evaluate(()=>phase7SelectedEgg()?.route||null);
  const mapInfo=async()=>page.evaluate(()=>{
    const rect=phase5Map.getBoundingClientRect();
    const center=e=>({x:rect.x+2+(rect.width-4)*(7+e.x/world.width*208)/222,
                       y:rect.y+2+(rect.height-4)*(7+e.y/world.height*148)/162});
    return {miss:{x:rect.x+7,y:rect.y+7},player:[player.x,player.y],eggs:phase5.eggs.map(center)};
  });
  const map=await mapInfo();
  const before=await page.evaluate(()=>phase5Map.toDataURL());
  await hit(map.miss);assert.equal(await focus(),null);
  await hit(map.eggs[0]);assert.equal(await focus(),'short');
  assert.notEqual(await page.evaluate(()=>phase5Map.toDataURL()),before,'selected egg needs a ring');
  assert.deepEqual(await page.evaluate(()=>[player.x,player.y]),map.player,'a map click cannot move the player');
  await hit(map.miss);assert.equal(await focus(),'short');
  await hit(map.eggs[0]);assert.equal(await focus(),null);
  await page.keyboard.press('2');assert.equal(await focus(),'cover');
  await page.keyboard.press('2');assert.equal(await focus(),null);
  await page.keyboard.press('1');assert.equal(await focus(),'short');
  await hit(map.eggs[2]);assert.equal(await focus(),'risk');
  await page.waitForFunction(()=>phase6Legend.textContent.includes('+'+phase7SelectedEgg().bonus+' 金'));
  await page.click('#phase5ShopButton');
  await page.keyboard.press('1');
  assert.equal(await focus(),null,'no active pin while using the shop');
  await page.locator('[data-action="close"]').click();
  assert.equal(await focus(),'risk','shop hotkeys must not reroute');
  await page.keyboard.press('3');assert.equal(await focus(),null);
  await page.keyboard.press('3');assert.equal(await focus(),'risk');
  const observed=await page.evaluate(()=>{
    const result=[];
    const check=()=>{phase7DrawMap();result.push(phase7SelectedEgg()?.route||null);};
    const other=phase5.eggs.shift();
    phase5.carried=other;check();
    phase5.carried=null;phase5.dropped=other;check();
    phase5.dropped=null;phase5.eggs.unshift({...other,id:'replacement-short'});check();
    phase5.eggs=phase5.eggs.map(e=>({...e})).reverse();check();
    phase5.eggs=phase5.eggs.map(e=>e.route==='risk'?{...e,id:'replacement-risk'}:e);check();
    document.querySelector('#phase7MapChoices button[data-route="risk"]').click();check();
    resetGame();state='playing';check();
    return result;
  });
  assert.deepEqual(observed,[null,null,'risk','risk',null,'risk',null]);
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[1366,768],[390,844]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<700,isMobile:width<700});
      const errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      await page.goto(process.env.GAME_URL||'http://127.0.0.1:8765/');
      await page.fill('#phase6Seed','FARM-PR-02');
      await page.click('#startButton');
      await page.waitForFunction(()=>state==='playing'&&phase5.eggs.length===3);
      await checkSelection(page,width<700);
      const report=await page.evaluate(()=>{
        const ctx=phase5Map.getContext('2d'), w=phase5Map.width,h=phase5Map.height;
        const image=()=>ctx.getImageData(0,0,w,h).data;
        function diff(a,b,point=null){
          const x=point?(7+point.x/world.width*208)*w/222:0;
          const y=point?(7+point.y/world.height*148)*h/162:0;
          let changed=0;
          for(let i=0;i<a.length;i+=4){
            if(point&&(Math.abs(i/4%w-x)>7*w/222||Math.abs(Math.floor(i/4/w)-y)>7*h/162))continue;
            if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])changed++;
          }
          return changed;
        }
        let writes=0, terrainReads=0,now=performance.now()+100;
        // One synchronous pass in a running game. No simulation, display refresh
        // or test wait can alter the timing edges inside this block.
        const nativeDraw=ctx.drawImage,realTerrain=phase4j;
        const nativeNow=Object.getOwnPropertyDescriptor(performance,'now');
        try {
          Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
          ctx.drawImage=function(...args){writes++;return nativeDraw.apply(this,args);};
          const counted=()=>new Proxy(realTerrain,{get(target,key){
            if(key==='solids')terrainReads++;
            return target[key];
          }});
          const eggs=phase5.eggs.slice();
          phase4j=counted();
          phase5Arsenal.chest=null;phase5.eggs=[];
          phase7DrawMap();const plain=image();
          const firstReads=terrainReads;
          phase5.eggs=eggs.slice();phase7DrawMap();const all=image();
          const painted=eggs.map(egg=>diff(plain,all,egg));
          const initialWrites=writes;
          phase5Arsenal.chest={x:world.width*.64,y:world.height*.39};
          for(let i=0;i<20;i++){now+=60;phase7DrawMap();}
          const staticWrites=writes-initialWrites;
          // Force an actual repaint with a chest present, same route and player.
          phase5.eggs[0]={...eggs[0]};phase7DrawMap();
          const hidden=diff(all,image())===0;
          const beforeMove=writes,home={x:player.x,y:player.y};
          player.x=world.width*.52;player.y=world.height*.46;
          now+=49;phase7DrawMap();
          const tooSoon=writes-beforeMove;
          now++;phase7DrawMap();
          const moved=image();
          const movedPixels=[diff(all,moved,home),diff(all,moved,player)];
          phase5.carried=phase5.eggs.pop();phase7DrawMap();
          const route=image(),tookEgg=diff(moved,route,eggs[2]);
          phase5.dropped={...phase5.carried,x:world.width*.81,y:world.height*.80};
          phase5.carried=null;phase7DrawMap();
          const drop=image(),dropped=diff(route,drop,phase5.dropped);
          phase5.carried=phase5.dropped;phase5.dropped=null;
          phase7DrawMap();
          const recovered=diff(route,image())===0;
          const cached=terrainReads===firstReads;
          phase4j=counted();phase7DrawMap();
          const invalidated=terrainReads>firstReads;
          return {firstReads,painted,staticWrites,hidden,tooSoon,movedPixels,tookEgg,dropped,recovered,cached,invalidated};
        }finally{
          if(nativeNow)Object.defineProperty(performance,'now',nativeNow);
          else delete performance.now;
          delete ctx.drawImage;
          phase4j=realTerrain;
        }
      });
      await page.close();
      assert.deepEqual(errors,[]);
      assert.ok(report.firstReads>0&&report.cached&&report.invalidated,'terrain rebuilt before replacement or not invalidated');
      assert.deepEqual([report.staticWrites,report.tooSoon],[0,0]);
      assert.equal(report.hidden,true,'loot changed pixels on a forced redraw');
      assert.ok(report.painted.length===3&&report.painted.every(n=>n>25),'all three planned eggs must appear');
      assert.ok(report.movedPixels.every(n=>n>25),'both old and new player positions must change');
      assert.ok(report.tookEgg>25&&report.dropped>25&&report.recovered,'pickup/drop/recovery failed');
      console.log(width+'px map: pointer and digit selection, persistence, all three routes, player, drop/recovery, invisible chest and terrain cache OK');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
