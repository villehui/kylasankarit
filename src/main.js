'use strict';
// ================= GLOBAALIT =================
const $ = s => document.querySelector(s);
const cv = $('#cv'), ctx = cv.getContext('2d'), mini = $('#mini'), mctx = mini.getContext('2d');
let dpr = 1, W = 0, H = 0;
const cam = { x: 0, y: 0, z: 1 };
let V = null, S = null, me = 0, mode = 'none';
let sel = [], placing = null, panelSig = '';
const FOG = { exp: new Uint8Array(N), vis: new Uint8Array(N) };
let FX = [], MARK = [], terrainCv = null;
const LOCAL = new URLSearchParams(location.search).has('local');
const PREFIX = 'kylasankarit-v1-';
let myName = '', diff = 'easy', mapSel = 'forest', gmSel = 'quick';
try { myName = localStorage.getItem('ks_name') || ''; diff = localStorage.getItem('ks_diff') || 'easy'; mapSel = localStorage.getItem('ks_map') || 'forest'; gmSel = localStorage.getItem('ks_gm') === 'adv' ? 'adv' : 'quick'; } catch (e) {}

// ================= ÄÄNET =================
function beep(kind) {
  try {
    if (!sndInit()) return;
    const AC = Snd.ac;
    const seq = { alert: [[440, .12], [330, .18]], done: [[660, .08], [880, .14]], win: [[523, .12], [659, .12], [784, .12], [1046, .3]], gift: [[784, .08], [988, .12]], click: [[600, .03]] }[kind] || [];
    let t = AC.currentTime;
    for (const [f, d] of seq) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = kind === 'alert' ? 'square' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kind === 'click' ? 0.05 : 0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(Snd.sfx); o.start(t); o.stop(t + d + 0.02); t += d;
    }
  } catch (e) {}
}

// ================= VERKKO =================
// Isäntä pyörittää peliä. Muut (enintään 3) liittyvät koodilla. Jokaisella liittyjällä on oma tunniste (cid),
// jolla hän pääsee takaisin samaan paikkaan, jos yhteys katkeaa.
const Net = { peer: null, bc: null, host: null, clients: [] }; // clients: {cid, name, conn, slot}
let lastSnapRecv = 0, joinCode = '', lobbyNames = [];
let myCid = '';
try { const st = LOCAL ? sessionStorage : localStorage; myCid = st.getItem('ks_cid') || ''; if (!myCid) { myCid = Math.random().toString(36).slice(2, 10); st.setItem('ks_cid', myCid); } } catch (e) { myCid = Math.random().toString(36).slice(2, 10); }
// Isot viestit (esim. Seikkailun aloitusviesti ~30 kt) pilkotaan osiin: osa puhelimista ei välitä
// WebRTC-datakanavassa yli 16 kt:n viestejä, jolloin liittyjä jäi odottamaan pelin alkua.
const CHUNK = 8000;
let chunkId = 0;
function sendTo(c, o, str) {
  if (!c || !c.open) return;
  try {
    if (LOCAL) { c.send(o); return; }
    const s = str || JSON.stringify(o);
    if (s.length <= CHUNK) { c.send(o); return; }
    const id = ++chunkId, n = Math.ceil(s.length / CHUNK);
    for (let i = 0; i < n; i++) c.send({ t: 'ck', id, i, n, p: s.slice(i * CHUNK, (i + 1) * CHUNK) });
  } catch (e) { console.warn('send failed', e); }
}
const chunkBufs = new WeakMap();
function unchunk(c, d) { // palauttaa koko viestin, kun kaikki osat ovat tulleet, muuten null
  if (!d || d.t !== 'ck') return d;
  let m = chunkBufs.get(c); if (!m) chunkBufs.set(c, m = {});
  const b = m[d.id] || (m[d.id] = { n: d.n, got: 0, parts: [] });
  if (b.parts[d.i] === undefined) { b.parts[d.i] = d.p; b.got++; }
  if (b.got < b.n) return null;
  delete m[d.id];
  try { return JSON.parse(b.parts.join('')); } catch (e) { return null; }
}
function netSend(o) { sendTo(Net.host, o); } // liittyjä -> isäntä
function broadcast(o) { if (!Net.clients.length) return; const str = LOCAL ? '' : JSON.stringify(o); for (const cl of Net.clients) sendTo(cl.conn, o, str); }
function randCode() { return String(1000 + Math.floor(Math.random() * 9000)); }

function hostListen(code, cb, keep) {
  if (LOCAL) {
    const bc = new BroadcastChannel('ks-' + code); Net.bc = bc;
    const conns = {};
    bc.onmessage = ev => {
      const m = ev.data; if (m.from === 'h') return;
      if (!conns[m.from]) conns[m.from] = { open: true, send(o) { bc.postMessage({ from: 'h', to: m.from, d: o }); }, close() {} };
      hostData(conns[m.from], m.d);
    };
    setTimeout(() => cb.ready(code), 10);
    return;
  }
  if (typeof Peer === 'undefined') { cb.err('nolib'); return; }
  const peer = new Peer(PREFIX + code, { debug: 1 }); Net.peer = peer;
  peer.on('open', () => cb.ready(code));
  peer.on('error', err => {
    console.warn('peer error', err.type);
    if (err.type === 'unavailable-id') {
      peer.destroy();
      // palautetussa pelissä yritetään saada sama koodi takaisin (palvelin vapauttaa sen hetken päästä)
      if (keep && ++keep.tries < 10) setTimeout(() => hostListen(code, cb, keep), 4000);
      else hostListen(randCode(), cb);
    }
    else if (['network', 'server-error', 'socket-error', 'browser-incompatible', 'ssl-unavailable'].includes(err.type)) cb.err(err.type);
  });
  peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed) try { peer.reconnect(); } catch (e) {} }, 1500));
  peer.on('connection', c => {
    c.on('data', d => { d = unchunk(c, d); if (d) hostData(c, d); });
    c.on('close', () => clientClosed(c));
  });
}

function joinGame(code, cb) {
  joinCode = code;
  if (LOCAL) {
    const bc = new BroadcastChannel('ks-' + code); Net.bc = bc;
    Net.host = { open: true, send(o) { bc.postMessage({ from: myCid, d: o }); }, close() {} };
    bc.onmessage = ev => { const m = ev.data; if (m.from === 'h' && m.to === myCid) clientData(m.d); };
    setTimeout(() => { netSend({ t: 'hello', name: myName, cid: myCid, v: MY_VER }); cb.open(); }, 50);
    return;
  }
  if (typeof Peer === 'undefined') { cb.err('nolib'); return; }
  if (Net.peer) try { Net.peer.destroy(); } catch (e) {}
  const peer = new Peer({ debug: 1 }); Net.peer = peer;
  let opened = false;
  peer.on('open', () => {
    const c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
    Net.host = c;
    c.on('open', () => { opened = true; lastSnapRecv = performance.now(); c.send({ t: 'hello', name: myName, cid: myCid, v: MY_VER }); cb.open(); });
    c.on('data', d => { d = unchunk(c, d); if (d) clientData(d); });
    c.on('close', () => { if (Net.host === c) cb.closed(); });
    setTimeout(() => { if (!opened) cb.err('timeout'); }, 15000);
  });
  peer.on('error', err => { console.warn('peer error', err.type); if (!opened) cb.err(err.type === 'peer-unavailable' ? 'notfound' : err.type); });
}

const MY_VER = typeof GAME_VER !== 'undefined' ? GAME_VER : 'dev';
const OLD_VER_TXT = 'Sinulla ja isännällä on eri versio pelistä. Lataa sivu uudelleen. Jos peli on asennettu sovellukseksi, sulje se kokonaan ja avaa uudestaan.';
function verWarn(d) { // liittyjä: isännän versio eri kuin oma
  if (!d.v || d.v === MY_VER) return false;
  const el = $('#jstat');
  if (el) el.innerHTML = '⚠️ ' + OLD_VER_TXT + '<br><button class="big2" onclick="location.reload()" style="margin-top:8px">🔄 Lataa uudelleen</button>';
  else toast('⚠️ ' + OLD_VER_TXT);
  return true;
}
function lobbyList() { return [myName || 'Pelaaja 1', ...Net.clients.map(c => c.name)]; }
function hostData(conn, d) {
  if (d.t === 'hello') {
    const name = String(d.name || 'Kaveri').slice(0, 12), cid = String(d.cid || '');
    if (d.v !== MY_VER) toast('⚠️ ' + name + ' käyttää eri versiota pelistä. Hänen pitää ladata sivu uudelleen (asennettu sovellus suljetaan kokonaan ja avataan uudestaan).');
    let cl = Net.clients.find(c => c.cid === cid);
    if (!S) { // aula
      if (!cl) {
        if (Net.clients.length >= MAXP - 1) { sendTo(conn, { t: 'full' }); return; }
        cl = { cid, name, conn, slot: 0 }; Net.clients.push(cl); beep('done');
      } else { cl.conn = conn; cl.name = name; }
      broadcast({ t: 'lobby', players: lobbyList(), v: MY_VER }); updateLobby();
      return;
    }
    // peli käynnissä: palaava pelaaja tai vapaa paikka
    if (!cl) cl = Net.clients.find(c => c.slot && !(c.conn && c.conn.open));
    if (!cl) { sendTo(conn, { t: 'full' }); return; }
    if (cl.conn && cl.conn !== conn) try { cl.conn.close(); } catch (e) {}
    cl.conn = conn; cl.cid = cid;
    sendStart(cl);
    toast('🔌 ' + S.pl[cl.slot].name + ' liittyi peliin!');
    return;
  }
  const cl = Net.clients.find(c => c.conn === conn);
  if (!cl) return;
  if (d.t === 'cmd' && S && cl.slot) applyCmd(S, cl.slot, d.c);
}
function clientClosed(conn) {
  const cl = Net.clients.find(c => c.conn === conn); if (!cl) return;
  cl.conn = null;
  if (!S) { Net.clients.splice(Net.clients.indexOf(cl), 1); broadcast({ t: 'lobby', players: lobbyList(), v: MY_VER }); updateLobby(); }
  else if (cl.slot) toast('📴 ' + S.pl[cl.slot].name + ' putosi pelistä. Hän voi liittyä uudestaan samalla koodilla.');
}
function sendStart(cl) {
  sendTo(cl.conn, { t: 'start', v: MY_VER, seed: S.seed, nP: S.nP, diff: S.diff, map: S.map, gm: S.mode, rt: Array.from(S.rt), code: hostCode, you: cl.slot });
}
function clientData(d) {
  lastSnapRecv = performance.now();
  if ((d.t === 'lobby' || d.t === 'start') && verWarn(d)) return;
  if (d.t === 'lobby') { lobbyNames = d.players || []; const el = $('#jstat'); if (el) el.innerHTML = '✅ Yhdistetty! Odotetaan että ' + esc(lobbyNames[0] || 'isäntä') + ' aloittaa pelin…' + lobbyHtml(lobbyNames); }
  else if (d.t === 'start') {
    V = makeClientView(d); me = d.you | 0; mode = 'client'; reconnTries = 0;
    try { localStorage.setItem('ks_join', JSON.stringify({ code: joinCode, at: Date.now() })); } catch (e) {}
    startView();
  }
  else if (d.t === 's' && V) applySnap(d);
  else if (d.t === 'full') { const el = $('#jstat'); if (el) el.textContent = '😕 Peli on jo täynnä (4 pelaajaa) tai jo alkanut ilman sinua.'; const b = $('#jGo'); if (b) b.disabled = false; }
}
function lobbyHtml(names) { return '<div class="plist">' + names.map((n, i) => '<div>' + PDOT[i] + ' ' + esc(n) + (i === 0 ? ' (isäntä)' : '') + '</div>').join('') + '</div>'; }

