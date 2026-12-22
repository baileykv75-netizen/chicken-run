// Phase 4J: static rocks, fallen logs, mud and see-through shrubs.
// No trees, destruction, combat towers or new weapons.
const PHASE4J = Object.freeze({
  cell: 65, rockCount: 17, logCount: 11, mudCount: 13, bushCount: 19,
  mudSpeed: 0.80, clearCoop: 168, clearSpawn: 174,
});
let phase4j = { solids:[], mud:[], bushes:[], cols:0, rows:0, reachable:null };
function phase4jDistSq(x,y,x2,y2) { return (x-x2)**2+(y-y2)**2; }
function phase4jNearestOnLog(x,y,o) {
  const dx=o.bx-o.ax,dy=o.by-o.ay;
  const t=clamp(((x-o.ax)*dx+(y-o.ay)*dy)/Math.max(1,dx*dx+dy*dy),0,1);
  return {x:o.ax+dx*t,y:o.ay+dy*t};
}
function phase4jHits(o,x,y,r=0) {
  if(o.kind==='rock')return phase4jDistSq(x,y,o.x,o.y)<(o.r+r)**2;
  const near=phase4jNearestOnLog(x,y,o);
  return phase4jDistSq(x,y,near.x,near.y)<(o.r+r)**2;
}
// Static broad phase: steering probes many points along each ray. Expand each
// solid by the largest indexed probe so ordinary queries need just one bin.
// Exact circle/capsule checks, ray sample spacing and edge semantics are unchanged.
const PHASE4J_BIN=128, PHASE4J_PAD=48;
let phase4jBins=null;
function phase4jInvalidateGeometry(){phase4jBins=null;}
function phase4jBounds(o,r,size,cols,rows,extra=0){
  const rock=o.kind==='rock',pad=o.r+r;
  const left=Math.max(0,Math.floor(((rock?o.x:Math.min(o.ax,o.bx))-pad)/size));
  const top=Math.max(0,Math.floor(((rock?o.y:Math.min(o.ay,o.by))-pad)/size));
  const right=Math.min(cols-1,Math.floor(((rock?o.x:Math.max(o.ax,o.bx))+pad)/size)+extra);
  const bottom=Math.min(rows-1,Math.floor(((rock?o.y:Math.max(o.ay,o.by))+pad)/size)+extra);
  return {left,top,right,bottom};
}
function phase4jGeometry(){
  const solids=phase4j.solids, n=solids.length, last=solids[n-1], old=phase4jBins;
  // During generation a rejected last candidate may be replaced at equal length.
  // In-place edits to other entries must call phase4jInvalidateGeometry().
  if(old&&old.solids===solids&&old.n===n&&old.last===last&&
     old.width===world.width&&old.height===world.height)return old;
  const cols=Math.floor(world.width/PHASE4J_BIN)+1,rows=Math.floor(world.height/PHASE4J_BIN)+1;
  const bins=new Array(cols*rows);
  for(const o of solids){
    const {left,top,right,bottom}=phase4jBounds(o,PHASE4J_PAD,PHASE4J_BIN,cols,rows);
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const id=y*cols+x;
      if(!bins[id])bins[id]=[];
      bins[id].push(o);
    }
  }
  return phase4jBins={solids,n,last,width:world.width,height:world.height,cols,bins};
}
function phase4jProbe(grid,x,y,r){
  if(x<r || x>world.width-r || y<r || y>world.height-r)return false;
  const items=grid ? grid.bins[Math.floor(y/PHASE4J_BIN)*grid.cols+Math.floor(x/PHASE4J_BIN)]
    : phase4j.solids;
  if(items)for(let i=0;i<items.length;i++)if(phase4jHits(items[i],x,y,r))return false;
  return true;
}
function phase4jClear(x,y,r=14) {
  return phase4jProbe(r<=PHASE4J_PAD?phase4jGeometry():null,x,y,r);
}
function phase4jNearestFree(x,y,r=20) {
  if(phase4jClear(x,y,r))return{x,y};
  for(let d=30;d<=240;d+=30){
    for(let k=0;k<16;k++){
      const a=2*Math.PI*k/16,xx=clamp(x+Math.cos(a)*d,r,world.width-r);
      const yy=clamp(y+Math.sin(a)*d,r,world.height-r);
      if(phase4jClear(xx,yy,r))return{x:xx,y:yy};
    }
  }
  return {x:world.width/2,y:world.height/2};
}
function phase4jMudAt(x,y) {
  for(const o of phase4j.mud)
    if(((x-o.x)/o.rx)**2+((y-o.y)/o.ry)**2<1)return true;
  return false;
}
function phase4jBushAt(x,y) {
  return phase4j.bushes.some(o=>phase4jDistSq(x,y,o.x,o.y)<o.r**2);
}
function phase4jMoveEntity(entity, nextX,nextY,r=14) {
  if(!entity || !Number.isFinite(nextX+nextY))return false;
  const startX=entity.x,startY=entity.y;
  const factor=phase4jMudAt(startX,startY)?PHASE4J.mudSpeed:1;
  const dx=(nextX-startX)*factor,dy=(nextY-startY)*factor;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/10));
  let blocked=false;
  for(let i=0;i<steps;i++){
    const xx=clamp(entity.x+dx/steps,r,world.width-r);
    const yy=clamp(entity.y+dy/steps,r,world.height-r);
    if(phase4jClear(xx,yy,r)){entity.x=xx;entity.y=yy;continue;}
    // Sliding along each axis prevents sticky corners.
    let moved=false;
    if(phase4jClear(xx,entity.y,r)){entity.x=xx;moved=true;}
    if(phase4jClear(entity.x,yy,r)){entity.y=yy;moved=true;}
    if(!moved)blocked=true;
  }
  return !blocked;
}
function phase4jSteer(entity,tx,ty) {
  const dx=tx-entity.x,dy=ty-entity.y,d=Math.hypot(dx,dy);
  if(d<1)return{x:0,y:0};
  const direct={x:dx/d,y:dy/d},r=(entity.radius||14)+2;
  if(phase4jLineClear(entity.x,entity.y,tx,ty,r)) {
    entity.phase4jWaypoint=null;
    return direct;
  }
  const path=entity.phase4jPath;
  if(path?.length) {
    while(path.length && Math.hypot(path[0].x-entity.x,path[0].y-entity.y)<11) path.shift();
    if(path.length && phase4jLineClear(entity.x,entity.y,path[0].x,path[0].y,r)){
      const a=Math.atan2(path[0].y-entity.y,path[0].x-entity.x);
      return {x:Math.cos(a),y:Math.sin(a)};
    }
    entity.phase4jPath=null;
  }
  const waypoint=entity.phase4jWaypoint;
  if(waypoint && Math.hypot(waypoint.x-entity.x,waypoint.y-entity.y)>14
     && phase4jLineClear(entity.x,entity.y,waypoint.x,waypoint.y,r)) {
    const angle=Math.atan2(waypoint.y-entity.y,waypoint.x-entity.x);
    return{x:Math.cos(angle),y:Math.sin(angle)};
  }
  entity.phase4jWaypoint=null;
  // Find the first rock/log intercepting the line of travel.
  let blocker=null;
  const look=Math.min(d,400),step=16,count=Math.ceil(look/step);
  for(let i=1;i<=count&&!blocker;i++){
    const t=i/count;
    const x=entity.x+direct.x*look*t,y=entity.y+direct.y*look*t;
    blocker=phase4j.solids.find(o=>phase4jHits(o,x,y,r))||null;
  }
  if(!blocker)return direct;
  const margin=r+22,candidates=[];
  if(blocker.kind==='log'){
    const ux=(blocker.bx-blocker.ax),uy=(blocker.by-blocker.ay);
    const len=Math.hypot(ux,uy)||1,ax=ux/len,ay=uy/len,nx=-ay,ny=ax;
    const side=((entity.x-blocker.ax)*nx+(entity.y-blocker.ay)*ny)>=0?1:-1;
    const routes=[];
    for(const end of [{x:blocker.ax,y:blocker.ay,out:-1},{x:blocker.bx,y:blocker.by,out:1}]){
      const near={x:end.x+nx*margin*side+ax*margin*end.out,
        y:end.y+ny*margin*side+ay*margin*end.out};
      const far={x:end.x-nx*margin*side+ax*margin*end.out,
        y:end.y-ny*margin*side+ay*margin*end.out};
      if(!phase4jClear(near.x,near.y,r)||!phase4jClear(far.x,far.y,r))continue;
      if(!phase4jLineClear(entity.x,entity.y,near.x,near.y,r)
        ||!phase4jLineClear(near.x,near.y,far.x,far.y,r)
        ||!phase4jLineClear(far.x,far.y,tx,ty,r))continue;
      routes.push({near,far,cost:Math.hypot(near.x-entity.x,near.y-entity.y)
        +Math.hypot(far.x-near.x,far.y-near.y)+Math.hypot(tx-far.x,ty-far.y)});
    }
    routes.sort((a,b)=>a.cost-b.cost);
    if(routes.length){
      entity.phase4jPath=[routes[0].near,routes[0].far];
      const a=Math.atan2(routes[0].near.y-entity.y,routes[0].near.x-entity.x);
      return{x:Math.cos(a),y:Math.sin(a)};
    }
  }
  if(blocker.kind==='rock'){
    const rad=blocker.r+margin;
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      candidates.push({x:blocker.x+Math.cos(a)*rad,y:blocker.y+Math.sin(a)*rad});
    }
  }else{
    const vx=blocker.bx-blocker.ax,vy=blocker.by-blocker.ay;
    const len=Math.hypot(vx,vy)||1,nx=-vy/len,ny=vx/len;
    for(const end of [{x:blocker.ax,y:blocker.ay},{x:blocker.bx,y:blocker.by}])
      for(const sign of [-1,1])
        candidates.push({x:end.x+nx*margin*sign,y:end.y+ny*margin*sign});
  }
  let best=null,bestScore=Infinity;
  for(const p of candidates){
    if(!phase4jClear(p.x,p.y,r))continue;
    if(!phase4jLineClear(entity.x,entity.y,p.x,p.y,r))continue;
    const remaining=Math.hypot(tx-p.x,ty-p.y);
    const score=Math.hypot(p.x-entity.x,p.y-entity.y)+remaining
      +(phase4jLineClear(p.x,p.y,tx,ty,r)?0:175);
    if(score<bestScore){best=p;bestScore=score;}
  }
  if(best){
    entity.phase4jWaypoint=best;
    const angle=Math.atan2(best.y-entity.y,best.x-entity.x);
    return{x:Math.cos(angle),y:Math.sin(angle)};
  }
  // If two nearby obstacles overlap, a short tangent avoids a stationary loop.
  const nearest=blocker.kind==='rock'?blocker:phase4jNearestOnLog(entity.x,entity.y,blocker);
  const rad=Math.atan2(entity.y-nearest.y,entity.x-nearest.x);
  const a=rad+Math.PI/2*(entity.phase4jTurn||1);
  return{x:Math.cos(a),y:Math.sin(a)};
}
function phase4jNavBuild(previous=null,added=null){
  const size=PHASE4J.cell;
  const cols=Math.ceil(world.width/size),rows=Math.ceil(world.height/size);
  const pass=new Uint8Array(cols*rows);
  // A trial adds one solid to the last accepted grid. Recheck only the
  // affected cells (include clamped edge centres), but still flood the full
  // graph. Authored layouts and the final verification use a fresh build.
  const incremental=previous&&added;
  const {left,top,right,bottom}=incremental ? phase4jBounds(added,24,size,cols,rows,1)
    : {left:0,top:0,right:cols-1,bottom:rows-1};
  if(incremental)pass.set(previous.pass);
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const cx=Math.min(world.width-25,x*size+size/2);
    const cy=Math.min(world.height-25,y*size+size/2);
    if(!incremental)pass[y*cols+x]=phase4jClear(cx,cy,24)?1:0;
    else if(phase4jHits(added,cx,cy,24))pass[y*cols+x]=0;
  }
  // Keep all usable cells in one connected component, not just the coop.
  const start=Math.floor(rows/2)*cols+Math.floor(cols/2);
  if(!pass[start])return{ok:false,pass,cols,rows};
  const marked=new Uint8Array(pass.length),queue=new Int32Array(pass.length);
  let head=0,tail=0;queue[tail++]=start;marked[start]=1;
  // This flood runs for every candidate; avoid one new array per cell.
  const steps=[-1,1,-cols,cols];
  while(head<tail){
    const index=queue[head++],x=index%cols;
    for(let side=0;side<4;side++){
      if((side===0&&x===0)||(side===1&&x===cols-1))continue;
      const next=index+steps[side];
      if(next<0||next>=pass.length||!pass[next]||marked[next])continue;
      marked[next]=1;queue[tail++]=next;
    }
  }
  // Tiny fully enclosed pockets are not acceptable even if unused.
  for(let i=0;i<pass.length;i++)if(pass[i]&&!marked[i])return{ok:false,pass,cols,rows};
  return{ok:true,pass,cols,rows,marked};
}
function phase4jSafeCandidate(o) {
  const origin={x:world.width/2,y:world.height/2};
  const coop={x:world.width*.18,y:world.height*.22};
  const loc=o.kind==='log'?{x:(o.ax+o.bx)/2,y:(o.ay+o.by)/2}:o;
  const extent=o.kind==='log'?Math.hypot(o.bx-o.ax,o.by-o.ay)/2+o.r:o.r;
  if(Math.hypot(loc.x-origin.x,loc.y-origin.y)<PHASE4J.clearSpawn+extent)return false;
  if(Math.hypot(loc.x-coop.x,loc.y-coop.y)<PHASE4J.clearCoop+extent)return false;
  for(const other of phase4j.solids) {
    const pos=other.kind==='log'?{x:(other.ax+other.bx)/2,y:(other.ay+other.by)/2}:other;
    const radius=other.kind==='log'?Math.hypot(other.bx-other.ax,other.by-other.ay)/2+other.r:other.r;
    if(phase4jDistSq(loc.x,loc.y,pos.x,pos.y)<(extent+radius+65)**2)return false;
  }
  return true;
}
function phase4jGenerate(){
  phase4j={solids:[],mud:[],bushes:[],cols:0,rows:0,reachable:null};
  const random=typeof phase6!=='undefined'&&phase6.random?.terrain || Math.random;
  const rand=(a,b)=>a+random()*(b-a);
  const newXY=()=>({x:rand(160,world.width-160),y:rand(160,world.height-160)});
  let rocks=0,logs=0,accepted=null;
  for(let i=0;i<250&&(rocks<PHASE4J.rockCount||logs<PHASE4J.logCount);i++){
    const makeLog=logs<PHASE4J.logCount&&(rocks>=PHASE4J.rockCount||random()<.43);
    const p=newXY();let o;
    if(makeLog){
      const angle=rand(0,Math.PI),len=rand(90,150);
      o={kind:'log',ax:p.x-Math.cos(angle)*len/2,ay:p.y-Math.sin(angle)*len/2,
        bx:p.x+Math.cos(angle)*len/2,by:p.y+Math.sin(angle)*len/2,r:13};
    } else o={kind:'rock',x:p.x,y:p.y,r:rand(29,43)};
    if(!phase4jSafeCandidate(o))continue;
    phase4j.solids.push(o);
    const nav=phase4jNavBuild(accepted,o);
    if(!nav.ok){phase4j.solids.pop();continue;}
    accepted=nav;
    if(makeLog)logs++;else rocks++;
  }
  for(let i=0;i<PHASE4J.mudCount;i++){
    const p=newXY();phase4j.mud.push({...p,rx:rand(62,115),ry:rand(38,65)});
  }
  for(let i=0;i<PHASE4J.bushCount;i++){
    const p=newXY();
    if(!phase4jClear(p.x,p.y,35))continue;
    phase4j.bushes.push({...p,r:rand(38,68)});
  }
  const nav=phase4jNavBuild();
  phase4j.cols=nav.cols;phase4j.rows=nav.rows;phase4j.reachable=nav;
}
function phase4jReachable(x,y,r=18) {
  if(!phase4jClear(x,y,r))return false;
  const nav=phase4j.reachable;
  if(!nav?.marked)return true;
  const cx=clamp(Math.floor(x/PHASE4J.cell),0,nav.cols-1);
  const cy=clamp(Math.floor(y/PHASE4J.cell),0,nav.rows-1);
  return nav.marked[cy*nav.cols+cx]===1;
}
function phase4jFindObjective(x,y,r=38) {
  if(phase4jReachable(x,y,r))return{x,y};
  const original={x,y};
  for(let d=48;d<=380;d+=32)for(let i=0;i<20;i++){
    const a=i*Math.PI/10;
    const xx=clamp(original.x+Math.cos(a)*d,r+10,world.width-r-10);
    const yy=clamp(original.y+Math.sin(a)*d,r+10,world.height-r-10);
    if(phase4jReachable(xx,yy,r))return{x:xx,y:yy};
  }
  const cx=world.width/2,cy=world.height/2;
  return phase4jNearestFree(cx,cy,r);
}
// Terrain is regenerated only on restart, not every frame.
const phase4jResetBase=resetGame;
resetGame=function resetPhase4jGame(){
  phase4jResetBase();
  phase4jGenerate();
};
const phase4jSpawnPointBase=spawnPointNearCamera;
spawnPointNearCamera=function spawnPhase4jPoint(){
  const p=phase4jSpawnPointBase();
  return phase4jFindObjective(p.x,p.y,22);
};
// Both event and egg locations reuse the same nav-valid spawn filter.
const phase4jEventLocationBase=phase4hLocation;
phase4hLocation=function phase4jEventLocation(){
  const p=phase4jEventLocationBase();
  return phase4jFindObjective(p.x,p.y,45);
};
const phase4jEggSpawnBase=phase4iSpawnEgg;
phase4iSpawnEgg=function phase4jSpawnSafeEgg(){
  const made=phase4jEggSpawnBase();
  if(made&&phase4i?.egg?.status==='ground'){
    const p=phase4jFindObjective(phase4i.egg.x,phase4i.egg.y,35);
    phase4i.egg.x=p.x;phase4i.egg.y=p.y;
  }
  return made;
};
function phase4jVisible(o,margin=140){
  const hw=width/(2*camera.zoom)+margin,hh=height/(2*camera.zoom)+margin;
  return Math.abs(o.x-camera.x)<=hw&&Math.abs(o.y-camera.y)<=hh;
}
// The ink's outer ellipse is the same as phase4jMudAt, not a tilted
// approximation. All patches share one tiny bitmap; current movement/nav
// stays unchanged and the dry gap between patches stays readable.
let phase4jMudInk=null;
function phase4jMudSurface(){
  if(phase4jMudInk)return phase4jMudInk;
  const layer=document.createElement('canvas');
  layer.width=128;layer.height=72;
  const g=layer.getContext('2d');
  const edge=new Path2D();edge.ellipse(64,36,63.5,35.5,0,0,Math.PI*2);
  const wash=g.createLinearGradient(0,0,0,72);
  wash.addColorStop(0,'#b1a57bcc');wash.addColorStop(.42,'#887e60da');
  wash.addColorStop(.73,'#667c70d6');wash.addColorStop(1,'#9b8e66cc');
  g.fillStyle=wash;g.fill(edge);
  g.save();g.clip(edge);
  // Shallow water pools sit inside the true slowdown ellipse. Wet soil
  // remains visible around them: no deceptive extension of the collision.
  for(const [x,y,rx,ry] of [[33,31,29,13],[88,39,30,14],[51,49,26,10]]){
    g.save();g.translate(x,y);g.scale(1,ry/rx);
    const pool=g.createRadialGradient(-rx*.26,-rx*.23,2,0,0,rx);
    pool.addColorStop(0,'#c4c6a260');pool.addColorStop(.58,'#67877b58');pool.addColorStop(1,'#61746600');
    g.fillStyle=pool;g.beginPath();g.arc(0,0,rx,0,Math.PI*2);g.fill();g.restore();
  }
  g.strokeStyle='#6258437e';g.lineWidth=3;g.stroke(edge);
  g.beginPath();g.ellipse(64,36,58,30,0,Math.PI*.10,Math.PI*1.11);
  g.strokeStyle='#d8cc9c82';g.lineWidth=1.4;g.stroke();
  g.lineCap='round';
  for(const [x,y,w] of [[18,23,9],[34,28,17],[80,21,18],[68,45,22],[24,44,16],[44,54,12],[83,57,14],[94,35,15]]){
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+w*.47,y+1.2,x+w,y-.3);
    g.strokeStyle='#dec79b71';g.stroke();
    g.beginPath();g.moveTo(x+3,y+3);g.lineTo(x+w*.72,y+2.9);
    g.strokeStyle='#485f535e';g.stroke();
  }
  // Varied shore flecks and fine reed stems, all inside the cached patch.
  for(const [x,y,h] of [[15,28,5],[13,39,4],[20,49,6],[34,60,5],[100,53,5],[114,33,5],[106,22,4],[93,14,4]]){
    g.strokeStyle='#506b5e9e';g.lineWidth=1.05;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-1,y-h*.5,x-2,y-h);
    g.moveTo(x,y);g.quadraticCurveTo(x+1,y-h*.5,x+3,y-h*.77);g.stroke();
    g.strokeStyle='#c6b98d91';g.beginPath();g.moveTo(x,y);g.lineTo(x+.4,y-h*1.2);g.stroke();
  }
  g.restore();
  phase4jMudInk=layer;return layer;
}
// Bark and cut-end ink is baked once per physical log. The original segment
// and radius are the only source of its silhouette; none of this is geometry.
const phase72LogInk=new WeakMap();
function phase72LogSurface(o){
  const length=Math.hypot(o.bx-o.ax,o.by-o.ay),r=o.r,pad=r+4;
  const cached=phase72LogInk.get(o);
  if(cached&&cached.length===length&&cached.r===r)return cached;
  const layer=document.createElement('canvas');
  layer.width=Math.ceil(length+2*pad);layer.height=Math.ceil(2*pad);
  const g=layer.getContext('2d'),x=pad,y=pad;
  g.lineCap=g.lineJoin='round';
  const bark=new Path2D();bark.roundRect(x-r,y-r,length+2*r,2*r,r);
  g.fillStyle='#604c3e';g.lineWidth=3.4;g.strokeStyle='#705646';g.stroke(bark);
  const skin=g.createLinearGradient(0,y-r,0,y+r);
  skin.addColorStop(0,'#ba9972');skin.addColorStop(.4,'#a88765');skin.addColorStop(1,'#80604a');
  g.fillStyle=skin;g.fill(bark);
  g.save();g.clip(bark);
  // Long uneven grain in alternating light and shade. A dark cut-end rim
  // and rings at the segment tips keep the obstacle recognizable as wood.
  const vein=(dy,delta,tint,w)=>{
    g.strokeStyle=tint;g.lineWidth=w;g.beginPath();
    g.moveTo(x+r*.32,y+dy);g.bezierCurveTo(x+length*.34,y+dy+delta,x+length*.68,y+dy-delta,x+length-r*.28,y+dy*.87);g.stroke();
  };
  vein(-r*.52,-r*.20,'#dbc39c91',1.6);
  vein(-r*.16,r*.24,'#7154419c',1.35);
  vein(r*.30,-r*.22,'#6b51433d',2.1);
  vein(r*.58,r*.09,'#c1a28177',1);
  for(const [cx,side] of [[x,-1],[x+length,1]]){
    g.fillStyle='#725340';g.beginPath();g.ellipse(cx+side*r*.22,y,r*.67,r*.94,0,0,Math.PI*2);g.fill();
    g.fillStyle='#c9ae83';g.beginPath();g.ellipse(cx+side*r*.24,y-r*.06,r*.51,r*.76,0,0,Math.PI*2);g.fill();
    g.strokeStyle='#8b684d';g.lineWidth=1.15;
    for(const k of [.70,.38]){g.beginPath();g.ellipse(cx+side*r*.24,y-r*.06,r*.51*k,r*.76*k,0,-.55,Math.PI*1.66);g.stroke();}
    g.strokeStyle='#876b4e9c';g.beginPath();g.moveTo(cx+side*r*.22,y);g.lineTo(cx+side*r*.48,y+r*.45);g.stroke();
  }
  g.restore();
  const entry={layer,length,r,pad};phase72LogInk.set(o,entry);return entry;
}
function phase4jDrawTerrain(){
  context.save();
  for(const m of phase4j.mud) {
    if(!phase4jVisible(m,130))continue;
    context.drawImage(phase4jMudSurface(),m.x-m.rx,m.y-m.ry,m.rx*2,m.ry*2);
  }
  for(const o of phase4j.solids){
    const c=o.kind==='rock'?o:{x:(o.ax+o.bx)/2,y:(o.ay+o.by)/2};
    if(!phase4jVisible(c,150))continue;
    if(o.kind==='rock'){
      const r=o.r;
      context.fillStyle='rgba(72,77,55,.19)';
      context.beginPath();context.ellipse(o.x+3,o.y+r*.54,r*1.01,r*.34,0,0,Math.PI*2);context.fill();
      context.fillStyle='#919e91';context.strokeStyle='#627469';context.lineWidth=3;
      context.beginPath();context.moveTo(o.x-r*.97,o.y+r*.15);
      context.quadraticCurveTo(o.x-r*.73,o.y-r*.71,o.x-r*.20,o.y-r*.80);
      context.quadraticCurveTo(o.x+r*.61,o.y-r*.91,o.x+r*.88,o.y-r*.25);
      context.quadraticCurveTo(o.x+r*1.03,o.y+r*.53,o.x+r*.39,o.y+r*.66);
      context.quadraticCurveTo(o.x-r*.56,o.y+r*.73,o.x-r*.97,o.y+r*.15);
      context.fill();context.stroke();
      context.fillStyle='#b7c3b1';
      context.beginPath();context.moveTo(o.x-r*.69,o.y-r*.06);
      context.quadraticCurveTo(o.x-r*.20,o.y-r*.79,o.x+r*.27,o.y-r*.57);
      context.quadraticCurveTo(o.x+r*.08,o.y-r*.25,o.x-r*.19,o.y-r*.15);
      context.closePath();context.fill();
      context.strokeStyle='rgba(77,107,88,.46)';context.lineWidth=1.4;
      context.beginPath();context.moveTo(o.x+r*.45,o.y-r*.48);
      context.lineTo(o.x+r*.29,o.y+r*.03);context.lineTo(o.x+r*.50,o.y+r*.33);context.stroke();
    }else{
      const ink=phase72LogSurface(o);
      context.save();context.translate(o.ax,o.ay);context.rotate(Math.atan2(o.by-o.ay,o.bx-o.ax));
      context.drawImage(ink.layer,-ink.pad,-ink.pad);context.restore();
    }
  }
  for(const b of phase4j.bushes){
    if(!phase4jVisible(b,90))continue;
    if(typeof stage4eDrawSceneImage==='function'&&stage4eDrawSceneImage('bush',b.x,b.y,b.r*2,b.r*1.45,0,.86))continue;
    context.fillStyle='rgba(100,137,88,.25)';
    for(const [dx,dy,rr] of [[-b.r*.34,0,.62],[b.r*.28,-5,.7],[0,-b.r*.2,.7]]){
      context.beginPath();context.arc(b.x+dx,b.y+dy,b.r*rr,0,Math.PI*2);context.fill();
    }
  }
  context.restore();
}
const phase4jBackgroundBase=drawBackground;
drawBackground=function drawPhase4jBackground(){phase4jBackgroundBase();phase4jDrawTerrain();};
function phase4jDrawBushCanopy(){
  context.save();
  for(const b of phase4j.bushes){
    if(!phase4jVisible(b,80))continue;
    context.fillStyle='rgba(93,128,82,.14)';
    context.strokeStyle='rgba(81,121,73,.30)';context.lineWidth=1.5;
    for(const [dx,dy,r] of [[-.34,.02,.64],[.31,-.04,.68],[0,-.23,.66]]){
      context.beginPath();context.arc(b.x+b.r*dx,b.y+b.r*dy,b.r*r,0,Math.PI*2);
      context.fill();context.stroke();
    }
  }
  context.restore();
}
const phase4jWorldBase=drawWorld;
drawWorld=function drawPhase4jWorld(){
  phase4jWorldBase();phase4jDrawBushCanopy();
  for(const fox of foxes){
    if(fox.dead || !fox.carrying || !phase4jVisible(fox,80))continue;
    context.save();
    context.translate(fox.x,fox.y);
    const facing=fox.phase4jEscapeFacing || nearestWorldEdgeVector(fox.x,fox.y);
    if(fox.phase4gKind && typeof stage4d2DrawImage==='function')
      stage4d2DrawImage('chick',-facing.y*13,facing.x*13-5,25,25,0);
    // Draw after the bush canopy for both regular and elite abductors.
    const snared=fox.phase13SnareUntil>elapsed;
    if(snared){
      context.strokeStyle='#d7e8a0';context.lineWidth=2;
      context.beginPath();context.ellipse(0,10,(fox.radius||14)+6,8,0,0,Math.PI*2);context.stroke();
    }
    roundedRectangle(-40,-60,80,19,7,snared?'rgba(58,70,42,.96)':'rgba(91,47,37,.94)');
    context.font='bold 12px sans-serif';context.textAlign='center';
    context.textBaseline='middle';context.fillStyle='#fff2bc';
    const captive=phase5EscortName(fox.carrying,true);
    context.fillText(captive+' · '+(fox.phase4jPickupFor>0?'截住它':snared?'趁慢救援':'追击救援'),0,-50);
    context.rotate(Math.atan2(facing.y,facing.x));
    context.beginPath();context.moveTo(39,0);context.lineTo(30,-6);
    context.lineTo(30,6);context.closePath();context.fill();
    context.lineWidth=2;context.strokeStyle='#923e35';context.stroke();
    context.restore();
  }
};
// Shrubs are concealment, not collision or full invisibility.
const phase4jFoxDrawBase=drawFox;
drawFox=function drawPhase4jConcealedFox(fox){
  context.save();
  if(!fox.carrying && !['windup','stalkTell','callTell','chargeTell','swipeTell'].includes(fox.phase4gMode) &&
    phase4jBushAt(fox.x,fox.y) &&
    phase4jDistSq(player.x,player.y,fox.x,fox.y)>95**2)
    context.globalAlpha*=.46;
  phase4jFoxDrawBase(fox);
  context.restore();
};

