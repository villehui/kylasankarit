'use strict';
// ================= VAKIOT =================
const TILE = 32;
let MW = 72, MH = 72, N = MW * MH; // kartan koko asetetaan pelityypin mukaan (setupWorld)
const SNAP_MS = 130;
const BAN = 4; // rosvojen omistaja
const MAXP = 4;
const PCOL = ['#2f7df6', '#f39c12', '#9b4fd1', '#14b8a6', '#c0392b'];
const PCOL_D = ['#1b4ea8', '#a8650a', '#61268f', '#0b7568', '#6e1b12'];
const PDOT = ['🔵', '🟠', '🟣', '🟢'];
const TYPES = ['vil', 'sword', 'archer', 'knight', 'bandit', 'barcher', 'brider', 'tc', 'house', 'farm', 'store', 'barracks', 'stable', 'tower', 'camp', 'fence', 'gate'];
// HUOM: jokaisen hahmon ja rakennuksen pitää olla tässä listassa, muuten se ei siirry moninpelissä kavereille
const TIDX = Object.fromEntries(TYPES.map((t, i) => [t, i]));
const UT = {
  vil:    { n: 'Kyläläinen', e: '🧑‍🌾', hp: 30, atk: 3, rng: 0.7, cd: 1.5, sp: 1.7, sight: 5, cost: { f: 50 }, time: 10 },
  sword:  { n: 'Miekkamies', e: '🗡️', hp: 60, atk: 7, rng: 0.7, cd: 1.3, sp: 1.5, sight: 5, cost: { f: 60, g: 20 }, time: 14, mil: 1 },
  archer: { n: 'Jousimies', e: '🏹', hp: 35, atk: 5, rng: 5, cd: 1.8, sp: 1.5, sight: 7, cost: { w: 40, g: 40 }, time: 14, mil: 1, ranged: 1 },
  knight: { n: 'Ratsumies', e: '🐎', hp: 100, atk: 9, rng: 0.8, cd: 1.4, sp: 2.4, sight: 6, cost: { f: 80, g: 60 }, time: 18, mil: 1, horse: 1 },
  bandit: { n: 'Rosvo', e: '🦹', hp: 45, atk: 5, rng: 0.7, cd: 1.4, sp: 1.4, sight: 6, mil: 1 },
  barcher:{ n: 'Rosvojousimies', e: '🏹', hp: 30, atk: 4, rng: 4.5, cd: 2, sp: 1.4, sight: 6, mil: 1, ranged: 1 },
  brider: { n: 'Rosvoratsastaja', e: '🐴', hp: 80, atk: 8, rng: 0.8, cd: 1.5, sp: 2.2, sight: 6, mil: 1, horse: 1 },
};
const BT = {
  tc:       { n: 'Kylätalo', e: '🏰', s: 3, hp: 700, pop: 5, drop: 1, train: ['vil'], atk: 6, rng: 6, cd: 1.5, sight: 8, cost: { w: 250, g: 100 }, bt: 50, info: 'Kouluttaa kyläläisiä ja ottaa vastaan tavarat' },
  house:    { n: 'Talo', e: '🏠', s: 2, hp: 150, pop: 5, cost: { w: 30 }, bt: 10, sight: 3, info: 'Lisää 5 asukasta' },
  farm:     { n: 'Pelto', e: '🌾', s: 2, hp: 80, cost: { w: 60 }, bt: 8, walk: 1, sight: 2, info: 'Ruokaa loputtomasti' },
  store:    { n: 'Varasto', e: '📦', s: 2, hp: 200, cost: { w: 80 }, bt: 12, drop: 1, sight: 4, info: 'Kyläläiset tuovat tavarat tänne. Rakenna kaukana olevan metsän, kullan tai kalapaikan viereen, niin matkat lyhenevät' },
  barracks: { n: 'Kasarmi', e: '⚔️', s: 3, hp: 400, cost: { w: 150 }, bt: 22, train: ['sword', 'archer'], sight: 4, info: 'Kouluttaa sotilaita' },
  stable:   { n: 'Talli', e: '🐴', s: 3, hp: 400, cost: { w: 150, g: 50 }, bt: 22, train: ['knight'], sight: 4, info: 'Kouluttaa ratsumiehiä' },
  fence:    { n: 'Aita', e: '', s: 1, hp: 300, cost: { w: 5 }, bt: 4, sight: 1, wall: 1, info: 'Rosvojen pitää kiertää tai rikkoa aita' },
  gate:     { n: 'Portti', e: '', s: 1, hp: 450, cost: { w: 40 }, bt: 10, sight: 2, wall: 1, gate: 1, info: 'Omat pääsevät läpi, rosvot eivät' },
  tower:    { n: 'Torni', e: '🗼', s: 2, hp: 350, cost: { w: 100, g: 50 }, bt: 20, atk: 6, rng: 6.5, cd: 1.8, sight: 8, info: 'Ampuu rosvoja' },
  camp:     { n: 'Rosvoleiri', e: '🏴', s: 3, hp: 900, atk: 4, rng: 5, cd: 2.5, sight: 6 },
};
const BUILD_LIST = ['house', 'farm', 'store', 'barracks', 'stable', 'tower', 'tc', 'fence', 'gate'];
// Vaikeustasot: aloitustavarat, keräysnopeus, ensimmäinen hyökkäys ja väli (s), leirin vartijat, koulutusnopeus,
// aallon koko, aallon maksimikoko, mistä aallosta alkaen jousimiehiä / ratsastajia, leirin kestävyys
const DIFF = {
  easy:   { n: 'Helppo',   e: '😊', res: [250, 250, 100], gm: 1.25, first: 360, every: 180, guards: 3, train: 1.2, size: n => 1 + n, cap: 12, arch: 3, ride: 6, campHp: 1 },
  normal: { n: 'Normaali', e: '😎', res: [200, 200, 50],  gm: 1,    first: 240, every: 150, guards: 5, train: 1,   size: n => 2 + Math.floor(n * 1.5), cap: 20, arch: 2, ride: 4, campHp: 1 },
  hard:   { n: 'Vaikea',   e: '🔥', res: [150, 150, 0],   gm: 0.9,  first: 180, every: 120, guards: 7, train: 1,   size: n => 3 + n * 2, cap: 28, arch: 1, ride: 3, campHp: 1.4 },
};
const MAPS = {
  forest: { n: 'Metsämaa', e: '🌲' },
  lakes:  { n: 'Järvimaa', e: '🏞️' },
  meadow: { n: 'Niittymaa', e: '🌼' },
  winter: { n: 'Talvimaa', e: '❄️' },
};
const dget = S => DIFF[S.diff] || DIFF.normal;
// Rakennuksen koko ruutuina: portti on 2×1 (vaaka) tai 1×2 (pysty), muut neliöitä
function dims(t, rot) { const d = BT[t]; return d.gate ? (rot ? [1, 2] : [2, 1]) : [d.s, d.s]; }
const bdim = e => dims(e.t, e.rot);
const RES_NAME = { w: 'puuta', f: 'ruokaa', g: 'kultaa' };
const RES_E = { w: '🪵', f: '🍖', g: '🪙' };
const RT_KEY = [null, 'w', 'g', 'f', 'f']; // 1 puu, 2 kulta, 3 marjat, 4 kalapaikka
const QUICK_BASES = [{ tx: 14, ty: 45 }, { tx: 25, ty: 55 }, { tx: 4, ty: 35 }, { tx: 35, ty: 64 }];
const QUICK_CAMPS = [{ tx: 52, ty: 5 }, { tx: 66, ty: 19 }];
let BASES = QUICK_BASES, CAMPS = QUICK_CAMPS;
// Pelityypit: ⚡ pikapeli (pieni kartta, leirit tiedossa, aaltolaskuri) ja 🗺️ seikkailu (iso kartta,
// satunnaiset paikat, piilotetut leirit, hyökkäykset ilman ennakkovaroitusta)
const GMODES = { quick: { n: 'Pikapeli', e: '⚡' }, adv: { n: 'Seikkailu', e: '🗺️' } };
function setupWorld(seed, mode) {
  if (mode === 'adv') {
    MW = MH = 120;
    const R = rng((seed ^ 0x9e3779b9) >>> 0);
    const rot = Math.floor(R() * 4), rp = ([x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][rot];
    const pat = [[0, 0], [11, 10], [-10, -10], [21, 19]].map(([x, y]) => rp([x - 5.5, y - 4.75]));
    const cx = 26 + R() * (MW - 52), cy = 26 + R() * (MH - 52);
    BASES = pat.map(([dx, dy]) => ({ tx: Math.max(6, Math.min(MW - 9, Math.round(cx + dx - 1.5))), ty: Math.max(6, Math.min(MH - 9, Math.round(cy + dy - 1.5))) }));
    CAMPS = [];
    for (let tries = 0, minD = 42; CAMPS.length < 4 && tries < 3000; tries++) {
      if (tries % 600 === 599) minD -= 6;
      const x = 6 + Math.floor(R() * (MW - 15)), y = 6 + Math.floor(R() * (MH - 15));
      if (Math.hypot(x - cx, y - cy) < minD) continue;
      if (CAMPS.some(c => Math.hypot(c.tx - x, c.ty - y) < 28)) continue;
      CAMPS.push({ tx: x, ty: y });
    }
  } else { MW = MH = 72; BASES = QUICK_BASES; CAMPS = QUICK_CAMPS; }
  N = MW * MH;
  if (PF.g.length !== N) { PF.g = new Float32Array(N); PF.f = new Float32Array(N); PF.came = new Int32Array(N); PF.st = new Uint32Array(N); PF.cl = new Uint32Array(N); PF.gen = 0; }
}
const SPIRAL = [[0,0],[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],[2,0],[0,2],[-2,0],[0,-2],[2,1],[1,2],[-2,1],[-1,2],[2,-1],[1,-2],[-2,-1],[-1,-2],[2,2],[-2,2],[2,-2],[-2,-2]];

const team = o => (o === BAN ? 1 : 0);
const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
const costTxt = c => Object.entries(c || {}).map(([k, v]) => v + RES_E[k]).join(' ');
const canAfford = (res, c) => Object.entries(c || {}).every(([k, v]) => res[k] >= v);

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ================= KARTTA =================
function genMap(seed, type) {
  const R = rng(seed), af = N / 5184; // määrät skaalautuvat kartan pinta-alan mukaan
  type = MAPS[type] ? type : 'forest';
  const terr = new Uint8Array(N), rt = new Uint8Array(N), ra = new Uint16Array(N);
  const I = (x, y) => y * MW + x;
  function blob(cx, cy, r, fn, dens) {
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        if (!inb(x, y)) continue;
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) + (R() - 0.5) * 1.4;
        if (d <= r && (dens === undefined || R() < dens)) fn(x, y);
      }
  }
  const setTree = (x, y) => { const i = I(x, y); if (terr[i] === 0) { rt[i] = 1; ra[i] = 100; } };
  const keeps = [...BASES.map(b => [b.tx + 1.5, b.ty + 1.5, 6.5]), ...CAMPS.map(c => [c.tx + 1.5, c.ty + 1.5, 4.5])];
  const near = (x, y, m) => keeps.some(k => Math.hypot(x - k[0], y - k[1]) < k[2] + m);
  const pick = m => { for (let t = 0; t < 120; t++) { const x = 3 + R() * (MW - 6), y = 3 + R() * (MH - 6); if (!near(x, y, m)) return [x, y]; } return [32, 32]; };
  const lakes = type === 'lakes' ? [9, 3, 3.5] : type === 'meadow' ? [3, 1.5, 1.5] : [5, 1.8, 2.2];
  for (let i = 0; i < Math.round(lakes[0] * af); i++) { const [x, y] = pick(4); blob(x, y, lakes[1] + R() * lakes[2], (x, y) => terr[I(x, y)] = 1); }
  const forests = type === 'meadow' ? 14 : type === 'lakes' ? 22 : type === 'winter' ? 38 : 32;
  for (let i = 0; i < Math.round(forests * af); i++) { const [x, y] = pick(2); blob(x, y, 1.5 + R() * 3.5, setTree, 0.85); }
  if (type === 'meadow') for (let i = 0; i < Math.round(40 * af); i++) { const [x, y] = pick(1); setTree(Math.floor(x), Math.floor(y)); }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const e = Math.min(x, y, MW - 1 - x, MH - 1 - y);
    if (e < 2 && R() < (e === 0 ? 0.9 : 0.5)) setTree(x, y);
  }
  for (const k of keeps) for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++)
    if (Math.hypot(x + 0.5 - k[0], y + 0.5 - k[1]) < k[2]) { const i = I(x, y); terr[i] = 0; rt[i] = 0; ra[i] = 0; }
  const road = (x0, y0, x1, y1) => {
    let x = x0, y = y0, steps = 0;
    while (Math.hypot(x1 - x, y1 - y) > 1 && steps++ < 500) {
      const a = Math.atan2(y1 - y, x1 - x) + (R() - 0.5) * 0.9;
      x += Math.cos(a) * 0.6; y += Math.sin(a) * 0.6;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const tx = Math.floor(x) + dx, ty = Math.floor(y) + dy;
        if (!inb(tx, ty)) continue;
        const i = I(tx, ty); rt[i] = 0; ra[i] = 0;
        if (terr[i] === 1 || terr[i] === 3) { if (type === 'lakes') { if (Math.abs(dx) + Math.abs(dy) <= 1) terr[i] = 3; } else terr[i] = dx === 0 && dy === 0 ? 2 : 0; }
      }
    }
  };
  const bc = BASES.map(b => [b.tx + 1.5, b.ty + 1.5]);
  road(bc[2][0], bc[2][1], bc[0][0], bc[0][1]); road(bc[0][0], bc[0][1], bc[1][0], bc[1][1]); road(bc[1][0], bc[1][1], bc[3][0], bc[3][1]);
  CAMPS.forEach((c, k) => road(bc[k % 2][0], bc[k % 2][1], c.tx + 1, c.ty + 3));
  const cluster = (cx, cy, type, n, amt) => {
    const pts = [[0,0],[1,0],[0,1],[1,1],[-1,0],[0,-1],[2,0],[2,1],[-1,1]];
    for (let k = 0; k < n; k++) {
      const x = cx + pts[k][0], y = cy + pts[k][1];
      if (!inb(x, y)) continue;
      const i = I(x, y); terr[i] = 0; rt[i] = type; ra[i] = amt;
    }
  };
  // jokaisen tukikohdan lähelle marjat, kulta ja metsä
  for (const [cx, cy] of bc) {
    cluster(Math.floor(cx + 3), Math.floor(cy - 6), 3, 6, 120);
    cluster(Math.max(1, Math.floor(cx - 6)), Math.floor(cy + 1), 2, 4, 400);
    blob(cx + 1, cy + 6, 2.2, setTree, 0.95);
  }
  const extra = type === 'meadow' ? [12, 9] : [8, 5];
  for (let i = 0; i < Math.round(extra[0] * af * 1.15); i++) { const [x, y] = pick(3); cluster(Math.floor(x), Math.floor(y), 2, 4 + (i % 3), 400); }
  for (let i = 0; i < Math.round(extra[1] * af * 1.15); i++) { const [x, y] = pick(3); cluster(Math.floor(x), Math.floor(y), 3, 5, 120); }
  // kalapaikat: rantavettä, jonka vieressä on maata, josta voi kalastaa
  const land = i => terr[i] !== 1 && terr[i] !== 3 && rt[i] === 0;
  const fish = [];
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    const i = I(x, y);
    if (terr[i] !== 1 || rt[i]) continue;
    if (![I(x + 1, y), I(x - 1, y), I(x, y + 1), I(x, y - 1)].some(land)) continue;
    if (fish.some(([fx, fy]) => Math.abs(fx - x) <= 2 && Math.abs(fy - y) <= 2)) continue;
    if (R() < (type === 'lakes' ? 0.35 : 0.5)) {
      fish.push([x, y]); rt[i] = 4; ra[i] = 150;
      // pieni aukio rannalle, jotta kalastajat pääsevät paikalle metsän läpi
      for (const [lx, ly] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (!land(I(lx, ly))) continue;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = lx + dx, ny = ly + dy; if (inb(nx, ny) && rt[I(nx, ny)] === 1) { rt[I(nx, ny)] = 0; ra[I(nx, ny)] = 0; } }
      }
    }
  }
  return { terr, rt, ra };
}

