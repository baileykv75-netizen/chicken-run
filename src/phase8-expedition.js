// Hand-composed navigation landmarks overlaid on the existing seeded pasture.
// Retains the old rocks/logs/shrubs/mud vocabulary and one connected play area.
const PHASE8_LANDMARK_SPECS=[
  {name:'白石坡',kind:'stone',u:.47,v:.18,r:208,angle:.2},
  {name:'穿篱径',kind:'hedge',u:.69,v:.31,r:220,angle:.80},
  {name:'浅泥湾',kind:'mud',u:.37,v:.69,r:234,angle:-.55},
  {name:'断木坪',kind:'logs',u:.72,v:.76,r:232,angle:-.63},
];
let phase8FieldLandmarks=[],phase8FieldTrails=[];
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
  const tones={
    stone:['#d5c7a342','#e4d7b661','#919d8740','#54685865'],
    hedge:['#5d83584a','#a3aa6a50','#374f4252','#e0c48a6d'],
    mud:['#a6917259','#baac845c','#6d735087','#d8c69a81'],
    logs:['#a89a6c51','#cdbc8754','#6d73445f','#e6ca9569']
  }[kind];
  brush.translate(116,116);brush.scale(.5,.5);
  brush.lineCap='round';
  // Several soft drybrush lobes, rather than opaque geometric discs.
  for(let band=0;band<5;band++){
    const angle=band*2.39996;
    brush.save();brush.rotate(angle);
    brush.translate(35+20*random(),0);brush.scale(1.25,.63+random()*.22);
    const stain=brush.createRadialGradient(-4,0,5,0,0,117);
    stain.addColorStop(0,tones[band%2].slice(0,7)+'32');
    stain.addColorStop(.50,tones[band%2].slice(0,7)+'26');
    stain.addColorStop(1,tones[band%2].slice(0,7)+'00');
    brush.fillStyle=stain;brush.fillRect(-117,-117,234,234);
    brush.restore();
  }
  for(let i=0;i<168;i++){
    const bearing=random()*Math.PI*2,d=44+145*Math.sqrt(random());
    const x=Math.cos(bearing)*d,y=Math.sin(bearing)*d*.83;
    brush.strokeStyle=tones[2+(i%3===0?1:0)];
    brush.lineWidth=.85+random()*1.8;
    brush.beginPath();
    if(kind==='stone'){
      const size=1.8+random()*4.5;
      brush.moveTo(x-size,y);brush.lineTo(x-size*.28,y-2.6);
      brush.lineTo(x+size,y-.3);brush.lineTo(x+size*.35,y+1.8);
    }else if(kind==='logs'){
      brush.moveTo(x-2,y);brush.quadraticCurveTo(x,y-1.9,x+1.6+6*random(),y-3);
    }else if(kind==='mud'&&i%3===0){
      brush.moveTo(x-2,y);brush.quadraticCurveTo(x-1.5,y-8,x-5,y-11);
      brush.moveTo(x-2,y);brush.quadraticCurveTo(x+2,y-8,x+5,y-9);
    }else{
      brush.moveTo(x-2,y-3);brush.quadraticCurveTo(x+.5,y+2,x+3+2*random(),y-5);
    }
    brush.stroke();
  }
  phase8BiomeStamps.set(kind,layer);return layer;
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
  context.lineCap='round';
  context.strokeStyle='rgba(164,141,93,.25)';context.lineWidth=16;
  context.beginPath();
  for(const [from,to] of phase8FieldTrails){
    if(!phase4jVisible(from,290)&&!phase4jVisible(to,290)&&
      !phase4jVisible({x:(from.x+to.x)/2,y:(from.y+to.y)/2},290))continue;
    context.moveTo(from.x,from.y);context.lineTo(to.x,to.y);
  }
  context.stroke();
  context.strokeStyle='rgba(233,211,152,.32)';context.lineWidth=7;
  context.stroke();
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
