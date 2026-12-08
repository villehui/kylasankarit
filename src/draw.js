'use strict';
// ================= PIIRTÄMINEN =================
const SC = 2; // spritejen tarkkuus
function makeSprite(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w * SC; c.height = h * SC;
  const g = c.getContext('2d'); g.scale(SC, SC); fn(g); return c;
}
function circ(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
function ell(g, x, y, rx, ry, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
function poly(g, pts, col, stroke) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = col; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); } }
function rr(g, x, y, w, h, r, col) { g.fillStyle = col; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); }

const SPR = {};
// Hiottu tyyli: valo tulee vasemmalta ylhäältä, varjot oikealle alas, ohuet tummat ääriviivat
const OL = 'rgba(20,18,12,.55)';
function rgrad(g, x, y, r, a, b) { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
function lgrad(g, x0, y0, x1, y1, a, b) { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
function sh(g, pts, fill, lw = 1.2) { poly(g, pts, fill); g.lineWidth = lw; g.strokeStyle = OL; g.lineJoin = 'round'; g.stroke(); }
function buildSprites(winter) {
  // puun runko ja latvus erikseen, jotta latvus voi heilua tuulessa
  const tree = (pine, hue, snow) => makeSprite(36, 46, g => {
    ell(g, 23, 40, 12, 4.5, 'rgba(0,0,0,.25)');
    g.fillStyle = lgrad(g, 16, 0, 20, 0, '#7b5230', '#4e3218'); g.fillRect(16, 28, 4, 13);
    if (pine) {
      sh(g, [18, 4, 5, 24, 31, 24], lgrad(g, 6, 4, 30, 24, `hsl(${hue},45%,34%)`, `hsl(${hue},50%,18%)`));
      sh(g, [18, 12, 3, 34, 33, 34], lgrad(g, 4, 12, 32, 34, `hsl(${hue},45%,32%)`, `hsl(${hue},50%,17%)`));
      sh(g, [18, 0, 9, 14, 27, 14], lgrad(g, 9, 0, 27, 14, `hsl(${hue},45%,42%)`, `hsl(${hue},50%,24%)`));
      if (snow) { poly(g, [18, 0, 12, 9, 24, 9], '#f4f8fb'); poly(g, [8, 22, 18, 14, 28, 22, 18, 19], '#eaf2f8'); poly(g, [6, 32, 18, 24, 30, 32, 18, 29], '#eaf2f8'); }
    } else if (snow) {
      g.strokeStyle = '#5b4030'; g.lineWidth = 2.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(18, 34); g.lineTo(18, 9); g.moveTo(18, 22); g.lineTo(9, 13); g.moveTo(18, 17); g.lineTo(27, 10); g.moveTo(18, 28); g.lineTo(26, 21); g.stroke();
      circ(g, 10, 12, 2.8, '#f4f8fb'); circ(g, 27, 9.5, 2.8, '#f4f8fb'); circ(g, 18, 8, 3, '#f4f8fb'); circ(g, 26, 20, 2.2, '#f4f8fb');
    } else {
      const blob = (x, y, r, l) => { circ(g, x, y, r, rgrad(g, x, y, r, `hsl(${hue},50%,${44 + l}%)`, `hsl(${hue},55%,${20 + l}%)`)); g.lineWidth = 1; g.strokeStyle = OL; g.stroke(); };
      blob(11, 24, 8.5, 0); blob(25, 24, 8.5, 0); blob(18, 15, 11.5, 4);
      circ(g, 14, 11, 3.2, `hsla(${hue},60%,70%,.35)`);
    }
  });
  SPR.trees = winter ? [tree(1, 150, 1), tree(1, 140, 1), tree(0, 0, 1), tree(1, 160, 1)] : [tree(0, 108), tree(1, 130), tree(0, 95), tree(1, 118)];
  SPR.gold = makeSprite(32, 32, g => {
    ell(g, 18, 27, 13, 4, 'rgba(0,0,0,.3)');
    sh(g, [4, 26, 6, 14, 14, 8, 24, 10, 29, 20, 24, 27], lgrad(g, 0, 8, 0, 27, '#c3c5cc', '#6b6d74'));
    sh(g, [10, 14, 16, 9, 22, 12, 18, 17], lgrad(g, 10, 9, 22, 17, '#d8dade', '#9a9ca3'), 1);
    for (const [x, y, r] of [[10, 19, 2.6], [19, 14, 2.3], [23, 21, 2.8], [15, 23, 2], [17, 10, 1.8]]) { circ(g, x, y, r, rgrad(g, x, y, r, '#fff1a8', '#d9a400')); }
  });
  SPR.berry = makeSprite(32, 32, g => {
    ell(g, 18, 27, 12, 4, 'rgba(0,0,0,.28)');
    const bl = (x, y, r) => { circ(g, x, y, r, rgrad(g, x, y, r, '#5cb864', '#215a29')); g.lineWidth = 1; g.strokeStyle = OL; g.stroke(); };
    bl(10, 19, 8); bl(22, 19, 8); bl(16, 13, 9);
    for (const [x, y] of [[9, 17], [13, 11], [19, 13], [22, 20], [15, 20], [11, 22], [20, 9]]) { circ(g, x, y, 2.3, '#6b2f93'); circ(g, x - 0.7, y - 0.7, 0.8, '#d9b8ef'); }
  });
}

// Maasto piirretään pieniin paloihin (CH×CH ruutua), koska yksi iso kuva voi olla puhelimen näytönohjaimelle liikaa.
const CH = 12;
// Maasto piirretään paloina vasta kun pala tulee näkyviin (iso kartta ei jäädytä alkua eikä vie muistia)
function buildTerrain(V) {
  return { V, map: new Map(), tick: 0 };
}
function terrainChunk(T, cx, cy) {
  const key = cy * 1000 + cx; let ch = T.map.get(key);
  if (ch) { ch.used = T.tick; return ch; }
  if (T.made >= 3) return null; // korkeintaan 3 uutta palaa ruutua kohti
  T.made++;
  const c = ch && ch.c || document.createElement('canvas'); c.width = CH * TILE; c.height = CH * TILE;
  const g = c.getContext('2d'); g.translate(-cx * TILE, -cy * TILE);
  const R = rng((T.V.seed ^ 0x5bd1e995 ^ Math.imul(cx + 1, 73856093) ^ Math.imul(cy + 1, 19349663)) >>> 0);
  drawTerrainPart(T.V, g, R, cx, cy, Math.min(MW, cx + CH), Math.min(MH, cy + CH));
  ch = { c, used: T.tick }; T.map.set(key, ch);
  if (T.map.size > 48) { // vapautetaan pitkään näkymättä olleet palat
    let old = null, ok = 0; for (const [k, v] of T.map) if (!old || v.used < old.used) { old = v; ok = k; }
    if (old && old.used < T.tick) { old.c.width = 0; T.map.delete(ok); }
  }
  return ch;
}
function drawTerrain(g, T, x0, y0, x1, y1) {
  T.tick++; T.made = 0;
  const S = CH * TILE, win = T.V.map === 'winter';
  for (let cy = Math.max(0, Math.floor(y0 / S) * CH); cy < MH && cy * TILE < y1; cy += CH)
    for (let cx = Math.max(0, Math.floor(x0 / S) * CH); cx < MW && cx * TILE < x1; cx += CH) {
      const ch = terrainChunk(T, cx, cy);
      if (ch) g.drawImage(ch.c, cx * TILE, cy * TILE);
      else { g.fillStyle = win ? '#dfe8ee' : '#4f7a35'; g.fillRect(cx * TILE, cy * TILE, S, S); }
    }
}
function drawTerrainPart(V, g, R, X0, Y0, X1, Y1) {
  const win = V.map === 'winter', mead = V.map === 'meadow';
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const t = V.terr[y * MW + x], px = x * TILE, py = y * TILE;
    if (t === 1 || t === 3) g.fillStyle = win ? `hsl(200,45%,${58 + R() * 5}%)` : `hsl(208,55%,${42 + R() * 4}%)`;
    else if (t === 2) g.fillStyle = win ? `hsl(210,15%,${78 + R() * 4}%)` : `hsl(35,38%,${50 + R() * 5}%)`;
    else g.fillStyle = win ? `hsl(205,30%,${90 + R() * 5}%)` : mead ? `hsl(${80 + R() * 14},48%,${45 + R() * 5}%)` : `hsl(${92 + R() * 14},42%,${38 + R() * 5}%)`;
    g.fillRect(px, py, TILE, TILE);
  }
  // pehmeät vaalean ja tumman ruohon läikät (vain kerran, kun kartta piirretään)
  for (let i = 0; i < (X1 - X0) * (Y1 - Y0) * 0.35; i++) {
    const x = (X0 + R() * (X1 - X0)) * TILE, y = (Y0 + R() * (Y1 - Y0)) * TILE, r = 20 + R() * 46;
    const q = g.createRadialGradient(x, y, 0, x, y, r), light = R() > .5;
    q.addColorStop(0, win ? (light ? 'rgba(255,255,255,.35)' : 'rgba(150,175,205,.18)') : light ? 'rgba(170,215,100,.22)' : 'rgba(25,70,20,.2)'); q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const t = V.terr[y * MW + x], px = x * TILE, py = y * TILE;
    if (t !== 1) continue;
    // syvä vesi tummempaa kauempana rannasta
    let land = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = y + dy; if (inb(nx, ny) && V.terr[ny * MW + nx] !== 1 && V.terr[ny * MW + nx] !== 3) land++; }
    if (!land) { g.fillStyle = win ? 'rgba(30,80,120,.18)' : 'rgba(10,40,90,.28)'; g.fillRect(px, py, TILE, TILE); }
    else if (land > 6) { g.fillStyle = 'rgba(120,200,230,.18)'; g.fillRect(px, py, TILE, TILE); }
  }
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const t = V.terr[y * MW + x], px = x * TILE, py = y * TILE;
    if (t === 0 && win) {
      for (let k = 0; k < 2; k++) circ(g, px + R() * 32, py + R() * 32, 1 + R() * 1.5, 'rgba(150,175,200,.35)');
    } else if (t === 0) {
      g.strokeStyle = 'rgba(30,70,20,.35)'; g.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) { const a = px + R() * 30, b = py + R() * 30; g.beginPath(); g.moveTo(a, b + 4); g.lineTo(a + 1.5, b); g.moveTo(a + 3, b + 4); g.lineTo(a + 3.5, b + 1); g.stroke(); }
      if (R() < (mead ? 0.35 : 0.06)) { for (let k = 0; k < (mead ? 3 : 1); k++) circ(g, px + 6 + R() * 20, py + 6 + R() * 20, 1.8, ['#f7f2c8', '#f4d03f', '#e88bc4', '#9fc5ff'][Math.floor(R() * (mead ? 4 : 2))]); }
    } else if (t === 3) { // silta
      g.fillStyle = '#8b5e34'; g.fillRect(px - 1, py + 3, TILE + 2, TILE - 6);
      g.strokeStyle = '#5e3c1e'; g.lineWidth = 1.2;
      for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(px + 3 + k * 6.5, py + 3); g.lineTo(px + 3 + k * 6.5, py + TILE - 3); g.stroke(); }
    } else if (t === 2) {
      for (let k = 0; k < 3; k++) circ(g, px + R() * 32, py + R() * 32, 1 + R(), 'rgba(90,70,40,.35)');
    } else if (t === 1) {
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.2;
      const a = px + 4 + R() * 16, b = py + 6 + R() * 20; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + 4, b - 3, a + 8, b); g.stroke();
      const sand = win ? 'rgba(245,250,255,.95)' : 'rgba(225,205,140,.9)';
      const nb = (dx, dy) => { const nx = x + dx, ny = y + dy; return inb(nx, ny) && V.terr[ny * MW + nx] !== 1 && V.terr[ny * MW + nx] !== 3; };
      g.fillStyle = sand;
      if (nb(0, -1)) g.fillRect(px, py, TILE, 5);
      if (nb(0, 1)) g.fillRect(px, py + TILE - 5, TILE, 5);
      if (nb(-1, 0)) g.fillRect(px, py, 5, TILE);
      if (nb(1, 0)) g.fillRect(px + TILE - 5, py, 5, TILE);
      g.fillStyle = 'rgba(255,255,255,.35)'; // vaahto rannan reunassa
      if (nb(0, -1)) g.fillRect(px, py + 5, TILE, 1.5);
      if (nb(0, 1)) g.fillRect(px, py + TILE - 6.5, TILE, 1.5);
      if (nb(-1, 0)) g.fillRect(px + 5, py, 1.5, TILE);
      if (nb(1, 0)) g.fillRect(px + TILE - 6.5, py, 1.5, TILE);
    }
  }
}