// ================= PELIN TILA =================
function newGame(seed, nP, diff, names, map, mode) {
  if (!DIFF[diff]) diff = 'normal';
  if (!MAPS[map]) map = 'forest';
  mode = mode === 'adv' ? 'adv' : 'quick';
  setupWorld(seed, mode);
  const m = genMap(seed, map);
  const D = DIFF[diff];
  const S = {
    seed, nP, diff, map, mode, time: 0, ents: new Map(), nextId: 1,
    terr: m.terr, rt: m.rt, ra: m.ra, occ: new Int32Array(N), blk: new Uint8Array(N), gate: new Uint8Array(N), wall: new Uint8Array(N),
    pl: [], wave: { n: 0, next: mode === 'adv' ? Math.max(600, D.first * 2.5) : D.first }, status: 'play', paused: false,
    rdirty: new Set(), fxOut: [], msgOut: [], camps: [], gm: D.gm, campT: 0, chkT: 0,
  };
  for (let i = 0; i < nP; i++) S.pl.push({ res: { w: D.res[0], f: D.res[1], g: D.res[2] }, pop: 0, cap: 5, name: names[i] || 'Pelaaja ' + (i + 1), alertT: -99, popT: -99 });
  for (let i = 0; i < nP; i++) {
    const b = addBld(S, 'tc', i, BASES[i].tx, BASES[i].ty, true);
    for (let k = 0; k < 3; k++) spawnUnit(S, 'vil', i, b);
  }
  for (const c of CAMPS) {
    const b = addBld(S, 'camp', BAN, c.tx, c.ty, true);
    b.hp = maxHp(S, b);
    S.camps.push(b.id);
    for (let k = 0; k < guardMax(S); k++) { const u = spawnUnit(S, k % 3 === 2 ? 'barcher' : 'bandit', BAN, b); u.home = [u.x, u.y]; u.camp = b.id; }
  }
  recount(S);
  return S;
}