function phase4jLineClear(x1,y1,x2,y2,r=5) {
  const dist=Math.hypot(x2-x1,y2-y1);
  const steps=Math.max(1,Math.ceil(dist/16));
  const grid=r<=PHASE4J_PAD?phase4jGeometry():null;
  for(let i=1;i<=steps;i++) {
    const t=i/steps;
    if(!phase4jProbe(grid,x1+(x2-x1)*t,y1+(y2-y1)*t,r))return false;
  }
  return true;
}
// Draw a single shot to the first solid edge, once at firing time. Use the
// existing rock/log bins; target LOS and damage keep their original checks.
function phase14TraceLength(x,y,dx,dy,reach){
  if(reach<=0)return 0;
  const grid=phase4jGeometry(),steps=Math.ceil(reach/8),radius=5;
  let before=0;
  for(let i=1;i<=steps;i++){
    const distance=reach*i/steps;
    if(phase4jProbe(grid,x+dx*distance,y+dy*distance,radius)){before=distance;continue;}
    let blocked=distance;
    for(let n=0;n<4;n++){
      const mid=(before+blocked)*.5;
      if(phase4jProbe(grid,x+dx*mid,y+dy*mid,radius))before=mid;
      else blocked=mid;
    }
    return before;
  }
  return reach;
}
// Prevent attacks on foxes through solid rock/logs. This is deliberately shared
// by all weapons to avoid inconsistent gun/spear piercing behavior in 4J.
const phase4jDamageFoxBase=damageFox;
damageFox=function damagePhase4jFox(fox,damage,direction,knockback,stun=0,source=player) {
  if (source && !phase4jLineClear(source.x,source.y,fox.x,fox.y,5))return;
  const startX=fox.x,startY=fox.y,priorHealth=fox.health;
  const braced=damage>0&&Number.isFinite(fox.phase15BraceYaw)&&phase15BraceAbsorbs(fox,source);
  phase4jDamageFoxBase(fox,braced?damage*PHASE15_BRACE.damage:damage,direction,knockback,stun);
  if(braced&&fox.health<priorHealth)fox.phase15BraceFlash=elapsed+.18;
  if(fox.dead)return;
  const nx=fox.x,ny=fox.y;
  fox.x=startX;fox.y=startY;
  phase4jMoveEntity(fox,nx,ny,fox.radius||14);
  if(!fox.carrying || fox.health>=priorHealth)return;
  // A heavy stagger dislodges the chick at the original point of impact.
  // Light hits keep the chase going; no kill, loot or XP is fabricated.
  if(stun>=.55){
    const chick=fox.carrying;
    fox.carrying=null;fox.target=null;fox.phase4jEscape=null;
    fox.phase4jEscapeFacing=null;fox.phase4jPickupFor=0;
    if(fox.phase4gKind){
      fox.phase4gMode='pursue';fox.phase4gClock=0;
      fox.phase4gCooldown=Math.max(fox.phase4gCooldown||0,1.2);
    }
    chick.carriedBy=null;
    chick.x=startX;chick.y=startY;chick.downedFor=0;chick.reviveProgress=0;
    chick.health=Math.max(18,chick.health||0);chick.invulnerableFor=1.2;
    addParticles(startX,startY,'+',4);
    phase5RunStats.rescued++;
    phase72ConfirmRelease(chick);
    phase4iMessage('重击救回'+phase5EscortName(chick)+phase72ChickNameSuffix(chick)+'！带它撤出包围');
  }else{
    fox.carrying.x=fox.x;fox.carrying.y=fox.y+14;
    const node=fox.phase4jEscape?.path[0];
    if(node&&!phase4jLineClear(fox.x,fox.y,node.x,node.y,fox.radius||14))
      fox.phase4jEscape=null;
  }
};
// Knockback from older skills should not strand the player or chicks inside a rock.
const phase4jUpdateBase=update;
// Weak keys keep a single reusable snapshot for each live entity. The epoch
// prevents a newcomer or replacement from inheriting an older chick's position.
const phase20TerrainBefore=new WeakMap();
let phase20TerrainEpoch=0;
update=function updatePhase4jTerrain(dt) {
  const px=player?.x,py=player?.y,epoch=++phase20TerrainEpoch;
  for(const chick of chicks){
    let before=phase20TerrainBefore.get(chick);
    if(!before){before={x:0,y:0,epoch:0};phase20TerrainBefore.set(chick,before);}
    before.x=chick.x;before.y=chick.y;before.epoch=epoch;
  }
  phase4jUpdateBase(dt);
  if(state!=='playing' || !player)return;
  if(!phase4jClear(player.x,player.y,player.radius||18) && Number.isFinite(px+py)){
    const nx=player.x,ny=player.y;
    player.x=px;player.y=py;
    phase4jMoveEntity(player,nx,ny,player.radius||18);
  }
  for(const chick of chicks){
    if(chick.lost||chick.carriedBy||phase4jClear(chick.x,chick.y,chick.radius||10))continue;
    const before=phase20TerrainBefore.get(chick);
    if(before?.epoch!==epoch)continue;
    const nx=chick.x,ny=chick.y;
    chick.x=before.x;chick.y=before.y;
    phase4jMoveEntity(chick,nx,ny,chick.radius||10);
  }
};