function makeClientView(st) {
  setupWorld(st.seed, st.gm);
  const m = genMap(st.seed, st.map);
  return { seed: st.seed, nP: st.nP, diff: st.diff, map: st.map, mode: st.gm === 'adv' ? 'adv' : 'quick', time: 0, ents: new Map(), terr: m.terr, rt: Uint8Array.from(st.rt), ra: m.ra,
    occ: new Int32Array(N), blk: new Uint8Array(N), gate: new Uint8Array(N), wall: new Uint8Array(N), pl: [], wave: { n: 0, next: 0 }, status: 'play', paused: false, snapT: 0 };
}
function applySnap(s) {
  const now = performance.now();
  V.time = s.tm; V.wave = { n: s.w[0], next: s.w[1] }; V.status = s.st; V.paused = !!s.pz;
  V.pl = s.pl.map(a => ({ res: { w: a[0], f: a[1], g: a[2] }, pop: a[3], cap: a[4], name: a[5] }));
  const seen = new Set();
  for (const a of s.e) {
    const id = a[0], t = TYPES[a[1]];
    if (!t) continue; // tuntematon tyyppi (esim. eri versio): ohitetaan, ettei peli kaadu
    let x = V.ents.get(id);
    if (!x || x.t !== t) { x = { id, t, o: a[2], kind: BT[t] ? 'b' : 'u' }; if (x.kind === 'u') { x.px = a[3]; x.py = a[4]; x.x = a[3]; x.y = a[4]; } V.ents.set(id, x); }
    if (x.kind === 'u') {
      const [cx, cy] = rpos(x, now); x.px = cx; x.py = cy;
      x.x = a[3]; x.y = a[4]; x.hp = a[5]; x.act = a[6]; x.ct = a[7] ? 'wfg'[a[7] - 1] : null; x.ca = a[8]; x.dir = a[9];
    } else {
      x.tx = a[3]; x.ty = a[4]; x.hp = a[5]; x.done = !!a[6]; x.prog = a[7] / 100; x.q = (a[8] || []).map(i => TYPES[i]); x.qp = a[9] / 100; x.blocked = !!a[10]; x.rot = a[11] | 0;
    }
    seen.add(id);
  }
  for (const id of [...V.ents.keys()]) if (!seen.has(id)) V.ents.delete(id);
  for (const [i, r] of s.r) V.rt[i] = r;
  V.occ.fill(0); V.blk.fill(0); V.gate.fill(0); V.wall.fill(0);
  for (const b of V.ents.values()) if (b.kind === 'b') markBld(V, b, true);
  V.snapT = now;
  handleFx(s.fx || []); handleMsgs(s.m || []);
}
function rpos(e, now) {
  if (mode !== 'client' || e.kind !== 'u') return [e.x, e.y];
  const k = Math.min(1, (now - V.snapT) / SNAP_MS);
  return [e.px + (e.x - e.px) * k, e.py + (e.y - e.py) * k];
}
function handleFx(list) { const now = performance.now(); for (const f of list) FX.push({ a: f, t: now }); if (FX.length > 80) FX.splice(0, FX.length - 80); }
function handleMsgs(list) {
  for (const m of list) {
    if (m.to !== -1 && m.to !== me) continue;
    toast(m.txt, m.x !== undefined ? [m.x, m.y] : null);
    if (m.snd) beep(m.snd);
  }
}

// ================= ISÄNNÄN SIMULAATIOSILMUKKA =================
let lastT = 0, pendFx = [], pendMsg = [], lastSnapT = 0, hostCode = '';
function hostLoop() {
  if (!S) return;
  const now = performance.now();
  let dt = Math.min(0.5, (now - lastT) / 1000); lastT = now;
  while (dt > 0.0001) { const d = Math.min(0.05, dt); step(S, d); dt -= d; }
  const fxs = S.fxOut.splice(0), ms = S.msgOut.splice(0);
  handleFx(fxs); handleMsgs(ms);
  if (mode === 'host' && Net.clients.some(c => c.conn && c.conn.open)) {
    pendFx.push(...fxs); pendMsg.push(...ms);
    if (now - lastSnapT >= SNAP_MS) { lastSnapT = now; broadcast(makeSnap(S, pendFx, pendMsg)); pendFx = []; pendMsg = []; S.rdirty.clear(); }
  } else { pendFx = []; pendMsg = []; S.rdirty.clear(); }
}
setInterval(hostLoop, 50);
setInterval(() => {
  if (mode === 'client' && V) {
    netSend({ t: 'ping' });
    const gap = performance.now() - lastSnapRecv;
    $('#lag').style.display = gap > 4000 ? 'flex' : 'none';
  }
}, 1500);

function sendCmd(c, quiet) {
  if (!quiet && c.ids) for (const id of c.ids) scouts.delete(id); // oma käsky lopettaa tiedustelun
  if (mode === 'client') netSend({ t: 'cmd', c });
  else if (S) applyCmd(S, me, c);
  if (!quiet) beep('click');
}
// ---- Tiedustelu: valitut sotilaat kulkevat itsestään kohti lähintä tutkimatonta aluetta ----
const scouts = new Set();
function startScout(us) {
  if (!us.length) return;
  for (const u of us) scouts.add(u.id);
  toast('🔭 ' + us.length + ' tiedustelee. Anna uusi käsky, niin tiedustelu loppuu.');
  scoutTick(true);
}
function nearestUnexplored(u) {
  const ux = Math.floor(u.x / TILE), uy = Math.floor(u.y / TILE), max = Math.max(MW, MH);
  for (let r = 5; r < max; r += 2) {
    const off = (u.id * 7) % 8; // eri sotilaat lähtevät eri suuntiin
    for (let k = 0; k < r * 8; k += 2) {
      const kk = (k + off * r) % (r * 8), side = Math.floor(kk / (2 * r)), p = kk % (2 * r) - r;
      const x = ux + [p, r, -p, -r][side], y = uy + [-r, p, r, -p][side];
      if (!inb(x, y)) continue;
      const i = y * MW + x;
      if (!FOG.exp[i] && V.terr[i] !== 1 && !V.rt[i]) return [(x + .5) * TILE, (y + .5) * TILE];
    }
  }
  return null;
}
function scoutTick(force) {
  for (const id of [...scouts]) {
    const u = V.ents.get(id);
    if (!u || u.o !== me) { scouts.delete(id); continue; }
    if (!force && u.act !== 0) continue;
    const t = nearestUnexplored(u);
    if (!t) { scouts.delete(id); toast('🗺️ Kaikki on tutkittu!'); continue; }
    sendCmd({ c: 'move', ids: [id], x: t[0], y: t[1] }, true);
  }
}
setInterval(() => { if (V && scouts.size && inGame()) scoutTick(false); }, 1500);
// ---- Seikkailu: rosvoista varoitetaan vasta, kun ne tulevat näkyviin ----
let raidAlertT = -1e9;
function raidWatch() {
  if (!V || V.mode !== 'adv') return;
  const now = performance.now(); if (now - raidAlertT < 30000) return;
  const camps = [...V.ents.values()].filter(e => e.t === 'camp');
  const r = [...V.ents.values()].find(e => e.o === BAN && e.kind === 'u' && visibleEnt(e) && camps.every(c => Math.hypot(e.x - center(c)[0], e.y - center(c)[1]) > TILE * 10));
  if (!r) return;
  raidAlertT = now;
  const tc = [...V.ents.values()].find(e => e.o === me && e.t === 'tc') || r;
  const [hx, hy] = center(tc), a = Math.atan2(r.y - hy, r.x - hx);
  const dirs = ['idästä', 'kaakosta', 'etelästä', 'lounaasta', 'lännestä', 'luoteesta', 'pohjoisesta', 'koillisesta'];
  const d = dirs[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
  toast('⚠️ Rosvoja tulee ' + d + '! (napauta)', [r.x, r.y]); beep('alert');
}

// ================= NÄKYMÄN ALOITUS =================
// Käynnistys tehdään vaiheittain. Jokainen vaihe kirjataan muistiin, jotta jumitilanteessa
// seuraavalla avauskerralla nähdään, mihin kohtaan peli jäi.
function stage(txt) { try { localStorage.setItem('ks_stage', txt + ' @ ' + new Date().toLocaleTimeString('fi-FI')); } catch (e) {} const el = $('#ldTxt'); if (el) el.textContent = txt; }
let okFrames = 0;
function startView() {
  showScreen('<div class="card"><h2>⏳ Ladataan peliä…</h2><p class="stat" id="ldTxt">Valmistellaan</p></div>');
  const steps = [
    ['1/4 kuvat', () => buildSprites(V.map === 'winter')],
    ['2/4 kartta', () => { terrainCv = buildTerrain(V); }],
    ['3/4 näkymä', () => {
      if (FOG.exp.length !== N) { FOG.exp = new Uint8Array(N); FOG.vis = new Uint8Array(N); }
      drawMini.img = null;
      FOG.exp.fill(0);
      if (V.mode !== 'adv') for (const c of CAMPS) for (let y = c.ty - 3; y < c.ty + 6; y++) for (let x = c.tx - 3; x < c.tx + 6; x++) if (inb(x, y)) FOG.exp[y * MW + x] = 1;
      const b = BASES[me];
      cam.z = Math.max(0.75, Math.min(1.5, Math.min(W, H) / 380));
      centerOn((b.tx + 1.5) * TILE, (b.ty + 1.5) * TILE);
      sel = []; placing = null; panelSig = '';
    }],
    ['4/4 piirretään', () => { hideScreen(); document.body.classList.add('ingame'); resize(); computeVis(); updateHUD(); updatePanel(); okFrames = 0; armTrap(); saveGame(); }],
  ];
  let i = 0;
  const next = () => {
    if (i >= steps.length) return;
    const [name, fn] = steps[i++];
    stage(name);
    try { fn(); } catch (e) { showError(e); return; }
    setTimeout(next, 30);
  };
  setTimeout(next, 30);
}
function showError(e) {
  const t = (e && (e.stack || e.message)) || String(e);
  try { localStorage.setItem('ks_err', String(t).slice(0, 500)); } catch (er) {}
  if ($('#errbox')) return;
  const d = document.createElement('div'); d.id = 'errbox';
  d.innerHTML = '<b>😕 Pelissä tapahtui virhe</b><pre></pre><button class="big2">Sulje</button>';
  d.querySelector('pre').textContent = String(t).slice(0, 600);
  d.querySelector('button').onclick = () => d.remove();
  document.body.append(d);
}
window.addEventListener('error', ev => showError(ev.error || ev.message));
window.addEventListener('unhandledrejection', ev => showError(ev.reason));
function pickMap() { return mapSel === 'random' ? Object.keys(MAPS)[Math.floor(Math.random() * 4)] : mapSel; }
function startSolo() { mode = 'solo'; me = 0; S = newGame(Math.floor(Math.random() * 1e9), 1, diff, [myName || 'Pelaaja 1'], pickMap(), gmSel); V = S; lastT = performance.now(); startView(); }
function startHost() {
  Net.clients = Net.clients.filter(c => c.conn && c.conn.open);
  Net.clients.forEach((c, i) => c.slot = i + 1);
  mode = 'host'; me = 0;
  S = newGame(Math.floor(Math.random() * 1e9), 1 + Net.clients.length, diff, lobbyList(), pickMap(), gmSel);
  V = S; lastT = performance.now();
  for (const c of Net.clients) sendStart(c);
  startView();
}

function computeVis() {
  if (!V) return;
  FOG.vis.fill(0);
  for (const e of V.ents.values()) {
    if (team(e.o) !== 0) continue;
    let cx, cy, r;
    if (e.kind === 'u') { cx = e.x / TILE; cy = e.y / TILE; r = UT[e.t].sight; }
    else { const [w, h] = bdim(e); cx = e.tx + w / 2; cy = e.ty + h / 2; r = e.done ? BT[e.t].sight + Math.max(w, h) / 2 : 2; }
    const r2 = r * r;
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(MH - 1, Math.floor(cy + r)); y++)
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(MW - 1, Math.floor(cx + r)); x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r2) { const i = y * MW + x; FOG.vis[i] = 1; FOG.exp[i] = 1; }
      }
  }
}
function visibleEnt(e) {
  if (team(e.o) === 0) return true;
  if (e.kind === 'u') { const tx = Math.floor(e.x / TILE), ty = Math.floor(e.y / TILE); return inb(tx, ty) && FOG.vis[ty * MW + tx]; }
  return !!FOG.exp[e.ty * MW + e.tx];
}