function maxHp(V, e) { return e.kind === 'u' ? UT[e.t].hp : e.t === 'camp' ? Math.round(BT.camp.hp * (DIFF[V.diff] || DIFF.normal).campHp * (1 + 0.3 * ((V.nP || 1) - 1))) : BT[e.t].hp; }
function guardMax(S) { return dget(S).guards + (S.nP - 1); }
function addBld(S, t, o, tx, ty, done, rot) {
  const d = BT[t];
  const e = { id: S.nextId++, kind: 'b', t, o, tx, ty, rot: rot ? 1 : 0, hp: done ? d.hp : Math.max(1, d.hp * 0.1), done: !!done, prog: done ? 1 : 0, q: [], qp: 0, cd: 0, blocked: false };
  markBld(S, e, true);
  S.ents.set(e.id, e);
  return e;
}
// Merkitsee rakennuksen ruudut: occ = kuka on ruudussa, blk = estää kaikkia, gate = estää vain rosvoja,
// wall = aita tai portti, jonka rosvot voivat murtaa
function markBld(S, e, on) {
  const d = BT[e.t], [bw, bh] = bdim(e);
  for (let y = e.ty; y < e.ty + bh; y++) for (let x = e.tx; x < e.tx + bw; x++) {
    const i = y * MW + x;
    if (on) { S.occ[i] = e.id; if (d.gate) S.gate[i] = 1; else if (!d.walk) S.blk[i] = 1; if (d.wall && S.wall) S.wall[i] = 1; }
    else if (S.occ[i] === e.id) { S.occ[i] = 0; S.blk[i] = 0; if (S.gate) S.gate[i] = 0; if (S.wall) S.wall[i] = 0; }
  }
}

function newUnit(S, t, o, x, y) {
  const u = { id: S.nextId++, kind: 'u', t, o, x, y, hp: UT[t].hp, ord: { k: 'idle' }, path: null, pi: 0, cd: 0, rp: 0, scan: Math.random() * 0.5, act: 0, ct: null, ca: 0, dir: 1, acc: 0 };
  S.ents.set(u.id, u);
  return u;
}

function walkable(S, i) { return S.terr[i] !== 1 && S.rt[i] === 0 && S.blk[i] === 0; }
function walkableFor(S, i, o) { return walkable(S, i) && !(o === BAN && S.gate[i]); }
function walkableAt(S, x, y, o) { const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); return inb(tx, ty) && walkableFor(S, ty * MW + tx, o); }

function freeTileNear(S, tx0, ty0, tx1, ty1) {
  for (let r = 1; r < 12; r++) {
    const cands = [];
    for (let y = ty0 - r; y <= ty1 + r; y++) for (let x = tx0 - r; x <= tx1 + r; x++) {
      if (x > tx0 - r && x < tx1 + r && y > ty0 - r && y < ty1 + r) continue;
      if (inb(x, y) && walkable(S, y * MW + x)) cands.push([x, y]);
    }
    if (cands.length) return cands[Math.floor(Math.random() * cands.length)];
  }
  return [tx0, ty0];
}

function spawnUnit(S, t, o, b) {
  const [bw, bh] = bdim(b);
  const [x, y] = freeTileNear(S, b.tx, b.ty, b.tx + bw - 1, b.ty + bh - 1);
  return newUnit(S, t, o, (x + 0.5) * TILE + (Math.random() - 0.5) * 10, (y + 0.5) * TILE + (Math.random() - 0.5) * 10);
}

function msg(S, txt, to = -1, extra = {}) { S.msgOut.push(Object.assign({ txt, to }, extra)); }
function fx(S, a, b) { S.fxOut.push([Math.round(a[0]), Math.round(a[1]), Math.round(b[0]), Math.round(b[1])]); }

function center(e) {
  if (e.kind === 'u') return [e.x, e.y];
  const [w, h] = bdim(e); return [(e.tx + w / 2) * TILE, (e.ty + h / 2) * TILE];
}
function distRect(x, y, b) { // pikseleinä
  const [w, h] = bdim(b), x0 = b.tx * TILE, y0 = b.ty * TILE, x1 = x0 + w * TILE, y1 = y0 + h * TILE;
  const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1);
  return Math.hypot(dx, dy);
}
function distTo(a, b) { // ruutuina, reunasta
  const [ax, ay] = center(a);
  if (b.kind === 'b') {
    const d = distRect(ax, ay, b) / TILE;
    return a.kind === 'b' ? Math.max(0, d - Math.min(...bdim(a)) / 2) : d;
  }
  const d = Math.hypot(b.x - ax, b.y - ay) / TILE - 0.35;
  return a.kind === 'b' ? Math.max(0, d - Math.min(...bdim(a)) / 2) : d;
}

function recount(S) {
  for (const p of S.pl) { p.pop = 0; p.cap = 0; }
  for (const e of S.ents.values()) {
    if (e.o === BAN || !S.pl[e.o]) continue;
    if (e.kind === 'u') S.pl[e.o].pop++;
    else if (e.done && BT[e.t].pop) S.pl[e.o].cap += BT[e.t].pop;
  }
  for (const p of S.pl) p.cap = Math.min(50, p.cap);
}

