'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const file=pathToFileURL(resolve(process.argv[2]||'chicken-run-offline.html')).href;
  const cases=[
   ['Asia/Shanghai','2026-12-17T16:04:00Z','2026-12-18',true],
   ['America/Los_Angeles','2026-12-18T00:02:00Z','2026-12-17',false],
   ['UTC','2028-02-29T05:30:00Z','2028-02-29',false],
   ['Pacific/Auckland','2026-12-31T11:02:00Z','2027-01-01',false]
  ];
  for(const [timezoneId,stamp,day,touch] of cases){
   const page=await browser.newPage({timezoneId,hasTouch:touch,isMobile:touch,offline:true,viewport:{width:390,height:844}});
   try{
    await page.clock.setFixedTime(new Date(stamp));
    const seeded=new URL(file);seeded.searchParams.set('seed','manual-lane');
    await page.goto(seeded.href);
    const seed=page.locator('#phase6Seed');
    assert.equal(await seed.inputValue(),'MANUAL-LANE');
    await seed.fill('still manual');
    assert.equal(await seed.inputValue(),'still manual','date overwrote a user seed without a click');
    const button=page.locator('#phase6Daily');
    if(touch)await button.tap();else await button.click();
    console.log(timezoneId,stamp,await seed.inputValue());
    assert.equal(await seed.inputValue(),'DAY-'+day);
    await (touch?page.locator('#startButton').tap():page.locator('#startButton').click());
    assert.equal(await page.evaluate(()=>phase6.seed),'DAY-'+day);
   }finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
