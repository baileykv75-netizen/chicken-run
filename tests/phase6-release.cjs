// Run with a local server on port 8765: node tests/phase6-release.cjs.
// GAME_URL and CHROMIUM_PATH may override the test server and browser binary.
// Real browser controls below; accelerated deliveries reposition the player, not the eggs.
// This tests game-state transitions, not combat balance, run time or human play.
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765/';
const seed = 'WASD-777';

(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH || undefined});
  const errors = [];
  const open = async (mobile = false) => {
    const page = await browser.newPage(mobile
      ? {viewport:{width:390,height:844},isMobile:true,hasTouch:true}
      : {viewport:{width:1366,height:768}});
    page.setDefaultTimeout(6000);
    page.on('pageerror', e => errors.push(String(e)));
    page.on('response', r => { if (r.status()>=400 && !r.url().includes('favicon')) errors.push(r.url()); });
    await page.goto(url,{timeout:20000});
    await page.locator('#phase6Daily').click();
    assert.match(await page.inputValue('#phase6Seed'), /^DAY-\d{4}-\d\d-\d\d$/);
    await page.fill('#phase6Seed','');
    await page.locator('#phase6Seed').pressSequentially(seed.toLowerCase());
    assert.equal((await page.inputValue('#phase6Seed')).toUpperCase(),seed);
    return page;
  };
  const fingerprint = page => page.evaluate(() => ({
    seed:phase6.seed,
    eggs:phase5.eggs.map(({id,route,x,y})=>({id,route,x,y})),
    solids:phase4j.solids.map(({kind,x,y,r,ax,ay,bx,by})=>[kind,x,y,r,ax,ay,bx,by]),
  }));
  try {
    const page=await open();
    let fingerprint0;
    for (const weapon of ['sword','spear','hammer']) {
      await page.click('[data-weapon="'+weapon+'"]');
      await page.click('#startButton');
      await page.waitForFunction(()=>state==='playing' && elapsed>0);
      const fp=await fingerprint(page);
      assert.equal(fp.seed,seed);
      assert.deepEqual(fp.eggs.map(e=>e.route).sort(),['cover','risk','short']);
      if(fingerprint0) assert.deepEqual(fp,fingerprint0,'same seed must restore the same map');
      else fingerprint0=fp;
      assert.deepEqual(await page.evaluate(()=>[player.weapon,phase5SafeCount(),phase5.deliveries,phase5.runs]),[weapon,1,0,0]);
      const x=await page.evaluate(()=>player.x);
      await page.keyboard.down('d');
      await page.waitForFunction(x=>player.x>x+12,x);
      await page.keyboard.up('d');
      await page.click('#pauseButton');
      const paused=await page.evaluate(()=>[state,elapsed]);
      assert.equal(paused[0],'paused');
      await page.waitForTimeout(125);
      assert.equal(await page.evaluate(()=>elapsed),paused[1]);
      await page.click('#restartFromPauseButton');
      await page.waitForFunction(()=>state==='playing'&&phase5NearCoop());
      // On the first run also buy and deploy a starter via the actual interface.
      if(weapon==='sword'){
        await page.click('#phase5ShopButton');
        await page.locator('[data-action="tab:equip"]').focus();
        await page.keyboard.press('Space');
        assert.equal(await page.evaluate(()=>phase5Arsenal.shopOpen&&state==='paused'),true);
        await page.click('[data-action="starter:rotary"]');
        await page.click('[data-action^="deploy:"]');
        await page.click('[data-action="close"]');
        assert.deepEqual(await page.evaluate(()=>[phase5SafeCount(),phase5ChickItems(chicks[0])[0].id,phase5.gold]),[0,'rotary',0]);
      }
      const records=await page.evaluate(()=>{
        const coop=phase5Coop(), rows=[];
        const stepTo=(p)=>{ player.x=p.x;player.y=p.y;update(.016); };
        for(let i=0;i<9;i++){
          const route=['short','cover','risk'][i%3];
          const egg=phase5.eggs.find(e=>e.route===route);
          if(!egg)throw Error('Missing '+route+' on trip '+i);
          const gold=phase5.gold, safe=phase5SafeCount();
          stepTo(egg);
          if(phase5.carried?.id!==egg.id||phase5.runs!==i+1||!phase5.encounter?.plan.spawns.length)
            throw Error('Automatic pickup/encounter failed on '+egg.id);
          if(phase5.eggs.some(e=>e.id===egg.id)) throw Error('Duplicate pickup');
          stepTo(coop);
          if(phase5.carried||phase5.encounter||phase5SafeCount()!==safe+1||phase5.deliveries!==i+1)
            throw Error('Delivery did not advance exactly once: '+egg.id);
          if(phase5.gold<gold+egg.bonus) throw Error('Missing route bonus');
          if(i<8&&state!=='playing') throw Error('Premature end');
          rows.push(egg.id);
        }
        return rows;
      });
      assert.equal(new Set(records).size,9);
      if(weapon==='sword'){
        // 9 stored + 1 armed follower: keep it equipped after all nine deliveries.
        assert.deepEqual(await page.evaluate(()=>[state,phase5SafeCount(),chicks[0].atCoop,phase5ChickItems(chicks[0])[0].id]),
          ['playing',9,false,'rotary']);
        await page.click('#phase5ShopButton');
        await page.click('[data-action^="recall:"]');
        await page.click('[data-action="close"]');
      }
      await page.locator('#resultPanel').waitFor({state:'visible'});
      assert.deepEqual(await page.evaluate(()=>[state,phase5SafeCount(),phase5.deliveries]),['result',10,9]);
      assert.match(await page.innerText('#resultBest'),/WASD-777/);
      await page.click('#phase6Replay');
      assert.equal(await page.inputValue('#phase6Seed'),seed);
      await page.click('#startButton');
      assert.deepEqual(await fingerprint(page),fp);
      // Exercise the actual defeat branch with forced lethal health.
      await page.evaluate(()=>{player.health=0; update(.016);});
      await page.locator('#resultPanel').waitFor({state:'visible'});
      assert.equal(await page.isVisible('#phase6Replay'),true);
      assert.equal(await page.evaluate(()=>phase5SafeCount()),1);
      // The next starter weapon is another test on the same map. Use
      // the explicit rematch; restartButton now starts a new map.
      await page.click('#phase6Replay');
      await page.locator('#startPanel').waitFor({state:'visible'});
      assert.equal(await page.inputValue('#phase6Seed'),seed);
      console.log(weapon+': real keyboard/pause/menu controls, 9 assisted deliveries, win, replay, defeat, restart OK');
    }
    const mobile=await open(true);
    await mobile.tap('#startButton');
    await mobile.waitForFunction(()=>state==='playing'&&elapsed>0);
    assert.deepEqual(await fingerprint(mobile),fingerprint0,'desktop and phone challenge maps must match');
    await mobile.tap('#phase5ShopButton');
    await mobile.tap('[data-action="starter:frost"]');
    await mobile.tap('[data-action^="deploy:"]');
    await mobile.tap('[data-action="close"]');
    assert.equal(await mobile.evaluate(()=>phase5ChickItems(chicks[0])[0].id),'frost');
    const cdp=await mobile.context().newCDPSession(mobile);
    const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:560,id:1}]:[]});
    const initial=await mobile.evaluate(()=>player.x);
    await touch('touchStart',100); await touch('touchMove',176);
    await mobile.waitForFunction(x=>joystick.active&&player.x>x+12,initial);
    await touch('touchEnd');
    await mobile.waitForFunction(()=>!joystick.active&&joystick.x===0);
    await touch('touchStart',100); await touch('touchMove',160);
    await mobile.waitForFunction(()=>joystick.active);
    await touch('touchCancel');
    await mobile.waitForFunction(()=>!joystick.active&&joystick.x===0);
    await mobile.tap('#pauseButton');
    await mobile.tap('#resumeButton');
    assert.equal(await mobile.evaluate(()=>state),'playing');
    assert.deepEqual(errors,[]);
    console.log('Mobile emulation: same seed, starter kit, deploy, touch drag/release/cancel, pause/resume OK');
  }finally{ await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