function drawUnit(g, e, x, y, t, selected) {
  const d = UT[e.t], bandit = e.o === BAN;
  const col = bandit ? '#8e2b20' : PCOL[e.o], dark = bandit ? '#3a1410' : PCOL_D[e.o];
  const mv = e.act === 1 || e.act === 5;
  const bob = mv ? Math.abs(Math.sin(t * 10 + e.id)) * -2 : 0;
  const sw = (e.act >= 2 && e.act !== 5) ? Math.sin(t * 9 + e.id) : 0;
  const st = () => { g.lineWidth = 1.1; g.strokeStyle = 'rgba(15,12,8,.75)'; g.stroke(); };
  g.save(); g.translate(x, y);
  if (selected) { g.strokeStyle = '#ffe14d'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 9, d.horse ? 15 : 11, d.horse ? 6 : 5, 0, 0, Math.PI * 2); g.stroke(); }
  ell(g, 2, 9, d.horse ? 13 : 8.5, 3.5, 'rgba(0,0,0,.3)');
  if (e.dir < 0) g.scale(-1, 1);
  let oy = 0;
  if (d.horse) {
    const hc = bandit ? '#2b2522' : '#7a4a25', hd = bandit ? '#151110' : '#4e2c12';
    g.strokeStyle = hd; g.lineWidth = 2.3; g.lineCap = 'round';
    const leg = mv ? Math.sin(t * 14 + e.id) * 2.5 : 0;
    g.beginPath(); g.moveTo(-7, 4); g.lineTo(-7 + leg, 10); g.moveTo(-3, 4); g.lineTo(-3 - leg, 10); g.moveTo(5, 4); g.lineTo(5 + leg, 10); g.moveTo(8, 4); g.lineTo(8 - leg, 10); g.stroke();
    g.beginPath(); g.ellipse(0, 2 + bob * 0.5, 11, 5, 0, 0, Math.PI * 2); g.fillStyle = lgrad(g, 0, -3, 0, 7, hc, hd); g.fill(); st();
    poly(g, [8, 0, 12, -7, 16, -6, 15, -3, 11, 3], hc); st();
    g.strokeStyle = hd; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 0); g.lineTo(-14, 5); g.stroke();
    oy = -9;
  } else if (mv) {
    const l = Math.sin(t * 10 + e.id) * 2.5; g.strokeStyle = '#3b2a1a'; g.lineWidth = 2.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-2, 6); g.lineTo(-2 + l, 10); g.moveTo(2, 6); g.lineTo(2 - l, 10); g.stroke();
  } else { g.fillStyle = '#3b2a1a'; g.fillRect(-4, 6, 3, 4); g.fillRect(1, 6, 3, 4); }
  g.translate(0, oy + bob);
  // vartalo ja pää
  g.beginPath(); g.roundRect ? g.roundRect(-5.5, -4, 11, 11, 3.5) : g.rect(-5.5, -4, 11, 11); g.fillStyle = lgrad(g, -5, -4, 6, 7, col, dark); g.fill(); st();
  g.fillStyle = bandit ? '#2a0c08' : dark; g.fillRect(-5, 3, 10, 2);
  g.beginPath(); g.arc(0, -8.5, 5, 0, Math.PI * 2); g.fillStyle = '#f3c78c'; g.fill(); st();
  circ(g, 2.2, -9.2, .9, '#2a1a10');
  if (bandit) { g.fillStyle = '#1a1a1a'; g.fillRect(-4.8, -10.4, 9.6, 2.4); g.beginPath(); g.arc(0, -11.5, 4.6, Math.PI, 0); g.fillStyle = '#3a2a20'; g.fill(); }
  else if (e.t === 'vil') { g.beginPath(); g.ellipse(0, -11.5, 7.5, 2.4, 0, 0, Math.PI * 2); g.fillStyle = '#e2bd62'; g.fill(); st(); g.beginPath(); g.arc(0, -12.4, 3.6, Math.PI, 0); g.fill(); }
  else if (e.t === 'sword' || e.t === 'knight') { g.beginPath(); g.arc(0, -9.5, 5.4, Math.PI, 0); g.fillStyle = lgrad(g, -5, -14, 5, -9, '#dfe5ea', '#8a939c'); g.fill(); st(); g.fillStyle = '#8a939c'; g.fillRect(-0.8, -9.5, 1.6, 4); }
  else if (e.t === 'archer') { g.beginPath(); g.arc(0, -9.5, 5.6, Math.PI * .9, Math.PI * 2.1); g.fillStyle = dark; g.fill(); }
  // välineet
  g.lineCap = 'round';
  if (e.t === 'vil') {
    g.save(); g.translate(5, 0); g.rotate(-0.6 + sw * 0.7);
    g.strokeStyle = '#7a5230'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -10); g.stroke();
    g.fillStyle = '#b9c1c9'; g.fillRect(-1, -11, 5, 3);
    g.restore();
    if (e.ca > 0) { g.beginPath(); g.roundRect ? g.roundRect(-11, -3, 6, 7, 1.5) : g.rect(-11, -3, 6, 7); g.fillStyle = e.ct === 'w' ? '#8b5a2b' : e.ct === 'g' ? '#f2c94c' : '#c0392b'; g.fill(); st(); }
  } else if (d.ranged) {
    g.strokeStyle = '#8b5a2b'; g.lineWidth = 1.8; g.beginPath(); g.arc(5, -1, 7, -1.2, 1.2); g.stroke();
    g.strokeStyle = '#eee'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(5 + 7 * Math.cos(-1.2), -1 + 7 * Math.sin(-1.2)); g.lineTo(5 + 7 * Math.cos(1.2), -1 + 7 * Math.sin(1.2)); g.stroke();
  } else if (e.t === 'bandit') {
    g.save(); g.translate(6, 0); g.rotate(-0.5 + sw * 0.9);
    g.strokeStyle = '#5a3a1e'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -10); g.stroke(); g.restore();
  } else {
    g.save(); g.translate(6, 1); g.rotate(-0.5 + sw * 0.9);
    g.strokeStyle = '#eef3f7'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -13); g.stroke();
    g.strokeStyle = '#8b6b2b'; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, -1); g.lineTo(3, -1); g.stroke(); g.restore();
    if (e.t === 'sword') { g.beginPath(); g.roundRect ? g.roundRect(-10, -4, 5.5, 9, 2) : g.rect(-10, -4, 5.5, 9); g.fillStyle = lgrad(g, -10, -4, -4, 5, '#e1e5e9', '#9aa2aa'); g.fill(); st(); g.fillStyle = col; g.fillRect(-9, -2, 3, 5); }
  }
  g.restore();
}

