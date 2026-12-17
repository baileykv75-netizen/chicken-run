const {chromium}=require('playwright'), assert=require('node:assert/strict'), {pathToFileURL}=require('node:url'), {resolve}=require('node:path');
(async()=>{
 const path=process.env.GAME||resolve(__dirname,'index.html');
 const bin=process.env.CHROMIUM_PATH||undefined;
 const b=await chromium.launch({executablePath:bin,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const ctx=await b.newContext({offline:true,viewport:{width:1366,height:800}}), page=await ctx.newPage(), errors=[], remote=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())});
 await page.goto(pathToFileURL(path).href);
 await page.waitForFunction(()=>Object.values(art).every(im=>im.complete&&im.naturalWidth));
 if(process.env.SHOT)await page.screenshot({path:'/tmp/escort-menu.png'});
 await page.click('#start');
 await page.keyboard.down('d');await page.waitForTimeout(660);await page.keyboard.up('d');
 await page.waitForFunction(()=>c.filter(ch=>ch.s==='follows').length>=2);
 await page.keyboard.press('e');await page.waitForFunction(()=>hold&&c.filter(ch=>ch.s==='hold').length>=2);
 await page.keyboard.press('Escape');const paused=await page.evaluate(()=>t);await page.waitForTimeout(110);assert.equal(await page.evaluate(()=>t),paused);
 await page.click('#pause');await page.waitForTimeout(350);await page.keyboard.press('e');
 await page.keyboard.down('a');await page.waitForTimeout(850);await page.keyboard.up('a');
 await page.waitForFunction(()=>saved===4);
 if(process.env.SHOT)await page.screenshot({path:'/tmp/escort-play.png'});
 // Model check: an unaided arrow/waypoint driver moves across the normal world using only movement and shove.
 const pilot=await page.evaluate(()=>{
  reset(false);
  function travel(goal){const points=[...path(p,goal),goal];for(const dest of points){
    for(let i=0;i<100&&!near(p,dest,6)&&mode==='play';i++){
      const v=unit(p,dest);stick.x=v.x;stick.y=v.y;
      if(f.some(a=>near(a,p,74)&&['warn','lunge','carry'].includes(a.s)))push();
      simulate(.016);
    }
  }
  stick.x=stick.y=0;for(let i=0;i<75&&mode==='play';i++)simulate(.016);
  }
  const drops=[saved];for(const i of [0,1,2]){travel(NEST[i]);travel(HOME);drops.push(saved);if(mode!=='play')break}
  return {drops,mode,time:t,hp,hurt,animals:c.map(x=>x.s)};
 });
 console.log('pilot',pilot);assert.equal(pilot.mode,'win');assert.deepEqual(pilot.drops,[1,4,7,10]);
 const mechanic=await page.evaluate(()=>{
   reset(false);p.x=400;p.y=128;const b=c[0];b.x=400;b.y=130;b.s='follows';
   whistle();const a=f[0];a.x=414;a.y=130;a.s='warn';a.target=p;const hidden=b.s==='hold'&&cover(b);
   a.x=413;a.y=130;a.s='carry';a.carry=b;b.s='taken';push();const picked=a.carry===null&&b.s==='hold'&&rescues===1;
   reset(false);f[0].s='carry';f[0].carry=c[0];c[0].s='taken';f[0].x=DEN[0].x;f[0].y=DEN[0].y;simulate(.016);const loss=mode;
   reset(true);t=DUSK-.001;simulate(.016);const dusk=mode, title=$('heading').textContent;
   return {hidden,picked,loss,dusk,title};
 });assert.deepEqual(mechanic,{hidden:true,picked:true,loss:'loss',dusk:'loss',title:'天黑了'});
 await page.click('#start');assert.equal(await page.evaluate(()=>mode),'play');
 const mobile=await b.newPage({offline:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true});mobile.on('pageerror',e=>errors.push(e.message));
 await mobile.goto(pathToFileURL(path).href);assert(await mobile.locator('.touch').isVisible());
 if(process.env.SHOT)await mobile.screenshot({path:'/tmp/escort-mobile.png'});
 await mobile.getByText('开始护送').tap();assert.equal(await mobile.evaluate(()=>mode),'play');
 const joy=await mobile.locator('#stick').boundingBox(),cdp=await mobile.context().newCDPSession(mobile);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:joy.x+joy.width*.81,y:joy.y+joy.height*.5}]});
 await mobile.waitForTimeout(300);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert((await mobile.evaluate(()=>p.x))>210);await mobile.locator('#touchWhistle').tap();assert.equal(await mobile.evaluate(()=>hold),true);
 const viewport=await mobile.evaluate(()=>({scroll:document.documentElement.scrollWidth,view:innerWidth}));assert.equal(viewport.scroll,viewport.view);
 assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
 console.log('offline Chromium desktop+touch; keyboard, pause, rescue, loss/restart, dusk, whole route:',mechanic);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