// ================= KAMERA =================
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const ms = mini.clientWidth || 100; mini.width = ms * dpr; mini.height = ms * dpr;
  clampCam();
}
function clampCam() {
  const m = 80;
  cam.x = Math.max(-m, Math.min(MW * TILE - W / cam.z + m, cam.x));
  cam.y = Math.max(-m - 40, Math.min(MH * TILE - H / cam.z + m + 120, cam.y));
}
function centerOn(x, y) { cam.x = x - W / cam.z / 2; cam.y = y - (H - 110) / cam.z / 2; clampCam(); }
function s2w(sx, sy) { return [cam.x + sx / cam.z, cam.y + sy / cam.z]; }
function zoomAt(sx, sy, nz) {
  nz = Math.max(0.45, Math.min(2.6, nz));
  const [wx, wy] = s2w(sx, sy); cam.z = nz; cam.x = wx - sx / nz; cam.y = wy - sy / nz; clampCam();
}

// ================= PIIRTOSILMUKKA =================
let lastVis = 0, lastHud = 0, lastMini = 0, lastMus = 0, sndStarted = false;
function frame() {
  requestAnimationFrame(frame);
  if (!V || !terrainCv || !document.body.classList.contains('ingame')) return;
  try { drawFrame(); } catch (e) { showError(e); return; }
  if (okFrames < 5 && ++okFrames === 5) { try { localStorage.removeItem('ks_stage'); } catch (e) {} }
}
function drawFrame() {
  const now = performance.now(), t = now / 1000;
  if (now - lastVis > 250) { lastVis = now; computeVis(); }
  if (now - lastHud > 250) { lastHud = now; updateHUD(); updatePanel(); }
  if (now - lastMini > 500) { lastMini = now; drawMini(); }
  if (now - lastMus > 1000) { lastMus = now; raidWatch(); musicUpdate([...V.ents.values()].some(e => e.o === BAN && e.kind === 'u' && visibleEnt(e))); }
  const z = cam.z;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#0b0f0a'; ctx.fillRect(0, 0, W, H);
  ctx.setTransform(dpr * z, 0, 0, dpr * z, -cam.x * dpr * z, -cam.y * dpr * z);
  drawTerrain(ctx, terrainCv, cam.x, cam.y, cam.x + W / z, cam.y + H / z);
  const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1), x1 = Math.min(MW - 1, Math.ceil((cam.x + W / z) / TILE) + 1);
  const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1), y1 = Math.min(MH - 1, Math.ceil((cam.y + H / z) / TILE) + 2);
  const inView = b => { const [w, h] = bdim(b); return b.tx + w >= x0 && b.tx <= x1 && b.ty + h >= y0 && b.ty <= y1; };
  const selSet = new Set(sel);
  const blds = [], units = [];
  for (const e of V.ents.values()) {
    if (!visibleEnt(e)) continue;
    if (e.kind === 'b') { if (inView(e)) blds.push(e); }
    else { const p = rpos(e, now); if (p[0] > cam.x - 40 && p[0] < cam.x + W / z + 40 && p[1] > cam.y - 40 && p[1] < cam.y + H / z + 40) units.push([e, p]); }
  }
  waterShimmer(ctx, V, x0, y0, x1, y1, t);
  for (const b of blds) if (b.t === 'farm') drawBld(ctx, b, t, selSet.has(b.id));
  // luonnonvarat
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * MW + x; const r = V.rt[i]; if (!r || !FOG.exp[i]) continue;
    if (r === 1) { const sway = Math.sin(t * 1.3 + (x * 7 + y * 13) * .7) * .7; ctx.drawImage(SPR.trees[(x * 7 + y * 13) % 4], x * TILE - 2 + sway, y * TILE - 14, 36, 46); }
    else if (r === 2) { ctx.drawImage(SPR.gold, x * TILE, y * TILE, 32, 32); const tw = Math.sin(t * 3 + i * 1.7); if (tw > .85) { const a = (tw - .85) / .15; ctx.strokeStyle = 'rgba(255,248,210,' + a.toFixed(2) + ')'; ctx.lineWidth = 1.2; const sx = x * TILE + 19, sy = y * TILE + 12; ctx.beginPath(); ctx.moveTo(sx, sy - 4); ctx.lineTo(sx, sy + 4); ctx.moveTo(sx - 4, sy); ctx.lineTo(sx + 4, sy); ctx.stroke(); } }
    else if (r === 4) drawFish(ctx, x * TILE, y * TILE, t, x * 7 + y * 13);
    else ctx.drawImage(r === 2 ? SPR.gold : SPR.berry, x * TILE, y * TILE, 32, 32);
  }
  blds.sort((a, b) => a.ty - b.ty);
  for (const b of blds) if (b.t !== 'farm') drawBld(ctx, b, t, selSet.has(b.id));
  units.sort((a, b) => a[1][1] - b[1][1]);
  UNITGFX.frame();
  for (const [e, p] of units) drawUnit(ctx, e, p[0], p[1], t, selSet.has(e.id));
  for (const b of blds) if (b.t === 'gate') drawGateRoof(ctx, b, t); // katto ukkojen päälle
  // valittu aita: koko yhtenäinen rivi korostetaan (purku "Koko rivi")
  if (sel.length === 1) { const f = V.ents.get(sel[0]); if (f && f.t === 'fence') { ctx.strokeStyle = 'rgba(255,225,77,.8)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); for (const e of fenceRow(f)) ctx.strokeRect(e.tx * TILE + 2, e.ty * TILE + 2, TILE - 4, TILE - 4); ctx.setLineDash([]); } }
  // sumu
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * MW + x;
    if (!FOG.exp[i]) { ctx.fillStyle = '#0b0f0a'; ctx.fillRect(x * TILE - 0.5, y * TILE - 0.5, TILE + 1, TILE + 1); }
    else if (!FOG.vis[i]) { ctx.fillStyle = 'rgba(5,10,5,.42)'; ctx.fillRect(x * TILE, y * TILE, TILE, TILE); }
  }
  // HP-palkit
  for (const [e, p] of units) { const f = e.hp / UT[e.t].hp; if (selSet.has(e.id) || f < 0.999) hpBar(ctx, p[0], p[1] - (UT[e.t].horse ? 36 : 27), 18, f); }
  for (const b of blds) { const f = b.hp / maxHp(V, b); if ((selSet.has(b.id) || f < 0.999) && b.done) { const [w] = bdim(b); hpBar(ctx, (b.tx + w / 2) * TILE, b.ty * TILE - 6, Math.max(24, w * TILE * 0.6), f); } }
  for (const b of blds) if (b.kind === 'b' && b.q && b.q.length && b.o === me) {
    const s = bdim(b)[0]; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(b.tx * TILE + 4, (b.ty + s) * TILE - 12, s * TILE - 8, 6);
    ctx.fillStyle = b.blocked ? '#ff9f43' : '#5ac8fa'; ctx.fillRect(b.tx * TILE + 5, (b.ty + s) * TILE - 11, (s * TILE - 10) * b.qp, 4);
  }
  // rakennuspaikan haamu
  if (placing && placing.t === 'fence') {
    for (const [x, y] of fenceTiles()) {
      const ok = canPlace(V, 'fence', x, y) && FOG.exp[y * MW + x];
      ctx.fillStyle = ok ? 'rgba(80,220,120,.4)' : 'rgba(255,70,70,.4)'; ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
    }
    if (placing.a) { ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2.5; ctx.strokeRect(placing.a[0] * TILE, placing.a[1] * TILE, TILE, TILE); }
  } else if (placing) {
    const d = BT[placing.t], ok = placeOk();
    ctx.fillStyle = ok ? 'rgba(80,220,120,.35)' : 'rgba(255,70,70,.4)';
    const [pw, ph] = dims(placing.t, placing.rot);
    ctx.fillRect(placing.tx * TILE, placing.ty * TILE, pw * TILE, ph * TILE);
    ctx.strokeStyle = ok ? '#4cd964' : '#ff3b30'; ctx.lineWidth = 2; ctx.strokeRect(placing.tx * TILE, placing.ty * TILE, pw * TILE, ph * TILE);
    ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText(d.n, (placing.tx + pw / 2) * TILE, (placing.ty + ph / 2) * TILE + 4);
  }
  // nuolet
  FX = FX.filter(f => now - f.t < 350);
  ctx.strokeStyle = '#3b2a1a'; ctx.lineWidth = 1.6;
  for (const f of FX) {
    const k = (now - f.t) / 350, [ax, ay, bx, by] = f.a;
    const x = ax + (bx - ax) * k, y = ay + (by - ay) * k - Math.sin(k * Math.PI) * 18;
    const ang = Math.atan2(by - ay, bx - ax);
    ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * 6, y - Math.sin(ang) * 6); ctx.lineTo(x + Math.cos(ang) * 4, y + Math.sin(ang) * 4); ctx.stroke();
  }
  // merkit
  MARK = MARK.filter(m => now - m.t < 600);
  for (const m of MARK) { const k = (now - m.t) / 600; ctx.strokeStyle = m.c; ctx.globalAlpha = 1 - k; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(m.x, m.y, 4 + k * 12, 2 + k * 6, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // tunnelma: pilvien varjot ja linnut ruudun päälle
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawMood(ctx, W, H, t, cam.x, cam.y, cam.z);
  // laatikkovalinta
  if (gesture && gesture.type === 'box') {
    ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.strokeRect(Math.min(gesture.sx, gesture.cx), Math.min(gesture.sy, gesture.cy), Math.abs(gesture.cx - gesture.sx), Math.abs(gesture.cy - gesture.sy));
    ctx.setLineDash([]);
  }
}

function drawMini() {
  if (!V) return;
  if (!drawMini.img) { drawMini.c = document.createElement('canvas'); drawMini.c.width = MW; drawMini.c.height = MH; drawMini.img = drawMini.c.getContext('2d').createImageData(MW, MH); }
  const d = drawMini.img.data;
  for (let i = 0; i < N; i++) {
    let c;
    if (!FOG.exp[i]) c = [17, 20, 16];
    else {
      const r = V.rt[i], t = V.terr[i];
      c = r === 1 ? [31, 90, 36] : r === 2 ? [230, 195, 64] : r === 3 ? [150, 70, 160] : r === 4 ? [150, 225, 255] : t === 1 ? [58, 111, 176] : t === 3 ? [139, 94, 52] : t === 2 ? [168, 138, 90] : V.map === 'winter' ? [225, 232, 240] : [93, 154, 69];
      if (!FOG.vis[i]) c = c.map(v => v * 0.6);
    }
    d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
  }
  const cols = [[47, 125, 246], [243, 156, 18], [155, 79, 209], [20, 184, 166], [230, 40, 30]];
  const put = (x, y, c) => { if (!inb(x, y)) return; const i = (y * MW + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; };
  for (const e of V.ents.values()) {
    if (!visibleEnt(e)) continue;
    if (e.kind === 'b') { const [w, h] = bdim(e); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(e.tx + x, e.ty + y, e.o === BAN ? [20, 20, 20] : cols[e.o]); }
    else put(Math.floor(e.x / TILE), Math.floor(e.y / TILE), cols[e.o]);
  }
  drawMini.c.getContext('2d').putImageData(drawMini.img, 0, 0);
  const w = mini.width;
  mctx.imageSmoothingEnabled = false;
  mctx.drawImage(drawMini.c, 0, 0, w, w);
  for (const e of V.ents.values()) if (e.t === 'camp' && FOG.exp[e.ty * MW + e.tx]) {
    const x = (e.tx + 1.5) / MW * w, y = (e.ty + 1.5) / MH * w, r = w / 22;
    mctx.fillStyle = '#111'; mctx.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6);
    mctx.strokeStyle = '#ff4d3d'; mctx.lineWidth = Math.max(2, r / 2); mctx.beginPath(); mctx.moveTo(x - r, y - r); mctx.lineTo(x + r, y + r); mctx.moveTo(x + r, y - r); mctx.lineTo(x - r, y + r); mctx.stroke();
  }
  mctx.strokeStyle = '#fff'; mctx.lineWidth = Math.max(1, dpr);
  const k = w / (MW * TILE);
  mctx.strokeRect(cam.x * k, cam.y * k, W / cam.z * k, H / cam.z * k);
}

// ================= KOSKETUS =================
const pointers = new Map();
let gesture = null, longTimer = null, lastTap = null;
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  clearTimeout(longTimer);
  if (pointers.size === 1) {
    gesture = { type: 'tap', sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, camx: cam.x, camy: cam.y };
    longTimer = setTimeout(() => { if (gesture && gesture.type === 'tap' && !placing) { gesture.type = 'box'; try { navigator.vibrate && navigator.vibrate(30); } catch (er) {} } }, 450);
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    gesture = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), z0: cam.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, camx: cam.x, camy: cam.y };
  }
});
cv.addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId); if (!p || !gesture) return;
  p.x = e.clientX; p.y = e.clientY;
  if (gesture.type === 'tap' && Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy) > 12) { gesture.type = 'pan'; clearTimeout(longTimer); }
  if (gesture.type === 'pan') { cam.x = gesture.camx - (e.clientX - gesture.sx) / cam.z; cam.y = gesture.camy - (e.clientY - gesture.sy) / cam.z; clampCam(); }
  else if (gesture.type === 'box') { gesture.cx = e.clientX; gesture.cy = e.clientY; }
  else if (gesture.type === 'pinch' && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const nz = Math.max(0.45, Math.min(2.6, gesture.z0 * d / gesture.d0));
    const wx = gesture.camx + gesture.mx / gesture.z0, wy = gesture.camy + gesture.my / gesture.z0;
    cam.z = nz; cam.x = wx - mx / nz; cam.y = wy - my / nz; clampCam();
  }
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId); clearTimeout(longTimer);
  if (!gesture) return;
  if (gesture.type === 'tap' && e.type === 'pointerup') onTap(gesture.sx, gesture.sy);
  else if (gesture.type === 'box') boxSelect();
  if (pointers.size === 0) gesture = null;
  else if (gesture.type === 'pinch') gesture = { type: 'none' };
}
cv.addEventListener('pointerup', endPointer);
// iOS/sovellusnäkymä: estä ulomman näkymän vieritys ja pomppiminen, jotta kosketukset menevät peliin
for (const el of [cv, mini]) {
  el.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  el.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
}
document.addEventListener('touchmove', e => { if (document.body.classList.contains('ingame') && !e.target.closest('#screen') && e.cancelable) e.preventDefault(); }, { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault());
cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, cam.z * (e.deltaY < 0 ? 1.12 : 0.89)); }, { passive: false });
mini.addEventListener('pointerdown', e => {
  const r = mini.getBoundingClientRect();
  centerOn((e.clientX - r.left) / r.width * MW * TILE, (e.clientY - r.top) / r.height * MH * TILE);
  drawMini();
});