// Savu piipusta: muutama hiukkanen, jotka nousevat ja haalistuvat
function smoke(g, x, y, t, seed) {
  if (!MOOD.smoke) return;
  for (let i = 0; i < 5; i++) {
    const k = (t * 0.4 + i / 5 + seed * 0.37) % 1;
    g.fillStyle = 'rgba(225,225,230,' + (0.42 * (1 - k)).toFixed(2) + ')';
    g.beginPath(); g.arc(x + Math.sin(t + i + seed) * 3 + k * 10, y - k * 32, 2.5 + k * 6.5, 0, Math.PI * 2); g.fill();
  }
}
function fireAt(g, x, y, t) {
  circ(g, x, y + 2, 7, '#3a2a1a');
  const f = 4.5 + Math.sin(t * 12) * 1.1; circ(g, x, y - 1, f, '#f39c12'); circ(g, x, y - 2, f * .55, '#ffe08a');
  if (MOOD.smoke) smoke(g, x, y - 6, t, x);
}
// Talo ja kylätalo: seinä liukuvärillä, katossa valoisa ja varjoisa lape, piippu ja ikkunat
function house(g, s, big, col, dark, t, seed) {
  const wy = s * (big ? .38 : .44), wh = s - 6 - wy;
  if (big) sh(g, [5, s * .3, s - 5, s * .3, s - 5, s - 3, 5, s - 3], lgrad(g, 0, 0, 0, s, '#c4bdaf', '#8d877b'));
  sh(g, [12, wy, s - 12, wy, s - 12, wy + wh, 12, wy + wh], big ? lgrad(g, 0, 0, s, 0, '#f6e8c8', '#d3bf98') : lgrad(g, 0, 0, s, 0, '#d9ab77', '#a8784a'));
  if (!big) { g.fillStyle = 'rgba(80,50,20,.25)'; for (let k = 1; k < 4; k++) g.fillRect(12, wy + k * wh / 4, s - 24, 1); }
  const top = big ? 6 : 8, ry = wy + 4;
  sh(g, [4, ry, s / 2, top, s / 2, ry], lgrad(g, 4, top, s / 2, ry, col, col));
  sh(g, [s / 2, top, s - 4, ry, s / 2, ry], dark);
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(6, ry - 1); g.lineTo(s / 2, top + 1); g.stroke();
  const dw = big ? 14 : 10; sh(g, [s / 2 - dw / 2, s - 6, s / 2 - dw / 2, s - 6 - dw * 1.5, s / 2 + dw / 2, s - 6 - dw * 1.5, s / 2 + dw / 2, s - 6], '#5b3a1e');
  for (const wx of big ? [20, s - 30] : [16]) { sh(g, [wx, wy + 9, wx + 10, wy + 9, wx + 10, wy + 19, wx, wy + 19], lgrad(g, wx, wy + 9, wx + 10, wy + 19, '#bfe0ff', '#5d8fc4')); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(wx + 4.5, wy + 9, 1, 10); }
  const cx = s * .72, cy = big ? 14 : 15;
  sh(g, [cx, cy, cx + 7, cy, cx + 7, cy + 12, cx, cy + 12], '#8a5a4a');
  smoke(g, cx + 3.5, cy - 2, t, seed);
  return top;
}

