// Native keyboard input on menus and panels; field Space still pauses.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1000,height:730}});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    const press=async (selector,key='Space')=>{
      await page.locator(selector).focus();
      await page.keyboard.press(key);
    };
    const current=()=>page.evaluate(()=>state);
    await press('[data-weapon="spear"]');
    assert(await page.locator('[data-weapon="spear"]').evaluate(node=>node.classList.contains('selected')),
      'Space should select focused spear on the title menu');
    await page.locator('#phase6Seed').focus();
    await page.keyboard.press('e');
    assert.equal(await page.locator('#phase6Seed').inputValue(),'e');
    await page.locator('#phase6Seed').fill('FARM-MEADOW');
    await press('#startButton');
    assert.equal(await current(),'playing','Space should start from the title menu');
    await page.keyboard.press('Alt+e');
    assert.equal(await current(),'playing','do not hijack browser combos');
    await page.keyboard.press('e');
    assert.equal(await current(),'paused','E opens the existing coop while in range');
    assert(await page.locator('#phase5ShopPanel').isVisible());
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'close');
    for (const exit of ['Space','Enter','Escape']) {
      await page.keyboard.press(exit);
      assert.equal(await current(),'playing',exit+' returns to the farm');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'phase5ShopButton',
        exit+' should restore keyboard focus to the coop opener');
      await page.keyboard.press('Space');
      assert.equal(await current(),'paused','the focused opener can reopen the coop');
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'close');
    }
    await page.keyboard.down('Enter');
    assert.equal(await current(),'playing','Enter closes the focused coop panel');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal(await current(),'playing','holding Enter from the coop panel cannot reopen it');
    await page.keyboard.down('Enter');
    assert.equal(await current(),'paused','fresh Enter opens the focused coop again');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal(await current(),'paused','holding Enter from the coop opener cannot close it');
    await page.locator('.p5-close').click();
    assert.equal(await current(),'playing');
    assert.notEqual(await page.evaluate(()=>document.activeElement.id),'phase5ShopButton',
      'pointer activation does not cause an unexpected focus ring on the field');
    // Start safely with actual input. A field reader may open the coop only in its interaction radius.
    await page.keyboard.down('w');
    await page.waitForFunction(()=>!phase5NearCoop(),null,{timeout:2500});
    await page.keyboard.up('w');
    await page.keyboard.press('e');
    assert.equal(await current(),'playing','E does not open the coop while away');
    await page.evaluate(()=>document.activeElement.blur());
    await page.keyboard.down('Space');
    assert.equal(await current(),'paused','Space on the field still pauses');
    await page.keyboard.down('Space'); // autorepeat arrives with Resume newly focused
    await page.keyboard.up('Space');
    assert.equal(await current(),'paused','holding a field key must not unpause');
    await press('#pauseCodexButton');
    assert.equal(await current(),'paused');
    assert(await page.locator('#buildPanel').isVisible(),'Space should open the focused codex button');
    await page.keyboard.press('Escape');
    assert.equal(await current(),'paused');
    await press('#resumeButton');
    assert.equal(await current(),'playing');
    await press('#pauseButton','Escape');
    assert.equal(await current(),'paused');
    await press('#restartFromPauseButton');
    assert.equal(await current(),'playing');
    assert((await page.evaluate(()=>elapsed))<1);
    await page.evaluate(()=>finishGame(false));
    await press('#phase6Replay');
    assert.equal(await current(),'menu','Space should return via same-seed replay');
    assert.equal(await page.locator('#phase6Seed').inputValue(),'FARM-MEADOW');
    await press('#startButton');
    assert.equal(await current(),'playing','Space should start a new attempt from the menu');
    assert.deepEqual(errors,[]);
    console.log('PASS: Space selects a starter, starts, pauses, opens codex, resumes, and restarts; held Space cannot unpause and held Enter cannot toggle the coop.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
