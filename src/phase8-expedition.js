// Hand-composed navigation landmarks overlaid on the existing seeded pasture.
// Retains the old rocks/logs/shrubs/mud vocabulary and one connected play area.
const PHASE8_LANDMARK_SPECS=[
  {name:'白石坡',kind:'stone',u:.47,v:.18,r:208,angle:.2},
  {name:'穿篱径',kind:'hedge',u:.76,v:.29,r:220,angle:.80},
  {name:'浅泥湾',kind:'mud',u:.37,v:.69,r:234,angle:-.55},
  {name:'断木坪',kind:'logs',u:.72,v:.76,r:232,angle:-.63},
];
let phase8FieldLandmarks=[];
function phase8Landmarks(){return phase8FieldLandmarks;}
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
