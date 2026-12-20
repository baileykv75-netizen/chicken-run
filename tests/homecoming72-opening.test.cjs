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
