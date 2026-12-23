'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[568,320],[1366,768]]){
   const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:width<900});
   const errors=[],requests=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
   await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='gameLoop'?0:raf(f)});
   await page.goto(pathToFileURL(resolve(process.argv[2])).href);await page.locator('#startButton').click();
   const result=await page.evaluate(async()=>{
    const keys=['guardian','chick','chickAwakened','foxNormal','foxSwift','foxBrute'];
    await Promise.all(keys.flatMap(k=>['','StrideA','StrideB'].map(s=>stage4d2Sprites[k+s].decode())));
    const info=keys.map(key=>{
      const images=['','StrideA','StrideB'].map(s=>stage4d2Sprites[key+s]);
      const dimensions=images.map(i=>[i.naturalWidth,i.naturalHeight]);
      const canvases=images.map(stage4d2Raster);
      const rgba=canvases.map(i=>i.getContext('2d').getImageData(0,0,i.width,i.height).data);
      const changed=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])n++;return n;};
      return {key,dimensions,variants:[changed(rgba[0],rgba[1]),changed(rgba[1],rgba[2])],sameCache:images.every((i,n)=>stage4d2Raster(i)===canvases[n]),extraBytes:canvases.slice(1).reduce((s,c)=>s+c.width*c.height*4,0)};
    });
    const sample={x:100,y:100};
    const walk=(dx,dt,active=true,low=false,reduced=false)=>{sample.x+=dx;elapsed+=dt;return phase72StrideFrame('guardian',sample,active,15,low,reduced)};
    const stride=[walk(0,.02),walk(4,.02),walk(12,.06),walk(15,.07),walk(0,.02),walk(160,.02),walk(8,.02,false),walk(8,.02,true,true),walk(8,.02,true,false,true)];
    // Exercise the actual drawing paths and verify no extra draw layer.
    const chick=chicks[0],fox={x:player.x+40,y:player.y,type:'normal',radius:14,health:100,maxHealth:100,hitFlash:0,stunnedFor:0,phase4gMode:'pursue'};
    chick.atCoop=false;chick.phase8Vx=-30;chick.phase72ReliefUntil=0;
    const seen=[],orig=stage4d2DrawImage;stage4d2DrawImage=(...a)=>{seen.push([a[0],a[6]]);return orig(...a)};
    const frame=()=>{seen.length=0;drawChick(chick);drawFox(fox);drawPlayer();return seen.slice()};
    const first=frame();elapsed+=.04;chick.x-=6;fox.x+=5;player.x+=5;const second=frame();
    elapsed+=.04;chick.x-=12;fox.x+=15;player.x+=12;const third=frame();
    elapsed+=.04;fox.phase4gMode='chargeTell';fox.x+=3;chick.phase20FirePoseUntil=elapsed+.1;const tell=frame();
    // Reduced-motion/low art toggle are already general user controls.
    const initial=stage4e1LightRendering;stage4e1LightRendering=true;elapsed+=.04;chick.x+=5;fox.x+=5;player.x+=5;const reduced=frame();
    stage4e1LightRendering=initial;stage4d2DrawImage=orig;
    return {info,stride,first,second,third,tell,reduced};
   });
   for(const row of result.info){assert.deepEqual(row.dimensions,[row.dimensions[0],row.dimensions[0],row.dimensions[0]]);assert(row.variants.every(n=>n>30));assert(row.sameCache);}
   const extra=result.info.reduce((n,x)=>n+x.extraBytes,0);assert(extra<750000);
   assert.deepEqual(result.stride,['guardian','guardianStrideA','guardianStrideB','guardianStrideA','guardian','guardian','guardian','guardian','guardian']);
   const frames=[result.first,result.second,result.third,result.tell,result.reduced];
   assert(frames.every(f=>f.length===3),'one sprite per actor');
   assert.deepEqual(result.second.map(x=>x[0]),['chickStrideA','foxNormalStrideA','guardianStrideA']);assert.equal(result.second[0][1],true);
   assert.deepEqual(result.third.map(x=>x[0]),['chickStrideB','foxNormalStrideB','guardianStrideB']);
   assert.equal(result.tell[0][0],'chick');assert.equal(result.tell[1][0],'foxNormal');
   assert.deepEqual(result.reduced.map(x=>x[0]),['chick','foxNormal','guardian']);
   if(process.env.STRIDE_SHEET&&width===1366){
    await page.evaluate(()=>{
      const pad=Object.assign(document.createElement('canvas'),{width:780,height:740});Object.assign(pad.style,{position:'fixed',inset:'12px',zIndex:'9999'});document.body.append(pad);
      const c=pad.getContext('2d');c.fillStyle='#acbf8a';c.fillRect(0,0,pad.width,pad.height);c.fillStyle='#49382f';c.font='18px sans-serif';
      ['Idle','Footfall A','Footfall B'].forEach((n,i)=>c.fillText(n,170+i*196,30));
      ['guardian','chick','chickAwakened','foxNormal','foxSwift','foxBrute'].forEach((k,j)=>{
        c.fillText(k,12,95+112*j);['','StrideA','StrideB'].forEach((s,i)=>{const img=stage4d2Raster(stage4d2Sprites[k+s]);const w=108,h=108*img.height/img.width;c.drawImage(img,170+i*196,42+j*112,w,h);});
      });
    });await page.screenshot({path:process.env.STRIDE_SHEET,clip:{x:12,y:12,width:780,height:740}});
   }
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log(width,height,JSON.stringify(result),'extra raster bytes',extra);await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
