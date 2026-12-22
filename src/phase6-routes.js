// Stateless expedition rules. Positions and fox orders use separate streams:
// changing a terrain rejection or a visual effect cannot reshuffle the ambush.
(function (root) {
  'use strict';
  // The three routes retain their risk order, without paying for that
  // difference twice with an unreasonably long empty outbound walk.
  const profiles = {
    short: {label:'近径', color:'#aa622e', bonus:14, band:[.27,.35], count:10,
      pattern:'截路', hint:'绕开拦截线，从两翼突围'},
    cover: {label:'林隙', color:'#347966', bonus:24, band:[.36,.47], count:10,
      pattern:'侧袭', hint:'借岩石、倒木或灌丛甩开侧袭'},
    risk: {label:'险滩', color:'#904b75', bonus:42, band:[.555,.74], count:13,
      pattern:'合围', hint:'击倒星标头狐，打散同队追兵'}
  };
  function rng(seed) {
    let state = 2166136261;
    const key = String(seed);
    for (let i = 0; i < key.length; i++) state = Math.imul(state ^ key.charCodeAt(i), 16777619);
    return () => {
      state = (state + 0x6D2B79F5) | 0;
      let n = Math.imul(state ^ (state >>> 15), state | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const trip = n => Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;

  // Return NEW eggs only. Never move an outstanding objective while the player
  // is navigating. Prefer an actual obstacle alongside the middle route.
  function plan({seed = 0, round = 0, world, coop, clear = () => true, existing = [], landmarks = [], spacing = 420}) {
    const eggs = [];
    const w = world.width, h = world.height, pad = 140;
    if (!(w > 2 * pad && h > 2 * pad) || existing.length >= 3) return eggs;
    const maxRange = Math.hypot(Math.max(coop.x, w - coop.x) - pad,
                                Math.max(coop.y, h - coop.y) - pad);
    for (const route of Object.keys(profiles)) {
      if (existing.length + eggs.length >= 3) break;
      if (existing.some(egg => egg.route === route)) continue;
      const {label, color, bonus, hint, band} = profiles[route];
      const id = [seed, trip(round), route].join(':');
      const next = rng('egg/' + id);
      const anchors=landmarks.filter(place=>(
        route==='short'?['stone']:route==='cover'?['hedge','mud']:['logs']
      ).includes(place.kind));
      const preferred=anchors.length>1?anchors[Math.floor(rng('atlas/'+id)()*anchors.length)]:null;
      const distanceBand=route==='cover'&&preferred?.kind==='hedge'?[.39,.54]:band;
      // On the opening board the near egg has already reserved a sector; a
      // soft atlas bonus used to send most forest offers to the mud bank.
      // Stronger preference only for real nearby cover on that first board.
      const openingCover=route==='cover'&&trip(round)===0&&preferred?.kind==='hedge';
      let best = null, score = -Infinity;
      // Bounded search, including on pathological maps. If a distance band
      // is blocked, prefer a nearby free point to spawning inside a solid.
      for (let i = 0; i < 192; i++) {
        const px=next(),py=next();
        const anchor=i<72&&anchors.length?anchors[i%anchors.length]:null;
        const offset=anchor?(anchor.radius||200)*(1.05+py*.95):0;
        const x=Math.round(anchor?anchor.x+Math.cos(px*Math.PI*2)*offset:pad+px*(w-2*pad));
        const y=Math.round(anchor?anchor.y+Math.sin(px*Math.PI*2)*offset:pad+py*(h-2*pad));
        if(x<pad||y<pad||x>w-pad||y>h-pad)continue;
        const dx = x - coop.x, dy = y - coop.y, d = Math.hypot(dx, dy);
        if (d < 520) continue;
        const fraction = d / maxRange;
        const miss = Math.max(distanceBand[0] - fraction, 0, fraction - distanceBand[1]);
        if (-miss * 20 + (openingCover?2.6:2) < score) continue;
        let space = 1, blocked = false;
        for (const other of [...existing, ...eggs]) {
          if (Math.hypot(x - other.x, y - other.y) < spacing) { blocked = true; break; }
          const ox = other.x - coop.x, oy = other.y - coop.y;
          const alignment = (dx * ox + dy * oy) / (d * Math.max(1, Math.hypot(ox, oy)));
          space = Math.min(space, 1 - alignment);
        }
        if (blocked || !clear(x, y, 42)) continue;
        const covered = route === 'cover' && !clear(x, y, 138);
        const landmark=anchors.find(site=>Math.hypot(x-site.x,y-site.y)<(site.radius||200)+260);
        const quality=-miss*20+Math.min(.45,space)+(covered?.65:0)
          +(landmark&&miss<.035?(landmark===preferred?(openingCover&&covered?1.24:.62):.29):0)+next()*.22;
        if (quality > score) {
          score = quality;
          best = {id, x, y, route, label, color, bonus, hint, ...(landmark?{landmark:landmark.label}:{})};
        }
      }
      if (best) eggs.push(best);
    }
    return eggs;
  }

  const pressureCeiling=(banked,hunt)=>banked===null?88:banked<1?(hunt?46:41):banked<3?(hunt?57:52):88;
  // Leg, chapter and route matter more than how fast a build kills. A late
  // attack can be fierce without all of the following outbound legs being hard.
  function pressureStep({score=36, round=0, active=false, carrying=false,
    health=1, damage=0, kills=0, grabs=0, losses=0, banked=null, hunt=false, breath=false}={}) {
    const progress=Math.min(8,trip(round));
    if (health<=.30 && (active||damage>0||grabs||losses))
      return {score:Math.max(22,score-12),reason:'守卫重伤，减缓后续增援'};
    if (grabs||losses||damage>=.19) return {score:Math.max(24,score-9),reason:'护送受挫，减缓后续增援'};
    if (!active) return {score,reason:breath?'归巢喘息 · 追兵仍在':'鸡棚不加压，现有追兵不会消失'};
    const peak=progress===3||progress===6||progress===8;
    const target=carrying
      ? 50+progress*3.5+(peak?8:0)+(kills>=4&&damage<.09?4:0)
      : breath?26+progress*1.5:31+progress*2.75;
    const ceiling=pressureCeiling(banked,hunt);
    const desired=clamp(target+(hunt?5:0)-(health<.55?11:0),22,ceiling);
    const next=clamp(score+clamp(desired-score,-(breath?12:8),carrying?9:5),22,ceiling);
    return {score:next,reason:carrying?'背蛋追击 · 仅影响后续增援':breath?'归巢喘息 · 暂缓新巡逻':'搜蛋阶段 · 巡逻为主'};
  }
  function pressureOnPickup({score, round, banked, hunt=false, health=1, route='short'}){
    // A one-time, bounded lift at the start of a real trip. Dropped eggs
    // retain the same trip and never call this again when recovered.
    const progress=Math.min(8,trip(round));
    const risk=route==='risk'?5:route==='cover'?2:0;
    const peak=progress===3||progress===6||progress===8;
    const lift=health<.32?0:(5+Math.min(11,progress*1.4)+(peak?4:0)+risk)*(health<.55?.45:1);
    return Math.min(pressureCeiling(banked,hunt),score+Math.round(lift));
  }
  function pressureBudget(score=36) {
    const p=clamp((score-22)/66,0,1);
    return {phase:score>=58?'hard':score>=33?'threat':'easy',
      pace:.95+p*.58, pack:Math.floor(p*4), planned:Math.floor(p*5),
      roaming:Math.floor(p*3), damage:.96+p*.26};
  }

  // What the flock leaves behind is tied to banked runs, not world time,
  // score, marker selection, or gear. One alternate route lets a hot trail fade.
  function trailAfter(trails, banked) {
    if (!Object.hasOwn(profiles, banked)) return trails;
    return Object.fromEntries(Object.keys(profiles).map(key=>{
      const old=clamp(trip(trails?.[key]),0,3);
      return [key, key===banked?Math.min(3,old+1):Math.max(0,old-2)];
    }));
  }
  // Angle in radians relative to the direction from player to coop. Times
  // in game seconds from pickup; pause and loadout screens must freeze them.
  function encounter({seed = 0, round = 0, route = 'short', distance, speed = 205, pressure = null, trail = 0} = {}) {
    if (!Object.prototype.hasOwnProperty.call(profiles, route)) route = 'short';
    const p = profiles[route];
    const n = trip(round), stage = n >= 6 ? 2 : n >= 3 ? 1 : 0;
    const random = rng('ambush/' + [seed, n, route].join(':'));
    const sign = random() < .5 ? -1 : 1;
    const readTrail = clamp(trip(trail),0,3)>=2;
    const count = p.count + Math.min(n, 8) + (route === 'risk' ? stage : 0) + (pressure===null?0:pressureBudget(pressure).planned) + (readTrail ? 2 : 0);
    const range = distance > 0 ? distance : {short:1280, cover:2100, risk:3050}[route];
    const seconds = clamp((range - 105) / Math.max(100, speed || 205), 3, 22);
    // A gap between packs gives the player a readable window to change course.
    const packs = route === 'short' ? 2 : route === 'cover' ? 3 : 3 + (stage === 2 ? 1 : 0);
    const groups = packs + (readTrail && packs < 4 ? 1 : 0);
    const duration = Math.max(count * .15, seconds * (route === 'short' ? .60 : .74));
    const interval = duration / (count - 1);
    const role = {short:'block', cover:'flank', risk:'pincer'}[route];
    const spawns = [];
    for (let i = 0; i < count; i++) {
      const pack = Math.floor(i * groups / count);
      const side = i % 2 === 0 ? sign : -sign;
      const first = i === Math.ceil(pack * count / groups);
      // Canvas angles increase clockwise. gapSide = +1 means turn right
      // relative to the homeward bearing; neither angle is a compass heading.
      // A well-worn wooded line offers a real escape gap first. The
      // last pack reads the other exit instead of stacking the same flank.
      const cutback=route==='cover'&&trail>=3&&pack===groups-1;
      const threatSide = route === 'cover' ? (cutback || (stage === 2 && pack === 2) ? -sign : sign)
        : pack % 2 ? -sign : sign;
      const gapSide = -threatSide;
      let angle = side * (.12 + .40 * random()) + threatSide * .16;
      if (route === 'cover') {
        // One flank stays open. Late patrols change sides between packs.
        angle = threatSide * (.71 + random() * 1.38);
      } else if (route === 'risk') {
        angle = (first ? threatSide : side) * (pack % 2 ? 1.12 + .96 * random() : .40 + .75 * random());
      } else if (pack && stage > 0 && i % 3 === 0) {
        angle = side * 1.42;
      }
      const roll = random();
      let type = roll < .18 + .065 * stage ? 'swift' : 'normal';
      if (first && (pack > 0 || stage > 0)) type = pack % 2 ? 'swift' : 'brute';
      if (!i && route === 'short' && !stage) type = 'normal';
      // Scouts on a well-read trail stand closer to the homeward line.
      // Their location still uses the normal fixed warning and safe distances.
      const read = readTrail && first && (pack===0 || (trail>=3 && pack===groups-1));
      if (read) {
        angle=threatSide*(cutback ? .74 : .15+Math.abs(angle)*.22);
        type='brute';
      }
      const at = duration * (.62 * i / (count - 1) + .38 * pack / (groups - 1));
      spawns.push({at, angle, type, pack, slot:i-Math.ceil(pack*count/groups), first, role, gapSide,
        ...(read?{readTrail:true}:{}), ...(cutback&&first?{cutback:true}:{})});
    }
    return {count, interval, duration, packs:groups, gapSide:spawns[0].gapSide, bonus:p.bonus, pattern:p.pattern, spawns};
  }

  const api = Object.freeze({rng, plan, encounter, pressureStep, pressureOnPickup, pressureBudget, trailAfter});
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ChickRoutes = api;
})(globalThis);