function drawBld(g, b, t, selected) {
  const d = BT[b.t], s = d.s * TILE, x = b.tx * TILE, y = b.ty * TILE, [bw, bh] = bdim(b);
  const col = PCOL[b.o], dark = PCOL_D[b.o];
  g.save(); g.translate(x, y);
  if (b.t !== 'farm' && !d.wall) ell(g, s / 2 + 7, s - 3, s / 2 + 3, 7, 'rgba(0,0,0,.28)');
  if (!b.done) g.globalAlpha = 0.6;
  switch (b.t) {
    case 'tc': {
      const top = house(g, s, true, col, dark, b.done ? t : 0, b.id);
      g.strokeStyle = '#4a3a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(s / 2, top); g.lineTo(s / 2, top - 22); g.stroke();
      g.beginPath(); g.moveTo(s / 2, top - 22);
      for (let i = 0; i <= 8; i++) g.lineTo(s / 2 + i * 2.2, top - 22 + Math.sin(t * 5 - i * .7) * 2.2 + i * .2);
      for (let i = 8; i >= 0; i--) g.lineTo(s / 2 + i * 2.2, top - 13 + Math.sin(t * 5 - i * .7) * 2.2);
      g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 1; g.strokeStyle = OL; g.stroke();
      break;
    }
    case 'house': house(g, s, false, col, dark, b.done ? t : 0, b.id); break;
    case 'farm': {
      sh(g, [2, 2, s - 2, 2, s - 2, s - 2, 2, s - 2], '#7a5a34', 2);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = k % 2 ? '#8c6a3f' : '#6e5030'; g.fillRect(6, 6 + k * 9, 52, 7);
        if (b.done) for (let j = 0; j < 8; j++) { const sw = Math.sin(t * 2 + j + k) * .8; circ(g, 10 + j * 6.5 + sw, 9.5 + k * 9, 2.2, k % 2 ? '#e3c95a' : '#8fc24e'); }
      }
      g.fillStyle = '#5b3a1e'; for (const [px, py] of [[2, 2], [s - 4, 2], [2, s - 4], [s - 4, s - 4], [s / 2 - 1, 2], [s / 2 - 1, s - 4]]) g.fillRect(px - 1, py - 1, 4, 4);
      g.fillStyle = col; g.fillRect(3, 3, 8, 4);
      break;
    }
    case 'store':
      sh(g, [8, 24, 56, 24, 56, 58, 8, 58], lgrad(g, 8, 0, 56, 0, '#b07a44', '#86592b'));
      g.fillStyle = 'rgba(60,35,15,.35)'; for (let k = 1; k < 5; k++) g.fillRect(8 + k * 10, 24, 1.5, 34);
      sh(g, [4, 28, 12, 12, 52, 12, 60, 28], lgrad(g, 0, 12, 0, 28, dark, '#3b2a1a')); g.fillStyle = col; g.fillRect(12, 14, 40, 4);
      for (const [cx, cy] of [[20, 52], [28, 52], [24, 46]]) { circ(g, cx, cy, 4.4, '#7b4a22'); g.lineWidth = 1; g.strokeStyle = OL; g.stroke(); circ(g, cx, cy, 2.4, '#e0ae74'); }
      sh(g, [38, 42, 50, 42, 50, 52, 38, 52], lgrad(g, 38, 42, 50, 52, '#ffe38a', '#d9a400'));
      break;
    case 'barracks':
      sh(g, [6, 22, 90, 22, 90, 88, 6, 88], lgrad(g, 0, 22, 0, 88, '#a3a3a3', '#6f6f6f'));
      sh(g, [10, 26, 86, 26, 86, 84, 10, 84], lgrad(g, 10, 0, 86, 0, '#c2c2c2', '#929292'));
      for (let k = 0; k < 7; k++) sh(g, [8 + k * 12, 14, 16 + k * 12, 14, 16 + k * 12, 24, 8 + k * 12, 24], '#9a9a9a', 1);
      g.fillStyle = col; g.fillRect(10, 30, 76, 8); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(10, 36, 76, 2);
      sh(g, [40, 84, 40, 64, 48, 58, 56, 64, 56, 84], '#4a3020');
      g.lineCap = 'round'; g.strokeStyle = '#eef3f7'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(38, 42); g.lineTo(58, 58); g.moveTo(58, 42); g.lineTo(38, 58); g.stroke();
      g.strokeStyle = '#8b6b2b'; g.beginPath(); g.moveTo(40, 52); g.lineTo(44, 48); g.moveTo(56, 52); g.lineTo(52, 48); g.stroke();
      break;
    case 'stable':
      sh(g, [6, 30, 90, 30, 90, 88, 6, 88], lgrad(g, 6, 0, 90, 0, '#b07a4e', '#7d5232'));
      g.fillStyle = 'rgba(60,35,15,.3)'; for (let k = 1; k < 8; k++) g.fillRect(6 + k * 11, 30, 1.5, 58);
      sh(g, [2, 34, 48, 8, 48, 34], col); sh(g, [48, 8, 94, 34, 48, 34], dark);
      sh(g, [36, 56, 60, 56, 60, 88, 36, 88], '#5b3a1e'); g.strokeStyle = '#c9a26b'; g.lineWidth = 2; g.beginPath(); g.moveTo(36, 56); g.lineTo(60, 88); g.moveTo(60, 56); g.lineTo(36, 88); g.stroke();
      sh(g, [70, 66, 84, 66, 84, 78, 70, 78], lgrad(g, 70, 66, 84, 78, '#f2d77a', '#c9a23a'));
      g.strokeStyle = '#e3e3e3'; g.lineWidth = 3; g.beginPath(); g.arc(20, 56, 6, Math.PI * 0.15, Math.PI * 0.85, true); g.stroke();
      break;
    case 'tower':
      sh(g, [16, 18, 48, 18, 48, 60, 16, 60], lgrad(g, 16, 0, 48, 0, '#d0ccc4', '#86817a'));
      for (let k = 0; k < 4; k++) sh(g, [13 + k * 10, 10, 20 + k * 10, 10, 20 + k * 10, 19, 13 + k * 10, 19], '#a9a49c', 1);
      sh(g, [10, 12, 32, -10, 32, 12], col); sh(g, [32, -10, 54, 12, 32, 12], dark);
      g.fillStyle = '#2a2a2a'; g.fillRect(30, 28, 4, 10); sh(g, [27, 60, 27, 50, 32, 46, 37, 50, 37, 60], '#4a3020');
      break;
    case 'fence': drawFence(g, b); break;
    case 'gate': drawGate(g, b, col, dark, t, false); break;
    case 'camp':
      circ(g, 48, 52, 42, '#5e4e3a'); circ(g, 48, 52, 36, '#6d5b44');
      sh(g, [10, 70, 26, 38, 26, 70], '#8a3428'); sh(g, [26, 38, 42, 70, 26, 70], '#5e1f18');
      sh(g, [52, 58, 70, 24, 70, 58], '#6a251e'); sh(g, [70, 24, 88, 58, 70, 58], '#43140f');
      sh(g, [30, 46, 44, 18, 44, 46], '#9a4232'); sh(g, [44, 18, 58, 46, 44, 46], '#66261c');
      fireAt(g, 50, 72, t);
      g.strokeStyle = '#2a1a0a'; g.lineWidth = 2; g.beginPath(); g.moveTo(80, 70); g.lineTo(80, 40); g.stroke();
      poly(g, [80, 40, 94, 45 + Math.sin(t * 4) * 1.5, 80, 50], '#111');
      circ(g, 86, 45, 2.6, '#fff');
      break;
  }
  g.globalAlpha = 1;
  if (!b.done && d.wall) { rr(g, 3, bh * TILE - 8, bw * TILE - 6, 6, 3, 'rgba(0,0,0,.6)'); rr(g, 4, bh * TILE - 7, (bw * TILE - 8) * b.prog, 4, 2, '#7bd389'); }
  else if (!b.done) {
    g.strokeStyle = '#6b4423'; g.lineWidth = 2;
    for (let k = 8; k < s; k += 14) { g.beginPath(); g.moveTo(k, 6); g.lineTo(k, s - 4); g.stroke(); }
    g.beginPath(); g.moveTo(4, s * 0.35); g.lineTo(s - 4, s * 0.35); g.moveTo(4, s * 0.7); g.lineTo(s - 4, s * 0.7); g.stroke();
    rr(g, 6, s / 2 - 6, s - 12, 12, 4, 'rgba(0,0,0,.6)'); rr(g, 8, s / 2 - 4, (s - 16) * b.prog, 8, 3, '#7bd389');
    g.font = 'bold 9px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(Math.floor(b.prog * 100) + ' %', s / 2, s / 2 - 9);
  }
  if (selected) { g.strokeStyle = '#ffe14d'; g.lineWidth = 2.5; g.setLineDash([6, 4]); g.strokeRect(1, 1, bw * TILE - 2, bh * TILE - 2); g.setLineDash([]); }
  g.restore();
}

