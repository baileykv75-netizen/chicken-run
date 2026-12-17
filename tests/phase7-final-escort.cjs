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
    assert.deepEqual(errors,[]);
    console.log('Final escort: out-of-range, route priority, captured, enabled recall, equipped victory passed.');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
