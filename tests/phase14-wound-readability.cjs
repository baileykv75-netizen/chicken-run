'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[320,640],[1024,768]]){
   const page=await browser.newPage({offline:true,viewport:{width,height},deviceScaleFactor:2,reducedMotion:'reduce'});
   await page.addInitScript(()=>{const f=requestAnimationFrame.bind(window);window.requestAnimationFrame=n=>n.name==='gameLoop'?0:f(n);});
   await page.goto(pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href);
   await page.locator('#startButton').click();
   const proof=await page.evaluate(()=>{
    resetGame();soundEnabled=false;elapsed=24;foxes=[];
    Object.assign(player,{x:1000,y:1000});Object.assign(camera,{x:1000,y:1000,zoom:1});
    const primary={x:1000,y:1050};
    function make(mode,x,y){
     const c=mode==='wounded'?chicks[0]:phase4hCreateChick();
     if(mode!=='wounded')chicks.push(c);
     c.atCoop=true;
     if(['wounded','boundary','stowed','scouting','off','grabbed','down'].includes(mode)){
      const gear=phase5AddItem('armor');
      if(!phase5EquipItem(c,gear.uid))throw Error('equip '+mode);
     }
     if(!phase5DispatchChick(c))throw Error('deploy '+mode);
     const fraction=mode==='boundary'?.40:mode==='down'?0:.38;
     Object.assign(c,{x,y,health:fraction*c.maxHealth,atCoop:mode==='stowed',scouting:mode==='scouting',
       carriedBy:mode==='grabbed'?{x,y,dead:false}:null});
     if(mode==='stale')c.equipment=[999999];
     return [mode,c];
    }
    const placements=[make('wounded',primary.x,primary.y),make('boundary',1065,1100),make('unarmed',930,1100),
       make('stale',935,950),make('stowed',1060,950),make('scouting',1090,1050),make('off',2500,950),
       make('grabbed',1070,890),make('down',1000,1140)];
    const oldFill=context.fillRect,oldMove=context.moveTo,oldStroke=context.stroke;
    const byBar=[],positions=[],icons=[];let pt=null;
    context.fillRect=function(x,y,w,h){
     if(h===5&&w===30&&this.fillStyle==='#4d4539')byBar.push([x,y]);
     if(h===3&&['#d87c66','#80b377'].includes(this.fillStyle))positions.push([x,y,w,this.fillStyle]);
     return oldFill.call(this,x,y,w,h);
    };
    context.moveTo=function(x,y){pt=[x,y];return oldMove.call(this,x,y);};
    context.stroke=function(){if(this.strokeStyle==='#f5d5a6')icons.push(pt);return oldStroke.call(this);};
    try{drawWorld();}finally{context.fillRect=oldFill;context.moveTo=oldMove;context.stroke=oldStroke;}
    const mapped=Object.fromEntries(placements.map(([id,c])=>{const top=c.y+(id==='wounded'?16:-23);return [id,{
      bar:byBar.some(([x,y])=>x===c.x-15&&y===top),
      icon:icons.some(pos=>pos?.[0]===c.x-22&&pos[1]===top-2),
      tint:positions.find(([x,y])=>x===c.x-14&&y===top+1)?.[3]
    }];}));
    // Leave only the three nearest meaningful states in the actual screen.
    chicks=chicks.filter(c=>[placements[0][1],placements[1][1],placements[2][1]].includes(c));
    draw();return mapped;
   });
   if(process.env.WOUND_SHOT)await page.screenshot({path:process.env.WOUND_SHOT+'-'+width+'.png'});
   console.log(width,JSON.stringify(proof));
   assert.deepEqual(proof.wounded,{bar:true,icon:true,tint:'#d87c66'});
   for(const name of ['boundary','unarmed','stale'])assert.deepEqual(proof[name],{bar:true,icon:false,tint:'#80b377'},name);
   for(const name of ['off','grabbed','scouting','stowed'])assert.deepEqual(proof[name],{bar:false,icon:false,tint:undefined},name);
   assert.deepEqual(proof.down,{bar:true,icon:false,tint:'#d87c66'});
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
