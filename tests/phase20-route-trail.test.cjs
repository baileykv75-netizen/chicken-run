'use strict';
const assert=require('node:assert/strict');
const {encounter,trailAfter}=require('../src/phase6-routes.js');
let t={};
t=trailAfter(t,'short');assert.deepEqual(t,{short:1,cover:0,risk:0});
t=trailAfter(t,'short');assert.deepEqual(t,{short:2,cover:0,risk:0});
t=trailAfter(t,'short');t=trailAfter(t,'short');assert.deepEqual(t,{short:3,cover:0,risk:0});
assert.deepEqual(trailAfter(t,'cover'),{short:1,cover:1,risk:0});
assert.deepEqual(trailAfter(t,'risk'),{short:1,cover:0,risk:1});
assert.equal(trailAfter(t,'other'),t);
for(const route of ['short','cover','risk'])for(const round of [2,4,7])for(let s=0;s<75;s++){
  const options={seed:'TRAIL-'+s,route,round,pressure:65};
  const base=encounter(options);
  assert.deepEqual(encounter({...options,trail:1}),base);
  for(const trail of [2,3]){
    const now=encounter({...options,trail});
    const guards=now.spawns.filter(e=>e.readTrail);
    assert.equal(guards.length,trail-1);
    assert.equal(now.count,base.count+2);
    assert.equal(now.packs,Math.min(4,base.packs+1));
    assert.ok(guards.every(e=>e.first&&e.slot===0&&e.type==='brute'&&(e.cutback?Math.abs(e.angle)===.74:Math.abs(e.angle)<.66)));
    assert.ok(now.spawns.every(e=>e.slot>=0&&e.first===(e.slot===0)));
    assert.ok(now.spawns.every((e,i,a)=>!i||a[i-1].at<e.at));
    assert.equal(now.bonus,base.bonus);
    const counter=now.spawns.filter(e=>e.cutback);
    if(route==='cover'&&trail===3){
      assert.equal(counter.length,1);
      assert.equal(counter[0],guards[1]);
      assert.equal(counter[0].pack,now.packs-1);
      assert.equal(counter[0].gapSide,-guards[0].gapSide);
      assert.equal(Math.sign(counter[0].angle),-Math.sign(guards[0].angle));
    }else assert.deepEqual(counter,[]);
  }
}
console.log('Route trail caps, cooldown by alternate banking, deterministic readable extra intercepts and unchanged payouts');