// ================= REITINHAKU (A*) =================
var PF = { g: new Float32Array(N), f: new Float32Array(N), came: new Int32Array(N), st: new Uint32Array(N), cl: new Uint32Array(N), gen: 0 };
function findPath(S, start, goal, hx, hy, maxN, o) {
  const breach = o === BAN; // rosvot voivat kulkea aidan läpi rikkomalla sen (kallis)
  const gen = ++PF.gen, H = [];
  const less = (a, b) => PF.f[a] < PF.f[b];
  const push = i => { H.push(i); let k = H.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (less(H[k], H[p])) { [H[k], H[p]] = [H[p], H[k]]; k = p; } else break; } };
  const pop = () => { const top = H[0], last = H.pop(); if (H.length) { H[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < H.length && less(H[l], H[m])) m = l; if (r < H.length && less(H[r], H[m])) m = r; if (m === k) break; [H[k], H[m]] = [H[m], H[k]]; k = m; } } return top; };
  const h = i => { const dx = Math.abs(i % MW - hx), dy = Math.abs(((i / MW) | 0) - hy); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  PF.g[start] = 0; PF.st[start] = gen; PF.came[start] = -1; PF.f[start] = h(start); push(start);
  let best = start, bestH = h(start), n = 0, found = -1;
  while (H.length) {
    const cur = pop();
    if (PF.cl[cur] === gen) continue;
    PF.cl[cur] = gen;
    if (goal(cur)) { found = cur; break; }
    const hc = h(cur); if (hc < bestH) { bestH = hc; best = cur; }
    if (++n > maxN) break;
    const cx = cur % MW, cy = (cur / MW) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (!inb(nx, ny)) continue;
      const ni = ny * MW + nx;
      if (PF.cl[ni] === gen) continue;
      let extra = 0;
      if (!walkableFor(S, ni, o)) {
        if (!(breach && S.wall[ni] && !(dx && dy))) continue;
        extra = 9; // aidan murtaminen vie aikaa
      }
      if (dx && dy && (!walkableFor(S, cy * MW + nx, o) || !walkableFor(S, ny * MW + cx, o))) continue;
      const g = PF.g[cur] + (dx && dy ? 1.414 : 1) + extra;
      if (PF.st[ni] !== gen || g < PF.g[ni]) { PF.st[ni] = gen; PF.g[ni] = g; PF.came[ni] = cur; PF.f[ni] = g + h(ni); push(ni); }
    }
  }
  const end = found >= 0 ? found : best;
  const path = [];
  for (let c = end; c !== start && c >= 0; c = PF.came[c]) path.push(c);
  path.reverse();
  return { path, ok: found >= 0 };
}

function pathTo(S, u, x0, y0, x1, y1, reach, final) {
  const sx = Math.floor(u.x / TILE), sy = Math.floor(u.y / TILE), st = sy * MW + sx;
  const goal = i => { const x = i % MW, y = (i / MW) | 0; return x >= x0 - reach && x <= x1 + reach && y >= y0 - reach && y <= y1 + reach; };
  u.pi = 0;
  if (goal(st)) { u.path = final ? [final] : []; return true; }
  const r = findPath(S, st, goal, (x0 + x1) / 2, (y0 + y1) / 2, Math.round(3500 * Math.max(1, N / 5184)), u.o);
  u.path = r.path.map(i => [(i % MW + 0.5) * TILE, (((i / MW) | 0) + 0.5) * TILE]);
  if (r.ok && final) u.path.push(final);
  return r.ok;
}

function stepMove(S, u, dt) {
  if (!u.path || u.pi >= u.path.length) return true;
  if (u.o === BAN) { // seuraava ruutu on aita tai portti: rikotaan se
    const p = u.path[u.pi], i = Math.floor(p[1] / TILE) * MW + Math.floor(p[0] / TILE);
    if (S.wall[i] && S.occ[i] && S.ents.has(S.occ[i])) { u.ord = { k: 'atk', id: S.occ[i], raid: true, breach: true }; reset(u); return false; }
  }
  let rem = UT[u.t].sp * TILE * dt;
  while (rem > 0 && u.pi < u.path.length) {
    const p = u.path[u.pi], dx = p[0] - u.x, dy = p[1] - u.y, d = Math.hypot(dx, dy);
    if (Math.abs(dx) > 0.5) u.dir = dx < 0 ? -1 : 1;
    if (d <= rem) { u.x = p[0]; u.y = p[1]; rem -= d; u.pi++; }
    else { u.x += dx / d * rem; u.y += dy / d * rem; rem = 0; }
  }
  return u.pi >= u.path.length;
}
function stepToward(S, u, tx, ty, dt) {
  const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
  if (d < 1) return;
  const s = Math.min(d, UT[u.t].sp * TILE * dt);
  const nx = u.x + dx / d * s, ny = u.y + dy / d * s;
  if (walkableAt(S, nx, ny, u.o)) { u.x = nx; u.y = ny; }
  u.dir = dx < 0 ? -1 : 1;
}

// ================= KÄSKYT =================
function orderMove(S, u, x, y) {
  u.ord = { k: 'move' }; u.act = 1;
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  if (inb(tx, ty) && walkable(S, ty * MW + tx)) pathTo(S, u, tx, ty, tx, ty, 0, [x, y]);
  else pathTo(S, u, tx, ty, tx, ty, 1, null);
}
function own(S, o, ids) { return (ids || []).map(id => S.ents.get(id)).filter(e => e && e.kind === 'u' && e.o === o); }
// o annettuna: portin saa rakentaa oman aidan päälle (aita korvataan portilla)
function canPlace(S, t, tx, ty, rot, o) {
  const [w, h] = dims(t, rot);
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) {
    if (!inb(x, y)) return false;
    const i = y * MW + x;
    if (S.terr[i] === 1 || S.terr[i] === 3 || S.rt[i] !== 0) return false;
    if (S.occ[i] !== 0) { const f = S.ents.get(S.occ[i]); if (!(BT[t].gate && o !== undefined && f && f.t === 'fence' && team(f.o) === team(o))) return false; }
  }
  return true;
}
function reset(u) { u.path = null; u.rp = 0; u.pi = 0; }

