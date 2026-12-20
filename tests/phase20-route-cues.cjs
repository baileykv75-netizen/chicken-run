'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height,touch] of [[320,740,true],[844,390,true],[1366,768,false]]){
   const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{const native=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:native(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   const intro=p.locator('#startPanel .instructions');
   assert.ok(await intro.isVisible());
   const text=await intro.innerText();
   assert.match(text,/近径快，连跑会遇伏.*林隙可借掩体.*险滩高赏，头狐可绕/);
   assert.match(text,/地图点蛋或按 1 .* 2 .* 3 标路/);
   assert.match(await p.locator('#phase20ModeHelp').innerText(),/最早第 4 趟封路/);
   assert.equal(await p.locator('#phase20Mode').inputValue(),'standard');
   assert.equal(await intro.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('#startButton').click();
   const begin=await p.evaluate(()=>{
    phase7DrawMap();phase6UIFrame();
    return [phase6Legend.textContent,!!phase7SelectedEgg()];
   });
   assert.match(begin[0],/②林隙.*首.归巢/);assert.equal(begin[1],false);
   if(touch)await p.locator('[data-route="risk"]').tap();else await p.keyboard.press('3');
   const pinned=await p.evaluate(()=>{phase6UIFrame();return [phase6Legend.textContent,phase7SelectedEgg()?.route];});
   assert.deepEqual(pinned.slice(1),['risk']);assert.match(pinned[0],/③ 险滩/);
   if(touch)await p.locator('[data-route="risk"]').tap();else await p.keyboard.press('3');
   const out=await p.evaluate(()=>{
    player.health=35;
    const aid=phase6RouteLegend();
    player.health=player.maxHealth;phase5.deliveries=5;phase5.trails.short=3;
    const hot=phase6RouteLegend();
    phase5.trails.short=phase5.trails.cover=0;
    phase5RunStats.routes.cover=1;
    const c=chicks[0];phase5EquipItem(c,phase5AddItem('armor').uid);phase5DispatchChick(c);
    const ford=phase6RouteLegend();
    const outside=phase5.eggs.find(e=>e.route==='short');
    player.x=(phase5Coop().x+outside.x)/2;player.y=(phase5Coop().y+outside.y)/2;
    const noYard=phase20CoopRouteTip();
    const bounds=phase6Legend.getBoundingClientRect();
    return {aid,hot,ford,noYard,fits:bounds.left>=0&&bounds.right<=innerWidth&&phase6Legend.scrollWidth<=phase6Legend.clientWidth+1};
   });
   assert.match(out.aid,/①近径.*补 20 HP/);
   assert.match(out.hot,/近径足迹暴露.*②林隙/);
   assert.match(out.ford,/③险滩.*风旗/);
   assert.equal(out.noYard,'');assert.ok(out.fits);assert.deepEqual(errors,[]);
   console.log(width+' route comparison: clear opening advice, choice not forced, route pin priority, shallow health/tactical tips, bounds intact');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
