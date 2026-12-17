// Pocket field sketch. The cached paint layer uses actual terrain only:
// no loot, chests, enemies, gameplay RNG calls or invented obstacles.
const phase7DrawMap = (() => {
  const sheet=document.createElement('canvas');
  const width=222, height=162;
  const scaleX=x=>x*(width-14)/world.width;
  const scaleY=y=>y*(height-14)/world.height;
  const px=x=>7+scaleX(x), py=y=>7+scaleY(y);
  const ink='#554434', paper='#fff0c7';
  const numbers={short:'1',cover:'2',risk:'3'};
  let terrain, mapW, mapH, stamp=-Infinity, egg0, egg1, egg2, lost, carrying;
  let lastX, lastY, lastHeading;
  function oval(c,x,y,rx,ry,fill,line,weight=.85){
    c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    c.fillStyle=fill; c.fill();
    if(line){c.strokeStyle=line;c.lineWidth=weight;c.stroke();}
  }
  function stroke(c,x,y,u,v,color,weight){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
    c.lineWidth=weight;c.strokeStyle=color;c.stroke();
  }
  function drawTerrain(c,coop){
    c.lineCap='round';c.lineJoin='round';
    c.fillStyle='#f1d093';c.fillRect(0,0,width,height);
    c.beginPath(); c.roundRect(4,4,width-8,height-8,7);
    const wash=c.createLinearGradient(0,0,width*.3,height);
    wash.addColorStop(0,'#e5e8b1');wash.addColorStop(.6,'#c3d99e');wash.addColorStop(1,'#b6cd95');
    c.fillStyle=wash;c.fill();c.lineWidth=1.4;c.strokeStyle='#937949';c.stroke();
    c.save();c.clip();
    // Sparse dry-brush strokes stay fixed when the guardian turns.
    for(let i=0;i<110;i++){
      const x=(i*167%223),y=(i*47+17*i*i)%163;
      stroke(c,x-1,y-1,x,y+.5,'#79935755',.8);
      stroke(c,x+1,y+.5,x+2,y-1.5,'#6e84564d',.8);
    }
    if(typeof phase8Landmarks==='function'){
      for(const point of phase8Landmarks()){
        const r=point.radius||190;
        oval(c,px(point.x),py(point.y),scaleX(r),scaleY(r),'#f2d48060','#ac84544d',.85);
      }
    }
    for(const o of terrain.mud){
      const x=px(o.x),y=py(o.y),rx=Math.max(2.5,scaleX(o.rx)),ry=Math.max(1.8,scaleY(o.ry));
      oval(c,x,y,rx,ry,'#c6a775','#967e57');
      stroke(c,x-rx*.6,y-.3,x+.2,y-.5,'#ebcd91',.9);
    }
    for(const o of terrain.bushes){
      const x=px(o.x),y=py(o.y),r=Math.max(2.5,scaleX(o.r));
      oval(c,x,y,r*1.18,r*.8,'#69925c','#546d43');
      oval(c,x-.5,y-r*.5,r*.66,r*.51,'#95b76b');
    }
    for(const o of terrain.solids){
      if(o.kind==='rock'){
        const x=px(o.x),y=py(o.y),r=Math.max(1.9,scaleX(o.r));
        oval(c,x,y,r*1.1,r*.86,'#939e8e','#657261');
        oval(c,x-.4,y-.65,r*.53,r*.32,'#d2d5ba');
      }else if(o.kind==='log'){
        const x=px(o.ax),y=py(o.ay),u=px(o.bx),v=py(o.by);
        stroke(c,x,y,u,v,'#715139',3.1);
        stroke(c,x,y-.3,u,v-.3,'#ca9658',1.3);
      }
    }
    c.restore();
    const x=px(coop.x),y=py(coop.y);
    oval(c,x,y+2,11,6,'#88713e48');
    c.save();c.translate(x,y);
    c.fillStyle='#f7c374';c.strokeStyle=ink;c.lineWidth=1.5;
    c.fillRect(-7,-5,14,11);c.strokeRect(-7,-5,14,11);
    c.beginPath();c.moveTo(-10,-4);c.lineTo(0,-11);c.lineTo(10,-4);
    c.lineTo(8,-1);c.lineTo(0,-6);c.lineTo(-8,-1);c.closePath();
    c.fillStyle='#b6583c';c.fill();c.stroke();
    stroke(c,0,1,0,5,ink,4);
    c.restore();
  }
  function markEgg(c,egg,dropped){
    if(!egg)return;
    const x=px(egg.x),y=py(egg.y);
    c.save();c.translate(x,y);
    c.beginPath();
    c.moveTo(0,-9);c.bezierCurveTo(-5,-9,-8,-2,-8,2);
    c.bezierCurveTo(-8,12,8,12,8,2);c.bezierCurveTo(8,-2,5,-9,0,-9);
    c.closePath();
    c.strokeStyle=paper;c.lineWidth=4;c.stroke();
    c.fillStyle=dropped?'#b43830':egg.color||'#8e5a28';c.fill();
    c.strokeStyle=ink;c.lineWidth=1.25;c.stroke();
    c.fillStyle='#fffbea';c.font='bold 12px sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText(dropped?'!':numbers[egg.route]||'',0,1.5);
    c.restore();
  }
  return function phase7DrawMap(){
    const now=performance.now();
    const dirty=terrain!==phase4j||mapW!==world.width||mapH!==world.height;
    const eggs=phase5.eggs;
    const changed=dirty||eggs[0]!==egg0||eggs[1]!==egg1||eggs[2]!==egg2||
      phase5.dropped!==lost||phase5.carried!==carrying;
    if(!changed && now-stamp<50)return;
    stamp=now;
    const heading=Math.atan2(player.facing?.y||0,player.facing?.x||0);
    if(!changed && player.x===lastX && player.y===lastY && lastHeading===heading)return;
    lastX=player.x;lastY=player.y;lastHeading=heading;
    egg0=eggs[0];egg1=eggs[1];egg2=eggs[2];lost=phase5.dropped;carrying=phase5.carried;
    const coop=phase5Coop(), x=px(lastX),y=py(lastY);
    if(dirty){
      terrain=phase4j;mapW=world.width;mapH=world.height;
      sheet.width=phase5Map.width=width*2;
      sheet.height=phase5Map.height=height*2;
      const paperCtx=sheet.getContext('2d');
      paperCtx.scale(2,2);drawTerrain(paperCtx,coop);
    }
    const c=phase5Map.getContext('2d');
    c.save();c.setTransform(2,0,0,2,0,0);c.drawImage(sheet,0,0,width,height);
    if(carrying){
      c.setLineDash([2.5,3]);c.lineCap='round';
      stroke(c,x,y,px(coop.x),py(coop.y),'#85512d',2.6);
      stroke(c,x,y,px(coop.x),py(coop.y),'#ffdc78',1.25);
      c.setLineDash([]);
    }
    for(const egg of eggs)markEgg(c,egg,false);
    markEgg(c,lost,true);
    // Blue, cream-edged bearing marker remains legible across all route hues.
    c.translate(x,y);c.rotate(heading);c.lineJoin='round';
    c.beginPath();c.moveTo(8.2,0);c.lineTo(-4.5,-5.6);c.lineTo(-3,0);c.lineTo(-4.5,5.6);c.closePath();
    c.lineWidth=4;c.strokeStyle='#fff9dc';c.stroke();
    c.lineWidth=1.4;c.strokeStyle='#253e4e';c.fillStyle='#3585ac';c.fill();c.stroke();
    c.restore();
  };
})();