function myUnits() { return sel.map(id => V.ents.get(id)).filter(e => e && e.kind === 'u' && e.o === me); }
function pick(wx, wy) {
  const now = performance.now(); let bu = null, bd = 16 + 10 / cam.z;
  // napautus selvästi rakennuksen sisällä valitsee rakennuksen, vaikka vieressä seisoisi ukko (pelloilla ukot voittavat)
  for (const e of V.ents.values()) {
    if (e.kind !== 'b' || e.t === 'farm' || !visibleEnt(e)) continue;
    const [w, h] = bdim(e), m = w === 1 || h === 1 ? 2 : 7;
    if (wx >= e.tx * TILE + m && wx < (e.tx + w) * TILE - m && wy >= e.ty * TILE && wy < (e.ty + h) * TILE - m) return e;
  }
  for (const e of V.ents.values()) {
    if (e.kind !== 'u' || !visibleEnt(e)) continue;
    const [x, y] = rpos(e, now); const d = Math.hypot(x - wx, y - (wy + 2));
    if (d < bd) { bd = d; bu = e; }
  }
  if (bu) return bu;
  for (const e of V.ents.values()) {
    if (e.kind !== 'b' || !visibleEnt(e)) continue;
    const [w, h] = bdim(e);
    if (wx >= e.tx * TILE && wx < (e.tx + w) * TILE && wy >= e.ty * TILE - 8 && wy < (e.ty + h) * TILE) return e;
  }
  return null;
}
function mark(x, y, c) { MARK.push({ x, y, c, t: performance.now() }); }

function onTap(sx, sy) {
  if (!V || V.status !== 'play') return;
  const [wx, wy] = s2w(sx, sy);
  const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
  if (placing) {
    if (placing.t === 'fence') { if (!placing.a) placing.a = [tx, ty]; else placing.b = [tx, ty]; panelSig = ''; updatePanel(); return; }
    if (BT[placing.t].gate) { placeGateAt(tx, ty); panelSig = ''; updatePanel(); return; }
    const [pw, ph] = dims(placing.t, placing.rot);
    placing.tx = Math.round(wx / TILE - pw / 2); placing.ty = Math.round(wy / TILE - ph / 2);
    panelSig = ''; updatePanel(); return;
  }
  const hit = pick(wx, wy), mine = myUnits(), ids = mine.map(u => u.id), now = performance.now();
  if (hit) {
    if (hit.kind === 'u') {
      if (hit.o === me) {
        if (lastTap && lastTap.t === hit.t && now - lastTap.time < 450) {
          sel = [...V.ents.values()].filter(e => e.kind === 'u' && e.o === me && e.t === hit.t && e.x > cam.x - 20 && e.x < cam.x + W / cam.z + 20 && e.y > cam.y - 20 && e.y < cam.y + H / cam.z + 20).map(e => e.id);
          toast('Valittu ' + sel.length + ' × ' + UT[hit.t].n);
        } else if (sel.length === 1 && sel[0] === hit.id && lastTap && now - lastTap.time > 450) { sel = []; lastTap = null; panelSig = ''; updatePanel(); beep('click'); return; }
        else sel = [hit.id];
        lastTap = { t: hit.t, time: now }; panelSig = ''; updatePanel(); beep('click'); return;
      }
      if (team(hit.o) !== team(me) && mine.length) { sendCmd({ c: 'atk', ids, id: hit.id }); mark(hit.x, hit.y, '#ff3b30'); return; }
      sel = [hit.id]; panelSig = ''; updatePanel(); return;
    }
    if (team(hit.o) === team(me) && mine.length) {
      const vils = mine.filter(u => u.t === 'vil');
      if (vils.length && (!hit.done || hit.t === 'farm' || (hit.t !== 'camp' && hit.hp < maxHp(V, hit)))) {
        sendCmd({ c: 'help', ids, id: hit.id }); const [cx, cy] = center(hit); mark(cx, cy, '#4cd964'); return;
      }
    }
    if (team(hit.o) !== team(me) && mine.length) { sendCmd({ c: 'atk', ids, id: hit.id }); mark(wx, wy, '#ff3b30'); return; }
    if (!(team(hit.o) === team(me) && mine.length && hit.t === 'farm')) { sel = [hit.id]; panelSig = ''; updatePanel(); beep('click'); return; }
  }
  if (inb(tx, ty)) {
    const i = ty * MW + tx;
    if (FOG.exp[i] && V.rt[i] && mine.length) { sendCmd({ c: 'gather', ids, i }); mark((tx + 0.5) * TILE, (ty + 0.5) * TILE, '#ffe14d'); return; }
  }
  if (mine.length) { sendCmd({ c: 'move', ids, x: wx, y: wy }); mark(wx, wy, '#4cd964'); return; }
  if (inb(tx, ty) && FOG.exp[ty * MW + tx] && V.rt[ty * MW + tx]) { const r = V.rt[ty * MW + tx]; toast(['', '🌲 Puu – valitse kyläläinen ja napauta puuta', '🪙 Kultaa – valitse kyläläinen ja napauta tätä', '🫐 Marjoja – niistä saa ruokaa', '🐟 Kaloja! Valitse kyläläinen ja napauta tätä, niin hän kalastaa rannalta'][r]); return; }
  if (sel.length) { sel = []; panelSig = ''; updatePanel(); }
}
function boxSelect() {
  const g = gesture;
  const [ax, ay] = s2w(Math.min(g.sx, g.cx), Math.min(g.sy, g.cy)), [bx, by] = s2w(Math.max(g.sx, g.cx), Math.max(g.sy, g.cy));
  const us = [...V.ents.values()].filter(e => e.kind === 'u' && e.o === me && e.x >= ax - 8 && e.x <= bx + 8 && e.y >= ay - 8 && e.y <= by + 8);
  if (us.length) { sel = us.map(e => e.id); toast('Valittu ' + us.length); beep('click'); }
  panelSig = ''; updatePanel();
}

