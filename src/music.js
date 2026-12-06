'use strict';
// ================= MUSIIKKI JA ÄÄNET =================
// Kaikki äänet syntyvät Web Audiolla koodista: ei äänitiedostoja eikä tekijänoikeusongelmia.
// Kylässä soi "Kylän aamu" (luuttu, matto, huilu). Kun vihollisia näkyy, kuuluu torvimerkki ja
// "Rumpujen kutsu" alkaa. Kun taistelu on ohi, palataan pehmeästi kylämusiikkiin.
const Snd = {
  ac: null, master: null, music: null, sfx: null, verb: null, nb: null,
  mode: 2,            // 2 = musiikki ja äänet, 1 = vain äänet, 0 = hiljaa
  cur: null, want: 'calm', battleUntil: 0, amb: null,
};
try { const v = localStorage.getItem('ks_sound'); if (v !== null) Snd.mode = +v; } catch (e) {}

function sndInit() {
  if (Snd.ac) { if (Snd.ac.state === 'suspended' && !document.hidden) Snd.ac.resume(); return Snd.ac; }
  try {
    const AC = new (window.AudioContext || window.webkitAudioContext)();
    Snd.ac = AC;
    Snd.master = AC.createGain(); Snd.master.gain.value = 0.8; Snd.master.connect(AC.destination);
    Snd.music = AC.createGain(); Snd.music.gain.value = Snd.mode === 2 ? 0.55 : 0; Snd.music.connect(Snd.master);
    Snd.sfx = AC.createGain(); Snd.sfx.gain.value = Snd.mode >= 1 ? 1 : 0; Snd.sfx.connect(Snd.master);
    const v = AC.createConvolver(), len = AC.sampleRate * 2.2, buf = AC.createBuffer(2, len, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    v.buffer = buf; const vg = AC.createGain(); vg.gain.value = 0.3; v.connect(vg).connect(Snd.music); Snd.verb = v;
  } catch (e) { Snd.ac = null; }
  return Snd.ac;
}
function sndSetMode(m) {
  Snd.mode = m; try { localStorage.setItem('ks_sound', m); } catch (e) {}
  if (!Snd.ac) return;
  const t = Snd.ac.currentTime;
  Snd.music.gain.setTargetAtTime(m === 2 ? 0.55 : 0, t, 0.2);
  Snd.sfx.gain.setTargetAtTime(m >= 1 ? 1 : 0, t, 0.1);
  if (m === 2) { if (!Snd.cur) musicPlay(Snd.want); ambience(true); } else { musicStop(0.5); ambience(false); }
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function noiseSrc() {
  const AC = Snd.ac;
  if (!Snd.nb) { Snd.nb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = Snd.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(); s.buffer = Snd.nb; return s;
}
function env(gn, t, a, peak, d) { gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(peak, t + a); gn.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function bus(dst, wet) { const AC = Snd.ac, g = AC.createGain(); g.connect(dst); if (wet) { const w = AC.createGain(); w.gain.value = wet; g.connect(w); w.connect(Snd.verb); } return g; }

// ---- soittimet ----
const INS = {
  pluck(d, m, t, v = .09, len = 1.2) { const AC = Snd.ac, f = mtof(m), o = AC.createOscillator(), o2 = AC.createOscillator(), lp = AC.createBiquadFilter(), gn = AC.createGain(); o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f / 2; lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(700, t + len); env(gn, t, .005, v, len); o.connect(lp); o2.connect(lp); lp.connect(gn).connect(d); o.start(t); o2.start(t); o.stop(t + len + .1); o2.stop(t + len + .1); },
  pad(d, ms, t, dur, v = .03) { const AC = Snd.ac; for (const m of ms) for (const det of [-7, 7]) { const o = AC.createOscillator(), lp = AC.createBiquadFilter(), gn = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; lp.type = 'lowpass'; lp.frequency.value = 900; gn.gain.setValueAtTime(.0001, t); gn.gain.linearRampToValueAtTime(v / ms.length, t + 1.2); gn.gain.setValueAtTime(v / ms.length, t + Math.max(1.3, dur - 1)); gn.gain.linearRampToValueAtTime(.0001, t + dur + .5); o.connect(lp).connect(gn).connect(d); o.start(t); o.stop(t + dur + .6); } },
  flute(d, m, t, dur, v = .05) { const AC = Snd.ac, o = AC.createOscillator(), lfo = AC.createOscillator(), lg = AC.createGain(), gn = AC.createGain(); o.type = 'sine'; o.frequency.value = mtof(m); lfo.frequency.value = 5.2; lg.gain.value = mtof(m) * .006; lfo.connect(lg).connect(o.frequency); gn.gain.setValueAtTime(.0001, t); gn.gain.linearRampToValueAtTime(v, t + .09); gn.gain.setValueAtTime(v, t + dur * .8); gn.gain.linearRampToValueAtTime(.0001, t + dur); o.connect(gn).connect(d); o.start(t); lfo.start(t); o.stop(t + dur + .05); lfo.stop(t + dur + .05); },
  bass(d, m, t, dur, v = .14) { const AC = Snd.ac, o = AC.createOscillator(), lp = AC.createBiquadFilter(), gn = AC.createGain(); o.type = 'triangle'; o.frequency.value = mtof(m); lp.type = 'lowpass'; lp.frequency.value = 500; env(gn, t, .01, v, dur); o.connect(lp).connect(gn).connect(d); o.start(t); o.stop(t + dur + .1); },
  drum(d, f, t, v = .5, dec = .45) { const AC = Snd.ac, o = AC.createOscillator(), gn = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 2.4, t); o.frequency.exponentialRampToValueAtTime(f, t + .12); env(gn, t, .003, v, dec); o.connect(gn).connect(d); o.start(t); o.stop(t + dec + .05); const n = noiseSrc(), bp = AC.createBiquadFilter(), ng = AC.createGain(); bp.type = 'bandpass'; bp.frequency.value = f * 6; env(ng, t, .002, v * .25, .06); n.connect(bp).connect(ng).connect(d); n.start(t); n.stop(t + .1); },
  snare(d, t, v = .14) { const AC = Snd.ac, n = noiseSrc(), hp = AC.createBiquadFilter(), gn = AC.createGain(); hp.type = 'highpass'; hp.frequency.value = 1400; env(gn, t, .002, v, .16); n.connect(hp).connect(gn).connect(d); n.start(t); n.stop(t + .2); },
  brass(d, ms, t, dur, v = .1) { const AC = Snd.ac; for (const m of ms) for (const det of [-5, 5]) { const o = AC.createOscillator(), lp = AC.createBiquadFilter(), gn = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(2200, t + .08); lp.frequency.exponentialRampToValueAtTime(800, t + dur); gn.gain.setValueAtTime(.0001, t); gn.gain.linearRampToValueAtTime(v / ms.length, t + .05); gn.gain.setValueAtTime(v / ms.length, t + dur * .7); gn.gain.linearRampToValueAtTime(.0001, t + dur); o.connect(lp).connect(gn).connect(d); o.start(t); o.stop(t + dur + .05); } },
};

// ---- kappaleet ----
const SONGS = {
  calm: { // Kylän aamu: A-molli, 76 bpm
    bpm: 76, spb: 2, len: 128,
    play(s, t, d, sd) {
      const ch = [[57, 60, 64, 0], [53, 57, 60, 1], [48, 52, 55, 1], [55, 59, 62, 1]][Math.floor(s / 16) % 4];
      const r = ch[0], tones = [r, r + 7, r + 12, r + (ch[3] ? 16 : 15)], pat = [0, 1, 2, 3, 2, 1, 0, 1];
      INS.pluck(d, tones[pat[s % 8]], t, .085);
      if (s % 16 === 0) { INS.pad(d, ch.slice(0, 3).map(m => m + 12), t, sd * 16, .028); INS.bass(d, r - 12, t, sd * 6, .11); }
      if (s % 16 === 8) INS.bass(d, r - 5, t, sd * 6, .07);
      const mel = { 64: [76, 3], 67: [74, 1], 68: [72, 2], 70: [69, 2], 72: [72, 3], 75: [76, 1], 76: [79, 2], 78: [76, 6], 96: [81, 3], 99: [79, 1], 100: [76, 2], 102: [74, 2], 104: [72, 4], 108: [74, 2], 110: [71, 2], 112: [69, 8] }[s];
      if (mel) INS.flute(d, mel[0], t, sd * mel[1], .045);
    },
  },
  battle: { // Rumpujen kutsu: D-molli, 112 bpm
    bpm: 112, spb: 4, len: 64,
    play(s, t, d, sd) {
      const b = s % 16, bar = Math.floor(s / 16) % 4;
      if ([0, 3, 6, 8, 11, 14].includes(b)) INS.drum(d, 62, t, b === 0 ? .55 : .38);
      if (b === 4 || b === 12) INS.drum(d, 98, t, .32, .3);
      if (bar === 3 && b >= 12) INS.drum(d, 120 - (b - 12) * 10, t, .28, .25);
      if (bar >= 2 && (b === 4 || b === 12)) INS.snare(d, t, .12);
      if (s % 2 === 0) INS.bass(d, [38, 38, 41, 38, 36, 38, 33, 36][(s / 2) % 8], t, sd * 1.8, .14);
      if (b === 0) INS.pad(d, [[50, 53, 57], [46, 50, 53], [48, 52, 55], [50, 53, 57]][bar].map(m => m + 12), t, sd * 16, .036);
    },
  },
};
function musicStop(fade = 1.5) {
  const c = Snd.cur; if (!c) return; Snd.cur = null; clearInterval(c.iv);
  try { c.gain.gain.setTargetAtTime(.0001, Snd.ac.currentTime, fade / 4); } catch (e) {}
  setTimeout(() => { try { c.gain.disconnect(); } catch (e) {} }, fade * 1000 + 800);
}
function musicPlay(id, fade = 2) {
  if (!Snd.ac || Snd.mode !== 2) return;
  if (Snd.cur && Snd.cur.id === id) return;
  musicStop(1.5);
  const AC = Snd.ac, song = SONGS[id], gain = AC.createGain();
  gain.gain.setValueAtTime(.0001, AC.currentTime); gain.gain.linearRampToValueAtTime(1, AC.currentTime + fade); gain.connect(Snd.music);
  const d = bus(gain, .3), sd = 60 / song.bpm / song.spb;
  const c = { id, gain, step: 0, next: AC.currentTime + .1 };
  c.iv = setInterval(() => {
    if (document.hidden) { c.next = Snd.ac.currentTime + .1; return; }
    while (c.next < AC.currentTime + .3) { song.play(c.step % song.len, c.next, d, sd); c.next += sd; c.step++; }
  }, 50);
  Snd.cur = c;
}
function sting() {
  if (!Snd.ac || Snd.mode !== 2) return;
  const d = bus(Snd.music, .3), t = Snd.ac.currentTime + .05;
  INS.brass(d, [52, 59, 64], t, .35, .13); INS.brass(d, [55, 62, 67], t + .4, .8, .13); INS.drum(d, 55, t, .5); INS.drum(d, 55, t + .4, .5);
}
// Luonnon äänet: tuuli ja satunnaiset linnut
function ambience(on) {
  if (!on || !Snd.ac) { if (Snd.amb) { clearInterval(Snd.amb.iv); try { Snd.amb.wind.stop(); Snd.amb.lfo.stop(); } catch (e) {} Snd.amb = null; } return; }
  if (Snd.amb) return;
  const AC = Snd.ac, d = bus(Snd.music, .2);
  const n = noiseSrc(); n.loop = true; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
  const wg = AC.createGain(); wg.gain.value = .03; const lfo = AC.createOscillator(), lfg = AC.createGain(); lfo.frequency.value = .08; lfg.gain.value = .02;
  lfo.connect(lfg).connect(wg.gain); n.connect(lp).connect(wg).connect(d); n.start(); lfo.start();
  const chirp = () => {
    if (document.hidden || Snd.want === 'battle') return;
    const t = AC.currentTime + .05, k = 2 + Math.floor(Math.random() * 3), base = 2600 + Math.random() * 1400;
    for (let i = 0; i < k; i++) { const o = AC.createOscillator(), gn = AC.createGain(), tt = t + i * .11; o.type = 'sine'; o.frequency.setValueAtTime(base, tt); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * .4), tt + .07); env(gn, tt, .01, .035, .07); o.connect(gn).connect(d); o.start(tt); o.stop(tt + .1); }
  };
  Snd.amb = { wind: n, lfo, iv: setInterval(() => { if (Math.random() < .4) chirp(); }, 1500) };
}
// Kutsutaan kerran sekunnissa: onko taistelu käynnissä (vihollisia näkyvissä)?
function musicUpdate(battleNow) {
  if (!Snd.ac || Snd.mode !== 2) return;
  const now = performance.now();
  if (battleNow) Snd.battleUntil = now + 8000;
  const want = now < Snd.battleUntil ? 'battle' : 'calm';
  if (want !== Snd.want) { Snd.want = want; if (want === 'battle') { sting(); setTimeout(() => musicPlay('battle', .6), 700); } else musicPlay('calm', 4); }
  else if (!Snd.cur) musicPlay(want);
}
// Ensimmäinen kosketus pelissä käynnistää äänet (selaimet vaativat käyttäjän toiminnon)
function soundStart() {
  if (!sndInit()) return;
  if (Snd.mode === 2) { if (!Snd.cur) musicPlay(Snd.want, 3); ambience(true); }
}
document.addEventListener('visibilitychange', () => {
  if (!Snd.ac) return;
  if (document.hidden) Snd.ac.suspend(); else Snd.ac.resume();
});
