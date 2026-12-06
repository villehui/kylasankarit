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
function buildSprites(winter) {
  const tree = (pine, hue) => makeSprite(32, 42, g => {
    ell(g, 16, 38, 10, 3.5, 'rgba(0,0,0,.28)');
    g.fillStyle = '#6b4423'; g.fillRect(14, 26, 4, 12);
    if (pine) {
      poly(g, [16, 2, 5, 18, 27, 18], `hsl(${hue},45%,24%)`);
      poly(g, [16, 9, 3, 28, 29, 28], `hsl(${hue},45%,27%)`);
      poly(g, [16, 6, 10, 16, 18, 14], `hsl(${hue},45%,38%)`);
      if (winter) { poly(g, [16, 2, 10, 11, 22, 11], '#f4f8fb'); poly(g, [8, 22, 16, 13, 24, 22, 16, 19], '#e8f0f6'); }
    } else if (winter) { // paljas lumipuu
      g.strokeStyle = '#5b4030'; g.lineWidth = 2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(16, 30); g.lineTo(16, 8); g.moveTo(16, 20); g.lineTo(8, 12); g.moveTo(16, 16); g.lineTo(24, 9); g.moveTo(16, 25); g.lineTo(23, 19); g.stroke();
      circ(g, 9, 11, 2.5, '#f4f8fb'); circ(g, 24, 8.5, 2.5, '#f4f8fb'); circ(g, 16, 7, 2.6, '#f4f8fb');
    } else {
      circ(g, 10, 22, 8, `hsl(${hue},48%,26%)`); circ(g, 22, 22, 8, `hsl(${hue},48%,26%)`);
      circ(g, 16, 14, 11, `hsl(${hue},48%,30%)`);
      circ(g, 12, 11, 5, `hsl(${hue},50%,40%)`); circ(g, 20, 19, 3.5, `hsl(${hue},50%,36%)`);
    }
  });
  SPR.trees = winter ? [tree(1, 150), tree(1, 140), tree(0, 0), tree(1, 160)] : [tree(0, 110), tree(1, 130), tree(0, 95), tree(1, 115)];
  SPR.gold = makeSprite(32, 32, g => {
    ell(g, 16, 26, 13, 4, 'rgba(0,0,0,.3)');
    circ(g, 11, 19, 8, '#7d7f86'); circ(g, 21, 18, 9, '#8e9097'); circ(g, 16, 13, 8, '#a2a4ab');
    for (const [x, y, r] of [[10, 17, 2.6], [19, 13, 2.2], [22, 20, 2.8], [14, 22, 2], [17, 9, 1.8]]) circ(g, x, y, r, '#f2c94c');
    circ(g, 18.5, 12.5, 0.9, '#fff7cf'); circ(g, 21.5, 19.5, 1, '#fff7cf');
  });
  SPR.berry = makeSprite(32, 32, g => {
    ell(g, 16, 26, 12, 4, 'rgba(0,0,0,.28)');
    circ(g, 10, 18, 8, '#2f6e35'); circ(g, 22, 18, 8, '#2f6e35'); circ(g, 16, 13, 9, '#3a8a42');
    for (const [x, y] of [[9, 16], [13, 11], [19, 13], [22, 19], [15, 19], [11, 21], [20, 9]]) { circ(g, x, y, 2.2, '#7b3fa0'); circ(g, x - 0.7, y - 0.7, 0.7, '#c9a2e0'); }
  });
}

// Maasto piirretään pieniin paloihin (CH×CH ruutua), koska yksi iso kuva voi olla puhelimen näytönohjaimelle liikaa.
const CH = 12;
function buildTerrain(V) {
  const R = rng(V.seed ^ 0x5bd1e995), chunks = [];
  for (let cy = 0; cy < MH; cy += CH) for (let cx = 0; cx < MW; cx += CH) {
    const c = document.createElement('canvas'); c.width = CH * TILE; c.height = CH * TILE;
    const g = c.getContext('2d'); g.translate(-cx * TILE, -cy * TILE);
    drawTerrainPart(V, g, R, cx, cy, Math.min(MW, cx + CH), Math.min(MH, cy + CH));
    chunks.push({ x: cx * TILE, y: cy * TILE, c });
  }
  return chunks;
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
      if (nb(0, -1)) g.fillRect(px, py, TILE, 4);
      if (nb(0, 1)) g.fillRect(px, py + TILE - 4, TILE, 4);
      if (nb(-1, 0)) g.fillRect(px, py, 4, TILE);
      if (nb(1, 0)) g.fillRect(px + TILE - 4, py, 4, TILE);
    }
  }
}