// Capturing a chick uses a committed, obstacle-aware exit path. The previous
// implementation recomputed the nearest map edge every frame, aimed outside
// the navigable world, and oscillated at corners / obstacle edges.
function phase4jPlanEscape(fox) {
  const radius=fox.radius||14, clearance=radius+3;
  const cols=Math.ceil(world.width/PHASE4J.cell);
  const rows=Math.ceil(world.height/PHASE4J.cell);
  const valid=new Uint8Array(cols*rows);
  const cx=i=>Math.min(world.width-clearance,Math.floor(i%cols)*PHASE4J.cell+PHASE4J.cell/2);
  const cy=i=>Math.min(world.height-clearance,Math.floor(i/cols)*PHASE4J.cell+PHASE4J.cell/2);
  for(let i=0;i<valid.length;i++)valid[i]=phase4jClear(cx(i),cy(i),clearance)?1:0;
  // Find a node reachable from the current physical fox position, even when
  // its current grid cell is classified as blocked by coarse rasterization.
  let start=-1,startDist=Infinity;
  const gx=Math.floor(fox.x/PHASE4J.cell),gy=Math.floor(fox.y/PHASE4J.cell);
  for(let y=Math.max(0,gy-3);y<=Math.min(rows-1,gy+3);y++)
    for(let x=Math.max(0,gx-3);x<=Math.min(cols-1,gx+3);x++){
      const i=y*cols+x,d=Math.hypot(cx(i)-fox.x,cy(i)-fox.y);
      if(valid[i]&&d<startDist&&phase4jLineClear(fox.x,fox.y,cx(i),cy(i),clearance)){
        start=i;startDist=d;
      }
    }
  const inset=radius+5;
  const exits=[];
  for(let y=0;y<rows;y++)for(const x of [0,cols-1]) {
    const i=y*cols+x;
    const point={x:x===0?inset:world.width-inset,y:cy(i)};
    if(valid[i]&&phase4jClear(point.x,point.y,clearance)
      &&phase4jLineClear(cx(i),cy(i),point.x,point.y,clearance))
      exits.push({i,point});
  }
  for(let x=0;x<cols;x++)for(const y of [0,rows-1]){
    const i=y*cols+x;
    const point={x:cx(i),y:y===0?inset:world.height-inset};
    if(valid[i]&&phase4jClear(point.x,point.y,clearance)
      &&phase4jLineClear(cx(i),cy(i),point.x,point.y,clearance))
      exits.push({i,point});
  }
  if(start>=0&&exits.length){
    const isExit=new Uint8Array(valid.length);
    for(const candidate of exits)isExit[candidate.i]=1;
    const distance=new Int32Array(valid.length).fill(-1);
    const parents=new Int32Array(valid.length).fill(-1);
    const queue=new Int32Array(valid.length);let head=0,tail=0;
    queue[tail++]=start;distance[start]=0;
    while(head<tail){
      const i=queue[head++],x=i%cols,y=(i/cols)|0;
      // BFS has discovered every equal-length option before it dequeues an
      // exit. Each last hop is shorter than a cell, so deeper rows cannot win;
      // score the whole discovered layer below to preserve tie-breaking.
      if(isExit[i])break;
      for(const next of [x>0?i-1:-1,x<cols-1?i+1:-1,y>0?i-cols:-1,y<rows-1?i+cols:-1]){
        if(next<0||!valid[next]||distance[next]>=0)continue;
        // Check the actual segment: adjacent cells can straddle the ends of logs.
        if(!phase4jLineClear(cx(i),cy(i),cx(next),cy(next),clearance))continue;
        distance[next]=distance[i]+1;parents[next]=i;queue[tail++]=next;
      }
    }
    let best=null,score=Infinity;
    for(const candidate of exits){
      const n=distance[candidate.i];if(n<0)continue;
      const cost=(n*PHASE4J.cell)+startDist+
        Math.hypot(candidate.point.x-cx(candidate.i),candidate.point.y-cy(candidate.i));
      if(cost<score){score=cost;best=candidate;}
    }
    if(best){
      const nodes=[];
      for(let i=best.i;i!==start&&i>=0;i=parents[i])nodes.push({x:cx(i),y:cy(i)});
      // We checked fox -> start and start -> next, never fox -> next.
      // Keep the start vertex until the first shortcut is proven clear.
      nodes.push({x:cx(start),y:cy(start)});
      nodes.reverse();nodes.push(best.point);
      fox.phase4jEscape={target:best.point,path:nodes,stuckFor:0,lastX:fox.x,lastY:fox.y};
      return;
    }
  }
  // Defensive fallback: still make progress to a stable in-bounds exit instead
  // of recalculating an outside-world direction every frame.
  const edge=nearestWorldEdgeVector(fox.x,fox.y);
  const point={x:edge.x<0?inset:edge.x>0?world.width-inset:clamp(fox.x,inset,world.width-inset),
    y:edge.y<0?inset:edge.y>0?world.height-inset:clamp(fox.y,inset,world.height-inset)};
  fox.phase4jEscape={target:point,path:[point],stuckFor:0,lastX:fox.x,lastY:fox.y};
}
function phase4jFinishCapture(fox) {
  const chick=fox.carrying;
  if(!chick)return;
  chick.lost=true;chick.carriedBy=null;fox.carrying=null;
  const lostEquipment=chick.equipment?.length||0;
  if(typeof phase5RunStats!=='undefined'){
    phase5RunStats.gearLost+=lostEquipment;
    phase4iMessage(phase5EscortName(chick)+phase72ChickNameSuffix(chick)+'失散了'+
      (lostEquipment?' · 损失装备 '+lostEquipment+' 件':''));
  }
  fox.dead=true;fox.health=0;fox.phase4jEscape=null;
  addParticles(fox.x,fox.y,'💨',4);
  playTone(130,.12,.045,'sawtooth');
}
function phase4jUpdateCarryingFox(fox,dt,speedScale=1.08) {
  if(!fox.carrying)return false;
  if(!fox.phase4jEscape)phase4jPlanEscape(fox);
  const plan=fox.phase4jEscape;
  const r=fox.radius||14,clearance=r+2;
  // Shortcut only when the segment is unobstructed; otherwise follow the
  // stable breadth-first path instead of repeatedly choosing opposite tangents.
  while(plan.path.length>1
    && phase4jLineClear(fox.x,fox.y,plan.path[1].x,plan.path[1].y,clearance))
    plan.path.shift();
  // Only discard a corner from inside the segment we certified. A 12-pixel
  // proximity test alone used to cut diagonally into a rock and replan forever.
  if((fox.phase4jPickupFor||0)>0){
    fox.phase4jPickupFor=Math.max(0,fox.phase4jPickupFor-dt);
    const next=plan.path[0];
    if(next && Math.hypot(next.x-fox.x,next.y-fox.y)>.01)
      fox.phase4jEscapeFacing=normalized(next.x-fox.x,next.y-fox.y);
    fox.carrying.x=fox.x;fox.carrying.y=fox.y+14;
    return false;
  }
  const waypoint=plan.path[0]||plan.target;
  const dx=waypoint.x-fox.x,dy=waypoint.y-fox.y,d=Math.hypot(dx,dy);
  if(d>0.01){
    const slow=fox.phase13SnareUntil>elapsed?.45:1;
    const velocity=Math.min(d,fox.speed*speedScale*slow*dt);
    const x=fox.x,y=fox.y;
    phase4jMoveEntity(fox,x+dx/d*velocity,y+dy/d*velocity,r);
    const moved=Math.hypot(fox.x-x,fox.y-y);
    if(moved>.001)fox.phase4jEscapeFacing={x:(fox.x-x)/moved,y:(fox.y-y)/moved};
    plan.stuckFor=moved<Math.min(.15,velocity*.15)?plan.stuckFor+dt:0;
  }
  // Replan only after a sustained stall. Prevents side-switch jitter.
  if(plan.stuckFor>1.2) {
    fox.phase4jEscape=null;
    phase4jPlanEscape(fox);
  }
  fox.carrying.x=fox.x;fox.carrying.y=fox.y+14;
  if(Math.hypot(fox.x-plan.target.x,fox.y-plan.target.y)<11) {
    phase4jFinishCapture(fox);
    return true;
  }
  return false;
}
