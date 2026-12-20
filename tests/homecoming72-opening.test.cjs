'use strict';
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {pressureStep,pressureBudget}=require('../src/phase6-routes.js');
for (const hunt of [false,true]) {
  let score=15;
  for(let sample=0;sample<40;sample++){
    const next=pressureStep({score,banked:0,round:0,hunt,active:true,carrying:true,kills:7});
    assert.equal(pressureBudget(next.score).phase==='hard',false);
    score=next.score;
  }
  assert.equal(score,hunt?46:41);
  const harmed=pressureStep({score,banked:0,hunt,active:true,carrying:true,health:.29,kills:7});
  assert.ok(harmed.score<score);
  assert.ok(pressureStep({score:69,banked:6,round:6,hunt,active:true,carrying:true,kills:7}).score>69);
}
const source=readFileSync(join(__dirname,'../src/phase4e2-progression.js'),'utf8');
const vmContext=vm.createContext({window:{addEventListener(){}},document:{querySelector:()=>null},ui:{upgradeChoices:{addEventListener(){}}},createPlayer(){},resetGame(){},defeatFox(){}});
vm.runInContext(source,vmContext);
const gate=vmContext.homecoming72DraftWindow;
assert.equal(gate({}),'opening');
assert.equal(gate({carried:true}),'');
assert.equal(gate({dropped:true,nearCoop:true}),'');
assert.equal(gate({fieldDraftUsed:true}),'');
assert.equal(gate({deliveries:1}),'');
assert.equal(gate({nearCoop:true,deliveries:1}),'coop');
console.log('Opening pressure ceiling, damage mercy, late escalation and no modal on a live egg verified.');
const {pressureOnPickup}=require('../src/phase6-routes.js');
for (const hunt of [false,true]) {
  const eachLeg=[];
  const settle=(score,opts)=>{for(let i=0;i<16;i++)score=pressureStep({score,active:true,...opts}).score;return score;};
  for(let round=0;round<=8;round++){
    const opts={round,banked:round,hunt};
    const outbound=settle(70,opts), recovery=settle(70,{...opts,breath:true});
    const pickup=pressureOnPickup({score:outbound,...opts,route:'short'});
    const returnLeg=settle(pickup,{...opts,carrying:true});
    assert.ok(recovery<outbound && outbound<returnLeg,{recovery,outbound,returnLeg,round});
    assert.equal(pressureOnPickup({score:outbound,...opts,health:.25}),outbound);
    assert.equal(settle(outbound,{...opts,kills:9}),outbound,'clearing an outward wave must not provoke stronger rovers');
    eachLeg.push([recovery,outbound,returnLeg]);
  }
  assert.ok(eachLeg[3][2]>eachLeg[4][2],'first blockade gives way to a relatively calmer trip');
  assert.ok(eachLeg[6][2]>eachLeg[7][2],'second spike has another trough before finale');
  assert.ok(eachLeg[8][2]>=78 && eachLeg[8][2]>eachLeg[7][2]);
  const base={score:42,round:4,banked:4,hunt};
  assert.ok(pressureOnPickup({...base,route:'risk'})>pressureOnPickup({...base,route:'short'}));
  console.log(hunt?'Hunt cadence':'Ordinary cadence',JSON.stringify(eachLeg));
}