function applyCmd(S, o, c) {
  if (!c || S.status !== 'play' || !S.pl[o]) return;
  const P = S.pl[o];
  switch (c.c) {
    case 'move': {
      own(S, o, c.ids).forEach((u, k) => {
        const off = SPIRAL[k % SPIRAL.length];
        let x = c.x + off[0] * TILE * 0.7, y = c.y + off[1] * TILE * 0.7;
        if (!walkableAt(S, x, y)) { x = c.x; y = c.y; }
        orderMove(S, u, x, y);
      });
      break;
    }
    case 'gather': {
      const i = c.i | 0; if (i < 0 || i >= N || !S.rt[i]) return;
      // jaetaan kerääjät saman tyypin lähimpiin ruutuihin, etteivät kaikki tungeksi samaan kohtaan
      const type = S.rt[i], ix = i % MW, iy = (i / MW) | 0, near = [];
      for (let y = Math.max(0, iy - 3); y <= Math.min(MH - 1, iy + 3); y++) for (let x = Math.max(0, ix - 3); x <= Math.min(MW - 1, ix + 3); x++)
        if (S.rt[y * MW + x] === type) near.push([Math.hypot(x - ix, y - iy), y * MW + x]);
      near.sort((a, b) => a[0] - b[0]);
      let k = 0;
      own(S, o, c.ids).forEach(u => {
        if (u.t === 'vil') { const t = near.length ? near[k++ % Math.min(near.length, 6)][1] : i; u.ord = { k: 'gather', tile: t, rt: type, fails: 0 }; reset(u); }
        else orderMove(S, u, (i % MW + 0.5) * TILE, (((i / MW) | 0) + 0.5) * TILE);
      });
      break;
    }
    case 'atk': {
      const t = S.ents.get(c.id); if (!t || team(t.o) === team(o)) return;
      own(S, o, c.ids).forEach(u => { u.ord = { k: 'atk', id: t.id }; reset(u); });
      break;
    }
    case 'help': {
      const b = S.ents.get(c.id); if (!b || b.kind !== 'b' || team(b.o) !== team(o)) return;
      const [bx, by] = center(b);
      own(S, o, c.ids).forEach(u => {
        if (u.t === 'vil' && !b.done) { u.ord = { k: 'build', id: b.id }; reset(u); }
        else if (u.t === 'vil' && b.t !== 'camp' && b.hp < maxHp(S, b)) { u.ord = { k: 'repair', id: b.id }; reset(u); }
        else if (u.t === 'vil' && b.t === 'farm') { u.ord = { k: 'farm', id: b.id }; reset(u); }
        else if (u.t === 'vil' && BT[b.t].drop && u.ca > 0) { u.ord = { k: 'drop', ret: null }; reset(u); }
        else orderMove(S, u, bx + (Math.random() - 0.5) * 20, by + bdim(b)[1] * TILE / 2 + 16);
      });
      break;
    }
    case 'build': {
      const d = BT[c.t]; if (!d || !d.bt) return;
      const vils = own(S, o, c.ids).filter(u => u.t === 'vil');
      if (!vils.length) return;
      const rot = d.gate && c.rot ? 1 : 0;
      if (!canPlace(S, c.t, c.tx | 0, c.ty | 0, rot, o)) { msg(S, '🚫 Siihen ei voi rakentaa', o); return; }
      if (!canAfford(P.res, d.cost)) { msg(S, '😕 Ei tarpeeksi tavaraa: ' + d.n + ' maksaa ' + costTxt(d.cost), o); return; }
      for (const k in d.cost) P.res[k] -= d.cost[k];
      if (d.gate) { // portti korvaa alla olevat aidan osat
        const [gw, gh] = dims(c.t, rot);
        for (let y = c.ty | 0; y < (c.ty | 0) + gh; y++) for (let x = c.tx | 0; x < (c.tx | 0) + gw; x++) { const f = S.ents.get(S.occ[y * MW + x]); if (f && f.t === 'fence') { S.ents.delete(f.id); markBld(S, f, false); } }
      }
      const b = addBld(S, c.t, o, c.tx | 0, c.ty | 0, false, rot);
      for (const e of S.ents.values()) {
        if (e.kind !== 'u') continue;
        const tx = Math.floor(e.x / TILE), ty = Math.floor(e.y / TILE);
        if (S.blk[ty * MW + tx] || (S.gate[ty * MW + tx] && e.o === BAN)) { const [bw2, bh2] = bdim(b); const [fx_, fy] = freeTileNear(S, b.tx, b.ty, b.tx + bw2 - 1, b.ty + bh2 - 1); e.x = (fx_ + 0.5) * TILE; e.y = (fy + 0.5) * TILE; reset(e); }
      }
      vils.forEach(u => { u.ord = { k: 'build', id: b.id }; reset(u); });
      break;
    }
    case 'fence': { // aitarivi: lista ruutuja; rakennetaan niin monta kuin on varaa
      const vils = own(S, o, c.ids).filter(u => u.t === 'vil');
      if (!vils.length || !Array.isArray(c.tiles)) return;
      let made = null, n = 0;
      for (const tt of c.tiles.slice(0, 20)) {
        const tx = tt[0] | 0, ty = tt[1] | 0;
        if (!canPlace(S, 'fence', tx, ty)) continue;
        if (P.res.w < BT.fence.cost.w) { msg(S, '🪵 Puu loppui: aitaa tehtiin ' + n + ' osaa', o); break; }
        P.res.w -= BT.fence.cost.w;
        const b = addBld(S, 'fence', o, tx, ty, false); n++; if (!made) made = b;
        for (const e of S.ents.values()) if (e.kind === 'u' && Math.floor(e.x / TILE) === tx && Math.floor(e.y / TILE) === ty) { const [fx_, fy] = freeTileNear(S, tx, ty, tx, ty); e.x = (fx_ + .5) * TILE; e.y = (fy + .5) * TILE; reset(e); }
      }
      if (made) vils.forEach(u => { u.ord = { k: 'build', id: made.id }; reset(u); });
      break;
    }
    case 'train': {
      const b = S.ents.get(c.id); if (!b || b.o !== o || !b.done) return;
      const d = BT[b.t]; if (!d.train || !d.train.includes(c.u)) return;
      const cost = UT[c.u].cost, want = Math.max(1, Math.min(5, c.n | 0 || 1));
      let added = 0;
      for (let k = 0; k < want; k++) {
        if (b.q.length >= 5) { if (!added) msg(S, 'Jono on täynnä (5)', o); break; }
        if (!canAfford(P.res, cost)) { if (!added) msg(S, '😕 Ei tarpeeksi tavaraa: ' + UT[c.u].n + ' maksaa ' + costTxt(cost), o); break; }
        for (const r in cost) P.res[r] -= cost[r];
        b.q.push(c.u); added++;
      }
      break;
    }
    case 'demolish': { // purku: valmiista puolet takaisin, keskeneräisestä koko hinta
      const b = S.ents.get(c.id); if (!b || b.kind !== 'b' || b.o !== o || b.t === 'camp') return;
      let list = [b];
      if (c.row && b.t === 'fence') { // koko yhtenäinen aitarivi
        const seen = new Set([b.id]); list = [];
        const stack = [b];
        while (stack.length && list.length < 80) {
          const f = stack.pop(); list.push(f);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
            const x = f.tx + dx, y = f.ty + dy; if (!inb(x, y)) continue;
            const n = S.ents.get(S.occ[y * MW + x]); if (n && n.t === 'fence' && n.o === o && !seen.has(n.id)) { seen.add(n.id); stack.push(n); }
          }
        }
      }
      const back = { w: 0, f: 0, g: 0 };
      for (const e of list) {
        const cost = BT[e.t].cost || {}, k = e.done ? 0.5 : 1;
        for (const r in cost) back[r] += Math.floor(cost[r] * k);
        for (const q of e.q || []) for (const r in UT[q].cost) back[r] += UT[q].cost[r];
        S.ents.delete(e.id); markBld(S, e, false);
      }
      for (const r in back) P.res[r] += back[r];
      recount(S);
      const txt = Object.entries(back).filter(([, v]) => v > 0).map(([r, v]) => v + RES_E[r]).join(' ');
      msg(S, '🪓 Purettu' + (list.length > 1 ? ' ' + list.length + ' osaa' : ': ' + BT[b.t].n) + (txt ? ', takaisin ' + txt : ''), o);
      break;
    }
    case 'cancel': {
      const b = S.ents.get(c.id); if (!b || b.o !== o || !b.q.length) return;
      const ut = b.q.pop(); for (const k in UT[ut].cost) P.res[k] += UT[ut].cost[k];
      if (!b.q.length) b.qp = 0;
      break;
    }
    case 'stop': own(S, o, c.ids).forEach(u => { u.ord = { k: 'idle' }; reset(u); }); break;
    case 'gift': {
      const to = c.to | 0;
      if (S.nP < 2 || to === o || !S.pl[to] || !['w', 'f', 'g'].includes(c.r)) return;
      const amt = Math.min(50, Math.floor(P.res[c.r])); if (amt <= 0) return;
      P.res[c.r] -= amt; S.pl[to].res[c.r] += amt;
      msg(S, '🎁 ' + P.name + ' → ' + S.pl[to].name + ': ' + amt + ' ' + RES_NAME[c.r], -1, { snd: 'gift' });
      break;
    }
    case 'pause':
      S.paused = !S.paused;
      msg(S, S.paused ? '⏸ ' + P.name + ' laittoi tauon' : '▶️ Peli jatkuu!', -1);
      break;
  }
}

// ================= SIMULAATIO =================
function nearestEnemy(S, src, range, onlyUnits) {
  let bu = null, bud = 1e9, bb = null, bbd = 1e9;
  const tm = team(src.o);
  for (const e of S.ents.values()) {
    if (team(e.o) === tm || e.hp <= 0) continue;
    if (e.kind === 'b' && (onlyUnits || BT[e.t].wall)) continue;
    const d = distTo(src, e);
    if (d > range) continue;
    if (e.kind === 'u') { if (d < bud) { bud = d; bu = e; } }
    else if (d < bbd) { bbd = d; bb = e; }
  }
  return bu || bb;
}

