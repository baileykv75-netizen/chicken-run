const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({offline:true});
 await page.goto(pathToFileURL(resolve(__dirname,'index.html')).href);
 const report=await page.evaluate(()=>{
 const stats=[];
 for(const challenge of [false,true])for(const route of ['direct','cover'])for(const defend of [false,true]){
   reset(challenge);let shoves=0, grabbed=0,lastChicks=0, closeCalls=0, breaths=0;
   function tick(v=xy(0,0)){
     stick.x=v.x;stick.y=v.y;
     if(defend&&f.some(a=>near(a,p,73)&&['warn','lunge','carry'].includes(a.s))&&t>=hitAt){push();shoves++}
     simulate(.016);
     let n=f.filter(a=>a.carry).length;if(n>lastChicks)grabbed+=n-lastChicks;lastChicks=n;
   }
   function go(g){
     for(const dest of [...path(p,g),g]){
       for(let i=0;i<120&&!near(p,dest,6)&&mode==='play';i++)tick(unit(p,dest));
     }stick.x=stick.y=0;
   }
   function escortPause(){for(let i=0;i<66&&mode==='play';i++)tick();}
   if(route==='cover'){
     go(NEST[0]);go(HOME);escortPause();go(xy(390,140));go(xy(553,139));go(NEST[1]);
     for(const h of [xy(552,137),xy(391,138)]){
       go(h);for(let n=0;n<32&&mode==='play';n++)tick();if(mode==='play'){whistle();for(let n=0;n<20&&mode==='play';n++)tick();whistle();breaths++}
     }
     go(HOME);escortPause();go(xy(391,493));go(xy(552,493));go(NEST[2]);go(xy(553,490));go(xy(390,491));go(HOME);escortPause();
   }else for(const nest of NEST){go(nest);go(HOME);escortPause();}
   stats.push({challenge,route,defend,mode,saved,shoves,grabbed,hurt,breaths,seconds:+t.toFixed(1)});
 }
 return stats;
 });console.log(JSON.stringify(report,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