// ---- Aita ja portti: liittyvät viereisiin aitoihin, portteihin ja omiin rakennuksiin ----
function wallLink(b, dx, dy) {
  const x = b.tx + dx, y = b.ty + dy; if (!inb(x, y)) return 0;
  const id = V.occ[y * MW + x]; if (!id) return 0;
  const n = V.ents.get(id); if (!n || n.kind !== 'b' || n.t === 'farm' || team(n.o) !== team(b.o)) return 0;
  return BT[n.t].wall ? 1 : 2;
}
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
// Viikinkipaalutus: teroitettuja hirsiä keskeltä kohti jokaista liitettyä naapuria
function pole(g, x, yb, h, seed, w = 6.2) {
  const top = yb - h;
  g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x - w / 2 + 2, yb - 3, w + 1, 5);
  poly(g, [x - w / 2, yb, x - w / 2, top + 5, x, top, x + w / 2, top + 5, x + w / 2, yb], lgrad(g, x - w / 2, 0, x + w / 2, 0, '#e0cfae', '#8c7350'));
  g.lineWidth = .9; g.strokeStyle = OL; g.stroke();
  g.strokeStyle = 'rgba(90,70,40,.4)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 0.8 + (seed % 3) * .4, top + 7); g.lineTo(x - 0.4, yb - 2); g.stroke();
  g.fillStyle = '#5b3e22'; g.fillRect(x - w / 2, yb - 9, w, 2);
}
function drawFence(g, b) {
  const L = DIRS8.filter(([dx, dy]) => wallLink(b, dx, dy) && (!dx || !dy || (!wallLink(b, dx, 0) && !wallLink(b, 0, dy))));
  const segs = L.length ? L : [[1, 0], [-1, 0]];
  const pts = [[16, 22]];
  for (const [dx, dy] of segs) { const len = dx && dy ? 22.6 : 16, n = Math.round(len / 5.4); for (let k = 1; k <= n; k++) pts.push([16 + dx * 16 * k / n, 22 + dy * 16 * k / n]); }
  pts.sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  // pystysuunnassa hirret näkyvät tiiviinä rivinä ylhäältä päin: lyhyempiä ja leveämpiä, hieman sivuttain limittäin
  const vert = !segs.some(([dx]) => dx);
  for (const [px, py] of pts) { const sd = Math.round((b.tx * TILE + px) * 7 + (b.ty * TILE + py) * 13); if (vert) pole(g, px + ((sd % 3) - 1) * 1.6, py, 15 + (sd % 4), sd, 8.5); else pole(g, px, py, 23 + (sd % 5), sd); }
}
// Porttitorni (2 ruutua): paksut pylväät, katto lohikäärmepäineen, lippu ja kaksi ovea
// Portti piirretään kahdessa osassa: pohja (pylväät, ovet, aukko) ennen ukkoja ja katto ukkojen jälkeen,
// jolloin portin läpi kulkeva ukko näyttää menevän katon alta.
function drawGate(g, b, col, dark, t, roof) {
  const [cx, cy] = center(b);
  let near = false;
  for (const e of V.ents.values()) if (e.kind === 'u' && team(e.o) === team(b.o) && Math.abs(e.x - cx) < 46 && Math.abs(e.y - cy) < 46) { near = true; break; }
  if (!roof) { const now = performance.now(), dt = Math.min(.1, (now - (b._ot || now)) / 1000); b._ot = now;
  b._op = Math.max(0, Math.min(1, (b._op || 0) + (near && b.done ? 1 : -1) * dt * 2.4)); }
  const op = b._op;
  const flag = (fx, fy) => { g.strokeStyle = '#4a3a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - 18); g.stroke(); g.beginPath(); g.moveTo(fx, fy - 18); for (let i = 0; i <= 8; i++) g.lineTo(fx + i * 2.1, fy - 18 + Math.sin(t * 5 - i * .7) * 2); for (let i = 8; i >= 0; i--) g.lineTo(fx + i * 2.1, fy - 10 + Math.sin(t * 5 - i * .7) * 2); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 1; g.strokeStyle = OL; g.stroke(); };
  const post = (x0, y0, w, h) => { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x0 + 3, y0 + h - 6, w + 2, 8); sh(g, [x0, y0, x0 + w, y0, x0 + w, y0 + h, x0, y0 + h], lgrad(g, x0, 0, x0 + w, 0, '#cdb48c', '#7f6442')); };
  if (!b.rot && !roof) { // vaakaportti 64×32: pohja
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(-2, 24, 70, 10);
    post(-4, -8, 12, 34); post(56, -8, 12, 34);
    g.fillStyle = '#2a1f14'; g.fillRect(8, 4, 48, 22);
    const dw = 24;
    for (const [x0, s] of [[8, 1], [56, -1]]) {
      const w = dw * (.22 + .78 * (1 - op)), lift = op * 8;
      sh(g, [x0, 26, x0 + s * w, 26 - lift, x0 + s * w, 4 - lift, x0, 4], lgrad(g, Math.min(x0, x0 + s * dw), 0, Math.max(x0, x0 + s * dw), 0, '#b48a58', '#7a5530'), 1);
      g.fillStyle = '#3b2a1a'; g.fillRect(Math.min(x0, x0 + s * w), 10 - lift * .5, w, 2.5); g.fillRect(Math.min(x0, x0 + s * w), 20 - lift * .5, w, 2.5);
    }
  } else if (!b.rot) { // vaakaportti: katto
    sh(g, [-8, -4, 32, -20, 72, -4, 72, 2, -8, 2], lgrad(g, 0, -20, 0, 2, '#8a6a42', '#5b4020'));
    g.strokeStyle = 'rgba(40,25,10,.5)'; g.lineWidth = 1; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(-6 + k * 10, 1); g.lineTo(-6 + k * 10, -5 - Math.min(k, 7 - k) * 3.2); g.stroke(); }
    for (const [x, s] of [[-8, -1], [72, 1]]) { g.strokeStyle = '#5b4020'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, -4); g.quadraticCurveTo(x + s * 6, -14, x + s * 2, -18); g.stroke(); }
    flag(32, -20);
  } else if (!roof) { // pystyportti 32×64: pohja (ovet kulkuaukon reunoilla)
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(6, 6, 34, 62);
    const dl = 22 * (1 - op);
    for (const xx of [-9, 33]) { g.fillStyle = '#2a1f14'; g.fillRect(xx, 10, 8, 44); sh(g, [xx, 10, xx + 8, 10, xx + 8, 10 + dl, xx, 10 + dl], lgrad(g, xx, 0, xx + 8, 0, '#b48a58', '#7a5530'), 1); sh(g, [xx, 54 - dl, xx + 8, 54 - dl, xx + 8, 54, xx, 54], lgrad(g, xx, 0, xx + 8, 0, '#b48a58', '#7a5530'), 1); }
  } else { // pystyportti: katto ja pylväät
    sh(g, [-4, 2, 16, -8, 16, 62, -4, 58], lgrad(g, -4, 0, 16, 0, '#a07c4e', '#7a5a34'));
    sh(g, [16, -8, 36, 2, 36, 58, 16, 62], lgrad(g, 16, 0, 36, 0, '#6e5030', '#4e3418'));
    g.strokeStyle = 'rgba(40,25,10,.45)'; g.lineWidth = 1; for (let k = 1; k < 7; k++) { g.beginPath(); g.moveTo(-3, 2 + k * 8); g.lineTo(16, -8 + k * 9.6); g.lineTo(35, 2 + k * 8); g.stroke(); }
    post(9, -14, 14, 14); post(9, 58, 14, 12);
    for (const [y, s2] of [[-8, -1], [62, 1]]) { g.strokeStyle = '#5b4020'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, y); g.quadraticCurveTo(23, y + s2 * 8, 19, y + s2 * 12); g.stroke(); }
    flag(16, -12);
  }
}