function hit(S, a, t) {
  const d = a.kind === 'u' ? UT[a.t] : BT[a.t];
  let dmg = d.atk;
  if (a.t === 'archer' && (t.t === 'bandit' || t.t === 'sword')) dmg += 2;
  if ((a.t === 'knight' || a.t === 'brider') && (t.t === 'archer' || t.t === 'barcher')) dmg += 4;
  if (a.kind === 'u' && t.kind === 'b' && !d.ranged && !BT[t.t].wall) dmg *= 1.5;
  if (d.ranged || a.kind === 'b') fx(S, center(a), center(t));
  t.hp -= dmg;
  if (t.hp <= 0) { kill(S, t); return; }
  if (t.o !== BAN && S.pl[t.o] && S.time - S.pl[t.o].alertT > 25 && a.o === BAN) {
    S.pl[t.o].alertT = S.time;
    const [x, y] = center(t);
    msg(S, '⚠️ Rosvot hyökkäävät! (napauta)', t.o, { snd: 'alert', x: Math.round(x), y: Math.round(y) });
  }
  if (t.kind === 'u' && a.kind === 'u' && t.t === 'vil' && t.ord.k !== 'atk' && t.ord.k !== 'move') {
    t.ord = { k: 'atk', id: a.id, auto: true, hx: t.x, hy: t.y, resume: t.ord.k === 'idle' ? null : t.ord }; reset(t);
  }
  if (t.kind === 'u' && a.kind === 'u') {
    // puolustautuminen: lähellä olevat joutilaat sotilaat auttavat
    for (const e of S.ents.values()) {
      if (e.kind !== 'u' || team(e.o) !== team(t.o) || !UT[e.t].mil || e.ord.k !== 'idle') continue;
      if (Math.hypot(e.x - t.x, e.y - t.y) < TILE * 4) { e.ord = { k: 'atk', id: a.id, auto: true, hx: e.x, hy: e.y }; reset(e); }
    }
  }
}

function kill(S, e) {
  S.ents.delete(e.id);
  if (e.kind === 'b') {
    markBld(S, e, false);
    if (e.t === 'fence') { if (S.time - (S.fenceMsgT || -99) > 15) { S.fenceMsgT = S.time; msg(S, '⚠️ Rosvot rikkovat aitaa!', e.o, { snd: 'alert', x: (e.tx + .5) * TILE, y: (e.ty + .5) * TILE }); } }
    else if (e.t === 'camp') msg(S, '🏴 Rosvoleiri tuhottu! Hienoa!', -1, { snd: 'done' });
    else if (e.o !== BAN) msg(S, '💥 ' + (S.pl[e.o] ? S.pl[e.o].name + ': ' : '') + BT[e.t].n + ' tuhoutui', -1, { snd: 'alert' });
  }
}