// Aita rakennetaan viivana: ensimmäinen napautus = alku, seuraava = loppu
function fenceTiles() {
  if (!placing || placing.t !== 'fence' || !placing.a) return [];
  const [x0, y0] = placing.a, [x1, y1] = placing.b || placing.a, out = [];
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let k = 0; k <= n && out.length < 20; k++) {
    const x = Math.round(x0 + (x1 - x0) * (n ? k / n : 0)), y = Math.round(y0 + (y1 - y0) * (n ? k / n : 0));
    const last = out[out.length - 1];
    // täytetään vinot askeleet, jotta aidassa ei ole rakoja
    if (last && last[0] !== x && last[1] !== y) out.push([x, last[1]]);
    out.push([x, y]);
  }
  return out.slice(0, 20).filter(([x, y]) => inb(x, y));
}
// Portti asettuu napautetun kohdan aitaan: kokeillaan vaaka- ja pystyasentoa napautetun ruudun ympärillä
// ja valitaan se, joka peittää eniten aitaa ja jatkaa aidan linjaa
function placeGateAt(ax, ay) {
  const isW = (x, y) => inb(x, y) && V.wall[y * MW + x] && V.ents.get(V.occ[y * MW + x])?.t === 'fence';
  const cands = [];
  for (const rot of placing.manual ? [placing.rot] : [0, 1]) for (const k of [0, 1]) {
    const tx = rot ? ax : ax - k, ty = rot ? ay - k : ay, [w, h] = dims('gate', rot);
    let sc = 0;
    for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) if (isW(x, y)) sc += 2;
    if (rot) { if (isW(tx, ty - 1)) sc++; if (isW(tx, ty + 2)) sc++; } else { if (isW(tx - 1, ty)) sc++; if (isW(tx + 2, ty)) sc++; }
    if (canPlace(V, 'gate', tx, ty, rot, me)) sc += 0.5;
    cands.push([sc, rot, tx, ty]);
  }
  cands.sort((p, q) => q[0] - p[0]);
  const [, rot, tx, ty] = cands[0];
  placing.rot = rot; placing.tx = tx; placing.ty = ty;
}
// Omat kuvakkeet aidalle ja portille (viikinkipaalutus)
const ICONS = {
  fence: `<svg viewBox="0 0 40 40" width="30" height="30"><g stroke="#3a2a10" stroke-width="1.3" fill="#cdb48c">${[0, 1, 2, 3, 4].map(k => `<path d="M${3 + k * 7} 36V12l3.5-6 3.5 6v24z"/>`).join('')}</g><rect x="3" y="24" width="35" height="3" fill="#6b4a2a"/></svg>`,
  gate: `<svg viewBox="0 0 40 40" width="30" height="30"><path d="M2 14L20 4l18 10v4H2z" fill="#7d5a32" stroke="#3a2a10" stroke-width="1.4"/><rect x="5" y="18" width="6" height="18" fill="#a88a5e" stroke="#3a2a10" stroke-width="1.3"/><rect x="29" y="18" width="6" height="18" fill="#a88a5e" stroke="#3a2a10" stroke-width="1.3"/><rect x="11" y="20" width="18" height="16" fill="#2a1f14"/><path d="M11 20l6 3v13l-6 0zM29 20l-6 3v13l6 0z" fill="#b48a58" stroke="#3a2a10" stroke-width="1.2"/><path d="M20 4V0" stroke="#4a3a2a" stroke-width="1.5"/><path d="M20 0h7l-2 2.5 2 2.5h-7z" fill="#2f7df6"/></svg>`,
};
function fenceOkTiles() { return fenceTiles().filter(([x, y]) => canPlace(V, 'fence', x, y) && FOG.exp[y * MW + x]); }
function placeOk() {
  if (!placing) return false;
  if (placing.t === 'fence') return fenceOkTiles().length > 0;
  const [pw, ph] = dims(placing.t, placing.rot);
  if (!canPlace(V, placing.t, placing.tx, placing.ty, placing.rot, me)) return false;
  for (let y = placing.ty; y < placing.ty + ph; y++) for (let x = placing.tx; x < placing.tx + pw; x++) if (!FOG.exp[y * MW + x]) return false;
  return true;
}

// ================= KÄYTTÖLIITTYMÄ =================
// Korjaa-nappi: lähetetään kaksi lähintä omaa kyläläistä (joutilaat ensin) korjaamaan rakennusta
function repairWith(b) {
  if (b.hp >= maxHp(V, b)) { toast('👍 Rakennus on jo ehjä'); return; }
  const [cx, cy] = center(b);
  const vils = [...V.ents.values()].filter(e => e.o === me && e.t === 'vil')
    .map(e => [Math.hypot(e.x - cx, e.y - cy) + (e.act === 0 ? 0 : 400), e]).sort((p, q) => p[0] - q[0]).slice(0, 2).map(x => x[1]);
  if (!vils.length) { toast('Sinulla ei ole kyläläisiä'); return; }
  sendCmd({ c: 'help', ids: vils.map(e => e.id), id: b.id });
  toast('🔧 ' + vils.length + ' kyläläistä lähti korjaamaan');
}
// pikanapit: valitse oma rakennus suoraan paneelista (useampi samaa tyyppiä -> vuorotellen)
const QUICK = ['tc', 'barracks', 'stable', 'tower'];
const quickIdx = {};
function quickSelect(t) {
  const list = [...V.ents.values()].filter(e => e.o === me && e.t === t && e.done).sort((a, b) => a.id - b.id);
  if (!list.length) return;
  const b = list[(quickIdx[t] = ((quickIdx[t] ?? -1) + 1)) % list.length];
  sel = [b.id]; centerOn(...center(b)); panelSig = ''; updatePanel(); beep('click');
}
const ACT_TXT = ['odottaa', 'kävelee', 'kerää', 'rakentaa', 'taistelee', 'vie tavaraa', 'korjaa', 'poimii marjoja', 'kalastaa', 'viljelee peltoa'];
// Pitkä painallus (0,5 s) tekee eri toiminnon kuin lyhyt, esim. kouluttaa viisi kerralla
function fenceRow(b) {
  const seen = new Set([b.id]), out = [], st = [b];
  while (st.length && out.length < 80) { const f = st.pop(); out.push(f); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = f.tx + dx, y = f.ty + dy; if (!inb(x, y)) continue; const n = V.ents.get(V.occ[y * MW + x]); if (n && n.t === 'fence' && n.o === b.o && !seen.has(n.id)) { seen.add(n.id); st.push(n); } } }
  return out;
}
function holdBtn(b, onHold) {
  let tm = null, held = false;
  b.addEventListener('pointerdown', () => { held = false; tm = setTimeout(() => { held = true; try { navigator.vibrate && navigator.vibrate(25); } catch (e) {} onHold(); }, 500); });
  const end = () => clearTimeout(tm);
  b.addEventListener('pointerup', end); b.addEventListener('pointerleave', end); b.addEventListener('pointercancel', end);
  b.addEventListener('click', ev => { if (held) { ev.stopImmediatePropagation(); held = false; } }, true);
  return b;
}
function btn(key, html, onClick, cls = '') {
  const b = document.createElement('button'); b.className = 'btn ' + cls; b.dataset.k = key; b.innerHTML = html;
  b.addEventListener('click', ev => { ev.stopPropagation(); onClick(); });
  return b;
}
function updatePanel() {
  if (!V) return;
  sel = sel.filter(id => V.ents.has(id));
  const P = V.pl[me]; if (!P) return;
  const info = $('#pinfo'), box = $('#pbtns');
  const ents = sel.map(id => V.ents.get(id));
  let sig;
  if (placing) sig = 'place:' + placing.t + ':' + (placing.rot | 0);
  else if (!ents.length) sig = 'none:' + QUICK.filter(t => [...V.ents.values()].some(e => e.o === me && e.t === t && e.done)).join(',');
  else if (ents[0].kind === 'b') sig = 'b:' + ents[0].id + ':' + ents[0].done + ':' + (ents[0].o === me);
  else sig = 'u:' + (ents.every(e => e.o === me) ? 'own' : 'other') + ':' + ents.some(e => e.t === 'vil') + ':' + ents.some(e => e.t !== 'vil') + ':' + (ents.length === 1 ? ents[0].id : 'n');
  const rebuild = sig !== panelSig; panelSig = sig;
  if (rebuild) requestAnimationFrame(() => document.documentElement.style.setProperty('--ph', $('#panel').offsetHeight + 'px'));
  $('#panel').classList.toggle('empty', sig === 'none');
  if (placing) {
    const d = BT[placing.t], ok = placeOk();
    let aff = canAfford(P.res, d.cost);
    if (placing.t === 'fence') {
      const n = fenceOkTiles().length, cost = n * d.cost.w; aff = P.res.w >= d.cost.w;
      info.textContent = !placing.a ? 'Napauta, mistä aita alkaa' : !placing.b ? 'Napauta nyt, mihin aita päättyy (enintään 20 osaa)' : n + ' aidan osaa, maksaa ' + cost + '🪵' + (P.res.w < cost ? ' – puu riittää ' + Math.floor(P.res.w / d.cost.w) + ' osaan' : '') + '. Napauta toista loppua tai paina ✅';
    } else
    info.textContent = ok ? '📍 Hyvä paikka! Paina ✅ niin ' + d.n.toLowerCase() + ' rakennetaan.' : '📍 Napauta kartalta paikka: ' + d.e + ' ' + d.n + (aff ? '' : ' (ei varaa: ' + costTxt(d.cost) + ')');
    if (rebuild) {
      box.innerHTML = '';
      box.append(btn('ok', '<b>✅</b><i>Rakenna</i>', () => {
        if (!placeOk()) { toast('🚫 Siihen ei voi rakentaa. Valitse vihreä paikka.'); return; }
        const vils = myUnits().filter(u => u.t === 'vil');
        if (!vils.length) { toast('Valitse ensin kyläläinen'); placing = null; return; }
        if (placing.t === 'fence') sendCmd({ c: 'fence', tiles: fenceOkTiles(), ids: vils.map(u => u.id) });
        else sendCmd({ c: 'build', t: placing.t, tx: placing.tx, ty: placing.ty, rot: placing.rot, ids: vils.map(u => u.id) });
        placing = null; panelSig = ''; updatePanel();
      }, 'green'));
      if (BT[placing.t].gate) box.append(btn('rot', '<b>↻</b><i>Käännä</i>', () => { const cx = placing.tx, cy = placing.ty; placing.rot = placing.rot ? 0 : 1; placing.manual = true; placeGateAt(cx, cy); panelSig = ''; updatePanel(); }));
      box.append(btn('no', '<b>❌</b><i>Peru</i>', () => { placing = null; panelSig = ''; updatePanel(); }, 'red'));
    }
    box.querySelector('[data-k=ok]').classList.toggle('no', !(ok && aff));
    return;
  }
  if (!ents.length) {
    info.textContent = '👆 Napauta omaa hahmoa – tai valitse rakennus tästä:';
    if (rebuild) {
      box.innerHTML = '';
      for (const t of QUICK) {
        if (![...V.ents.values()].some(e => e.o === me && e.t === t && e.done)) continue;
        box.append(btn('q_' + t, '<b>' + BT[t].e + '</b><i>' + BT[t].n + '</i><em class="badge"></em>', () => quickSelect(t)));
      }
    }
    for (const t of QUICK) {
      const b = box.querySelector('[data-k=q_' + t + ']'); if (!b) continue;
      const q = [...V.ents.values()].filter(e => e.o === me && e.t === t).reduce((n, e) => n + (e.q ? e.q.length : 0), 0);
      const bd = b.querySelector('.badge'); bd.textContent = q || ''; bd.style.display = q ? 'block' : 'none';
    }
    return;
  }
  const e0 = ents[0];
  if (e0.kind === 'b') {
    const d = BT[e0.t];
    const owner = e0.o === BAN ? 'Rosvot' : (V.pl[e0.o] ? V.pl[e0.o].name : '');
    let txt = d.e + ' ' + d.n + ' (' + owner + ')  ❤️ ' + Math.ceil(e0.hp) + '/' + maxHp(V, e0);
    if (!e0.done) txt = d.e + ' ' + d.n + ' – rakenteilla ' + Math.floor(e0.prog * 100) + '% 🔨 Valitse kyläläinen ja napauta rakennusta';
    else if (e0.q && e0.q.length) txt += '  ⏳ ' + e0.q.map(t => UT[t].e).join('') + ' ' + Math.floor(e0.qp * 100) + '%' + (e0.blocked ? ' 🏠 Tarvitset talon!' : '');
    else if (team(e0.o) === team(me) && e0.t !== 'camp' && e0.hp < maxHp(V, e0)) txt += ' – 🔧 Rikki! Paina Korjaa, niin lähimmät kyläläiset tulevat korjaamaan';
    else if (d.info && e0.o === me) txt += ' – ' + d.info;
    info.textContent = txt;
    if (rebuild) {
      box.innerHTML = '';
      if (e0.o === me && e0.done && d.train) {
        for (const ut of d.train) box.append(holdBtn(btn('t_' + ut, '<b>' + UT[ut].e + '</b><i>' + UT[ut].n + '</i><small>' + costTxt(UT[ut].cost) + '</small><em class="badge"></em>', () => sendCmd({ c: 'train', id: e0.id, u: ut })), () => { sendCmd({ c: 'train', id: e0.id, u: ut, n: 5 }); toast('×5 ' + UT[ut].n + ' jonoon'); }));
        box.append(btn('cancel', '<b>↩️</b><i>Peru</i>', () => sendCmd({ c: 'cancel', id: e0.id })));
      }
      if (e0.o === me && e0.t !== 'camp') {
        const quick = BT[e0.t].wall || !e0.done;
        const db = btn('demo', '<b>🪓</b><i>' + (e0.done ? 'Pura' : 'Peru') + '</i><small>' + (e0.done ? '½ takaisin' : 'kaikki takaisin') + '</small>', () => {
          if (!quick && !db.dataset.sure) { db.dataset.sure = 1; db.innerHTML = '<b>⚠️</b><i>Varmasti?</i><small>paina uudelleen</small>'; db.classList.add('red'); setTimeout(() => { if (db.isConnected) { delete db.dataset.sure; db.classList.remove('red'); db.innerHTML = '<b>🪓</b><i>Pura</i><small>½ takaisin</small>'; } }, 3000); return; }
          sendCmd({ c: 'demolish', id: e0.id }); sel = []; panelSig = ''; updatePanel();
        });
        box.append(db);
        if (e0.t === 'fence') box.append(btn('demorow', '<b>🪓</b><i>Koko rivi</i><small>½ takaisin</small>', () => { sendCmd({ c: 'demolish', id: e0.id, row: true }); sel = []; panelSig = ''; updatePanel(); }));
      }
      if (team(e0.o) === team(me) && e0.done && e0.t !== 'camp') box.append(btn('repair', '<b>🔧</b><i>Korjaa</i><small>1🪵/10❤️</small>', () => repairWith(e0)));
      box.append(btn('x', '<b>✖</b><i>Sulje</i>', () => { sel = []; panelSig = ''; updatePanel(); }, 'gray'));
    }
    if (d.train) for (const ut of d.train) {
      const b = box.querySelector('[data-k=t_' + ut + ']'); if (!b) continue;
      b.classList.toggle('no', !canAfford(P.res, UT[ut].cost));
      const n = e0.q.filter(t => t === ut).length; const bd = b.querySelector('.badge'); bd.textContent = n || ''; bd.style.display = n ? 'block' : 'none';
    }
    const c = box.querySelector('[data-k=cancel]'); if (c) c.style.display = e0.q && e0.q.length ? '' : 'none';
    const rp = box.querySelector('[data-k=repair]'); if (rp) rp.style.display = e0.hp < maxHp(V, e0) ? '' : 'none';
    return;
  }
  // yksiköt
  const ownSel = ents.every(e => e.o === me);
  if (ents.length === 1) {
    const d = UT[e0.t], owner = e0.o === BAN ? 'Rosvot' : (V.pl[e0.o] ? V.pl[e0.o].name : '');
    let a = ACT_TXT[e0.act] || '';
    if (e0.act === 2 && e0.ct) a = 'kerää ' + RES_NAME[e0.ct];
    info.textContent = d.e + ' ' + d.n + (ownSel ? '' : ' (' + owner + ')') + '  ❤️ ' + Math.ceil(e0.hp) + '/' + d.hp + (ownSel ? ' – ' + a : '') + (e0.ca ? ' (' + e0.ca + ' ' + RES_E[e0.ct] + ')' : '');
  } else {
    const cnt = {}; for (const e of ents) cnt[e.t] = (cnt[e.t] || 0) + 1;
    info.textContent = Object.entries(cnt).map(([t, n]) => UT[t].e + '×' + n).join('  ') + '  – napauta karttaa, niin ne liikkuvat';
  }
  if (rebuild) {
    box.innerHTML = '';
    if (ownSel && ents.some(e => e.t === 'vil')) {
      for (const bt of BUILD_LIST) box.append(btn('b_' + bt, '<b>' + (ICONS[bt] || BT[bt].e) + '</b><i>' + BT[bt].n + '</i><small>' + costTxt(BT[bt].cost) + (bt === 'fence' ? '/osa' : '') + '</small>', () => {
        if (!canAfford(V.pl[me].res, BT[bt].cost)) { toast('😕 ' + BT[bt].n + ' maksaa ' + costTxt(BT[bt].cost)); return; }
        const [pw, ph] = dims(bt, 0); const [cx, cy] = s2w(W / 2, (H - 110) / 2);
        placing = { t: bt, rot: 0, tx: Math.round(cx / TILE - pw / 2), ty: Math.round(cy / TILE - ph / 2) };
        if (bt === 'fence') { placing.tx = placing.ty = -99; toast('Napauta aidan alku ja sitten loppu'); }
        if (bt === 'gate') toast('Napauta kohtaa aidassa – portti voi korvata aidan osia');
        sel = sel.filter(id => { const e = V.ents.get(id); return e && e.t === 'vil'; });
        panelSig = ''; updatePanel();
      }));
    }
    if (ownSel && ents.some(e => UT[e.t].mil)) box.append(btn('scout', '<b>🔭</b><i>Tiedustele</i>', () => startScout(myUnits().filter(u => UT[u.t].mil))));
    if (ownSel) box.append(btn('stop', '<b>✋</b><i>Seis</i>', () => sendCmd({ c: 'stop', ids: myUnits().map(u => u.id) })));
    box.append(btn('x', '<b>✖</b><i>Sulje</i>', () => { sel = []; panelSig = ''; updatePanel(); }, 'gray'));
  }
  for (const bt of BUILD_LIST) { const b = box.querySelector('[data-k=b_' + bt + ']'); if (b) b.classList.toggle('no', !canAfford(P.res, BT[bt].cost)); }
}

