'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
      window.codexProbe={reads:0,writes:0,blocked:false,get,set};
      Storage.prototype.getItem=function(key){
        if(key==='chickenRunSeenSkills4d'){
          codexProbe.reads++;
          if(codexProbe.blocked)throw new DOMException('Storage disabled','SecurityError');
        }
        return get.call(this,key);
      };
      Storage.prototype.setItem=function(key,value){
        if(key==='chickenRunSeenSkills4d'){
          codexProbe.writes++;
          if(codexProbe.blocked)throw new DOMException('Storage disabled','SecurityError');
        }
        return set.call(this,key,value);
      };
    });
    await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    await page.locator('#startButton').tap();
    const t=await page.evaluate(()=>{
      const rec=(id,name)=>({id,name,description:'原有效果',rarity:'基础',icon:'◇',apply(){}});
      window.codexCard=rec;
      const {get,set}=codexProbe;
      set.call(localStorage,STAGE4D_SEEN_KEY,JSON.stringify({
        fromOtherRun:rec('fromOtherRun','旧发现'), 'chick-awaken':rec('chick-awaken','退役条目'),
      }));
      codexProbe.reads=codexProbe.writes=0;
      renderUpgradeChoices([rec('bench-one','一号发现')]);
      const visible=ui.upgradeChoices.textContent.includes('一号发现');
      renderUpgradeChoices([rec('bench-two','二号发现')]);
      const duringDraft=[codexProbe.reads,codexProbe.writes];
      const memory=stage4dReadSeen();
      const before=JSON.parse(get.call(localStorage,STAGE4D_SEEN_KEY));
      // Another tab may have saved an entry while this frame's batch was pending.
      set.call(localStorage,STAGE4D_SEEN_KEY,JSON.stringify({...before,elsewhere:rec('elsewhere','另一标签页')}));
      return {visible,duringDraft,immediate:!!memory['bench-one']&&!!memory['bench-two'],
        before:!!before['bench-one'],keepsOld:!!memory.fromOtherRun,retired:!!memory['chick-awaken']};
    });
    assert.deepEqual(t,{visible:true,duringDraft:[0,0],immediate:true,before:false,keepsOld:true,retired:false});
    await page.waitForFunction(()=>codexProbe.writes>0);
    const batch=await page.evaluate(()=>{
      const saved=JSON.parse(codexProbe.get.call(localStorage,STAGE4D_SEEN_KEY));
      return { writes:codexProbe.writes, saved:Object.keys(saved).sort() };
    });
    assert.deepEqual(batch,{writes:1,saved:['bench-one','bench-two','elsewhere','fromOtherRun']});
    const blocked=await page.evaluate(()=>{
      codexProbe.blocked=true;
      renderUpgradeChoices([codexCard('no-store','无存储也能看')]);
      window.dispatchEvent(new PageTransitionEvent('pagehide'));
      const remains=stage4dReadSeen()['no-store']?.name;
      codexProbe.blocked=false;
      window.dispatchEvent(new PageTransitionEvent('pagehide'));
      const saved=JSON.parse(codexProbe.get.call(localStorage,STAGE4D_SEEN_KEY));
      return {remains,restored:saved['no-store']?.name};
    });
    assert.deepEqual(blocked,{remains:'无存储也能看',restored:'无存储也能看'});
    await page.reload();
    const outside=await page.evaluate(()=>stage4dReadSeen()['no-store']?.name);
    assert.equal(outside,'无存储也能看');
    assert.deepEqual(errors,[]);
    console.log('Skill codex: no storage during draft paint, coalesced save, merged documents, session fallback and pagehide recovery');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
