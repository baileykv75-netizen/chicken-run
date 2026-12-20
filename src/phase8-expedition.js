// Hand-composed navigation landmarks overlaid on the existing seeded pasture.
// Retains the old rocks/logs/shrubs/mud vocabulary and one connected play area.
const PHASE8_LANDMARK_SPECS=[
  {name:'白石坡',kind:'stone',u:.47,v:.18,r:208,angle:.2},
  {name:'穿篱径',kind:'hedge',u:.69,v:.31,r:220,angle:.80},
  {name:'浅泥湾',kind:'mud',u:.37,v:.69,r:234,angle:-.55},
  {name:'断木坪',kind:'logs',u:.72,v:.76,r:232,angle:-.63},
];
let phase8FieldLandmarks=[],phase8FieldTrails=[],phase8TrailTiles=[],phase8TrailTileKey=null;
function phase8Landmarks(){return phase8FieldLandmarks;}
function phase8Trails(){return phase8FieldTrails;}
function phase8LandmarkPoint(a,x,y){
  return {x:a.x+x*Math.cos(a.angle)-y*Math.sin(a.angle),y:a.y+x*Math.sin(a.angle)+y*Math.cos(a.angle)};
}
function phase8TerrainSetup(landmark){
  const pt=(x,y)=>phase8LandmarkPoint(landmark,x*(landmark.scale||1),y*(landmark.scale||1));
  const rock=(x,y,radius)=>({kind:'rock',...pt(x,y),r:radius});
  const log=(x,y,xx,yy)=>{const a=pt(x,y),b=pt(xx,yy);return {kind:'log',ax:a.x,ay:a.y,bx:b.x,by:b.y,r:13};};
  const bush=(x,y,r)=>({...pt(x,y),r});
  const mud=(x,y,rx,ry)=>({...pt(x,y),rx,ry});
  switch(landmark.kind){
    case 'stone': return {solids:[rock(-123,-56,39),rock(-65,-115,36),rock(48,-117,42),rock(119,-65,38),rock(122,61,31)],
      bushes:[bush(-131,52,45),bush(54,108,39)],mud:[]};
    case 'hedge': return {solids:[log(-190,-81,-54,-81),log(38,76,165,76)],
      bushes:[bush(-112,-109,52),bush(129,106,55),bush(-95,104,55),bush(132,-123,47)],mud:[]};
    case 'mud': return {solids:[rock(-93,-103,39),rock(87,109,31)],
      bushes:[bush(99,-111,55),bush(-112,79,46)],mud:[mud(-82,-11,115,56),mud(92,0,108,57)]};
    default:return {solids:[log(-145,-72,12,-72),log(-21,69,145,69),rock(135,-83,38),rock(-134,93,29)],
      bushes:[bush(-142,-91,34),bush(142,95,34)],mud:[]};
  }
}
const phase8OriginalTerrain=phase4jGenerate;
phase4jGenerate=function phase8BuildTerrain(){
  phase8OriginalTerrain();
  const r=ChickRoutes.rng((phase6.seed||'pasture')+':landmarks');
  phase8FieldLandmarks=[];
  for(const spec of PHASE8_LANDMARK_SPECS){
    const a={x:spec.u*world.width+(r()-.5)*156,y:spec.v*world.height+(r()-.5)*144,angle:spec.angle+(r()-.5)*.55,label:spec.name,kind:spec.kind,radius:spec.r};
    const keep={solids:phase4j.solids,bushes:phase4j.bushes,mud:phase4j.mud};
    const inArea=(x,y,d=0)=>Math.hypot(x-a.x,y-a.y)<a.radius+d;
    const solids=keep.solids.filter(o=>o.kind==='rock'?!inArea(o.x,o.y,64):
      !inArea(o.ax,o.ay,64)&&!inArea(o.bx,o.by,64));
    const bushes=keep.bushes.filter(o=>!inArea(o.x,o.y,12));
    const mud=keep.mud.filter(o=>!inArea(o.x,o.y,24));
    // A cell edge sometimes splits a local gap even where the same layout
    // is connected a few metres over. Try deterministic offsets before skipping.
    for(const [dx,dy,rotation,scale] of [[0,0,0,1],[34,-43,.38,1],[-44,32,-.57,1],[14,24,.8,1.15],[-4,-9,-.8,1.23]]){
      const site={...a,x:a.x+dx,y:a.y+dy,angle:a.angle+rotation,scale};
      const layout=phase8TerrainSetup(site);
      phase4j.solids=solids.concat(layout.solids);
      phase4j.bushes=bushes.concat(layout.bushes);
      phase4j.mud=mud.concat(layout.mud);
      const nav=phase4jNavBuild();
      if(!nav.ok){Object.assign(phase4j,keep);continue;}
      phase4j.cols=nav.cols;phase4j.rows=nav.rows;phase4j.reachable=nav;
      phase8FieldLandmarks.push(site);
      break;
    }
  }
  if(typeof phase4jInvalidateGeometry==='function')phase4jInvalidateGeometry();
  // Low-contrast farm tracks give the actual landmarks a common spatial frame.
  // The playable surfaces are unchanged; a trail is not a promise of safety.
  const coop={x:world.width*.18,y:world.height*.22};
  phase8FieldTrails=[];
  const used=new Set();
  for(const a of phase8FieldLandmarks){
    const approach=phase4jNearestFree(a.x-a.radius*.47,a.y+a.radius*.35,20);
    const coords=phase8PlanTravel(coop,approach.x,approach.y,19);
    if(!coords?.length)continue;
    const points=[coop,...coords,approach];
    for(let start=0;start<points.length-1;){
      let end=Math.min(points.length-1,start+5);
      while(end>start+1&&!phase4jLineClear(points[start].x,points[start].y,points[end].x,points[end].y,26))end--;
      const first=points[start],second=points[end];
      const key=[first.x,first.y,second.x,second.y].join(':');
      if(!used.has(key)){used.add(key);phase8FieldTrails.push([first,second]);}
      start=end;
    }
  }
  const key=world.width+'×'+world.height+'/'+phase8FieldTrails.map(([a,b])=>a.x+','+a.y+','+b.x+','+b.y).join(';');
  // A replay on the identical track doesn't regenerate any canvases. Keep
  // only the last farm's tiles, and key by geometry, not a seed label.
  if(key!==phase8TrailTileKey){
    phase8TrailTiles=phase8BakeTrailTiles(phase8FieldTrails);
    phase8TrailTileKey=key;
  }
};
// Fixed, small ground stamps: 4 × 232², allocated at first sight and shared
// across seeds. These are surface brush marks and do not suggest new cover.
const phase8BiomeStamps=new Map();
function phase8BiomeStamp(kind){
  if(phase8BiomeStamps.has(kind))return phase8BiomeStamps.get(kind);
  const layer=document.createElement('canvas');
  layer.width=layer.height=232;
  const brush=layer.getContext('2d');
  const random=ChickRoutes.rng('ranch-stain:'+kind);
  // Washes follow the grain of the existing arrangement: scree uphill,
  // hedge shadow at the two banks, wet meadow, then tawny lumber clearing.
  // Each wash fades out before the bitmap edge; none marks a collision.
  const styles={
    stone:{wash:'#e3d9b8',shade:'#758078',ink:'#77796770',
      lobes:[[-73,-56,1.04,.76],[38,-71,.97,.81],[78,15,.83,.77],[-40,47,1.0,.72]]},
    hedge:{wash:'#9da77a',shade:'#405c48',ink:'#4b654964',
      lobes:[[-72,-95,1.28,.51],[65,84,1.19,.53],[-100,64,.75,.50],[100,-72,.73,.54]]},
    mud:{wash:'#a9ad82',shade:'#496f64',ink:'#52725881',
      lobes:[[-79,-11,1.14,.79],[77,2,1.13,.79],[-28,70,1.11,.58],[31,-69,.99,.66]]},
    logs:{wash:'#e8ce91',shade:'#a18660',ink:'#8b6d4c77',
      lobes:[[-80,-44,1.03,.71],[51,-30,1.20,.76],[47,57,1.1,.69],[-73,64,.79,.52]]}
  }[kind];
  brush.translate(116,116);brush.scale(.5,.5);brush.lineCap='round';
  for(const [cx,cy,rx,ry] of styles.lobes){
    brush.save();brush.translate(cx,cy);brush.scale(rx,ry);
    const stain=brush.createRadialGradient(-10,-10,12,0,0,119);
    stain.addColorStop(0,styles.wash+'b8');
    stain.addColorStop(.54,styles.wash+'77');
    stain.addColorStop(.79,styles.shade+'38');
    stain.addColorStop(1,styles.shade+'00');
    brush.fillStyle=stain;brush.fillRect(-119,-119,238,238);brush.restore();
  }
  // Clumps rather than an even grid. Use a private deterministic paint RNG.
  for(let i=0;i<158;i++){
    const [cx,cy,rx,ry]=styles.lobes[i%styles.lobes.length];
    const angle=random()*2*Math.PI,d=6+84*Math.sqrt(random());
    const x=cx+Math.cos(angle)*d*rx,y=cy+Math.sin(angle)*d*ry;
    const size=2+random()*4.5;
    brush.strokeStyle=styles.ink;brush.lineWidth=1.3+random()*1.2;
    brush.beginPath();
    if(kind==='stone'){
      brush.moveTo(x-size,y+.8);brush.lineTo(x-size*.22,y-size*.55);
      brush.lineTo(x+size,y-.6);brush.lineTo(x+size*.46,y+size*.54);brush.closePath();
      brush.fillStyle=i%3===0?'#f5e8cd94':'#b5ad9482';brush.fill();
    }else if(kind==='logs'){
      // Straw, wood shavings, and fragments of cross-grain.
      brush.moveTo(x-size,y+size*.25);brush.quadraticCurveTo(x,y+1,x+size,y-size*.43);
      if(i%4===0){brush.moveTo(x+1,y+4);brush.lineTo(x+size+3,y+1);}
    }else if(kind==='mud'){
      const h=4+size;
      brush.moveTo(x,y);brush.quadraticCurveTo(x-1,y-h*.55,x-4,y-h);
      brush.moveTo(x,y);brush.quadraticCurveTo(x+2,y-h*.54,x+4,y-h*.84);
      brush.moveTo(x,y);brush.lineTo(x,y-h*1.15);
    }else{
      // Fallen leaves cluster alongside actual hedges, not on the corridor.
      brush.moveTo(x-size,y+2);brush.quadraticCurveTo(x,y-size,x+size,y-1);
      brush.quadraticCurveTo(x,y+2.9,x-size,y+2);
      brush.fillStyle=i%5===0?'#e0c8869c':'#6b815885';brush.fill();
    }
    brush.stroke();
  }
  phase8BiomeStamps.set(kind,layer);return layer;
}
// Tread and verge are cosmetic: keep the original centreline for the map
// and navigation. Bake only tiles the existing track touches, once per farm.
const PHASE8_TRAIL_TILE=384;
const PHASE8_TRAIL_TINTS=['#b9a2734b','#d6be865f','#ecdaa44c','#526e4257','#b1ac645e'];
function phase8TrailInk(from,to){
  const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);
  if(length<1)return null;
  const random=ChickRoutes.rng('tread:'+from.x+':'+from.y+':'+to.x+':'+to.y);
  const normalX=-dy/length,normalY=dx/length,rows=[];
  const steps=Math.max(1,Math.ceil(length/16)),bend=(random()-.5)*Math.min(9,length*.045);
  const point=(t,offset)=>[from.x+dx*t+normalX*offset,from.y+dy*t+normalY*offset];
  for(let i=0;i<=steps;i++){
    const t=i/steps,d=Math.sin(t*Math.PI)*bend;
    rows.push({t,d,l:6+4*random(),r:5+4*random()});
  }
  const stroke=new Path2D();
  for(const [i,row] of rows.entries()){
    const p=point(row.t,row.d);
    if(i===0)stroke.moveTo(...p);else stroke.lineTo(...p);
  }
  const verge=new Path2D();
  const edge=(row,sign)=>point(row.t,row.d+sign*(sign===1?row.r:row.l));
  rows.forEach((r,i)=>i===0?verge.moveTo(...edge(r,1)):verge.lineTo(...edge(r,1)));
  for(let i=rows.length-1;i>=0;i--)verge.lineTo(...edge(rows[i],-1));
  verge.closePath();
  const scuff=new Path2D(),sprig=new Path2D(),seed=new Path2D();
  for(const {t,d,l,r} of rows){
    const u=t+(random()-.5)*Math.min(.08,4/length);
    if(u<=0||u>=1)continue;
    const side=random()<.5?-1:1;
    if(random()<.78){
      const offset=d+(random()-.5)*5,span=1.7+random()*4;
      scuff.moveTo(...point(u-span/length,offset));scuff.lineTo(...point(u+span/length,offset+side*.85));
    }
    if(random()<.70){
      const [x,y]=point(u,d+side*((side<0?l:r)+1+random()*5));
      const h=2+random()*2.4;
      sprig.moveTo(x-2.4,y-h);sprig.lineTo(x,y);sprig.lineTo(x+1.1,y-h*1.25);
      if(random()<.42)seed.rect(x+1,y-h*1.25-1,2,1.6);
    }
  }
  return {stroke,verge,scuff,sprig,seed};
}
function phase8BakeTrailTiles(segments){
  const regions=new Map(),size=PHASE8_TRAIL_TILE;
  for(const [from,to] of segments){
    const ink=phase8TrailInk(from,to);
    if(!ink)continue;
    const left=Math.max(0,Math.floor((Math.min(from.x,to.x)-22)/size));
    const top=Math.max(0,Math.floor((Math.min(from.y,to.y)-22)/size));
    const right=Math.min(Math.ceil(world.width/size)-1,Math.floor((Math.max(from.x,to.x)+22)/size));
    const bottom=Math.min(Math.ceil(world.height/size)-1,Math.floor((Math.max(from.y,to.y)+22)/size));
    for(let ix=left;ix<=right;ix++)for(let iy=top;iy<=bottom;iy++){
      const key=ix+':'+iy;
      if(!regions.has(key))regions.set(key,{x:ix*size,y:iy*size,marks:[]});
      regions.get(key).marks.push(ink);
    }
  }
  return [...regions.values()].map(({x,y,marks})=>{
    const layer=document.createElement('canvas');
    // Half-resolution ground ink looks brushed at the normal world zoom.
    layer.width=layer.height=size/2;
    const g=layer.getContext('2d');
    if(!g)return null;
    g.scale(.5,.5);g.translate(-x,-y);g.lineCap=g.lineJoin='round';
    // Finish the soil first, then marks so joints don't cover the detail.
    for(const {stroke,verge} of marks){
      g.strokeStyle=PHASE8_TRAIL_TINTS[0];g.lineWidth=15;g.stroke(stroke);
      g.fillStyle=PHASE8_TRAIL_TINTS[1];g.fill(verge);
    }
    for(const {scuff,sprig,seed} of marks){
      g.strokeStyle=PHASE8_TRAIL_TINTS[2];g.lineWidth=1.55;g.stroke(scuff);
      g.strokeStyle=PHASE8_TRAIL_TINTS[3];g.lineWidth=1.35;g.stroke(sprig);
      g.fillStyle=PHASE8_TRAIL_TINTS[4];g.fill(seed);
    }
    return {x,y,center:{x:x+size/2,y:y+size/2},layer};
  }).filter(Boolean);
}
function phase8DrawTrailInk(){
  const size=PHASE8_TRAIL_TILE;
  for(const {x,y,center,layer} of phase8TrailTiles){
    if(phase4jVisible(center,size/2+2))context.drawImage(layer,x,y,size,size);
  }
}
const phase8TerrainPaint=phase4jDrawTerrain;
phase4jDrawTerrain=function phase8PaintTrailUnderProps(){
  context.save();
  for(const site of phase8FieldLandmarks){
    if(!phase4jVisible(site,238))continue;
    context.save();context.translate(site.x,site.y);context.rotate(site.angle);
    context.drawImage(phase8BiomeStamp(site.kind),-232,-232,464,464);
    context.restore();
  }
  phase8DrawTrailInk();
  context.restore();
  phase8TerrainPaint();
};
const phase8OriginalWorldDraw=drawWorld;
drawWorld=function phase8DrawLandmarks(){
  phase8OriginalWorldDraw();
  if(!player)return;
  for(const a of phase8FieldLandmarks){
    const d=Math.hypot(player.x-a.x,player.y-a.y);
    if(d>310 || !phase4jVisible(a))continue;
    const y=a.y-a.radius*.54;
    context.save();
    context.globalAlpha=Math.min(.91,(310-d)/65);
    context.font='bold 17px system-ui,sans-serif';context.textAlign='center';context.textBaseline='middle';
    const w=context.measureText(a.label).width+30;
    context.fillStyle='#424838';context.strokeStyle='#dfce9b';context.lineWidth=1.4;
    context.beginPath();context.roundRect(a.x-w*.5,y-13,w,26,6);context.fill();context.stroke();
    context.fillStyle='#f0dfaa';context.fillText(a.label,a.x,y+.75);
    context.restore();
  }
};

