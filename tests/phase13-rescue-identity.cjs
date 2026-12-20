'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

async function main(){
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox'],
  });
  try{
    for(const width of [390,1000]){
      const page=await browser.newPage({viewport:{width,height:740},hasTouch:width===390});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(pathToFileURL(resolve(process.argv[2])).href);
      await page.locator('#startButton').click();
      await page.waitForFunction(()=>state==='playing'&&elapsed>0);
      const observed=await page.evaluate(()=>{
        const fox=(x,y)=>({x,y,radius:14,speed:145,type:'normal',health:120,maxHealth:120,
          xp:1,stunnedFor:0,hitFlash:0,dead:false});
        resetGame();
        state='playing';phase4j.solids=[];phase4j.mud=[];phase6.directionUntil=0;
        player.x=650;player.y=500;camera.x=650;camera.y=500;
        const earlier=chicks[0],rescued={...earlier,id:10},fallen={...earlier,id:11};
        earlier.lost=true;
        Object.assign(rescued,{x:692,y:493,health:0,atCoop:false,invulnerableFor:0});
        Object.assign(fallen,{x:695,y:518,health:5,atCoop:false,invulnerableFor:0});
        chicks.push(rescued,fallen);
        const thief=fox(692,493),guard=fox(714,514);foxes=[thief,guard];
        phase5TryAttackChick(thief,rescued);
        const grabbed=phase4i.notice;
        phase5TryAttackChick(guard,fallen);
        const knocked=phase4i.notice;
        phase6UIFrame();
        const rescueText=phase6Legend.textContent;
        const outOfFrame=phase5Coop().x+width/camera.zoom+100-player.x;
        const shifted=[player,camera,rescued,fallen,thief,guard];
        shifted.forEach(actor=>actor.x+=outOfFrame);
        phase5.carried={route:'risk'};
        phase6Tactic('险滩 · 狐狸在截路，换侧突围',1.55);
        phase6UIFrame();
        const carryingCapture=phase6Legend.textContent;
        const carryArrow=phase6Directions.hidden?'':phase6DirectionCopy.textContent;
        phase6.directionUntil=elapsed+1;
        phase6UIFrame();
        const stillWarns=!phase6Directions.hidden&&phase6DirectionCopy.textContent==='来袭方向';
        phase6.directionUntil=0;
        thief.x+=400;
        phase6UIFrame();
        const outOfReach=phase6Legend.textContent;
        thief.x-=400;phase5.carried=null;
        shifted.forEach(actor=>actor.x-=outOfFrame);
        function labels(){
          const found=[];
          const fill=context.fillText;
          context.fillText=function(text,...args){
            if(typeof text==='string'&&/^[23]号 ·/.test(text))found.push(text);
            return fill.call(this,text,...args);
          };
          try{drawWorld();}finally{context.fillText=fill;}
          return found;
        }
        const capture=labels();
        damageFox(thief,200,{x:1,y:0},0,.1);
        const returned=phase4i.notice;
        const rescuedHP=rescued.health;
        // The fall timer can be over while the fox still blocks the revive.
        fallen.downedFor=0;
        updateChicks(1/60);
        phase6UIFrame();
        const waiting=phase6Legend.textContent;
        const guarded=labels();
        const stalled=fallen.reviveProgress;
        guard.x+=200;
        updateChicks(1/60);
        const helping=labels();
        for(let i=0;i<92;i++)updateChicks(1/60);
        const revived=phase4i.notice;
        const names=chicks.map(phase72ChickName);
        const hoppingUntil=rescued.phase72ReliefUntil;
        const hunter=fox(rescued.x,rescued.y);
        foxes=[hunter]; Object.assign(rescued,{health:0,invulnerableFor:0});
        phase5TryAttackChick(hunter,rescued);
        phase5Deal(fallen,hunter,3,0,.1);
        const stillHeld=hunter.carrying===rescued;
        const noFalseCredit=!phase13EscortCredits.get(fallen)?.rescues;
        const savesBefore=phase5RunStats.rescued;
        phase5Deal(fallen,hunter,4,0,.6);
        const credited=phase13EscortReceipt(fallen);
        const savedByAlly=phase4i.notice;
        const exactOne=phase5RunStats.rescued===savesBefore+1&&phase13EscortCredits.get(fallen)?.rescues===1;
        const savedWithFoxAlive=!hunter.dead&&!rescued.carriedBy&&rescued.health===18;
        const namedCard=phase5RosterEntry(fallen,false,false).includes("#3 "+names[2]);
        return {stillHeld,noFalseCredit,exactOne,savedWithFoxAlive,credited,savedByAlly,namedCard,names,
          hopped:hoppingUntil>elapsed,
          grabbed,knocked,rescueText,carryingCapture,carryArrow,stillWarns,outOfReach,
          returned,waiting,capture,guarded,helping,
          revived,stalled,rescuedHP,fallenHP:fallen.health,
          ids:[phase5RosterNumber(rescued),phase5RosterNumber(fallen)],
          rescuesBefore:savesBefore,revives:phase5RunStats.revives};
      });
      assert.match(observed.grabbed,/^2号小鸡被叼走/);
      assert.match(observed.knocked,/^3号小鸡倒地/);
      assert.match(observed.rescueText,/^救2号/);
      assert.match(observed.carryingCapture,/^2号.*打倒狐狸救援，或先送蛋/);
      assert.match(observed.carryArrow,/^回鸡棚/);
      assert.equal(observed.stillWarns,true);
      assert.match(observed.outOfReach,/^险滩.*换侧突围/);
      assert.match(observed.returned,/^2号小鸡已抢回/);
      assert.match(observed.waiting,/^3号倒地/);
      assert.ok(observed.capture.includes('2号 · 截住它'),JSON.stringify(observed));
      assert.ok(observed.guarded.includes('3号 · 赶开狐狸'),JSON.stringify(observed));
      assert.ok(observed.helping.includes('3号 · 扶起中'),JSON.stringify(observed));
      assert.match(observed.revived,/^3号小鸡已扶起/);
      assert.equal(observed.stalled,0);
      assert.deepEqual(observed.ids,[2,3]);
      assert.deepEqual([observed.rescuedHP,observed.fallenHP,observed.rescuesBefore,observed.revives],[18,15,1,1]);
      assert.ok(observed.grabbed.includes(observed.names[1]));
      assert.ok(observed.revived.includes(observed.names[2]));
      assert.ok(observed.savedByAlly.startsWith(observed.names[2]+'救回了'+observed.names[1]));
      assert.equal(observed.namedCard,true);
      assert.match(observed.credited,/救回 1/);
      for(const proof of ['hopped','stillHeld','noFalseCredit','exactOne','savedWithFoxAlive'])
        assert.equal(observed[proof],true,proof);
      assert.deepEqual(errors,[]);
      console.log('Rescue identity',width,observed);
      await page.close();
    }
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