function drawGateRoof(g, b, t) {
  g.save(); g.translate(b.tx * TILE, b.ty * TILE); if (!b.done) g.globalAlpha = 0.6;
  drawGate(g, b, PCOL[b.o], PCOL_D[b.o], t, true);
  g.restore();
}

// ---- Tunnelma: pilvien varjot ja linnut piirretään ruudun päälle ----
const MOOD = { clouds: true, birds: true, smoke: true };
function drawMood(g, W, H, t, camx, camy, z) {
  if (MOOD.clouds) for (let i = 0; i < 4; i++) {
    // pilvet liikkuvat maailmassa, joten ne siirtyvät kartan mukana
    const wx = ((t * 10 + i * 700) % (MW * TILE + 600)) - 300, wy = (hash01(i) * MH * TILE);
    const sx = (wx - camx) * z, sy = (wy - camy) * z;
    if (sx < -300 || sx > W + 300 || sy < -200 || sy > H + 200) continue;
    g.fillStyle = 'rgba(10,20,30,.10)';
    g.beginPath(); g.ellipse(sx, sy, 150 * z, 60 * z, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(sx + 90 * z, sy + 20 * z, 100 * z, 42 * z, 0, 0, Math.PI * 2); g.fill();
  }
  if (MOOD.birds) {
    // parvi lentää kartalla (maailman koordinaateissa), joten se ei seuraa kameraa.
    // Uusi parvi syntyy noin puolen minuutin välein juuri näkymän vasemman reunan ulkopuolelle.
    const B = drawMood.flock;
    if (!B || t - B.t0 > 26) drawMood.flock = { t0: t, x: camx - 60, y: camy + (H / z) * (0.18 + Math.random() * 0.3), vx: 55 + Math.random() * 15, vy: -8 - Math.random() * 8 };
    const F = drawMood.flock, age = t - F.t0;
    if (age < 22) {
      g.strokeStyle = 'rgba(30,25,20,.7)'; g.lineWidth = 1.6 * Math.max(.7, z); g.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const wx = F.x + F.vx * age + i * 16 - (i % 2) * 6, wy = F.y + F.vy * age + i * 9 + Math.sin(t * .8 + i) * 6;
        const x = (wx - camx) * z, y = (wy - camy) * z, f = Math.sin(t * 9 + i * 2) * 3 * z, w = 6 * z;
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
        g.beginPath(); g.moveTo(x - w, y - f); g.quadraticCurveTo(x - w / 3, y - 2 * z, x, y); g.quadraticCurveTo(x + w / 3, y - 2 * z, x + w, y - f); g.stroke();
      }
    }
  }
}
function hash01(n) { n = Math.sin(n * 127.1 + 3.7) * 43758.5453; return n - Math.floor(n); }
function waterShimmer(g, V, x0, y0, x1, y1, t) {
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.2;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * MW + x; if (V.terr[i] !== 1 || V.rt[i] || !FOG.exp[i]) continue;
    const h = hash01(i); if (h > .35) continue;
    const o = Math.sin(t * .9 + h * 20) * 5, px = x * TILE + 8 + h * 14 + o, py = y * TILE + 10 + hash01(i + 1) * 12;
    g.beginPath(); g.moveTo(px - 6, py); g.quadraticCurveTo(px, py - 3, px + 6, py); g.stroke();
  }
}

