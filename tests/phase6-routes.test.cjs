// Run with node tests/phase6-routes.test.cjs
const assert = require('node:assert/strict');
const {plan, encounter, rng, pressureStep, pressureBudget} = require('../src/phase6-routes.js');

const profiles = ['short', 'cover', 'risk'];
const clear = (x,y,r) => Math.hypot(x-2120,y-1480) >= 310+r;
const rng1 = rng('牧场'), rng2 = rng('牧场');
for(let k=0;k<80;k++)assert.equal(rng1(),rng2());
for (const [width,height] of [[4200,3000],[3000,4500],[6000,3200]]) {
  const world = {width,height}, coop = {x:.18*width,y:.22*height};
  const range = e => Math.hypot(e.x-coop.x,e.y-coop.y);
  for (let seed=0; seed<100; seed++) {
    const input = {world,coop,seed,round:0,clear};
    const initial = plan(input);
    assert.deepEqual(plan(input),initial);
    assert.deepEqual(initial.map(e=>e.route),profiles);
    assert.ok(range(initial[0]) < range(initial[1]) && range(initial[1]) < range(initial[2]));
    assert.deepEqual(plan({...input,existing:initial}),[]);
    for (const egg of initial) {
      assert.ok(egg.x>=140 && egg.y>=140 && egg.x<=width-140 && egg.y<=height-140);
      assert.ok(range(egg)>=520 && clear(egg.x,egg.y,42));
      const others = Object.freeze(initial.filter(e=>e!==egg).map(e=>Object.freeze({...e})));
      const fresh = plan({...input,round:1,existing:others});
      assert.equal(fresh.length,1);
      assert.equal(fresh[0].route,egg.route);
      assert.notEqual(fresh[0].id,egg.id);
      for(const other of others){
        assert.ok(Math.hypot(egg.x-other.x,egg.y-other.y)>=420);
        assert.ok(Math.hypot(fresh[0].x-other.x,fresh[0].y-other.y)>=420);
      }
      for(const round of [0,3,6,9,1000]){
        const args={seed,route:egg.route,round,distance:range(egg),speed:250};
        const event=encounter(args);
        assert.deepEqual(encounter(args),event);
        assert.equal(event.bonus,egg.bonus);
        assert.ok(event.count>=10 && event.count<=24);
        assert.equal(event.spawns.length,event.count);
        assert.equal(event.spawns[0].at,0);
        assert.ok(Math.abs(event.spawns.at(-1).at-event.duration)<1e-9);
        for(const [i,s] of event.spawns.entries()){
          assert.ok(i===0 || s.at>event.spawns[i-1].at);
          assert.ok(Math.abs(s.angle)<=Math.PI);
          assert.ok(['swift','normal','brute'].includes(s.type));
        }
        if(round===0 && egg.route==='cover'){
          assert.equal(new Set(event.spawns.map(s=>Math.sign(s.angle))).size,1);
        }
      }
    }
  }
  assert.deepEqual(plan({world,coop,clear:()=>false}),[]);
  assert.notDeepEqual(plan({world,coop,seed:'A'}),plan({world,coop,seed:'B'}));
}
console.log('PASS: 300 seeded route boards, 900 single replacements, 4500 ambushes');


let hot=36;
for(let i=0;i<20;i++)hot=pressureStep({score:hot,round:7,active:true,carrying:true,health:1,kills:5}).score;
assert(hot>=70&&hot<=88);
const cool=pressureStep({score:hot,active:true,health:.24,damage:.2,grabs:1}).score;
assert.equal(cool,hot-12);
assert.equal(pressureStep({score:70}).score,70,'resting at the coop must not zero pressure or raise it');
assert.equal(pressureStep({score:57,active:false,health:.24}).score,57,'a stale wound must not drain quiet-coop pressure');
assert.equal(pressureStep({score:57,active:false,health:.24,damage:.02}).score,45,'fresh low-health contact still gives one relief step');
assert.equal(pressureStep({score:57,active:false,health:.8,losses:1}).score,48,'a real loss gets relief even when already home');
assert.equal(pressureStep({score:57,active:true,health:.24}).score,45,'staying outside under pressure still gives low-health relief');
assert(pressureStep({score:52,active:true,grabs:1}).score<52);
const low=pressureBudget(24),high=pressureBudget(hot);
assert(high.pace>low.pace&&high.pack>low.pack&&high.roaming>low.roaming);
const same={seed:'FARM-PRESSURE',round:4,route:'risk'};
assert(encounter({...same,pressure:hot}).count>encounter({...same,pressure:24}).count);
console.log('PASS: adaptive pressure rises, cools after harm, and affects future pack budgets');
