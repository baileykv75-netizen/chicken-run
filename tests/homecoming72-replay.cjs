// Exercise both replay choices with native input, including after a daily seed.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    for(const touch of [false,true]){
      const page=await browser.newPage({offline:true,hasTouch:touch,isMobile:touch,
        viewport:touch?{width:320,height:680}:{width:1366,height:768}});
      const errors=[],requests=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
      const press=id=>page.locator(id)[touch?'tap':'click']();
      await page.goto(pathToFileURL(resolve(process.argv[2])).href);
      await press('#phase6Daily');
      const daily=await page.inputValue('#phase6Seed');
      assert.match(daily,/^DAY-/);
      await page.selectOption('#phase20Mode','hunt');
      await press('[data-weapon="spear"]');await press('#startButton');
      const round=()=>page.evaluate(()=>({seed:phase6.seed,hunt:phase6.hunt,weapon:phase6.weapon,
        field:phase4j.solids.map(o=>[o.x,o.y])}));
      const first=await round();
      assert.equal(first.seed,daily);assert(first.hunt);assert.equal(first.weapon,'spear');
      await page.evaluate(()=>{for(let i=0;i<9;i++)chicks.push({atCoop:true,lost:false});phase5Victory();});
      for(const id of ['#phase6Replay','#restartButton']){
        const box=await page.locator(id).boundingBox();
        assert(box&&box.x>=0&&box.x+box.width<=(touch?320:1366));
      }
      if(touch)await press('#phase6Replay');
      else{await page.keyboard.press('Tab');await page.keyboard.press('Enter');}
      assert.equal(await page.inputValue('#phase6Seed'),daily);
      assert.equal(await page.inputValue('#phase20Mode'),'hunt');
      await press('[data-weapon="hammer"]');await press('#startButton');
      const rematch=await round();
      assert.deepEqual(rematch,{...first,weapon:'hammer'});
      await page.evaluate(()=>{player.health=0;finishGame();});
      if(touch)await press('#restartButton');
      else{await page.keyboard.press('Tab');await page.keyboard.press('Tab');await page.keyboard.press('Enter');}
      assert.equal(await page.inputValue('#phase6Seed'),'');
      assert.equal(await page.inputValue('#phase20Mode'),'hunt');
      await press('#startButton');
      const fresh=await round();
      assert.notEqual(fresh.seed,daily);
      assert.notDeepEqual(fresh.field,first.field);
      assert(fresh.hunt);assert.equal(fresh.weapon,'hammer');
      const keys=await page.evaluate(()=>Object.keys(phase6ReadRecords(PHASE20_HUNT_RECORDS)));
      assert.deepEqual(keys,[daily+':spear:base']);
      assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
      console.log(touch?'320px touch':'desktop keyboard','same terrain / new terrain, same difficulty, retained record');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