function nearestDrop(S, u) {
  let best = null, bd = 1e9;
  for (const b of S.ents.values()) {
    if (b.kind !== 'b' || !b.done || !BT[b.t].drop || team(b.o) !== team(u.o)) continue;
    const d = distRect(u.x, u.y, b);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}
function findNearestRes(S, from, type, maxR) {
  const fx_ = from % MW, fy = (from / MW) | 0;
  let best = -1, bd = 1e9;
  for (let y = Math.max(0, fy - maxR); y <= Math.min(MH - 1, fy + maxR); y++)
    for (let x = Math.max(0, fx_ - maxR); x <= Math.min(MW - 1, fx_ + maxR); x++) {
      const i = y * MW + x; if (S.rt[i] !== type) continue;
      const d = Math.hypot(x - fx_, y - fy); if (d < bd) { bd = d; best = i; }
    }
  return best;
}

function goDrop(S, u) { u.ord = { k: 'drop', ret: u.ord.k === 'drop' ? u.ord.ret : u.ord }; reset(u); }

function retarget(S, u) {
  // rosvo: etsi uusi kohde
  let t = nearestEnemy(S, u, 6);
  if (!t) {
    let bd = 1e9;
    for (const e of S.ents.values()) { if (e.o === BAN || (e.kind === 'b' && BT[e.t].wall)) continue; const d = Math.hypot(...center(e).map((v, k) => v - (k ? u.y : u.x))) + (e.kind === 'u' ? 200 : 0); if (d < bd) { bd = d; t = e; } }
  }
  if (t) { u.ord = { k: 'atk', id: t.id, raid: true }; reset(u); } else u.ord = { k: 'idle' };
}

function updUnit(S, u, dt) {
  const d = UT[u.t];
  u.cd = Math.max(0, u.cd - dt); u.rp -= dt;
  const o = u.ord;
  switch (o.k) {
    case 'idle': {
      u.act = 0;
      if (d.mil && (u.scan -= dt) <= 0) {
        u.scan = 0.5;
        const e = nearestEnemy(S, u, d.sight);
        if (e && (!u.home || Math.hypot(...center(e).map((v, k) => v - u.home[k])) < TILE * 8)) { u.ord = { k: 'atk', id: e.id, auto: true, hx: u.home ? u.home[0] : u.x, hy: u.home ? u.home[1] : u.y }; reset(u); }
        else if (u.home && Math.hypot(u.x - u.home[0], u.y - u.home[1]) > TILE * 1.5) orderMove(S, u, u.home[0], u.home[1]);
      }
      break;
    }
    case 'move': u.act = 1; if (stepMove(S, u, dt)) { u.ord = { k: 'idle' }; u.act = 0; } break;
    case 'atk': {
      const t = S.ents.get(o.id);
      if (!t) { if (o.raid) retarget(S, u); else { u.ord = o.resume || { k: 'idle' }; u.scan = 0; reset(u); } break; }
      if (o.auto && Math.hypot(u.x - o.hx, u.y - o.hy) > TILE * 10) { orderMove(S, u, o.hx, o.hy); break; }
      if (o.raid && (u.scan -= dt) <= 0) {
        u.scan = 1;
        if (t.kind === 'b') { const e = nearestEnemy(S, u, 3.5, true); if (e) { o.id = e.id; reset(u); break; } }
        else if (distTo(u, t) > 8) { retarget(S, u); break; }
      }
      const dist = distTo(u, t), rng_ = d.rng + (t.kind === 'b' ? 0.3 : 0);
      if (dist <= rng_) {
        u.path = null; u.act = 4; const [tx] = center(t); u.dir = tx < u.x ? -1 : 1;
        if (u.cd <= 0) { u.cd = d.cd; hit(S, u, t); }
        break;
      }
      u.act = 1;
      if (u.rp <= 0) {
        u.rp = 0.8 + Math.random() * 0.4;
        if (t.kind === 'b') { const [w, h] = bdim(t); pathTo(S, u, t.tx, t.ty, t.tx + w - 1, t.ty + h - 1, d.ranged ? Math.max(1, Math.floor(d.rng - 0.5)) : 1, null); }
        else { const tx = Math.floor(t.x / TILE), ty = Math.floor(t.y / TILE); pathTo(S, u, tx, ty, tx, ty, d.ranged ? Math.max(0, Math.floor(d.rng - 1)) : 0, null); }
      }
      if (u.path && u.pi < u.path.length) stepMove(S, u, dt);
      else { const [tx, ty] = center(t); if (t.kind === 'u') stepToward(S, u, tx, ty, dt); }
      break;
    }
    case 'gather': {
      if (u.ca >= 10) { goDrop(S, u); break; }
      let g = o.tile;
      if (S.rt[g] === 0) {
        const n = findNearestRes(S, g, o.rt, 10);
        if (n < 0) { if (u.ca > 0) { u.ord = { k: 'drop', ret: null }; reset(u); } else u.ord = { k: 'idle' }; break; }
        o.tile = g = n; reset(u);
      }
      const key = RT_KEY[S.rt[g]];
      if (u.ca > 0 && u.ct !== key) { goDrop(S, u); break; }
      const cx = (g % MW + 0.5) * TILE, cy = (((g / MW) | 0) + 0.5) * TILE;
      if (Math.max(Math.abs(u.x - cx), Math.abs(u.y - cy)) <= TILE * 1.1) {
        u.path = null; u.act = S.rt[g] === 3 ? 7 : S.rt[g] === 4 ? 8 : 2; u.ct = key; u.dir = cx < u.x ? -1 : 1;
        const rate = (key === 'w' ? 0.9 : key === 'g' ? 0.8 : S.rt[g] === 4 ? 0.85 : 1.0) * S.gm;
        u.acc += rate * dt;
        while (u.acc >= 1 && S.ra[g] > 0 && u.ca < 10) { u.acc -= 1; u.ca++; S.ra[g]--; }
        if (S.ra[g] <= 0) { S.rt[g] = 0; S.rdirty.add(g); }
        break;
      }
      u.act = 1;
      if ((!u.path || u.pi >= u.path.length) && u.rp <= 0) {
        u.rp = 1;
        const ok = pathTo(S, u, g % MW, (g / MW) | 0, g % MW, (g / MW) | 0, 1, null);
        if (!ok && ++o.fails > 3) { // ei pääse: kokeile toista
          S.rt[g] === o.rt && (o.tile = findNearestRes(S, g, o.rt, 6));
          if (o.tile < 0 || o.tile === g) { u.ord = { k: 'idle' }; break; }
          o.fails = 0;
        }
      }
      stepMove(S, u, dt);
      break;
    }
    case 'farm': {
      const f = S.ents.get(o.id);
      if (!f || !f.done) { u.ord = { k: 'idle' }; break; }
      if (u.ca >= 10 || (u.ca > 0 && u.ct !== 'f')) { goDrop(S, u); break; }
      if (distRect(u.x, u.y, f) <= 2) {
        u.path = null; u.act = 9; u.ct = 'f';
        u.acc += 0.7 * S.gm * dt;
        while (u.acc >= 1 && u.ca < 10) { u.acc -= 1; u.ca++; }
        break;
      }
      u.act = 1;
      if ((!u.path || u.pi >= u.path.length) && u.rp <= 0) { u.rp = 1; const [x, y] = center(f); pathTo(S, u, f.tx, f.ty, f.tx + 1, f.ty + 1, 0, [x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 30]); }
      stepMove(S, u, dt);
      break;
    }
    case 'drop': {
      const b = nearestDrop(S, u);
      if (!b || u.ca <= 0) { u.ord = o.ret || { k: 'idle' }; reset(u); break; }
      if (distRect(u.x, u.y, b) <= TILE * 0.85) {
        S.pl[u.o].res[u.ct] += u.ca; u.ca = 0;
        u.ord = o.ret || { k: 'idle' }; reset(u); break;
      }
      u.act = 5;
      if ((!u.path || u.pi >= u.path.length || o.bid !== b.id) && u.rp <= 0) { u.rp = 1; o.bid = b.id; const [w, h] = bdim(b); pathTo(S, u, b.tx, b.ty, b.tx + w - 1, b.ty + h - 1, 1, null); }
      stepMove(S, u, dt);
      break;
    }
    case 'repair': {
      const b = S.ents.get(o.id);
      if (!b || !b.done) { u.ord = { k: 'idle' }; break; }
      const mx = maxHp(S, b);
      if (b.hp >= mx) { b.hp = mx; u.ord = b.t === 'farm' && b.o === u.o && !farmTaken(S, b, u) ? { k: 'farm', id: b.id } : { k: 'idle' }; reset(u); break; }
      if (distRect(u.x, u.y, b) <= TILE * 0.85) {
        u.path = null; u.act = 6; const [bx] = center(b); u.dir = bx < u.x ? -1 : 1;
        const P = S.pl[u.o];
        const hp = Math.min(mx - b.hp, mx / ((BT[b.t].bt || 40) * 1.2) * dt);
        const wood = hp / 10; // 1 puu korjaa 10 kestopistettä
        if (P.res.w < wood) {
          if (S.time - (P.woodT || -99) > 15) { P.woodT = S.time; msg(S, '🪵 Korjaamiseen tarvitaan puuta', u.o); }
          u.ord = { k: 'idle' }; break;
        }
        P.res.w -= wood; b.hp += hp;
        break;
      }
      u.act = 1;
      if ((!u.path || u.pi >= u.path.length) && u.rp <= 0) { u.rp = 1; const [w, h] = bdim(b); pathTo(S, u, b.tx, b.ty, b.tx + w - 1, b.ty + h - 1, 1, null); }
      stepMove(S, u, dt);
      break;
    }
    case 'build': {
      const b = S.ents.get(o.id);
      if (!b) { u.ord = { k: 'idle' }; break; }
      if (b.done) {
        if (b.t === 'farm' && !farmTaken(S, b, u)) { u.ord = { k: 'farm', id: b.id }; reset(u); break; }
        // seuraava keskeneräinen lähellä
        let nb = null, nd = TILE * 8;
        for (const e of S.ents.values()) if (e.kind === 'b' && !e.done && team(e.o) === team(u.o)) { const dd = distRect(u.x, u.y, e); if (dd < nd) { nd = dd; nb = e; } }
        if (nb) { o.id = nb.id; reset(u); } else u.ord = { k: 'idle' };
        break;
      }
      if (distRect(u.x, u.y, b) <= TILE * 0.85) {
        u.path = null; u.act = 3; const [bx] = center(b); u.dir = bx < u.x ? -1 : 1;
        const d2 = BT[b.t];
        b.prog += dt / d2.bt; b.hp = Math.min(d2.hp, b.hp + d2.hp * 0.9 * dt / d2.bt);
        if (b.prog >= 1) {
          b.prog = 1; b.done = true;
          if (b.t !== 'fence' || ![...S.ents.values()].some(e => e.t === 'fence' && !e.done && e.o === b.o)) msg(S, '✅ ' + d2.n + ' valmis!', b.o, { snd: 'done' });
          recount(S);
        }
        break;
      }
      u.act = 1;
      if ((!u.path || u.pi >= u.path.length) && u.rp <= 0) { u.rp = 1; const [w, h] = bdim(b); pathTo(S, u, b.tx, b.ty, b.tx + w - 1, b.ty + h - 1, 1, null); }
      stepMove(S, u, dt);
      break;
    }
  }
}
function farmTaken(S, f, me) {
  for (const e of S.ents.values()) if (e !== me && e.kind === 'u' && e.ord.k === 'farm' && e.ord.id === f.id) return true;
  return false;
}

function updBld(S, b, dt) {
  const d = BT[b.t];
  if (!b.done) return;
  if (d.atk) {
    b.cd = Math.max(0, b.cd - dt);
    if (b.cd <= 0) { const e = nearestEnemy(S, b, d.rng, true); if (e) { b.cd = d.cd; hit(S, b, e); } }
  }
  if (b.q.length) {
    const P = S.pl[b.o];
    if (P.pop >= P.cap) {
      if (!b.blocked && S.time - P.popT > 20) { P.popT = S.time; msg(S, P.cap >= 50 ? '👥 Väkeä on jo maksimimäärä (50)' : '🏠 Väki on täynnä! Rakenna talo.', b.o, { snd: 'alert' }); }
      b.blocked = true;
    } else {
      b.blocked = false;
      b.qp += dt / UT[b.q[0]].time * dget(S).train;
      if (b.qp >= 1) { b.qp = 0; const ut = b.q.shift(); spawnUnit(S, ut, b.o, b); P.pop++; }
    }
  }
}

function spawnWave(S) {
  const camps = S.camps.map(id => S.ents.get(id)).filter(Boolean);
  if (!camps.length) return;
  const n = ++S.wave.n, D = dget(S);
  const size = Math.min(D.cap + 6 * (S.nP - 1), Math.round(D.size(n) * (1 + 0.15 * (S.nP - 1)) * (S.mode === 'adv' ? 1.3 : 1)));
  // vuorotellen jokaisen pelaajan kylään (ohitetaan ne, joilla ei ole rakennuksia)
  let tp = (n - 1) % S.nP;
  for (let k = 0; k < S.nP; k++) { const c = (n - 1 + k) % S.nP; if ([...S.ents.values()].some(e => e.kind === 'b' && e.o === c)) { tp = c; break; } }
  const camp = camps[(n - 1) % camps.length];
  let target = null, bd = 1e9; const [cx, cy] = center(camp);
  for (const e of S.ents.values()) if (e.kind === 'b' && e.o === tp && !BT[e.t].wall) { const [x, y] = center(e); const d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; target = e; } }
  if (!target) for (const e of S.ents.values()) if (e.o !== BAN) { target = e; break; }
  if (!target) return;
  for (let k = 0; k < size; k++) {
    let t = 'bandit';
    if (n >= D.arch && k % 3 === 1) t = 'barcher';
    if (n >= D.ride && k % 4 === 3) t = 'brider';
    const u = spawnUnit(S, t, BAN, camp);
    u.ord = { k: 'atk', id: target.id, raid: true };
  }
  if (S.mode !== 'adv') msg(S, '⚠️ Rosvoaalto ' + n + ' (' + size + ' rosvoa) lähti kohti: ' + S.pl[tp].name + '!', -1, { snd: 'alert', x: Math.round(center(target)[0]), y: Math.round(center(target)[1]) });
}