function fmt(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
let hintT = 0;
function updateHUD() {
  if (!V || !V.pl[me]) return;
  const P = V.pl[me];
  $('#rw').textContent = '🪵 ' + Math.floor(P.res.w); $('#rf').textContent = '🍖 ' + Math.floor(P.res.f); $('#rg').textContent = '🪙 ' + Math.floor(P.res.g);
  $('#rp').textContent = '👥 ' + P.pop + '/' + P.cap; $('#rp').classList.toggle('full', P.pop >= P.cap);
  const camps = [...V.ents.values()].filter(e => e.t === 'camp').length;
  $('#wave').textContent = V.mode === 'adv' ? (camps ? '☠️ Leirejä jäljellä: ' + camps : '') : camps ? '⚔️ Aalto ' + (V.wave.n + 1) + ': ' + fmt(V.wave.next - V.time) : '';
  $('#wave').classList.toggle('soon', V.wave.next - V.time < 30);
  $('#bGift').style.display = V.nP > 1 ? '' : 'none';
  const idle = [...V.ents.values()].filter(e => e.o === me && e.t === 'vil' && e.act === 0).length;
  const bd = $('#idleN'); bd.textContent = idle || ''; bd.style.display = idle ? 'block' : 'none';
  $('#friend').textContent = (mode === 'host' && hostCode ? '🔑' + hostCode + '  ' : '') + (V.nP > 1 ? V.pl.map((p, i) => i === me ? '' : PDOT[i] + ' ' + p.name + ' 👥' + p.pop).filter(Boolean).join('  ') : '');
  $('#hint').textContent = computeHint(); $('#hint').style.display = $('#hint').textContent ? '' : 'none';
  // tauko / loppu
  if (V.status !== 'play' && !$('#screen').classList.contains('show')) showEnd();
  $('#pause').style.display = V.paused && V.status === 'play' ? 'flex' : 'none';
}
function computeHint() {
  if (!V || V.status !== 'play' || placing) return '';
  const P = V.pl[me];
  const mine = [...V.ents.values()].filter(e => e.o === me);
  const vils = mine.filter(e => e.t === 'vil'), idle = vils.filter(e => e.act === 0).length;
  const mil = mine.filter(e => e.kind === 'u' && UT[e.t].mil).length;
  const has = t => mine.some(e => e.t === t);
  const until = V.wave.next - V.time, camps = [...V.ents.values()].some(e => e.t === 'camp');
  if (V.time < 100 && idle >= 2) return myUnits().some(u => u.t === 'vil') ? '🌲 Napauta nyt puuta, marjoja 🫐 tai kultaa 🪙' : '👆 Napauta kyläläistä 🧑‍🌾 ja sitten puuta 🌲 tai marjoja 🫐';
  if (V.mode !== 'adv' && camps && until < 25 && until > 0) return '⚠️ Rosvot tulevat pian! Kootkaa sotilaat kylän luo.';
  if (mine.some(e => e.kind === 'b' && e.done && e.hp < maxHp(V, e) * 0.7) && !mine.some(e => e.act === 6)) return '🔧 Rakennus on rikki – valitse kyläläinen ja napauta rakennusta, niin hän korjaa sen (maksaa vähän puuta)';
  if (P.pop >= P.cap && P.cap < 50 && !mine.some(e => e.t === 'house' && !e.done)) return '🏠 Väki on täynnä – rakenna talo!';
  if (idle >= 1 && V.time > 60) return '💤 ' + idle + ' kyläläinen odottaa töitä – paina 💤-nappia';
  if (!has('barracks') && V.time > 120) return '⚔️ Rakenna kasarmi, niin saat sotilaita!';
  if (vils.length < 8 && V.time > 60 && V.time < 700) return '🧑‍🌾 Tee lisää kyläläisiä kylätalosta 🏰';
  if (!has('farm') && V.time > 300) return '🌾 Rakenna pelto – siitä saa ruokaa loputtomasti';
  if (V.mode === 'adv' && mil >= 3 && ![...V.ents.values()].some(e => e.t === 'camp' && FOG.exp[e.ty * MW + e.tx])) return '🔭 Rosvoleirit ovat piilossa – valitse sotilaita ja paina Tiedustele';
  if (mil >= 8 && V.wave.n >= 2) return V.mode === 'adv' ? '🏴 Hyökätkää yhdessä löytämäänne rosvoleiriin!' : '🏴 Hyökätkää yhdessä rosvoleiriin! Se on oikealla ylhäällä ↗';
  return '';
}

function toast(txt, pos) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = txt;
  if (pos) { t.classList.add('tap'); t.addEventListener('click', () => { centerOn(pos[0], pos[1]); t.remove(); }); }
  const box = $('#toasts'); box.append(t);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => t.classList.add('out'), 4500); setTimeout(() => t.remove(), 5000);
}

