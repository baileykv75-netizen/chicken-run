// A route pin is only a navigation preference. It never changes the encounter,
// the egg positions, the player's movement or the route picked up on contact.
const phase7RouteChoice=(()=>{
  const routes=['short','cover','risk'], numbers=['①','②','③'];
  const layer=document.createElement('div');
  layer.id='phase7MapChoices';
  layer.setAttribute('role','group');
  layer.setAttribute('aria-label','点击鸡蛋或按 1、2、3 标记路线，再选一次取消');
  document.querySelector('#app').append(layer);
  let selectedId=null, field=null, nextOfferCheck=0;
  const buttons=routes.map((key,index)=>{
    const button=document.createElement('button');
    button.type='button';button.dataset.route=key;button.hidden=true;
    button.setAttribute('aria-keyshortcuts',String(index+1));
    button.addEventListener('click',e=>{toggle(key);if(e.detail>0)button.blur();});
    layer.append(button);
    return button;
  });
  function ready(){
    return state==='playing'&&player&&!phase5.carried&&!phase5.dropped;
  }
  function selected(){
    if(!selectedId||field!==phase4j||!ready())return null;
    for(const egg of phase5.eggs)if(egg.id===selectedId)return egg;
    return null;
  }
  function toggle(route){
    if(!ready()||field!==phase4j)return;
    const egg=phase5.eggs.find(e=>e.route===route);
    if(!egg?.id)return;
    selectedId=selectedId===egg.id?null:egg.id;
    phase7DrawMap();
  }
  window.addEventListener('keydown',event=>{
    if(!ready()||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||
        event.shiftKey||event.isComposing||event.target?.isContentEditable||
        event.target?.matches?.('input,textarea,select'))return;
    if(event.key===' '&&layer.contains(event.target)){
      // Native button activation rather than a pause behind the button.
      event.stopImmediatePropagation();return;
    }
    if(!['1','2','3'].includes(event.key))return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!event.repeat)toggle(routes[Number(event.key)-1]);
  },true);
  function copy(button,egg,index){
    const title=numbers[index]+' '+egg.label+' · 归巢 +'+egg.bonus+' 金 · '+phase10RouteOffer(egg)+(egg.landmark?' · '+egg.landmark:'');
    if(button.title!==title){button.title=title;button.setAttribute('aria-label',title);}
  }
  function refreshOffers(){
    if(layer.hidden||!ready()||field!==phase4j||elapsed<nextOfferCheck)return;
    nextOfferCheck=elapsed+.18;
    // Only the woodland offer depends on live escort health. Keep that
    // accessible name current without moving buttons or repainting the map.
    const egg=phase5.eggs.find(e=>e.route==='cover');
    if(egg)copy(buttons[1],egg,1);
  }
  function sync(px,py,box){
    if(field!==phase4j||!phase5.eggs.some(e=>e.id===selectedId))selectedId=null;
    if(field!==phase4j)nextOfferCheck=0;
    field=phase4j;
    layer.hidden=!ready();
    if(layer.hidden)return;
    layer.style.cssText='left:'+box.x+'px;top:'+box.y+'px;width:'+box.width+'px;height:'+box.height+'px';
    routes.forEach((route,index)=>{
      const button=buttons[index], egg=phase5.eggs.find(e=>e.route===route);
      button.hidden=!egg;
      if(!egg)return;
      button.style.left=px(egg.x)/222*100+'%';
      button.style.top=py(egg.y)/162*100+'%';
      copy(button,egg,index);
      button.setAttribute('aria-pressed',String(egg.id===selectedId));
    });
  }
  function caption(){
    const egg=selected();
    return egg?numbers[routes.indexOf(egg.route)]+' '+egg.label+' +'+egg.bonus+' 金 · '+phase10RouteOffer(egg):'';
  }
  return {selected,sync,caption,refreshOffers};
})();
function phase7SelectedEgg(){return phase7RouteChoice.selected();}
function phase7RouteCaption(){return phase7RouteChoice.caption();}