function drawUnit(g, e, x, y, t, selected) {
  const d = UT[e.t], col = PCOL[e.o], dark = PCOL_D[e.o];
  const bandit = e.o === BAN;
  const mv = e.act === 1 || e.act === 5;
  const bob = mv ? Math.abs(Math.sin(t * 10 + e.id)) * -2 : 0;
  const sw = (e.act >= 2 && e.act !== 5) ? Math.sin(t * 9 + e.id) : 0;
  g.save(); g.translate(x, y);
  if (selected) { g.strokeStyle = '#ffe14d'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 9, d.horse ? 15 : 11, d.horse ? 6 : 5, 0, 0, Math.PI * 2); g.stroke(); }
  ell(g, 0, 9, d.horse ? 13 : 8, 3.5, 'rgba(0,0,0,.3)');
  if (e.dir < 0) g.scale(-1, 1);
  let oy = 0;
  if (d.horse) {
    const hc = bandit ? '#2b2522' : '#7a4a25';
    g.strokeStyle = hc; g.lineWidth = 2.2;
    const leg = mv ? Math.sin(t * 14 + e.id) * 2.5 : 0;
    g.beginPath(); g.moveTo(-7, 4); g.lineTo(-7 + leg, 10); g.moveTo(-3, 4); g.lineTo(-3 - leg, 10); g.moveTo(5, 4); g.lineTo(5 + leg, 10); g.moveTo(8, 4); g.lineTo(8 - leg, 10); g.stroke();
    ell(g, 0, 2 + bob * 0.5, 11, 5, hc);
    poly(g, [8, 0, 12, -7, 16, -6, 15, -3, 11, 3], hc);
    g.strokeStyle = bandit ? '#111' : '#3b220f'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 0); g.lineTo(-14, 5); g.stroke();
    oy = -9;
  }
  g.translate(0, oy + bob);
  // vartalo
  const body = bandit ? '#7d2a1e' : col;
  rr(g, -5, -4, 10, 11, 3, body);
  g.fillStyle = bandit ? '#3a1410' : dark; g.fillRect(-5, 3, 10, 2);
  if (!d.horse) { g.fillStyle = '#3b2a1a'; g.fillRect(-4, 7, 3, 3); g.fillRect(1, 7, 3, 3); }
  // pää
  circ(g, 0, -8, 4.6, '#f1c27d');
  if (bandit) { g.fillStyle = '#1a1a1a'; g.fillRect(-4.6, -9.5, 9.2, 2.4); circ(g, 0, -11.5, 4.2, '#3a2a20'); }
  else if (e.t === 'vil') { ell(g, 0, -11, 7, 2.2, '#d9b35c'); circ(g, 0, -12, 3.4, '#d9b35c'); }
  else if (e.t === 'sword' || e.t === 'knight') { g.fillStyle = '#9aa3ad'; g.beginPath(); g.arc(0, -9, 5, Math.PI, 0); g.fill(); g.fillRect(-0.8, -9, 1.6, 4); }
  else if (e.t === 'archer') { g.fillStyle = dark; g.beginPath(); g.arc(0, -9, 5.2, Math.PI * 0.9, Math.PI * 2.1); g.fill(); }
  // välineet
  g.lineCap = 'round';
  if (e.t === 'vil') {
    g.save(); g.translate(5, 0); g.rotate(-0.6 + sw * 0.7);
    g.strokeStyle = '#7a5230'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -10); g.stroke();
    g.fillStyle = '#9aa3ad'; g.fillRect(-1, -11, 5, 3);
    g.restore();
    if (e.ca > 0) { g.fillStyle = e.ct === 'w' ? '#8b5a2b' : e.ct === 'g' ? '#f2c94c' : '#c0392b'; rr(g, -10, -3, 5, 6, 1.5, g.fillStyle); }
  } else if (d.ranged) {
    g.strokeStyle = '#8b5a2b'; g.lineWidth = 1.6; g.beginPath(); g.arc(5, -1, 7, -1.2, 1.2); g.stroke();
    g.strokeStyle = '#ddd'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(5 + 7 * Math.cos(-1.2), -1 + 7 * Math.sin(-1.2)); g.lineTo(5 + 7 * Math.cos(1.2) , -1 + 7 * Math.sin(1.2)); g.stroke();
  } else if (e.t === 'bandit') {
    g.save(); g.translate(6, 0); g.rotate(-0.5 + sw * 0.9);
    g.strokeStyle = '#5a3a1e'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -10); g.stroke(); g.restore();
  } else {
    g.save(); g.translate(6, 1); g.rotate(-0.5 + sw * 0.9);
    g.strokeStyle = '#dfe6ee'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -13); g.stroke();
    g.strokeStyle = '#8b6b2b'; g.beginPath(); g.moveTo(-3, -1); g.lineTo(3, -1); g.stroke(); g.restore();
    if (e.t === 'sword') { rr(g, -9, -4, 5, 9, 2, '#c9cdd2'); g.fillStyle = col; g.fillRect(-8, -2, 3, 5); }
  }
  g.restore();
}

