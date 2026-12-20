'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height,touch] of [[320,568,true],[844,390,true],[1366,768,false]]){
   const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{const native=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:native(f);});
   await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   const intro=p.locator('#startPanel .instructions');
   assert.ok(await intro.isVisible());
   const text=await intro.innerText();
   assert.match(text,/地图点蛋 → 靠近拾起 → 背回鸡棚/);
   assert.match(text,/自动攻击.*WASD.*按住牧场拖动/);
   assert.equal((text.match(/\n/g)||[]).length,1);
   assert.match(await p.locator('#phase20ModeHelp').innerText(),/最早第 4 趟封路/);
   assert.equal(await p.locator('#phase20Mode').inputValue(),'standard');
   assert.equal(await intro.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   const cta=await p.locator('#startButton').boundingBox();
   if(height>=568)assert(cta.y+cta.height<=height,'start must not require scrolling on a compact screen');
   const advanced=await p.locator('#phase6Seed').boundingBox();
   assert(advanced.y>cta.y+cta.height,'optional configuration follows play');
   await p.locator('#startButton').click();
   const begin=await p.evaluate(()=>{
    phase7DrawMap();phase6UIFrame();
    updateHud(true);
    return [phase6Legend.textContent,!!phase7SelectedEgg(),phase5Status.textContent];
   });
   assert.match(begin[0],/②林隙.*首.归巢/);assert.equal(begin[1],false);assert.equal(begin[2],'点地图上的蛋 · 选路');
   if(touch)await p.locator('[data-route="risk"]').tap();else await p.keyboard.press('3');
   const pinned=await p.evaluate(()=>{phase6UIFrame();updateHud(true);return [phase6Legend.textContent,phase7SelectedEgg()?.route,phase5Status.textContent];});
   assert.deepEqual(pinned.slice(1),['risk','跟地图标记 · 靠近拾蛋']);assert.match(pinned[0],/③ 险滩/);
   if(touch)await p.locator('[data-route="risk"]').tap();else await p.keyboard.press('3');
   const out=await p.evaluate(()=>{
    const h=phase5Coop(),egg=phase5.eggs[0];
    const status=()=>{updateHud(true);return phase5Status.textContent;};
    phase5.carried=egg;const carry=status();
    phase5.carried=null;phase5.dropped=egg;const drop=status();
    phase5.dropped=null;
    phase5.deliveries=1;phase5.breathUntil=elapsed+10;
    Object.assign(player,h);const firstBank=status();
    phase5.deliveries=0;phase5.breathUntil=0;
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
    return {aid,hot,ford,noYard,carry,drop,firstBank,fits:bounds.left>=0&&bounds.right<=innerWidth&&phase6Legend.scrollWidth<=phase6Legend.clientWidth+1};
   });
   assert.equal(out.carry,'回鸡棚孵化 · 狐狸在追');
   assert.equal(out.drop,'遗落的蛋 · 跟随红色标记');
   assert.equal(out.firstBank,'点鸡棚按钮整备');
   assert.match(out.aid,/①近径.*补 20 HP/);
   assert.match(out.hot,/近径足迹暴露.*②林隙/);
   assert.match(out.ford,/③险滩.*风旗/);
   assert.equal(out.noYard,'');assert.ok(out.fits);assert.deepEqual(errors,[]);
   console.log(width+' route comparison: clear opening advice, choice not forced, route pin priority, shallow health/tactical tips, bounds intact');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