// Jumivahti: jos hahmo yrittää liikkua mutta ei etene sekunnissa, se hakee uuden reitin;
// kolmannen yrityksen jälkeen se hypähtää lähimpään vapaaseen ruutuun
function watchStuck(S, u, dt) {
  const moving = u.act === 1 || u.act === 5;
  if (!moving) { u.wt = 0; u.wn = 0; return; }
  if (u.wt === undefined || !u.wt) { u.wt = 1; u.wx = u.x; u.wy = u.y; return; }
  u.wt += dt;
  if (u.wt < 2) return;
  const moved = Math.hypot(u.x - u.wx, u.y - u.wy);
  u.wt = 1; u.wx = u.x; u.wy = u.y;
  if (moved > 8) { u.wn = 0; return; }
  u.wn = (u.wn || 0) + 1;
  if (u.wn >= 3) {
    const tx = Math.floor(u.x / TILE), ty = Math.floor(u.y / TILE);
    const [fx_, fy] = freeTileNear(S, tx, ty, tx, ty);
    u.x = (fx_ + 0.5) * TILE; u.y = (fy + 0.5) * TILE; u.wn = 0;
    if (u.ord.k === 'move' && u.path && u.path.length) { const f = u.path[u.path.length - 1]; orderMove(S, u, f[0], f[1]); return; }
  }
  if (u.ord.k === 'move' && u.path && u.path.length) { const f = u.path[u.path.length - 1]; orderMove(S, u, f[0], f[1]); }
  else { u.path = null; u.rp = 0; }
}

function separate(S) {
  // ruudukko: verrataan vain saman ja viereisten ruutujen hahmoja (nopea myös isolla joukolla)
  const R = 13, cell = new Map();
  for (const e of S.ents.values()) if (e.kind === 'u') { const k = (Math.floor(e.x / TILE) << 12) | Math.floor(e.y / TILE); let a = cell.get(k); if (!a) cell.set(k, a = []); a.push(e); }
  for (const [k, list] of cell) {
    const cx = k >> 12, cy = k & 4095;
    for (let dy = 0; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (dy === 0 && dx < 0) continue;
      const other = dx === 0 && dy === 0 ? list : cell.get(((cx + dx) << 12) | (cy + dy));
      if (!other) continue;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        for (let j = other === list ? i + 1 : 0; j < other.length; j++) {
          const b = other[j];
          const ddx = b.x - a.x, ddy = b.y - a.y;
          if (Math.abs(ddx) > R || Math.abs(ddy) > R) continue;
          const d = Math.hypot(ddx, ddy) || 0.01;
          if (d >= R) continue;
          // liikkuvat hahmot saavat kulkea toistensa läpi; vain paikallaan olevia tönäistään
          const am = a.path && a.pi < a.path.length, bm = b.path && b.pi < b.path.length;
          if (am || bm) continue;
          const p = (R - d) * 0.25, nx = ddx / d * p, ny = ddy / d * p;
          const aw = a.act >= 2 && a.act !== 5, bw = b.act >= 2 && b.act !== 5;
          if (!aw && walkableAt(S, a.x - nx, a.y - ny, a.o)) { a.x -= nx; a.y -= ny; }
          if (!bw && walkableAt(S, b.x + nx, b.y + ny, b.o)) { b.x += nx; b.y += ny; }
        }
      }
    }
  }
}

function step(S, dt) {
  if (S.status !== 'play' || S.paused) return;
  S.time += dt;
  recount(S);
  for (const e of [...S.ents.values()]) {
    if (!S.ents.has(e.id)) continue;
    if (e.kind === 'u') { updUnit(S, e, dt); watchStuck(S, e, dt); } else updBld(S, e, dt);
  }
  separate(S);
  // leirit: vartijat palautuvat
  S.campT += dt;
  if (S.campT > 45) {
    S.campT = 0;
    for (const id of S.camps) {
      const c = S.ents.get(id); if (!c) continue;
      let g = 0; for (const e of S.ents.values()) if (e.camp === id) g++;
      if (g < guardMax(S)) { const u = spawnUnit(S, 'bandit', BAN, c); u.home = [u.x, u.y]; u.camp = id; }
    }
  }
  if (S.time >= S.wave.next) {
    spawnWave(S);
    S.wave.next = S.time + dget(S).every * (S.mode === 'adv' ? 1.6 : 1);
  }
  S.chkT += dt;
  if (S.chkT > 1) {
    S.chkT = 0;
    if (!S.camps.some(id => S.ents.has(id))) { S.status = 'won'; msg(S, '🎉 VOITTO! Kaikki rosvoleirit on tuhottu!', -1, { snd: 'win' }); }
    else {
      let tcs = 0; for (const e of S.ents.values()) if (e.t === 'tc') tcs++;
      if (!tcs) { S.status = 'lost'; msg(S, 'Rosvot valtasivat kylät...', -1, { snd: 'alert' }); }
    }
  }
}

// ================= VERKKO: TILAKUVA =================
function makeSnap(S, fxs, ms) {
  const e = [];
  for (const x of S.ents.values()) {
    if (x.kind === 'u') e.push([x.id, TIDX[x.t], x.o, Math.round(x.x), Math.round(x.y), Math.ceil(x.hp), x.act | 0, x.ct ? 'wfg'.indexOf(x.ct) + 1 : 0, x.ca | 0, x.dir]);
    else e.push([x.id, TIDX[x.t], x.o, x.tx, x.ty, Math.ceil(x.hp), x.done ? 1 : 0, Math.round(x.prog * 100), x.q.map(t => TIDX[t]), Math.round(x.qp * 100), x.blocked ? 1 : 0, x.rot | 0]);
  }
  const s = { t: 's', tm: Math.round(S.time * 10) / 10, pl: S.pl.map(p => [Math.floor(p.res.w), Math.floor(p.res.f), Math.floor(p.res.g), p.pop, p.cap, p.name]),
    e, r: [...S.rdirty].map(i => [i, S.rt[i]]), fx: fxs, m: ms, w: [S.wave.n, Math.round(S.wave.next)], st: S.status, pz: S.paused ? 1 : 0 };
  return s;
}

if (typeof module !== 'undefined') module.exports = { setupWorld, GMODES, get MW() { return MW; }, get N() { return N; }, get BASES() { return BASES; }, get CAMPS() { return CAMPS; }, dims, bdim, markBld, addBld, newUnit, newGame, step, applyCmd, makeSnap, genMap, TYPES, UT, BT, TILE, MH, canPlace, maxHp, DIFF, MAPS };
