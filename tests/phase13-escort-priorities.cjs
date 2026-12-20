'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:390,height:844},{width:1366,height:768}]){
   const p=await browser.newPage({viewport,offline:true});
   const faults=[];p.on('pageerror',e=>faults.push(e.message));
   await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
   await p.evaluate(()=>document.querySelector('#startButton').click());
   const checks=await p.evaluate(()=>{
    const c=chicks[0],home=phase5Coop();
    phase5DispatchChick(c);c.equipment=[1];
    Object.assign(player,{x:home.x+900,y:home.y});
    Object.assign(camera,{x:player.x,y:player.y});
    phase5.carried={route:'short',hint:'背蛋回鸡棚'};
    c.carriedBy={x:player.x+227,y:player.y,dead:false};
    phase6UIFrame();
    const alert=()=>phase6Directions.classList.contains('is-dropped');
    const nearby=phase6Legend.textContent.includes('打倒狐狸救援')&&phase6DirectionCopy.textContent.includes('回鸡棚');
    const homeStyle=phase6Directions.classList.contains('is-route')&&!alert()&&
      getComputedStyle(phase6Directions).backgroundColor==='rgb(65, 91, 67)';
    phase6Tactic('短路线建议',5);phase6UIFrame();
    const rescueBeatsAdvice=phase6Legend.textContent.includes('打倒狐狸救援');
    phase6Tactic('头狐蓄力 · 横移躲开扇面',5,true);phase6UIFrame();
    const tactic=phase6Legend.textContent.includes('横移躲开');
    phase6.tacticUntil=0;phase6.directionUntil=elapsed+5;phase6UIFrame();
    const incoming=phase6DirectionCopy.textContent.includes('来袭方向')&&!alert()&&!phase6Directions.classList.contains('is-route');
    phase6.directionUntil=0;c.carriedBy.x=player.x+620;phase6UIFrame();
    const far=!phase6Legend.textContent.includes('打倒狐狸救援');
    phase5.carried=null;phase5.dropped={x:player.x+980,y:player.y};phase6UIFrame();
    const egg=phase6DirectionCopy.textContent.includes('遗落的蛋')&&alert();
    phase5.dropped=null;phase5.eggs=[];c.carriedBy=null;
    Object.assign(player,{x:home.x,y:home.y});Object.assign(camera,{x:player.x,y:player.y});
    c.x=home.x+820;c.y=home.y;c.health=c.maxHealth;
    phase6UIFrame();
    const lag=phase6Legend.textContent.includes('等它跟上再留守')&&
      phase6DirectionCopy.textContent.includes('掉队装备鸡')&&!phase6Directions.hidden;
    c.x=home.x+269;phase6UIFrame();
    const outside=phase6Legend.textContent.includes('等它跟上再留守');
    c.x=home.x+250;phase6UIFrame();
    const inRange=!phase6Legend.textContent.includes('等它跟上再留守');
    c.health=0;c.x=home.x+820;phase6UIFrame();
    const fallen=phase6Legend.textContent.includes('1号倒地')&&phase6DirectionCopy.textContent.includes('1号倒地方向')&&alert();
    const pinned={id:'explicit-choice',route:'cover',label:'林隙',bonus:24,x:home.x-780,y:home.y};
    phase5.eggs=[pinned];
    phase7DrawMap();
    document.querySelector('#phase7MapChoices [data-route="cover"]').click();
    phase6UIFrame();
    const explicitFar=phase7SelectedEgg()===pinned&&
      phase6Legend.textContent.includes('林隙')&&phase6DirectionCopy.textContent.includes('林隙')&&
      !phase6Directions.classList.contains('is-dropped');
    c.x=home.x+295;phase6UIFrame();
    const stillNearby=phase6Legend.textContent.includes('1号倒地')&&
      (phase6Directions.hidden||phase6DirectionCopy.textContent.includes('1号倒地方向'));
    c.x=home.x+820;
    const keeper={x:home.x+840,y:home.y,dead:false};
    c.carriedBy=keeper;phase6UIFrame();
    const stillUrgent=phase6Legend.textContent.includes('救1号')&&phase6DirectionCopy.textContent.includes('救援 1号')&&alert();
    c.carriedBy=null;phase6.directionUntil=elapsed+2;phase6UIFrame();
    const stillWarning=phase6DirectionCopy.textContent.includes('来袭方向');
    phase6.directionUntil=0;
    for(let n=0;n<9;n++)chicks.push({atCoop:true});
    phase6UIFrame();
    const finalChoice=phase6Legend.textContent.includes('林隙')&&phase6DirectionCopy.textContent.includes('林隙');
    c.health=c.maxHealth;phase6UIFrame();
    const finalHealthyLag=phase6Legend.textContent.includes('林隙')&&phase6DirectionCopy.textContent.includes('林隙');
    c.x=home.x+250;phase6UIFrame();
    const finalHealthyNear=phase6Legend.textContent.includes('林隙')&&phase6DirectionCopy.textContent.includes('林隙');
    c.health=0;c.x=home.x+820;
    document.querySelector('#phase7MapChoices [data-route="cover"]').click();phase6UIFrame();
    const unpinned=!phase7SelectedEgg()&&phase6Legend.textContent.includes('还差一只')&&
      phase6DirectionCopy.textContent.includes('1号倒地方向');
    return {nearby,homeStyle,rescueBeatsAdvice,tactic,incoming,far,egg,lag,outside,inRange,fallen,explicitFar,stillNearby,stillUrgent,stillWarning,finalChoice,finalHealthyLag,finalHealthyNear,unpinned};
   });
   assert.deepEqual(checks,Object.fromEntries(Object.keys(checks).map(k=>[k,true])));
   assert.deepEqual(faults,[]);await p.close();
  }
  console.log('Escort priorities: rescue choice while carrying without recoloring the green return arrow, telegraph/egg priority, explicit route pin over distant falls and optional last-slot stowing, and actual recall threshold (desktop and mobile).');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
