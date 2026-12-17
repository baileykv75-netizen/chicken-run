// Integration: actual seeded terrain and encounter functions in the browser.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:8765');
  const result=await page.evaluate(()=>{
   const seeds=['FARM-PR-01',...Array.from({length:21},(_,i)=>'FARM-RANCH-'+i)];
   const board=()=>{
    resetGame();state='playing';
    return JSON.stringify({places:phase8Landmarks(),solids:phase4j.solids,eggs:phase5.eggs.map(e=>[e.x,e.y,e.route])});
   };
   const counts=[],networks=[],anchored=[];
   for(const seed of seeds){
    phase6Input.value=seed;const a=board();
    counts.push(phase8Landmarks().length);
    anchored.push(phase5.eggs.filter(e=>e.landmark).length);
    const nav=phase4jNavBuild();
    if(a!==board())throw Error('seed '+seed+' not deterministic');
    if(!nav.ok)networks.push(seed);
   }
   phase4j.solids=[];phase4j.bushes=[];phase4j.mud=[];
   const chick=chicks[0];
   Object.assign(chick,{atCoop:false,x:1000,y:1140,health:100,invulnerableFor:0});
   Object.assign(player,{x:1240,y:1100});
   const elite=(kind,x,y)=>{
    const f={x,y,health:100,speed:180,hitFlash:0,radius:14,stunnedFor:0,xp:1,type:'normal'};
    phase4gMakeElite(f,kind);f.phase4gCooldown=0;
    return f;
   };
   const p=elite('stalker',1000,1000);foxes=[p];
   phase4gUpdateElite(p,.02);
   const tell=p.phase4gMode==='stalkTell'&&p.phase4gTelegraph.dir.y>.99;
   chick.x+=100;
   for(let i=0;i<80;i++)phase4gUpdateElite(p,.013);
   const dodged=chick.health===100&&p.phase4gMode==='recover'&&Math.abs(p.x-1000)<.01;
   Object.assign(chick,{x:1000,y:1140,invulnerableFor:0});
   const hit=elite('stalker',1000,1000);foxes=[hit];phase4gUpdateElite(hit,.02);
   for(let i=0;i<80;i++)phase4gUpdateElite(hit,.013);
   const singleHit=chick.health===70&&hit.phase8PounceLanded===true;
   Object.assign(chick,{x:1000,y:1140,health:100,invulnerableFor:0});
   const block=elite('stalker',1000,1000);foxes=[block];phase4gUpdateElite(block,.02);
   phase4j.solids=[{kind:'rock',x:1000,y:1080,r:35}];
   for(let i=0;i<80;i++)phase4gUpdateElite(block,.013);
   const blocked=chick.health===100&&block.y<1040&&block.phase4gMode==='recover';
   phase4j.solids=[];
   Object.assign(chick,{x:1100,y:1000,health:100});
   const c=elite('caller',1000,1000),near={x:1050,y:1080,health:70,radius:14},far={x:1380,y:1030,health:70,radius:14};
   const hidden={x:1000,y:1150,health:70,radius:14};
   phase4j.solids=[{kind:'rock',x:1000,y:1105,r:20}];
   foxes=[c,near,far,hidden];phase4gUpdateElite(c,.02);
   const callWarn=c.phase4gMode==='callTell'&&!near.phase4gHasteFor;
   const frost=phase5AddItem('frost');
   phase5GearActive(chick,frost);
   for(let i=0;i<70;i++)phase4gUpdateElite(c,.013);
   const canceled=!near.phase4gHasteFor&&!c.phase8Called&&foxes.length===4;
   c.phase4gMode='pursue';c.phase4gCooldown=0;phase4gUpdateElite(c,.02);
   for(let i=0;i<71;i++)phase4gUpdateElite(c,.013);
   const rally=near.phase4gHasteFor===2.1&&!far.phase4gHasteFor&&!hidden.phase4gHasteFor&&c.phase8Called&&foxes.length===5;
   c.phase4gMode='pursue';c.phase4gCooldown=0;phase4gUpdateElite(c,.02);
   for(let i=0;i<71;i++)phase4gUpdateElite(c,.013);
   const cap=foxes.length===5;
   const routes=[
    phase8PackSpecial({pack:0,slot:1},3,'risk'),
    phase8PackSpecial({pack:1,slot:1},3,'cover'),
    phase8PackSpecial({pack:0,slot:1},3,'short')||null,
    phase8PackSpecial({pack:1,slot:1},6,'risk'),
   ];
   phase4j.solids=[];
   const armor=phase5AddItem('armor'),rotary=phase5AddItem('rotary');
   player.x=1060;player.y=1000;
   const close=elite('stalker',1113,1000);foxes=[close];
   elapsed=10;
   phase5ArmorGuard(chick,armor);
   const before=close.health;
   phase5GearActive(chick,rotary);
   const followup=before-close.health===19.5&&phase5RoleStats.guards===1&&phase5RoleStats.punishes===1;
   if(!followup)throw new Error(JSON.stringify({before,after:close.health,stats:phase5RoleStats,close:[close.x,close.y],opening:close.phase5OpeningUntil}));
   Object.assign(player,phase5Coop());
   Object.assign(chick,{x:player.x,y:player.y,phase5PhoenixUsed:true,phase8PhoenixReady:38,phase5ShieldReady:22});
   const rapid=phase5RecallChick(chick)&&phase5DispatchChick(chick)&&chick.phase5PhoenixUsed&&chick.phase5ShieldReady===22;
   elapsed=39;
   const recharge=phase5RecallChick(chick)&&phase5DispatchChick(chick)&&!chick.phase5PhoenixUsed;
   Object.assign(chick,{equipment:[],x:player.x+500,y:player.y,phase5Departing:false});
   phase5Deliver();
   const remoteStayed=!chick.atCoop;
   chick.x=player.x+40;phase5Deliver();
   const physicalDelivery=remoteStayed&&chick.atCoop;
   // Friendly gear uses its owner's line of sight, not the guardian's.
   player.x=1010;player.y=1000;player.health=100;player.invulnerableFor=0;player.armor=0;
   Object.assign(chick,{x:1170,y:1000,atCoop:false});
   const target=elite('charger',1220,1000);foxes=[target];
   phase4j.solids=[{kind:'rock',x:1090,y:1000,r:34}];
   const beforeGear=target.health;
   phase5GearActive(chick,rotary);
   const sourceLos=target.health<beforeGear;
   // The same solid prevents even a point-blank attack on the guardian.
   target.phase6Route='risk';target.phase5DamageScale=1.6;target.phase4gMode='dash';
   phase4gDamagePlayer(13,target);
   const behindRock=player.health===100;
   phase4j.solids=[];
   phase4gDamagePlayer(13,target);
   const impact=behindRock&&player.health<81&&phase5RunStats.lastImpact?.pattern==='冲锋';
   // Late risk pack has one genuine, interruptible lane cutter. Shift the
   // guardian after it commits: the point must not follow the player.
   phase4j.reachable=phase4jNavBuild();
   Object.assign(player,{x:1440,y:1100});
   phase5.carried={route:'risk'};phase5.deliveries=5;phase5.runs=8;
   const order={pack:1,slot:2,role:'pincer',first:false,angle:.7,gapSide:-1};
   const wing={x:1260,y:1040,health:110,radius:14,phase5Ambush:true,phase6Order:order,phase6Run:8};
   const chief={x:1240,y:975,health:138,radius:14,xp:0,phase5Ambush:true,phase6Order:{...order,first:true},phase6Run:8};
   foxes=[wing,chief];
   phase4jSteer(wing,player.x,player.y);
   const cutoff=wing.phase6Post;
   player.y+=90;
   phase4jSteer(wing,player.x,player.y);
   const fixedLane=!!cutoff&&cutoff===wing.phase6Post&&phase6.tacticMessage.includes('截路');
   defeatFox(chief);
   const scattered=phase4jSteer(wing,player.x,player.y);
   const brokeFormation=chief.dead&&scattered.x===0&&scattered.y===0&&wing.phase6Post===null&&phase5RunStats.brokenPacks===1;
   return {impact,sourceLos,counts,networks,anchored,tell,dodged,singleHit,blocked,callWarn,canceled,rally,cap,routes,
      followup,rapid,recharge,physicalDelivery,fixedLane,brokeFormation};
  });
  console.log('Expedition:',result);
  const {counts,networks,routes,anchored,...checks}=result;
  assert.equal(counts.length,22);assert.ok(counts.every(x=>x===4));
  assert.deepEqual(networks,[]);assert.ok(anchored.reduce((a,b)=>a+b,0)>=40); assert.deepEqual(routes,['charger','stalker',null,'caller']);
  for(const [name,val] of Object.entries(checks))assert.equal(val,true,name);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