// In portrait, draw urgent tells through the ink instead of moving the
// tap targets. Reuse the pin layout box; no frame-by-frame layout reads.
let phase7Ink=0;
function phase7ClearField(box){
  let mask=0; // map 1, status + hint 2, direction 4
  if(width<=430&&height>=width){
    const zoom=camera.zoom;
    for(let i=-1;i<foxes.length;i++){
      const f=i<0?player:foxes[i];
      if(i>=0&&(f.dead||f.carrying||(!f.phase8BruteTell&&!f.phase4gKind)))continue;
      const y=height/2+(f.y-camera.y)*zoom;
      if(y<box.top-22||y>box.bottom+27)continue;
      const x=width/2+(f.x-camera.x)*zoom;
      if(x<0||x>width)continue;
      if(i>=0&&f.phase4gKind!=='boss'&&!phase5Charging(f))continue;
      if(x>box.left-18&&y<=box.bottom+26)mask|=1;
      if(x<=box.left+12&&y>=box.top+26&&y<=box.bottom+21)mask|=2;
      if(x<=box.left+12&&y<=box.top+62)mask|=4;
    }
  }
  if(mask===phase7Ink)return;
  const changed=phase7Ink^mask;
  if(changed&1)phase5Map.classList.toggle('under-attack',!!(mask&1));
  if(changed&2)phase6Legend.classList.toggle('under-attack',!!(mask&2));
  if(changed&4)phase6Directions.classList.toggle('under-attack',!!(mask&4));
  phase7Ink=mask;
}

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
  let mapBox, terrain, mapW, mapH, stamp=-Infinity, egg0, egg1, egg2, lost, carrying;
  let lastX, lastY, lastHeading, labels, choice=null, resized=false;
  const washes={
    stone:['#f8f1cfa8','#96895d8a'], hedge:['#829a71a8','#526955aa'],
    mud:['#baad8590','#92855c99'], logs:['#e9c38688','#aa824f99'],
  };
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
    if(typeof phase8Trails==='function'){
      for(const trail of phase8Trails()){
        if(trail.length<2)continue;
        c.beginPath();c.moveTo(px(trail[0].x),py(trail[0].y));
        for(let i=1;i<trail.length;i++)c.lineTo(px(trail[i].x),py(trail[i].y));
        c.lineWidth=3.3;c.strokeStyle='#b3945560';c.stroke();
        c.lineWidth=2;c.strokeStyle='#fff0c1db';c.stroke();
      }
    }
    labels=[];
    if(typeof phase8Landmarks==='function'){
      for(const point of phase8Landmarks()){
        const r=(point.radius||190)*(point.scale||1);
        const x=px(point.x),y=py(point.y),rx=scaleX(r),ry=scaleY(r);
        const palette=washes[point.kind]||washes.logs;
        oval(c,x,y,rx,ry,palette[0],palette[1],.85);
        if(point.label)labels.push({x,y:y+ry+5,above:{x,y:y-ry-5},label:point.label});
      }
    }
    for(const o of terrain.mud){
      const x=px(o.x),y=py(o.y),rx=Math.max(2.5,scaleX(o.rx)),ry=Math.max(1.8,scaleY(o.ry));
      oval(c,x,y,rx,ry,'#a69972','#74684e');
      stroke(c,x-rx*.6,y-.3,x+.2,y-.5,'#e6cea1',.9);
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
  // The three route seals and the player's bearing take priority over type.
  function nameNear(name,point){
    return point&&Math.abs(px(point.x)-name.x)<24&&Math.abs(py(point.y)-name.y)<15;
  }
  function blocked(name){
    return nameNear(name,player)||nameNear(name,lost)||nameNear(name,egg0)||
      nameNear(name,egg1)||nameNear(name,egg2);
  }
  function drawLabels(c){
    if(!labels.length||window.innerWidth<700||window.innerHeight<=460)return;
    for(const name of labels){
      let pos=name;
      if(blocked(pos))pos=name.above;
      if(pos.y<9||blocked(pos))continue;
      // Keep the original fractional origin inside the print. Composite at
      // a whole backing-store pixel to avoid a second antialiasing pass.
      const left=Math.floor(pos.x*2)/2-22,top=Math.floor(pos.y*2)/2-8;
      if(!pos.print){
        const tile=document.createElement('canvas');
        tile.width=88;tile.height=32;
        const t=tile.getContext('2d');
        t.scale(2,2);t.font='bold 9.5px "Microsoft YaHei",sans-serif';
        t.textBaseline='middle';t.textAlign='center';t.lineJoin='round';
        t.lineWidth=3.4;t.strokeStyle='#fff6cef0';t.fillStyle='#605238';
        t.strokeText(name.label,pos.x-left,pos.y-top);t.fillText(name.label,pos.x-left,pos.y-top);
        pos.print=tile;
      }
      c.drawImage(pos.print,left,top,44,16);
    }
  }
  function markEgg(c,egg,dropped){
    if(!egg)return;
    const key=dropped?'!':egg.route;
    const color=dropped?'#b43830':egg.color||'#8e5a28';
    const x=px(egg.x),y=py(egg.y),cached=seals[key];
    if(!cached||cached.color!==color||cached.x!==x||cached.y!==y){
      const left=Math.floor(x*2)/2-11,top=Math.floor(y*2)/2-12;
      seals[key]={x,y,left,top,color,stamp:paintSeal(key,color,x-left,y-top)};
    }
    const seal=seals[key];
    c.drawImage(seal.stamp,seal.left,seal.top,22,24);
  }
  const seals=Object.create(null);
  function paintSeal(key,color,dx,dy){
    const stamp=document.createElement('canvas');
    stamp.width=44;stamp.height=48;
    const c=stamp.getContext('2d');
    c.setTransform(2,0,0,2,2*dx,2*dy);
    c.beginPath();
    c.moveTo(0,-9);c.bezierCurveTo(-5,-9,-8,-2,-8,2);
    c.bezierCurveTo(-8,12,8,12,8,2);c.bezierCurveTo(8,-2,5,-9,0,-9);
    c.closePath();
    c.strokeStyle=paper;c.lineWidth=4;c.stroke();
    c.fillStyle=color;c.fill();
    c.strokeStyle=ink;c.lineWidth=1.25;c.stroke();
    c.fillStyle='#fffbea';c.font='bold 12px sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText(key==='!'?'!':numbers[key]||'',0,1.5);
    return stamp;
  }
  window.addEventListener('resize',()=>{resized=true;});
  return function phase7DrawMap(){
    const now=performance.now();
    const dirty=terrain!==phase4j||mapW!==world.width||mapH!==world.height;
    const eggs=phase5.eggs;
    const target=phase7SelectedEgg();
    const changed=dirty||resized||target!==choice||eggs[0]!==egg0||eggs[1]!==egg1||eggs[2]!==egg2||
      phase5.dropped!==lost||phase5.carried!==carrying;
    if(!changed && now-stamp<50)return;
    stamp=now;
    if(dirty||resized||!mapBox?.width)mapBox=phase5Map.getBoundingClientRect();
    phase7ClearField(mapBox);
    if(!changed)phase7RouteChoice.refreshOffers();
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
    if(changed){
      choice=target;resized=false;
      phase7RouteChoice.sync(px,py,mapBox);
    }
    const c=phase5Map.getContext('2d');
    c.save();c.setTransform(2,0,0,2,0,0);c.drawImage(sheet,0,0,width,height);
    drawLabels(c);
    if(carrying){
      c.setLineDash([2.5,3]);c.lineCap='round';
      stroke(c,x,y,px(coop.x),py(coop.y),'#85512d',2.6);
      stroke(c,x,y,px(coop.x),py(coop.y),'#ffdc78',1.25);
      c.setLineDash([]);
    }
    if(choice){
      const u=px(choice.x),v=py(choice.y);
      oval(c,u,v,11.6,12.6,'#ffcf53','#684521',1.8);
      oval(c,u,v,10.7,11.7,'#ffc047','#fff5ca',1.25);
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
