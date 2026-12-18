// Last-escort prompt, custody and enabled action must agree with game rules.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await b.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(pathToFileURL(resolve('index.html')).href);
    await page.click('#startButton');
    const got=await page.evaluate(()=>{
      const take=s=>document.querySelector(s)?.click();
      take('#phase5ShopButton');
      take('[data-action="starter:rotary"]');
      take('[data-action^="deploy:"]');
      take('[data-action="close"]');
      const escort=chicks[0], coop=phase5Coop();
      for(let i=0;i<9;i++){
        const chick=phase4hCreateChick();
        chick.atCoop=true;chick.health=100;chick.maxHealth=100;chick.x=coop.x;chick.y=coop.y;
        chicks.push(chick);
      }
      const label=()=>{phase6UIFrame();return phase6Legend.textContent};
      escort.x=player.x+310;escort.y=player.y;
      const labels=[label()], choices=[];
      escort.health=0;const downHint=label();escort.health=100;
      const recall=()=>document.querySelector('[data-action="recall:'+escort.id+'"]');
      take('#phase5ShopButton');choices.push(recall()?.disabled);take('[data-action="close"]');
      const prev=phase5.carried;phase5.carried={route:'short',hint:'先避开正面的狐狸'};
      labels.push(label());phase5.carried=prev;
      escort.carriedBy={};labels.push(label());escort.carriedBy=null;
      escort.x=player.x+255;labels.push(label());
      take('#phase5ShopButton');choices.push(recall()?.disabled);recall()?.click();take('[data-action="close"]');
      phase5Deliver();
      return {labels,choices,downHint,safe:phase5SafeCount(),state,equipped:phase5ChickItems(escort)[0]?.id};
    });
    assert.deepEqual(got.labels,[
      '还差一只：出战小鸡还没到棚，先让它跟上。',
      '先避开正面的狐狸',
      '还差一只：1号被叼走，抢回它，或另寻鸡蛋。',
      '还差一只：打开鸡棚，在出战栏选「留守」。',
    ]);
    assert.deepEqual(got.choices,[true,false]);
    assert.match(got.downHint,/1号倒在→ 310 步；扶起它/);
    assert.deepEqual([got.safe,got.state,got.equipped],[10,'result','rotary']);
    await page.reload();
    await page.click('#startButton');
    const flock=await page.evaluate(()=>{
      const coop=phase5Coop(),x=player.x,y=player.y;
      const take=s=>document.querySelector(s)?.click();
      const next=()=>{const chick=phase4hCreateChick();Object.assign(chick,{atCoop:true,health:100,maxHealth:100,x:coop.x,y:coop.y});chicks.push(chick);return chick;};
      const helpers=[next(),next(),next()];
      helpers.forEach((c,i)=>{
        const gear=phase5AddItem(['rotary','armor','frost'][i]);
        if(!phase5EquipItem(c,gear.uid)||!phase5DispatchChick(c))throw Error('fixture equip');
        c.x=x+60+i*20;c.y=y;
      });
      for(let i=0;i<6;i++)next();
      const label=()=>{phase6UIFrame();return phase6Legend.textContent;};
      const ready=label();
      const safeBefore=phase5SafeCount();
      phase7DrawMap();
      take('#phase7MapChoices [data-route="short"]');const pinned=label();take('#phase7MapChoices [data-route="short"]');
      const prev=phase5.carried;phase5.carried={route:'short',hint:'交回这颗蛋'};const carrying=label();phase5.carried=prev;
      helpers[2].x=x+290;const lag=label();helpers[2].x=x+100;
      helpers[2].health=0;const down=label();helpers[2].health=100;
      helpers[2].carriedBy={x:player.x+5,y:player.y,dead:false};const captured=label();helpers[2].carriedBy=null;
      player.x=x+400;const away=label();player.x=x;
      const readyAgain=label();
      take('#phase5ShopButton');
      for(const c of helpers)take('[data-action="recall:'+c.id+'"]:enabled');
      take('[data-action="close"]');
      phase5Deliver();
      return {ready,pinned,carrying,lag,down,captured,away,readyAgain,safeBefore,after:phase5SafeCount(),
        state,equipment:helpers.map(c=>phase5ChickItems(c)[0]?.id)};
    });
    assert.equal(flock.safeBefore,7);
    assert.equal(flock.ready,'凑齐小鸡 · 在鸡棚「留守」 3 只即可通关');
    assert.equal(flock.readyAgain,flock.ready);
    assert.match(flock.pinned,/近径/);
    for(const state of ['pinned','carrying','lag','down','captured','away'])assert.doesNotMatch(flock[state],/凑齐小鸡/);
    assert.deepEqual([flock.state,flock.after,flock.equipment],['result',10,['rotary','armor','frost']]);
    assert.deepEqual(errors,[]);
    console.log('Final escort: out-of-range, route priority, captured, enabled recall, equipped victory and 3-chick gather option passed.');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
