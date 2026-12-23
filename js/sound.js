// Thistlewake: every sound is made here as it plays. No recordings.
{
const T = TW; let ac, out, wet, wind, sea, on = true, next = 0, step = 0, mood = 'day', root = 0;
const A = T.audio = {};
A.start = () => {
  if (ac) return ac.resume(); const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = on ? .8 : 0; const comp = ac.createDynamicsCompressor(); out.connect(comp).connect(ac.destination);
  const len = ac.sampleRate * 3, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); } const rv = ac.createConvolver(); rv.buffer = ir; wet = ac.createGain(); wet.gain.value = .5; wet.connect(rv).connect(out);
  const nb = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; d[i] = b * 6; } A.noise = nb;
  const bed = (f, q) => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; const l = ac.createBiquadFilter(); l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(l).connect(g).connect(out); s.start(); return { l, g }; }; wind = bed(420, .7); sea = bed(240, .4); next = ac.currentTime + .4;
};
A.mute = v => { on = !v; if (out) out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .1); };
const tone = (f, t, dur, vol, type = 'sine', dest = out, att = .01) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(dest); if (dest === out) g.connect(wet); o.start(t); o.stop(t + dur + .05); return o; };
const hiss = (t, dur, vol, f, q = 1) => { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = A.noise; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(l).connect(g).connect(out); s.start(t, Math.random() * 3); s.stop(t + dur); };
const hz = n => 146.83 * Math.pow(2, n / 12);
const pluck = (n, t, v) => { tone(hz(n), t, 2.2, v, 'triangle'); tone(hz(n) * 2.003, t, 1.1, v * .35); tone(hz(n) * 3, t, .35, v * .16); };
A.fx = {
  step: () => hiss(ac.currentTime, .09, .13, 500 + Math.random() * 300, 1.4),
  lamp: () => [0, 7, 12, 14, 19, 24, 26].forEach((n, i) => { tone(hz(n + 12), ac.currentTime + i * .11, 3.4, .1); tone(hz(n + 24), ac.currentTime + i * .11 + .02, 2, .03); }),
  flare: () => { const t = ac.currentTime; hiss(t, .5, .8, 1900, .6); const o = tone(300, t, .5, .15, 'triangle'); o.frequency.exponentialRampToValueAtTime(1300, t + .25); },
  hurt: () => { const t = ac.currentTime, o = tone(170, t, .5, .32, 'sawtooth'); o.frequency.exponentialRampToValueAtTime(48, t + .4); hiss(t, .25, .6, 300); },
  hit: () => { const t = ac.currentTime; tone(620, t, .3, .13, 'square'); tone(931, t, .5, .1); hiss(t, .12, .6, 2600); },
  windup: () => { const o = tone(90, ac.currentTime, .9, .22, 'sawtooth', out, .5); o.frequency.exponentialRampToValueAtTime(210, ac.currentTime + .8); },
  talk: p => { const t = ac.currentTime; for (let i = 0; i < 4; i++) tone(p * (1 + Math.random() * .35), t + i * .075, .11, .05, 'triangle'); },
  clue: () => [0, 3, 10].forEach((n, i) => pluck(n + 24, ac.currentTime + i * .09, .1)),
  truth: () => [0, 5, 7, 12, 17, 19].forEach((n, i) => pluck(n + 12, ac.currentTime + i * .13, .13)),
  wrong: () => [6, 5, 1, 0].forEach((n, i) => tone(hz(n - 12), ac.currentTime + i * .16, .9, .15, 'triangle')),
  place: () => [0, 7, 14].forEach((n, i) => pluck(n, ac.currentTime + i * .16, .12)),
  snuff: () => { const t = ac.currentTime; hiss(t, 1.6, .35, 760, 9); const o = tone(420, t, 1.6, .035); o.frequency.linearRampToValueAtTime(330, t + 1.5); }
};
A.play = (n, ...a) => { if (ac && on) A.fx[n](...a); };
// A slow generated tune: a drone, a harp that wanders its own scale, and a drum when hunted
const SC = { day: [0, 2, 3, 5, 7, 9, 10], town: [0, 2, 4, 5, 7, 9, 10], night: [0, 2, 3, 5, 7, 8, 10], hunt: [0, 1, 3, 5, 6, 8, 10], end: [0, 2, 4, 7, 9, 11, 12] }; let deg = 4;
A.tick = (m, windy, wet_, place) => {
  if (!ac || ac.state !== 'running') return; mood = m; const t = ac.currentTime; wind.g.gain.setTargetAtTime(.1 + windy * .32, t, 1); wind.l.frequency.setTargetAtTime(330 + 260 * Math.sin(t * .23) + windy * 350, t, .8); sea.g.gain.setTargetAtTime(wet_ * (.4 + .28 * Math.sin(t * .7)), t, .5);
  if (next < t) next = t + .05; const beat = mood === 'hunt' ? .24 : mood === 'night' ? .52 : .4;
  while (next < t + .25) { const s = SC[mood], bar = step % 32, note = d => s[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7) + root;
    if (bar === 0) { root = [0, -2, 5, 3, 0, 7][(place + Math.floor(step / 128)) % 6]; for (const [n, v] of [[note(0) - 12, .1], [note(4) - 12, .06], [note(2), .035], [note(step % 64 ? 5 : 6), .026]]) { tone(hz(n), next, beat * 34, v, 'sine', wet, beat * 9); tone(hz(n) * 1.004, next, beat * 34, v * .6, 'triangle', wet, beat * 12); } }
    if (mood === 'hunt') { if (bar % 4 === 0 || bar % 16 === 11) { const o = tone(78, next, .3, .34); o.frequency.exponentialRampToValueAtTime(42, next + .2); } if (bar % 8 === 5) tone(hz(note(7 + (bar >> 3))), next, .3, .05, 'sawtooth'); }
    else { const phrase = Math.floor(step / 32) % 4 !== 3, dense = mood === 'night' ? .3 : .52; if (phrase && (bar % 8 === 0 || (bar % 2 === 0 && Math.random() < dense))) { deg += [-2, -1, -1, 1, 1, 2, 3, -3][Math.floor(Math.random() * 8)]; if (deg < 2) deg = 4; if (deg > 15) deg = 11; if (bar === 24) deg = Math.round(deg / 7) * 7; pluck(note(deg) + 12, next, .05 + Math.random() * .035); } }
    step++; next += beat * (mood === 'hunt' ? 1 : (step % 2 ? 1.12 : .88)); }
};
}
