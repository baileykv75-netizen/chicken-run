'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const [w,h] of [[320,640],[390,844],[844,390],[1366,768]]){
   const page=await b.newPage({viewport:{width:w,height:h},offline:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{const frame=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:frame(fn);});
   await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
   await page.locator('#startButton').click();
   const out=await page.evaluate(()=>{
    const title=()=>{phase6UIFrame();return phase6Directions.hidden?'':phase6DirectionCopy.textContent;};
    const center={x:1470,y:1250};
    function setup(level){
     resetGame();soundEnabled=false;elapsed=15;
     Object.assign(player,center);
     Object.assign(camera,center,{zoom:1});
     const owner=chicks[0];owner.trainingLevel=3;
     if(level){
      const gear=phase5AddItem('radar',level);
      if(!phase5EquipItem(owner,gear.uid)||!phase5DispatchChick(owner))throw Error('radar dispatch failed');
     }
     Object.assign(owner,center);
     const mostlyX=width<=height;
     const make=(d,kind,over={})=>({x:center.x+(mostlyX?d:0),y:center.y+(mostlyX?0:d),
       phase4gKind:kind,health:76,radius:15,dead:false,carrying:null,...over});
     foxes=[make(520,'charger')];return {owner,make};
    }
    const titles={};setup(0);titles.bare=title();
    let f=setup(1);titles.tier1=title();
    const box=phase6Directions.getBoundingClientRect();
    const ink=phase6Directions.classList.contains('is-radar');
    const angle=phase6Directions.style.getPropertyValue('--direction');
    const mapBefore=()=>Array.from(document.querySelectorAll('#phase7MapChoices button')).map(x=>[x.hidden,x.style.left,x.style.top,x.title]);
    phase7DrawMap();const mapWith=mapBefore();
    f.owner.atCoop=true; titles.stowed=title();
    phase7DrawMap();const mapWithout=mapBefore();
    f.owner.atCoop=false;f.owner.health=0;titles.downed=title();
    f.owner.health=10;f.owner.carriedBy={dead:false,x:1500,y:1250};titles.captive=title();
    f.owner.carriedBy=null;
    const rescue=phase4hCreateChick();
    rescue.atCoop=false;
    rescue.carriedBy=f.make(740,'charger',{carrying:rescue});
    chicks.push(rescue);titles.rescue=title();
    f=setup(1);foxes=[f.make(700,'stalker')];titles.tier1Limit=title();
    f=setup(2);foxes=[f.make(700,'stalker')];titles.tier2=title();
    foxes[0].health=0;titles.invalidated=title();
    f=setup(2);foxes=[f.make(900,'caller')];titles.tier2Limit=title();
    f=setup(3);foxes=[f.make(900,'caller')];titles.tier3=title();
    f=setup(3);foxes=[f.make(100,'caller')];titles.visible=title();
    f=setup(3);foxes=[f.make(740,'stalker'),f.make(680,'charger'),f.make(450,'boss'),
     f.make(540,'caller',{carrying:{}}),f.make(540,null),f.make(550,'caller',{dead:true})];titles.closest=title();
    phase6.directionUntil=17;titles.wave=title();
    phase6.directionUntil=0;
    phase5.carried={};titles.carrying=title();phase5.carried=null;
    phase5.dropped={x:centreOff().x,y:centreOff().y};titles.drop=title();phase5.dropped=null;
    function centreOff(){return {x:center.x+900,y:center.y+900};}
    const short=phase5.eggs.find(x=>x.route==='short');
    Object.assign(short,centreOff());phase7DrawMap();
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'1'}));
    titles.pinned=title();
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'1'}));
    titles.unpinned=title();
    for(const fox of foxes)fox.dead=true;
    titles.noLonger=title();
    setup(0);titles.reset=title();
    return {titles,shortLabel:short.label,ink,angle,fit:box.left>=0&&box.right<=width&&box.height>0,
      mapStable:JSON.stringify(mapWith)===JSON.stringify(mapWithout),radarMapIcons:document.querySelectorAll('#phase7MapChoices button').length};
   });
   console.log(w,h,out);
   assert.deepEqual(out.titles,{bare:'',tier1:'雷达预警 · 冲锋狐',stowed:'',downed:'',captive:'',
    tier1Limit:'',tier2:'雷达预警 · 潜行狐',invalidated:'',tier2Limit:'',tier3:'雷达预警 · 号令狐',visible:'',
    rescue:out.titles.rescue,closest:'雷达预警 · 冲锋狐',wave:'来袭方向',carrying:out.titles.carrying,drop:out.titles.drop,
    pinned:out.titles.pinned,unpinned:'雷达预警 · 冲锋狐',noLonger:'',reset:''});
   assert.match(out.titles.rescue,/^救援 /);
   assert.match(out.titles.carrying,/^回鸡棚/);
   assert.match(out.titles.drop,/^遗落的蛋/);
   assert.ok(out.titles.pinned.startsWith(out.shortLabel));
   assert.ok(out.ink&&out.fit&&out.angle.endsWith('rad')&&out.mapStable);
   assert.equal(out.radarMapIcons,3);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