// ---- sivunapit ----
let idleIdx = 0;
$('#bIdle').onclick = () => {
  if (!V) return;
  const idle = [...V.ents.values()].filter(e => e.o === me && e.t === 'vil' && e.act === 0);
  if (!idle.length) { toast('👍 Kaikilla kyläläisillä on töitä!'); return; }
  const u = idle[idleIdx++ % idle.length]; sel = [u.id]; centerOn(u.x, u.y); panelSig = ''; updatePanel(); beep('click');
};
$('#bArmy').onclick = () => {
  if (!V) return;
  const us = [...V.ents.values()].filter(e => e.o === me && e.kind === 'u' && UT[e.t].mil);
  if (!us.length) { toast('Sinulla ei ole vielä sotilaita. Rakenna kasarmi ⚔️'); return; }
  sel = us.map(e => e.id); toast('⚔️ ' + us.length + ' sotilasta valittu – napauta minne mennään'); panelSig = ''; updatePanel(); beep('click');
};
$('#bHome').onclick = () => {
  if (!V) return;
  const tc = [...V.ents.values()].find(e => e.o === me && e.t === 'tc');
  if (tc) { centerOn((tc.tx + 1.5) * TILE, (tc.ty + 1.5) * TILE); sel = [tc.id]; panelSig = ''; updatePanel(); }
  else { const b = BASES[me]; centerOn((b.tx + 1.5) * TILE, (b.ty + 1.5) * TILE); }
};
$('#bPause').onclick = () => sendCmd({ c: 'pause' });
$('#bQuit').onclick = () => { saveGame(); showQuit(); };
const SND_ICON = ['🔇', '🔊', '🎵'], SND_TXT = ['🔇 Kaikki äänet pois', '🔊 Vain äänitehosteet (ei musiikkia)', '🎵 Musiikki ja äänet päällä'];
$('#bSnd').textContent = SND_ICON[Snd.mode];
$('#bSnd').onclick = () => { sndInit(); const m = (Snd.mode + 2) % 3; sndSetMode(m); $('#bSnd').textContent = SND_ICON[m]; toast(SND_TXT[m]); };
$('#bResume').onclick = () => sendCmd({ c: 'pause' });
$('#bHelp').onclick = () => showHelp(true);
$('#bGift').onclick = () => {
  const others = V.pl.map((p, i) => [p, i]).filter(([p, i]) => i !== me);
  showScreen(`<div class="card"><h2>🎁 Lahja kaverille</h2><p>Paina, niin kaveri saa sinulta 50:</p>
  ${others.map(([p, i]) => `<div class="gift"><b>${PDOT[i]} ${esc(p.name)}</b><div class="row"><button class="big2" data-to="${i}" data-r="w">🪵 50</button><button class="big2" data-to="${i}" data-r="f">🍖 50</button><button class="big2" data-to="${i}" data-r="g">🪙 50</button></div></div>`).join('')}
  <button class="big" id="gClose">Valmis</button></div>`);
  document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { sendCmd({ c: 'gift', r: b.dataset.r, to: +b.dataset.to }); });
  $('#gClose').onclick = hideScreen;
};

// ================= TALLENNUS JA PALUU PELIIN =================
// Pelin pyörittäjä (yksinpeli tai isäntä) tallentaa tilanteen muutaman sekunnin välein. Jos sivu sulkeutuu
// vahingossa, valikossa näkyy "Jatka peliä". Liittyjille jää muistiin koodi, jolla pääsee takaisin.
const SAVE_KEY = 'ks_save', MAX_AGE = 12 * 3600e3;
let quitting = false;
function saveGame() {
  if (!S || S.status !== 'play' || (mode !== 'solo' && mode !== 'host') || !terrainCv) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      v: 1, at: Date.now(), mode, code: hostCode, clients: Net.clients.map(c => ({ cid: c.cid, name: c.name, slot: c.slot })),
      S: { seed: S.seed, nP: S.nP, diff: S.diff, map: S.map, mode: S.mode, time: S.time, nextId: S.nextId, rt: Array.from(S.rt), ra: Array.from(S.ra),
        pl: S.pl, wave: S.wave, camps: S.camps, campT: S.campT, gm: S.gm },
      ents: [...S.ents.values()],
    }));
  } catch (e) { console.warn('tallennus epäonnistui', e); }
}
function loadSave() {
  try { const o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return o && o.v === 1 && Date.now() - o.at < MAX_AGE ? o : null; } catch (e) { return null; }
}
function loadJoin() {
  try { const j = JSON.parse(localStorage.getItem('ks_join') || 'null'); return j && j.code && Date.now() - j.at < MAX_AGE ? j : null; } catch (e) { return null; }
}
function clearSaves() { try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('ks_join'); } catch (e) {} }
function restoreGame(o) {
  const s = o.S; setupWorld(s.seed, s.mode); const m = genMap(s.seed, s.map);
  const G = { seed: s.seed, nP: s.nP, diff: s.diff, map: s.map, mode: s.mode === 'adv' ? 'adv' : 'quick', time: s.time, ents: new Map(), nextId: s.nextId,
    terr: m.terr, rt: Uint8Array.from(s.rt), ra: Uint16Array.from(s.ra), occ: new Int32Array(N), blk: new Uint8Array(N), gate: new Uint8Array(N), wall: new Uint8Array(N),
    pl: s.pl, wave: s.wave, status: 'play', paused: true, rdirty: new Set(), fxOut: [], msgOut: [], camps: s.camps, gm: s.gm, campT: s.campT || 0, chkT: 0 };
  for (const e of o.ents) {
    G.ents.set(e.id, e);
    if (e.kind === 'b') markBld(G, e, true);
  }
  return G;
}
function resumeSaved(o) {
  S = restoreGame(o); V = S; me = 0; mode = o.mode === 'host' ? 'host' : 'solo'; lastT = performance.now();
  if (mode === 'host') {
    Net.clients = (o.clients || []).map(c => Object.assign({}, c, { conn: null }));
    hostCode = o.code || randCode();
    hostListen(hostCode, {
      ready: code => { if (code !== hostCode) { hostCode = code; toast('🔑 Uusi pelikoodi: ' + code + ' – kaverit liittyvät tällä koodilla'); } else toast('🔑 Kaverit pääsevät takaisin koodilla ' + code); },
      err: e => toast('😕 Yhteys palvelimeen ei onnistunut (' + e + ')'),
    }, { tries: 0 });
  }
  startView();
  setTimeout(() => toast('⏸ Peli jatkuu siitä mihin jäätiin. Paina Jatka, kun kaikki ovat valmiina.'), 1500);
}
function resumeHtml() {
  if (window.ARTIFACT_BUILD) return '';
  const o = loadSave(), j = loadJoin();
  let h = '';
  if (o) h += `<button class="big gold" id="mResume">▶️ Jatka peliä<small>${o.S.mode === 'adv' ? '🗺️ Seikkailu · ' : ''}${MAPS[o.S.map] ? MAPS[o.S.map].e + ' ' + MAPS[o.S.map].n : ''} · ${fmt(o.S.time)} · ${o.S.nP > 1 ? o.S.nP + ' pelaajaa' : 'yksinpeli'}</small></button>`;
  else if (j) h += `<button class="big gold" id="mRejoin">🔌 Palaa peliin ${esc(j.code)}<small>edellinen yhteispeli</small></button>`;
  return h;
}
setInterval(saveGame, 5000);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
window.addEventListener('pagehide', saveGame);

// ---- Takaisin-eleen suoja ----
// Pelin aikana historiaan lisätään väliaskel. Takaisin-ele kuluttaa sen ja peli kysyy, halutaanko lopettaa.
let trapArmed = false;
function inGame() { return !!(V && document.body.classList.contains('ingame') && V.status === 'play'); }
function armTrap() { if (trapArmed || !inGame() || window.ARTIFACT_BUILD) return; try { history.pushState({ ks: 1 }, ''); trapArmed = true; } catch (e) {} }
document.addEventListener('pointerdown', armTrap, true);
document.addEventListener('pointerdown', () => { if (!sndStarted && inGame()) { sndStarted = true; soundStart(); } }, true);
window.addEventListener('popstate', () => {
  if (!trapArmed) return;
  trapArmed = false;
  if (inGame()) { saveGame(); showQuit(); }
});
window.addEventListener('beforeunload', e => {
  saveGame();
  if (!quitting && inGame()) { e.preventDefault(); e.returnValue = ''; }
});
function showQuit() {
  showScreen(`<div class="card"><h2>🚪 Lopetetaanko peli?</h2>
    <p>${mode === 'client' ? 'Jos lopetat, pääset takaisin valikon <b>🔌 Palaa peliin</b> -napilla.' : 'Peli on tallessa. Jos lopetat, voit jatkaa valikon <b>▶️ Jatka peliä</b> -napilla.'}</p>
    <button class="big" id="qStay">▶️ Jatka pelaamista</button>
    <button class="big2" id="qQuit">🚪 Lopeta peli</button></div>`);
  $('#qStay').onclick = () => { hideScreen(); armTrap(); };
  $('#qQuit').onclick = () => { saveGame(); quitting = true; location.reload(); };
}