// Kalapaikka: renkaita vedessä ja välillä hyppäävä kala (piirretään muodoilla, ei emojilla)
function drawFish(g, px, py, t, seed) {
  const cx = px + 16, cy = py + 18, ph = (t * 0.55 + (seed % 17) / 17) % 1;
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.3;
  for (let k = 0; k < 2; k++) { const r = ((t * 0.5 + k * 0.5 + seed * 0.13) % 1); g.globalAlpha = 1 - r; g.beginPath(); g.ellipse(cx, cy, 4 + r * 10, 2 + r * 4, 0, 0, Math.PI * 2); g.stroke(); }
  g.globalAlpha = 1;
  if (ph < 0.45) { // hyppy
    const k = ph / 0.45, x = cx - 8 + k * 16, y = cy - Math.sin(k * Math.PI) * 14, a = (k - 0.5) * 1.8;
    g.save(); g.translate(x, y); g.rotate(a);
    ell(g, 0, 0, 6, 2.6, '#f2a65a'); poly(g, [-5, 0, -9, -3, -9, 3], '#e07b39'); circ(g, 3.2, -0.6, 0.8, '#222');
    g.restore();
    if (k > 0.85) { circ(g, cx + 8, cy, 1.4, 'rgba(255,255,255,.8)'); circ(g, cx + 10, cy - 2, 1, 'rgba(255,255,255,.7)'); }
  } else { ell(g, cx, cy, 5, 1.6, 'rgba(30,60,100,.35)'); }
}
function hpBar(g, x, y, w, frac) {
  g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
  g.fillStyle = frac > 0.6 ? '#4cd964' : frac > 0.3 ? '#ffcc00' : '#ff3b30';
  g.fillRect(x - w / 2, y, w * Math.max(0, frac), 3);
}