function drawBld(g, b, t, selected) {
  const d = BT[b.t], s = d.s * TILE, x = b.tx * TILE, y = b.ty * TILE;
  const col = PCOL[b.o], dark = PCOL_D[b.o];
  g.save(); g.translate(x, y);
  if (!b.done) g.globalAlpha = 0.6;
  ell(g, s / 2, s - 4, s / 2 - 2, 7, 'rgba(0,0,0,.25)');
  switch (b.t) {
    case 'tc':
      rr(g, 3, 20, 90, 72, 6, '#8f8f8f'); rr(g, 6, 24, 84, 64, 5, '#b1aca2');
      rr(g, 14, 40, 68, 46, 3, '#e3d3b0');
      poly(g, [8, 44, 48, 12, 88, 44], col, dark);
      poly(g, [30, 44, 48, 26, 66, 44], dark);
      rr(g, 41, 62, 14, 24, 6, '#5b3a1e');
      rr(g, 20, 52, 10, 10, 2, '#5b8fc7'); rr(g, 66, 52, 10, 10, 2, '#5b8fc7');
      g.strokeStyle = '#4a3a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(48, 12); g.lineTo(48, -6); g.stroke();
      poly(g, [48, -6, 64, -1 + Math.sin(t * 4) * 1.5, 48, 4], col);
      break;
    case 'house':
      rr(g, 10, 28, 44, 30, 3, '#c89b6d'); g.fillStyle = '#a77a4c'; for (let k = 0; k < 4; k++) g.fillRect(10, 32 + k * 7, 44, 1.2);
      poly(g, [4, 32, 32, 6, 60, 32], col, dark);
      rr(g, 28, 42, 9, 16, 3, '#5b3a1e'); rr(g, 15, 38, 8, 8, 1, '#f8e7a1');
      g.fillStyle = '#7a6a5a'; g.fillRect(44, 10, 6, 12);
      break;
    case 'farm': {
      rr(g, 2, 2, 60, 60, 4, '#7a5a34');
      const ripe = b.done;
      for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#8c6a3f' : '#6e5030'; g.fillRect(6, 6 + k * 9, 52, 7); if (ripe) { g.fillStyle = k % 2 ? '#d8c25a' : '#8db04a'; for (let j = 0; j < 9; j++) circ(g, 9 + j * 6, 9.5 + k * 9, 2, g.fillStyle); } }
      g.strokeStyle = '#5b3a1e'; g.lineWidth = 2; g.strokeRect(2, 2, 60, 60);
      g.fillStyle = col; g.fillRect(2, 2, 8, 4);
      break;
    }
    case 'store':
      rr(g, 8, 24, 48, 34, 3, '#a0703c'); g.fillStyle = '#86592b'; for (let k = 0; k < 5; k++) g.fillRect(8 + k * 10, 24, 1.5, 34);
      poly(g, [4, 28, 12, 12, 52, 12, 60, 28], dark, '#3b2a1a'); g.fillStyle = col; g.fillRect(12, 14, 40, 4);
      for (const [cx, cy] of [[20, 52], [28, 52], [24, 46]]) { circ(g, cx, cy, 4.2, '#8b5a2b'); circ(g, cx, cy, 2.2, '#d9a066'); }
      rr(g, 38, 42, 12, 10, 2, '#f2c94c');
      break;
    case 'barracks':
      rr(g, 6, 22, 84, 66, 4, '#7f7f7f'); rr(g, 10, 26, 76, 58, 3, '#9e9e9e');
      g.fillStyle = '#7f7f7f'; for (let k = 0; k < 7; k++) g.fillRect(8 + k * 12, 14, 8, 10);
      g.fillStyle = col; g.fillRect(10, 30, 76, 8);
      rr(g, 40, 58, 16, 26, 7, '#4a3020');
      g.lineCap = 'round'; g.strokeStyle = '#dfe6ee'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(38, 42); g.lineTo(58, 58); g.moveTo(58, 42); g.lineTo(38, 58); g.stroke();
      g.strokeStyle = '#8b6b2b'; g.beginPath(); g.moveTo(40, 52); g.lineTo(44, 48); g.moveTo(56, 52); g.lineTo(52, 48); g.stroke();
      break;
    case 'stable':
      rr(g, 6, 30, 84, 58, 4, '#9b6b43'); g.fillStyle = '#7d5232'; for (let k = 0; k < 8; k++) g.fillRect(6 + k * 11, 30, 1.5, 58);
      poly(g, [2, 34, 48, 8, 94, 34], col, dark);
      rr(g, 36, 56, 24, 32, 3, '#5b3a1e'); g.strokeStyle = '#c9a26b'; g.lineWidth = 2; g.beginPath(); g.moveTo(36, 56); g.lineTo(60, 88); g.moveTo(60, 56); g.lineTo(36, 88); g.stroke();
      rr(g, 70, 66, 14, 12, 3, '#e5c55a');
      g.strokeStyle = '#d9d9d9'; g.lineWidth = 3; g.beginPath(); g.arc(20, 56, 6, Math.PI * 0.15, Math.PI * 0.85, true); g.stroke();
      break;
    case 'tower':
      rr(g, 16, 18, 32, 42, 3, '#8a8a8a'); rr(g, 19, 21, 26, 39, 2, '#a5a5a5');
      g.fillStyle = '#8a8a8a'; for (let k = 0; k < 4; k++) g.fillRect(13 + k * 10, 10, 7, 9);
      poly(g, [12, 12, 32, -10, 52, 12], col, dark);
      g.fillStyle = '#2a2a2a'; g.fillRect(30, 28, 4, 10); rr(g, 27, 46, 10, 14, 5, '#4a3020');
      break;
    case 'camp':
      circ(g, 48, 52, 42, '#5e4e3a'); circ(g, 48, 52, 36, '#6d5b44');
      poly(g, [10, 70, 26, 38, 42, 70], '#7b2d26', '#3a120e'); poly(g, [52, 58, 70, 24, 88, 58], '#5a1f1a', '#2a0b08'); poly(g, [30, 46, 44, 18, 58, 46], '#8a3a2a', '#3a120e');
      circ(g, 50, 74, 6, '#3a2a1a'); circ(g, 50, 71, 4 + Math.sin(t * 12) * 1, '#f39c12'); circ(g, 50, 70, 2, '#ffe08a');
      g.strokeStyle = '#2a1a0a'; g.lineWidth = 2; g.beginPath(); g.moveTo(80, 70); g.lineTo(80, 40); g.stroke();
      poly(g, [80, 40, 94, 45, 80, 50], '#111');
      circ(g, 86, 45, 2.6, '#fff');
      break;
  }
  g.globalAlpha = 1;
  if (!b.done) {
    g.strokeStyle = '#6b4423'; g.lineWidth = 2;
    for (let k = 8; k < s; k += 14) { g.beginPath(); g.moveTo(k, 6); g.lineTo(k, s - 4); g.stroke(); }
    g.beginPath(); g.moveTo(4, s * 0.35); g.lineTo(s - 4, s * 0.35); g.moveTo(4, s * 0.7); g.lineTo(s - 4, s * 0.7); g.stroke();
    rr(g, 6, s / 2 - 6, s - 12, 12, 4, 'rgba(0,0,0,.6)'); rr(g, 8, s / 2 - 4, (s - 16) * b.prog, 8, 3, '#7bd389');
    g.font = 'bold 9px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(Math.floor(b.prog * 100) + ' %', s / 2, s / 2 - 9);
  }
  if (selected) { g.strokeStyle = '#ffe14d'; g.lineWidth = 2.5; g.setLineDash([6, 4]); g.strokeRect(1, 1, s - 2, s - 2); g.setLineDash([]); }
  g.restore();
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