// ================= RUUDUT =================
function showScreen(html) { $('#screen').innerHTML = html; $('#screen').classList.add('show'); }
function hideScreen() { $('#screen').classList.remove('show'); $('#screen').innerHTML = ''; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let lastStage = '', lastErr = '';
try { lastStage = localStorage.getItem('ks_stage') || ''; lastErr = localStorage.getItem('ks_err') || ''; localStorage.removeItem('ks_stage'); localStorage.removeItem('ks_err'); } catch (e) {}
function showMenu() {
  showScreen(`<div class="card">
    <h1>🏰 Kyläsankarit</h1>
    <p class="sub">Rakentakaa kylät yhdessä ja voittakaa rosvot!</p>
    <label class="lbl">Sinun nimesi<input id="nm" maxlength="12" placeholder="esim. Aino" value="${esc(myName)}"></label>
    <div class="opt"><span>Vaikeus</span><div class="chips">${Object.entries(DIFF).map(([k, d]) => `<button data-d="${k}">${d.e} ${d.n}</button>`).join('')}</div></div>
    <div class="opt"><span>Pelityyppi</span><div class="chips">${Object.entries(GMODES).map(([k, d]) => `<button data-g="${k}">${d.e} ${d.n}</button>`).join('')}</div><small class="gmhelp" id="gmh"></small></div>
    <div class="opt"><span>Kartta</span><div class="chips">${Object.entries(MAPS).map(([k, d]) => `<button data-m="${k}">${d.e} ${d.n}</button>`).join('')}<button data-m="random">🎲 Arvonta</button></div></div>
    ${resumeHtml()}
    ${window.ARTIFACT_BUILD ? `<button class="big" id="mSolo">🎮 Pelaa yksin</button>
    <p class="small" style="text-align:center">Yhteispeli (2–4 pelaajaa) toimii pelin omassa nettiosoitteessa, ei tässä esikatselussa.</p>
    <button class="big2" id="mHelp">❓ Ohjeet</button>` : `<button class="big" id="mHost">🏰 Luo uusi peli</button>
    <button class="big blue" id="mJoin">🔑 Liity kaverin peliin</button>
    <div class="row"><button class="big2" id="mSolo">🎮 Pelaa yksin</button><button class="big2" id="mHelp">❓ Ohjeet</button></div>`}
    ${lastStage ? `<p class="warn">⚠️ Edellinen käynnistys jäi kesken kohdassa: <b>${esc(lastStage)}</b>${lastErr ? '<br><small>' + esc(lastErr.slice(0, 160)) + '</small>' : ''}</p>` : ''}
    <p class="disc">Harrastusprojekti: omaan käyttöön tehty testipeli. Peliä ei myydä eikä sillä ole kaupallista tarkoitusta. <span style="opacity:.7">Versio ${MY_VER}</span></p>
  </div>`);
  const setD = d => { diff = d; try { localStorage.setItem('ks_diff', d); } catch (e) {} document.querySelectorAll('[data-d]').forEach(b => b.classList.toggle('on', b.dataset.d === d)); };
  setD(diff);
  document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => setD(b.dataset.d));
  const setM = k => { mapSel = k; try { localStorage.setItem('ks_map', k); } catch (e) {} document.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === k)); };
  setM(MAPS[mapSel] || mapSel === 'random' ? mapSel : 'forest');
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => setM(b.dataset.m));
  const setG = k => { gmSel = k; try { localStorage.setItem('ks_gm', k); } catch (e) {} document.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('on', b.dataset.g === k)); $('#gmh').textContent = k === 'adv' ? 'Iso kartta, kylät ja rosvoleirit satunnaisissa paikoissa. Leirit pitää etsiä itse, eikä hyökkäyksistä varoiteta etukäteen.' : 'Pieni kartta, rosvoleirit oikealla ylhäällä ja laskuri seuraavaan hyökkäykseen.'; };
  setG(gmSel);
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => setG(b.dataset.g));
  const saveName = () => { myName = ($('#nm').value.trim() || '').slice(0, 12); try { localStorage.setItem('ks_name', myName); } catch (e) {} };
  if ($('#mHost')) $('#mHost').onclick = () => { saveName(); if (!myName) myName = 'Pelaaja 1'; showHost(); };
  if ($('#mJoin')) $('#mJoin').onclick = () => { saveName(); if (!myName) myName = 'Pelaaja 2'; showJoin(); };
  $('#mSolo').onclick = () => { saveName(); startSolo(); };
  $('#mHelp').onclick = () => showHelp(false);
  if ($('#mResume')) $('#mResume').onclick = () => { const o = loadSave(); if (o) resumeSaved(o); else showMenu(); };
  if ($('#mRejoin')) $('#mRejoin').onclick = () => { saveName(); const j = loadJoin(); if (!j) return showMenu(); showJoin(); $('#jc').value = j.code; $('#jGo').click(); };
}
let hostReady = false;
function showHost() {
  showScreen(`<div class="card"><h2>🏰 Uusi peli</h2>
    <p>Kerro tämä koodi kavereille (1–3 kaveria):</p><div class="code" id="hcode">…</div>
    <p class="small" style="text-align:center">${GMODES[gmSel].e} ${GMODES[gmSel].n} · ${DIFF[diff] ? DIFF[diff].e + ' ' + DIFF[diff].n : ''} · ${MAPS[mapSel] ? MAPS[mapSel].e + ' ' + MAPS[mapSel].n : '🎲 Arvottu kartta'}</p>
    <p class="small">Kaverit painavat omalla puhelimellaan <b>🔑 Liity kaverin peliin</b> ja kirjoittavat koodin.</p>
    <p id="hstat" class="stat">⏳ Avataan peliä…</p>
    <div id="hlist"></div>
    <button class="big" id="hStart" disabled>▶️ Aloita peli</button>
    <button class="big2" id="hBack">⬅ Takaisin</button></div>`);
  $('#hBack').onclick = () => location.reload();
  $('#hStart').onclick = () => { if (hostReady) startHost(); };
  hostListen(randCode(), {
    ready: code => { hostCode = code; hostReady = true; $('#hcode').textContent = code; updateLobby(); },
    err: e => { const el = $('#hstat'); if (el) el.textContent = '😕 Yhteys palvelimeen ei onnistunut (' + e + '). Tarkista netti ja yritä uudelleen.'; else console.warn('peer server', e); },
  });
}
function updateLobby() {
  const st = $('#hstat'), l = $('#hlist'), b = $('#hStart'); if (!st || !hostReady) return;
  const n = Net.clients.length;
  st.textContent = n ? '✅ Mukana ' + (n + 1) + ' pelaajaa' + (n < MAXP - 1 ? ' – lisää voi vielä liittyä' : ' (täynnä)') : '⏳ Odotetaan kavereita…';
  l.innerHTML = lobbyHtml(lobbyList());
  b.disabled = false;
  b.textContent = n ? '▶️ Aloita peli (' + (n + 1) + ' pelaajaa)' : '▶️ Aloita yksin';
}
function showJoin() {
  showScreen(`<div class="card"><h2>🔑 Liity peliin</h2>
    <p>Kirjoita kaverin näytöllä näkyvä koodi:</p>
    <input id="jc" class="codein" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="1234" autocomplete="off">
    <p id="jstat" class="stat"></p>
    <button class="big blue" id="jGo">Liity ➜</button>
    <button class="big2" id="jBack">⬅ Takaisin</button></div>`);
  $('#jBack').onclick = () => location.reload();
  const go = () => {
    const code = $('#jc').value.replace(/\D/g, '');
    if (code.length !== 4) { $('#jstat').textContent = 'Koodissa on 4 numeroa.'; return; }
    $('#jstat').textContent = '⏳ Yhdistetään…'; $('#jGo').disabled = true;
    joinGame(code, joinCallbacks());
  };
  $('#jGo').onclick = go;
  $('#jc').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  setTimeout(() => { const el = $('#jc'); if (el) el.focus(); }, 100);
}
let reconnTries = 0;
function joinCallbacks() {
  return {
    open: () => { const s = $('#jstat'); if (s) s.textContent = '✅ Yhdistetty! Odotetaan että peli alkaa…'; $('#lag').style.display = 'none'; },
    err: e => {
      const t = e === 'notfound' ? '😕 Peliä ei löytynyt. Tarkista koodi.' : e === 'timeout' ? '😕 Yhdistäminen kesti liian kauan. Yritä uudelleen.' : '😕 Yhteysvirhe (' + e + ')';
      const s = $('#jstat'); if (s) { s.textContent = t; const b = $('#jGo'); if (b) b.disabled = false; } else toast(t);
    },
    closed: () => {
      if (!V) { const s = $('#jstat'); if (s) s.textContent = '📴 Yhteys katkesi.'; return; }
      $('#lag').style.display = 'flex';
      // yritetään automaattisesti uudelleen muutaman sekunnin välein
      if (reconnTries < 20 && V.status === 'play') { reconnTries++; setTimeout(() => { if ($('#lag').style.display === 'flex') joinGame(joinCode, joinCallbacks()); }, 4000); }
    },
  };
}
$('#bReconnect').onclick = () => { if (joinCode) { toast('🔌 Yhdistetään uudelleen…'); joinGame(joinCode, joinCallbacks()); } };

function showHelp(inGame) {
  showScreen(`<div class="card help"><h2>❓ Näin pelaat</h2>
  <p>🎯 <b>Tavoite:</b> Rakentakaa kylät, keräkää tavaraa, kouluttakaa sotilaita ja tuhotkaa kaikki <b>rosvoleirit</b> ☠️. Rosvot hyökkäävät välillä kyliin, joten puolustakaa toisianne!</p>
  <h3>Aloita näin</h3>
  <p>👆 <b>Valitse:</b> napauta omaa hahmoa. <b>Tuplanapautus</b> valitsee kaikki samanlaiset. Kun <b>pidät sormea hetken paikallaan</b> ja vedät, saat valittua monta kerralla. Valinta poistuu, kun napautat hahmoa uudestaan.</p>
  <p>🌲 <b>Kerää:</b> valitse kyläläinen ja napauta puuta 🌲, marjoja 🫐, kultaa 🪙, peltoa 🌾 tai hyppiviä kaloja 🐟 rannassa. Kyläläinen kantaa kerralla 10 ja vie ne kylätaloon tai varastoon.</p>
  <p>🔨 <b>Rakenna:</b> valitse kyläläinen → paina rakennusta alhaalta → napauta paikka kartalta → ✅.</p>
  <p>🏠 <b>Talot:</b> jokainen talo antaa tilaa 5 uudelle hahmolle. Rakenna taloja ajoissa, muuten väki loppuu kesken.</p>
  <p>🏰 <b>Kouluta:</b> napauta kylätaloa, kasarmia tai tallia ja paina hahmon kuvaa. <b>Pitkä painallus</b> kouluttaa viisi kerralla.</p>
  <p>💤 <b>Laiskat</b>-nappi näyttää kyläläisen, jolla ei ole töitä.</p>
  <p>🖐️ <b>Kartta:</b> vedä sormella = liiku. Kaksi sormea = zoomaa. Pikkukarttaa napauttamalla hyppäät sinne.</p>
  <h3>Puolustus ja taistelu</h3>
  <p>⚔️ <b>Taistele:</b> paina ⚔️-nappia (valitsee kaikki sotilaat) ja napauta rosvoa tai leiriä.</p>
  <p>🪵 <b>Aita ja portti:</b> valitse kyläläinen → Aita → napauta aidan alku ja loppu → ✅. Rosvot joutuvat kiertämään aidan tai rikkomaan sen. Portista pääsevät vain omat ja kavereiden hahmot. Portin voi rakentaa valmiin aidan päälle (↻ kääntää sitä).</p>
  <p>🔧 <b>Korjaa:</b> jos rosvot rikkovat rakennuksen, napauta rakennusta ja paina <b>🔧 Korjaa</b>. Korjaaminen maksaa vähän puuta.</p>
  <p class="small">Vinkki: jousimiehet 🏹 ovat hyviä rosvoja vastaan, ja ratsumiehet 🐎 saavat kiinni rosvojousimiehet.</p>
  <h3>Pelityypit</h3>
  <p>⚡ <b>Pikapeli:</b> pieni kartta. Rosvoleirit ovat oikeassa yläkulmassa, ja yläpalkki näyttää ajan seuraavaan hyökkäykseen.</p>
  <p>🗺️ <b>Seikkailu:</b> iso kartta, jossa leirit ovat piilossa. Valitse sotilaita ja paina <b>🔭 Tiedustele</b>, niin ne lähtevät etsimään. Hyökkäyksistä ei varoiteta etukäteen, mutta peli kertoo, mistä suunnasta rosvot tulevat.</p>
  <h3>Kun kylä kasvaa</h3>
  <p>📦 <b>Varasto:</b> jos metsä tai kulta on kaukana, rakenna varasto sen viereen. Silloin tavaraa kertyy paljon nopeammin.</p>
  <p>🏘️ <b>Lisää kylätaloja:</b> kylätaloja voi rakentaa lisää, jolloin kyläläisiä voi kouluttaa monessa paikassa. Koti-nappi kiertää niiden välillä.</p>
  <p>🪓 <b>Pura:</b> napauta omaa rakennusta tai aitaa ja paina Pura. Valmiista saa puolet hinnasta takaisin, keskeneräisestä kaiken. Aidalle on myös <b>Koko rivi</b>.</p>
  <h3>Yhteispeli ja muuta</h3>
  <p>👫 <b>Yhteispeli:</b> 1–4 pelaajaa. Yksi luo pelin ja muut liittyvät koodilla. Rosvot hyökkäävät vuorotellen jokaisen kylään.</p>
  <p>🎁 Voit antaa kavereille tavaraa lahjaksi.</p>
  <p>⏸ <b>Tauko</b> pysäyttää pelin kaikilta. Taukoruudusta löytyy myös <b>🚪 Lopeta peli</b>.</p>
  <p>↩️ <b>Jatka myöhemmin:</b> peli tallentuu itsestään. Avaa peli uudestaan ja paina <b>▶️ Jatka peliä</b>. Kaverit pääsevät takaisin napista <b>🔌 Palaa peliin</b>.</p>
  <p>🎵 Äänipainike vaihtaa: musiikki ja äänet → vain äänet → hiljaa.</p>
  <button class="big" id="hClose">${inGame ? 'Takaisin peliin' : '⬅ Takaisin'}</button></div>`);
  $('#hClose').onclick = () => inGame ? hideScreen() : showMenu();
}
function showEnd() {
  clearSaves();
  const won = V.status === 'won';
  showScreen(`<div class="card end"><h1>${won ? '🎉 VOITTO!' : '😢 Voi ei…'}</h1>
  <p>${won ? 'Te tuhositte kaikki rosvoleirit! Olette oikeita kyläsankareita! 🏆' : 'Rosvot valtasivat kylät. Yrittäkää uudelleen – rakentakaa enemmän sotilaita ja torneja!'}</p>
  <p class="small">Peliaika ${fmt(V.time)} · Rosvoaaltoja ${V.wave.n}</p>
  <button class="big" id="eNew">🔄 Uusi peli</button></div>`);
  if (won) beep('win');
  $('#eNew').onclick = () => location.reload();
}

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'client' && performance.now() - lastSnapRecv > 4000) $('#lag').style.display = 'flex'; });
resize();
showMenu();
requestAnimationFrame(frame);
