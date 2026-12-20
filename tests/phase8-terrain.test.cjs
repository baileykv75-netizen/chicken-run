// Run: node tests/phase8-terrain.test.cjs
// Compare production geometry with the old full scan, not an idealized ray.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/phase4j-terrain.js'),'utf8');
function rng(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
function terrain(slow){
  const noop=()=>{};
  const sandbox=vm.createContext({
    world:{width:3328,height:2304},Math:Object.assign(Object.create(Math),{random:rng(31)}),
    clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),resetGame:noop,spawnPointNearCamera:noop,
    phase4hLocation:noop,phase4iSpawnEgg:noop,damageFox:noop,update:noop,drawBackground:noop,
    drawWorld:noop,drawFox:noop,
  });
  // The oracle deliberately explores the entire grid when choosing an exit.
  vm.runInContext(slow ? source.replace('if(isExit[i])break;', '') : source,sandbox);
  if(slow)vm.runInContext(`
    const freshGrid=phase4jNavBuild;
    phase4jNavBuild=()=>freshGrid();
    phase4jClear=function(x,y,r=14){
      if(x<r||x>world.width-r||y<r||y>world.height-r)return false;
      for(const o of phase4j.solids)if(phase4jHits(o,x,y,r))return false;
      return true;
    };
    phase4jLineClear=function(x1,y1,x2,y2,r=5){
      const steps=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/16));
      for(let i=1;i<=steps;i++){
        const t=i/steps;
        if(!phase4jClear(x1+(x2-x1)*t,y1+(y2-y1)*t,r))return false;
      }
      return true;
    };
  `,sandbox);
  sandbox.map=()=>vm.runInContext('phase4j',sandbox);
  return sandbox;
}
const fast=terrain(false),ref=terrain(true),random=rng(27);
const point=()=>[random()*(fast.world.width+50)-25,random()*(fast.world.height+50)-25];
const same=(op,...args)=>assert.equal(fast[op](...args),ref[op](...args),op+': '+args);
for(let seed=0;seed<3;seed++){
  for(const ctx of [fast,ref])ctx.phase4jGenerate();
  assert.equal(JSON.stringify(fast.map()),JSON.stringify(ref.map()),'generation and navigation');
  for(let i=0;i<1500;i++){
    const r=[0,5,14,18,24,35,48,49,105][i%9];
    const p=point();
    same('phase4jClear',...p,r);
    if(i%3===0)same('phase4jLineClear',...p,...point(),r);
  }
  for(const o of ref.map().solids){
    for(const d of [-1,0,1])for(const r of [5,48,49]){
      const x=(o.x??o.ax)+o.r+r+d,y=o.y??o.ay;
      same('phase4jClear',x,y,r);
      same('phase4jLineClear',x,y,x,y,r);
    }
  }
  const a={x:1664,y:1152},b={...a};
  for(let i=0;i<250;i++){
    const next=[a.x+(random()-.5)*300,a.y+(random()-.5)*300,18];
    assert.equal(fast.phase4jMoveEntity(a,...next),ref.phase4jMoveEntity(b,...next));
    assert.deepEqual(a,b,'collision and sliding must end at the same coordinates');
  }
  for(const [x,y,radius] of [[1664,1152,14],[121,1030,17],[984,175,15],[2547,1911,18]]){
    const fox={x,y,radius},control={...fox};
    fast.phase4jPlanEscape(fox);
    ref.phase4jPlanEscape(control);
    assert(fox.phase4jEscape?.path.length>0);
    assert.equal(JSON.stringify(fox.phase4jEscape),JSON.stringify(control.phase4jEscape),'escape path');
  }
}
const map=fast.map(),clear=fast.phase4jClear;
const rock=(x,y)=>({kind:'rock',x,y,r:32});
// Compare incremental additions (including a rejected full-height barrier
// and the last partial grid cell) with full recomputation after each trial.
map.solids=[];
let accepted=fast.phase4jNavBuild(),rejected=0;
for(const trial of [rock(128,128),{kind:'log',ax:830,ay:0,bx:830,by:2304,r:32},
  rock(3303,2279),{kind:'log',ax:820,ay:400,bx:870,by:570,r:13}]){
  map.solids.push(trial);
  const nav=fast.phase4jNavBuild(accepted,trial);
  assert.deepEqual(nav,fast.phase4jNavBuild());
  if(nav.ok)accepted=nav;else{rejected++;map.solids.pop();}
}
assert.equal(rejected,1);
map.solids=[rock(128,128)];
assert.equal(clear(128,128),false);
map.solids.push(rock(512,128));
assert.equal(clear(512,128),false);
map.solids.pop();
map.solids.push(rock(768,128));
assert.equal(clear(512,128),true,'replaced final candidate');
assert.equal(clear(768,128),false);
map.solids[0].x=1024;
fast.phase4jInvalidateGeometry();
assert.equal(clear(128,128),true);
assert.equal(clear(1024,128),false,'explicitly invalidated in-place edit');
map.solids=[rock(2048,128),map.solids[1]];
assert.equal(clear(2048,128),false,'same length and tail, new array');
fast.world.width=4096;
assert.equal(clear(2048,128),false,'changed bin stride');
assert.equal(clear(4096,2304,0),true);
assert.equal(clear(4096,2304,1),false);
console.log('Terrain matches full-scan generation, rays, sliding, escape and cache invalidation.');
