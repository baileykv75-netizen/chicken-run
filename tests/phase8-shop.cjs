// Real pointer, drag and touch checks for the illustrated equipment book.
// GAME_URL may also point at the single HTML file emitted by build-offline.py.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]?pathToFileURL(resolve(process.argv[2])).href:
  (process.env.GAME_URL||'http://127.0.0.1:8765/');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[1366,768],[390,844],[844,390],[568,320],[480,280],[320,568]]){
      const touch=width<1000;
      const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,offline:url.startsWith('file:')});
      const errors=[];
      page.on('pageerror',error=>errors.push(String(error)));
      page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
      page.setDefaultTimeout(8000);
      const press=selector=>touch?page.tap(selector):page.click(selector);
      const action=value=>press('[data-action="'+value+'"]');
      await page.goto(url);
      await press('#startButton');
      await page.waitForFunction(()=>state==='playing'&&elapsed>0);
      await press('#phase5ShopButton');
      await page.locator('[data-action="tab:equip"]').focus();
      await page.keyboard.press('Space');
      assert.equal(await page.evaluate(()=>phase5Arsenal.shopOpen&&state==='paused'),true);
      assert.match(await page.innerText('.p5-status-title'),/#1\b/);
      await action('tab:buy');
      const previews=await page.evaluate(()=>{
        const result={ids:[],icons:[],errors:[]};
        const before=[phase5.gold,phase5Arsenal.items.length,phase5Arsenal.serial];
        const categories=[...phase5ShopPanel.querySelectorAll('.p5-categories button')].map(b=>b.dataset.action);
        const click=key=>phase5ShopPanel.querySelector('[data-action="'+key+'"]').click();
        for(const key of categories){
          click(key);
          const buttons=[...phase5ShopPanel.querySelectorAll('.p5-product-preview')];
          for(const button of buttons){
            const id=button.dataset.action.split(':')[1];
            result.ids.push(id);
            result.icons.push(button.querySelector('svg').innerHTML);
            const tapInk=getComputedStyle(button).webkitTapHighlightColor;
            if(tapInk && tapInk!=='rgba(0, 0, 0, 0)')result.errors.push(id+': native ink overlays detail');
            click(button.dataset.action);
            const panel=phase5ShopPanel.querySelector('.p5-detail');
            if(!panel.textContent.includes(PHASE5_GEAR_BY_ID[id].name)||
               panel.querySelectorAll('.p5-tier-effect').length!==3||
               !panel.querySelector('[data-action="buy:'+id+'"]')||
               panel.querySelector('[data-action^="upgrade:"],[data-action^="sell:"]')||
               !phase5ShopPanel.querySelector('.p5-body').inert||
               panel.scrollWidth>panel.clientWidth+1)result.errors.push(id);
            click('detail:none');
            if(!button.isConnected||document.activeElement!==button||
               phase5ShopPanel.querySelector('.p5-body').inert)result.errors.push(id+':preview rebuilt');
          }
        }
        click(categories[0]);
        result.noCharge=JSON.stringify(before)===JSON.stringify([phase5.gold,phase5Arsenal.items.length,phase5Arsenal.serial]);
        return result;
      });
      assert.equal(new Set(previews.ids).size,27);
      assert.equal(new Set(previews.icons).size,27);
      assert.equal(previews.noCharge,true);
      assert.deepEqual(previews.errors,[]);
      await page.locator('[data-action="preview:rotary"]').focus();
      await page.keyboard.press('Space');
      assert.equal(await page.locator('.p5-detail').count(),1);
      await page.keyboard.press('Shift+Tab');
      assert.equal(await page.evaluate(()=>document.activeElement.closest('.p5-detail')!==null),true);
      await press('.p5-detail [data-action="buy:rotary"]');
      assert.deepEqual(await page.evaluate(()=>[phase5.gold,phase5Arsenal.items.length,phase5Arsenal.items[0].id]),[0,1,'rotary']);
      await action('tab:equip');
      await press('.p5-inventory-row [data-action^="equip:"]');
      if(touch)await press('[data-action^="deploy:"]');
      else await page.dragAndDrop('.p5-chick-card .p5-name','.p5-drop-zone');
      assert.equal(await page.evaluate(()=>!chicks[0].atCoop),true);
      const delayed=await page.evaluate(()=>{
        const escort=chicks[0],x=escort.x;
        escort.x=player.x+320;phase5ShopRender();
        const card=phase5ShopPanel.querySelector('.p5-drop-zone .p5-chick-card');
        const note=card.querySelector('.p5-arrival-note'),name=card.querySelector('.p5-name');
        const result={disabled:card.querySelector('button').disabled,legible:name.clientWidth>70,
          ownRow:note.getBoundingClientRect().top>=name.getBoundingClientRect().bottom-1};
        escort.x=x;phase5ShopRender();
        return result;
      });
      assert.deepEqual(delayed,{disabled:true,legible:true,ownRow:true});
      // Gold and training are sufficient: only the deployed owner should lock it.
      await page.evaluate(()=>{phase5.gold=999;chicks[0].trainingLevel=3;});
      await action('tab:sell');
      await press('.p5-sell-list .p5-gear-preview');
      assert.equal(await page.locator('.p5-detail-actions button:disabled').count(),2);
      await action('detail:none');
      await action('tab:equip');
      await press('[data-action^="recall:"]');
      assert.equal(await page.evaluate(()=>chicks[0].atCoop&&phase5ChickItems(chicks[0])[0].id==='rotary'),true);
      // Exercise a long bag, a gap in the public roster, and inaccessible tiers.
      await page.evaluate(()=>{
        for(let i=0;i<4;i++){
          const chick=phase4hCreateChick();
          chick.atCoop=true;chick.lost=i===0;chicks.push(chick);
        }
        PHASE5_GEAR.forEach((gear,i)=>phase5AddItem(gear.id,i%3+1));
        phase5ShopRender();
      });
      await press('.p5-drag-source .p5-chick-card:nth-child(2) .p5-name');
      assert.match(await page.innerText('.p5-status-title'),/#3\b/);
      const tiers=await page.evaluate(()=>[...phase5ShopPanel.querySelectorAll('.p5-inventory .p5-gear-level')].map(el=>Number(el.textContent.slice(3))));
      assert.deepEqual(tiers,[...tiers].sort((a,b)=>b-a));
      assert.deepEqual([...new Set(tiers)],[3,2,1]);
      await press('.p5-inventory-row:last-child .p5-gear-preview');
      const prior=await page.evaluate(()=>[phase5ShopPanel.dataset.detailOrigin,...['.p5-body','.p5-inventory'].map(q=>phase5ShopPanel.querySelector(q).scrollTop)]);
      await page.keyboard.press('Escape');
      assert.deepEqual(await page.evaluate(()=>[document.activeElement.dataset.action,...['.p5-body','.p5-inventory'].map(q=>phase5ShopPanel.querySelector(q).scrollTop)]),prior);
      assert.ok(prior[1]+prior[2]>0,'the test should reach the bottom of the bag');
      assert.deepEqual(await page.evaluate(()=>[...phase5ShopPanel.querySelectorAll('.p5-pages,.p5-body,.p5-roster,.p5-slot,.p5-inventory-row')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className)),[]);
      // Looking up a card should preserve the live bag. Changing an item must
      // update both layers, not leave a stale list beneath the detail sheet.
      await action('tab:sell');
      const actions=await page.evaluate(()=>{
        const free=phase5Arsenal.items.find(item=>!item.ownerId&&item.level===1);
        const uid=free.uid, startGold=phase5.gold;
        const panel=phase5ShopPanel;
        const click=(action,scope=panel)=>scope.querySelector('[data-action="'+action+'"]').click();
        const list=panel.querySelector('.p5-sell-list');
        click('detail:'+uid);
        const preserved=list.isConnected;
        click('upgrade:'+uid,panel.querySelector('.p5-detail'));
        const upgraded=!list.isConnected&&free.level===2&&phase5.gold===startGold-25&&
          panel.querySelector('.p5-detail').textContent.includes('Lv.2');
        const price=Math.floor(phase5GearValue(free)*.65);
        click('sell:'+uid,panel.querySelector('.p5-detail'));
        const sold=!phase5FindItem(uid)&&!panel.querySelector('.p5-detail')&&
          !panel.querySelector('[data-action="detail:'+uid+'"]')&&
          !panel.querySelector('.p5-body').inert&&phase5.gold===startGold-25+price;
        return {preserved,upgraded,sold};
      });
      assert.deepEqual(actions,{preserved:true,upgraded:true,sold:true});
      await action('close');
      assert.equal(await page.evaluate(()=>state==='playing'&&phase5ShopShade.hidden),true);
      await press('#pauseButton');
      await press('#restartFromPauseButton');
      assert.equal(await page.evaluate(()=>phase5ShopPanel.childElementCount),0);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(width+'px shop: 27 previews, paid purchase, dispatch, recall, tier order and focus restoration OK');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
