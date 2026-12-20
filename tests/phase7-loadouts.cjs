// Run against the same static server as phase6-release.cjs.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:8765/');
    await page.locator('#phase6Seed').fill('LOADOUT-TEST-01');
    await page.click('#startButton');
    const report=await page.evaluate(()=>{
      resetGame();state='playing';
      // This is a no-obstacle fixture; discard the grid built by reset as well
      // as its source obstacles, or a random rock can stop the guard shove.
      phase4j.solids=[];phase4jInvalidateGeometry();phase5.gold=200;
      const chick=chicks[0];
      const give=id=>phase5AddItem(id);
      const rotary=give('rotary'),frost=give('frost'),armor=give('armor'),heal=give('heal'),pulse=give('pulse');
      for(const item of [rotary,frost,armor,heal])if(!phase5EquipItem(chick,item.uid))throw Error('equip');
      chick.health=chick.maxHealth*.5;
      const tooStrong=phase5AddItem('armor',2);
      const tierBlocked=!phase5SwapGear(chick,tooStrong.uid,armor.uid);
      phase5ShopButton.click();
      phase5ShopPanel.querySelector('[data-action="detail:'+pulse.uid+'"]').click();
      const choices=phase5ShopPanel.querySelectorAll('[data-action^="swap:"]').length;
      phase5ShopPanel.querySelector('[data-action="swap:'+pulse.uid+':'+armor.uid+'"]').click();
      const swapped=chick.equipment.length===4&&pulse.ownerId===chick.id&&armor.ownerId===null&&chick.health===50;
      phase5ShopClose();phase5DispatchChick(chick);
      const outsideBlocked=!phase5SwapGear(chick,armor.uid,pulse.uid);
      const equipSolo=item=>{chick.equipment=[item.uid];item.ownerId=chick.id};
      const createFox=(offset=45)=>({x:chick.x+offset,y:chick.y,health:200,maxHealth:200,radius:14,stunnedFor:0,xp:1,type:'normal'});
      const charger=()=>Object.assign(createFox(70),{phase4gKind:'charger',phase4gMode:'windup',phase4gClock:.6});
      foxes=[];equipSolo(heal);chick.health=50;phase5UpdateGearCombat(.016);
      const idleHealth=chick.health;
      const attacker=charger();foxes=[attacker];chick.equipment=[rotary.uid,frost.uid];
      phase5UpdateGearCombat(.016);
      const froze=attacker.phase4gMode==='recover'&&attacker.phase4gClock===0&&attacker.health===180.5;
      const dasher=charger();dasher.phase4gMode='dash';
      foxes=[createFox(30),createFox(35),dasher];equipSolo(pulse);phase5UpdateGearCombat(.016);
      const stopped=dasher.phase4gMode==='recover';
      equipSolo(armor);chick.x=player.x+40;chick.y=player.y;
      const snap=createFox(-5);foxes=[snap];phase5UpdateGearCombat(.016);
      const firstGuard=snap.x>chick.x+30&&snap.stunnedFor>0;
      const another=createFox(-5);foxes=[another];phase5UpdateGearCombat(.016);
      const guardCooldown=another.stunnedFor===0;
      const stats={...phase5RoleStats};resetGame();state='playing';
      return {tierBlocked,choices,swapped,outsideBlocked,idleHealth,froze,stopped,firstGuard,guardCooldown,stats,clear:Object.values(phase5RoleStats).every(n=>n===0)};
    });
    console.log('Loadout actions:',report);
    assert.deepEqual(report,{tierBlocked:true,choices:4,swapped:true,outsideBlocked:true,idleHealth:50,
      froze:true,stopped:true,firstGuard:true,guardCooldown:true,stats:{interrupts:2,guards:1,punishes:1,damage:55.5,kills:0,controls:0,snares:0,rescues:0,healed:0,boosted:0,salvaged:0},clear:true});
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