// Local bends remain cheap for open ground. At clusters, a stalled follower can
// commit to the connected farm grid instead of changing tangent every frame.
function phase8PlanTravel(from,tx,ty,r){
  const nav=phase4j.reachable,size=PHASE4J.cell;
  if(!nav?.ok||!nav.pass)return null;
  const {cols,rows,pass}=nav;
  const cx=i=>Math.min(world.width-25,i%cols*size+size/2);
  const cy=i=>Math.min(world.height-25,Math.floor(i/cols)*size+size/2);
  const closest=(x,y,isGoal)=>{
    let best=-1,bestDist=Infinity;
    const gx=Math.floor(x/size),gy=Math.floor(y/size);
    const goalFits=isGoal&&phase4jClear(x,y,r);
    for(let iy=Math.max(0,gy-2);iy<=Math.min(rows-1,gy+2);iy++){
      for(let ix=Math.max(0,gx-2);ix<=Math.min(cols-1,gx+2);ix++){
        const i=iy*cols+ix,xx=cx(i),yy=cy(i),d=(x-xx)**2+(y-yy)**2;
        if(!pass[i]||d>=bestDist)continue;
        if(!isGoal&&!phase4jLineClear(x,y,xx,yy,r))continue;
        if(goalFits&&!phase4jLineClear(xx,yy,x,y,r))continue;
        best=i;bestDist=d;
      }
    }
    return best;
  };
  const start=closest(from.x,from.y,false),end=closest(tx,ty,true);
  if(start<0||end<0)return null;
  const parents=new Int32Array(pass.length);parents.fill(-1);
  const queue=new Int32Array(pass.length);let head=0,tail=1;
  queue[0]=start;parents[start]=start;
  while(head<tail&&parents[end]<0){
    const i=queue[head++],x=i%cols,y=Math.floor(i/cols);
    for(let side=0;side<4;side++){
      const next=side===0?(x>0?i-1:-1):side===1?(x<cols-1?i+1:-1):
        side===2?(y>0?i-cols:-1):(y<rows-1?i+cols:-1);
      if(next<0||!pass[next]||parents[next]>=0||
        !phase4jLineClear(cx(i),cy(i),cx(next),cy(next),r))continue;
      queue[tail++]=next;parents[next]=i;
    }
  }
  if(parents[end]<0)return null;
  const path=[];
  for(let i=end;;i=parents[i]){
    path.push({x:cx(i),y:cy(i)});if(i===start)break;
  }
  return path.reverse();
}
let phase8PlanFrame=null,phase8PlanCount=0;
const phase8LocalSteer=phase4jSteer;
phase4jSteer=function phase8SteerClusters(entity,tx,ty){
  // A pending forest recheck must reach the route layer even after its
  // blind timer ends; a cached long path must not skip the one decision.
  const tactic=entity.phase13ForestScreen||entity.phase6Post?.forest||
    entity.phase6Post?.until>elapsed||entity.phase6BlindUntil>elapsed||
    (entity.phase6Order?.role==='pincer'&&phase6.brokenPacks?.get(phase6PackKey(entity))>elapsed);
  if(tactic||entity.carrying)return phase8LocalSteer(entity,tx,ty);
  const distance=(entity.x-tx)**2+(entity.y-ty)**2;
  const tracking=entity.phase8Nav;
  // Test shortcuts with the local steering clearance. Reserve the
  // tighter corridor for actual grid edges, not optional corner cuts.
  const r=(entity.radius||14)+1;
  if(tracking?.path&&(tx-tracking.tx)**2+(ty-tracking.ty)**2<140**2){
    const path=tracking.path;
    if(distance<190**2&&phase4jLineClear(entity.x,entity.y,tx,ty,r+1))tracking.path=null;
    else {
      // Skip at most a few nodes per steer. A corner can only be bypassed
      // after a real clearance check from the current physical location.
      for(let i=Math.min(4,path.length-1);i>0;i--){
        if(phase4jLineClear(entity.x,entity.y,path[i].x,path[i].y,r+1)){
          path.splice(0,i);break;
        }
      }
      const p=path[0];
      // A grid edge was checked from the exact waypoint; discarding it
      // early at an inside bend may expose the solid again.
      if(p&&Math.hypot(p.x-entity.x,p.y-entity.y)<8&&
        (!path[1]||phase4jLineClear(entity.x,entity.y,path[1].x,path[1].y,r)))path.shift();
      const next=path[0];
      if(next&&phase4jLineClear(entity.x,entity.y,next.x,next.y,r))
        return normalized(next.x-entity.x,next.y-entity.y);
      tracking.path=null;tracking.when=elapsed;
    }
  }
  const old=entity.phase8Nav;
  if(distance<60**2||!old||(tx-old.tx)**2+(ty-old.ty)**2>130**2 ||
     (Math.sqrt(old.distance)-Math.sqrt(distance)>48)){
    entity.phase8Nav={tx,ty,distance,when:elapsed,path:null};
  }else if(elapsed-old.when>=.52){
    const frame=Math.floor(elapsed*25);
    if(phase8PlanFrame!==frame){phase8PlanFrame=frame;phase8PlanCount=0;}
    if(phase8PlanCount<2){
      old.when=elapsed;
      if(!phase4jLineClear(entity.x,entity.y,tx,ty,r+1)){
        phase8PlanCount++;
        old.path=phase8PlanTravel(entity,tx,ty,r);
        // A stale tangent would pull the follower back after a grid turn.
        if(old.path){entity.phase4jPath=null;entity.phase4jWaypoint=null;}
        if(old.path?.length>1)return phase8SteerClusters(entity,tx,ty);
      }
    }
  }
  return phase8LocalSteer(entity,tx,ty);
};
