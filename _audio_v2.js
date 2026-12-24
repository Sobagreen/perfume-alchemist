// ============================================================================
// _audio_v2.js — richer procedural audio engine for parfume.html
// Web Audio API, no external assets, everything synthesized.
//
// Drop-in replacement for the "ЗВУК" section. Keeps the same public API
// (initAudio, tone, hiss, pluckNote, chime) and adds:
//   startAmbient, stopAmbient, startSimmer, stopSimmer,
//   fillArpeggio, burstSound
//
// ES module — integrate via `import * as SFX from './_audio_v2.js'`,
// <script type="module">, or paste the body (minus `export`) back into
// the single-file game.
// ============================================================================

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

let AC = null;          // AudioContext
let master = null;      // master gain
let comp = null;        // glue compressor (master -> comp -> destination)
let noiseBuf = null;    // shared 1s white-noise buffer

// Module-level state for the two long-running voices.
let ambient = null;     // { gain, filter, oscs:[], lfo, lfoDepth }
let simmer  = null;     // { gain, src, filter, filterLfo, filterLfoDepth, blipTimer }

const PENTA = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.5];

const ensure = () => {
  if (!AC) initAudio();
  if (AC && AC.state === 'suspended') AC.resume();
  return !!AC;
};

export function initAudio() {
  if (AC) {
    if (AC.state === 'suspended') AC.resume();
    return;
  }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  master = AC.createGain();
  master.gain.value = 0.55;

  // Gentle glue compressor so a burst of simultaneous notes stays musical.
  comp = AC.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 20;
  comp.ratio.value = 3;
  comp.attack.value = 0.003;
  comp.release.value = 0.25;

  master.connect(comp);
  comp.connect(AC.destination);

  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

// ---------------------------------------------------------------------------
// Core voice: a single enveloped oscillator. Signature-compatible with the
// original, with a slightly softer attack for a more "expensive" feel.
// ---------------------------------------------------------------------------
export function tone(freq, { type = 'sine', dur = 0.25, vol = 0.5, slide = 0, attack = 0.004 } = {}) {
  if (!ensure()) return;
  const t = AC.currentTime;
  const o = AC.createOscillator();
  const g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

// ---------------------------------------------------------------------------
// Filtered noise puff. Signature-compatible with the original.
// ---------------------------------------------------------------------------
export function hiss(dur = 0.6, vol = 0.2, lo = 1800, hi = 9000) {
  if (!ensure()) return;
  const t = AC.currentTime;
  const src = AC.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = AC.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime((lo + hi) / 2, t);
  f.Q.value = 0.7;
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + dur + 0.05);
}

// ---------------------------------------------------------------------------
// Internal: a "bell" voice — fundamental plus two inharmonic partials, each
// with its own exponential decay. Used by pluckNote, chime and fillArpeggio.
// ---------------------------------------------------------------------------
function bell(freq, { vol = 0.3, dur = 0.8, when = 0, partials = [2.0, 2.76] } = {}) {
  const t = AC.currentTime + when;
  const stack = [{ ratio: 1, vol: vol }, ...partials.map(r => ({ ratio: r, vol: vol * 0.35 }))];
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(master);

  for (const p of stack) {
    const o = AC.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq * p.ratio;
    // slight downward pitch bend = glass/water feel
    o.frequency.exponentialRampToValueAtTime(freq * p.ratio * 0.995, t + dur);
    const pg = AC.createGain();
    pg.gain.value = p.vol;
    o.connect(pg);
    pg.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

// ---------------------------------------------------------------------------
// pluckNote — crystal/glass "plink". A short bell transient with a glassy
// overtone plus a high-passed noise tick; pitch rises with `idx`.
// ---------------------------------------------------------------------------
export function pluckNote(idx, vol = 0.4) {
  if (!ensure()) return;
  const f = PENTA[clamp(idx, 0, PENTA.length - 1)];

  // Glassy body: fundamental + inharmonic partials, short decay.
  bell(f, { vol, dur: 0.34, partials: [2.0, 2.76, 5.4] });

  // High-frequency "tick" for the initial attack.
  const t = AC.currentTime;
  const src = AC.createBufferSource();
  src.buffer = noiseBuf;
  const hpf = AC.createBiquadFilter();
  hpf.type = 'highpass';
  hpf.frequency.value = 5000;
  const g = AC.createGain();
  g.gain.setValueAtTime(0.08, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  src.connect(hpf);
  hpf.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + 0.06);
}

// ---------------------------------------------------------------------------
// chime — a soft bell arpeggio (kept 4 notes for compatibility, now richer).
// ---------------------------------------------------------------------------
export function chime() {
  if (!ensure()) return;
  [PENTA[0], PENTA[2], PENTA[4], PENTA[7]].forEach((f, i) => {
    bell(f, { vol: 0.22, dur: 0.7, when: i * 0.09 });
  });
}

// ---------------------------------------------------------------------------
// startAmbient — a soft evolving pad: 3 detuned oscillators through a
// lowpass filter, with a slow LFO breathing on the gain.
// ---------------------------------------------------------------------------
export function startAmbient() {
  if (!ensure()) return;
  if (ambient) stopAmbient();

  const t = AC.currentTime;

  const gain = AC.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.16, t + 3.0); // fade in slowly

  const filter = AC.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 700;
  filter.Q.value = 0.5;

  // Three detuned oscillators -> one rich, slow-beating pad.
  const base = 130.81; // C3
  const specs = [
    { type: 'sine', freq: base, detune: 0 },
    { type: 'triangle', freq: base, detune: +6 },
    { type: 'triangle', freq: base * 1.5, detune: -8 },
  ];
  const oscs = specs.map(s => {
    const o = AC.createOscillator();
    o.type = s.type;
    o.frequency.value = s.freq;
    o.detune.value = s.detune;
    return o;
  });

  // Slow LFO breathing on the pad's gain.
  const lfo = AC.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoDepth = AC.createGain();
  lfoDepth.gain.value = 0.05;

  const lfoTarget = AC.createGain();
  lfoTarget.gain.value = 0.11; // resting level; LFO swings around it

  lfo.connect(lfoDepth);
  lfoDepth.connect(lfoTarget.gain);

  for (const o of oscs) o.connect(lfoTarget);
  lfoTarget.connect(filter);
  filter.connect(gain);
  gain.connect(master);

  for (const o of oscs) o.start(t);
  lfo.start(t);

  ambient = { gain, filter, oscs, lfo, lfoDepth };
}

export function stopAmbient() {
  if (!ambient) return;
  const a = ambient;
  ambient = null;
  const t = AC.currentTime;
  a.gain.gain.cancelScheduledValues(t);
  a.gain.gain.setValueAtTime(a.gain.gain.value, t);
  a.gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  const stopAt = t + 1.3;
  for (const o of a.oscs) o.stop(stopAt);
  a.lfo.stop(stopAt);
}

// ---------------------------------------------------------------------------
// startSimmer — a quiet bubbling loop: filtered noise with an LFO wobbling
// the filter (the "boil"), plus periodic tiny sine blips (the bubbles).
// ---------------------------------------------------------------------------
export function startSimmer() {
  if (!ensure()) return;
  if (simmer) stopSimmer();

  const t = AC.currentTime;

  const gain = AC.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.09, t + 0.8);

  const filter = AC.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 450;
  filter.Q.value = 1.2;

  // Looping noise -> filter -> gain -> master.
  const src = AC.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  src.playbackRate.value = 0.7;

  // LFO wobbles the filter cutoff to make the noise "boil".
  const filterLfo = AC.createOscillator();
  filterLfo.type = 'sine';
  filterLfo.frequency.value = 0.6;
  const filterLfoDepth = AC.createGain();
  filterLfoDepth.gain.value = 220;
  filterLfo.connect(filterLfoDepth);
  filterLfoDepth.connect(filter.frequency);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t);
  filterLfo.start(t);

  // Periodic tiny sine "bubbles" at random-ish intervals.
  const blip = () => {
    if (!simmer) return;
    const bt = AC.currentTime;
    const b = AC.createOscillator();
    b.type = 'sine';
    b.frequency.setValueAtTime(700 + Math.random() * 900, bt);
    b.frequency.exponentialRampToValueAtTime(1400, bt + 0.04);
    const bg = AC.createGain();
    bg.gain.setValueAtTime(0.0001, bt);
    bg.gain.exponentialRampToValueAtTime(0.05, bt + 0.008);
    bg.gain.exponentialRampToValueAtTime(0.0001, bt + 0.08);
    b.connect(bg);
    bg.connect(master);
    b.start(bt);
    b.stop(bt + 0.1);
  };
  const blipTimer = setInterval(() => {
    blip();
    // occasional double-bubble
    if (Math.random() < 0.25) setTimeout(blip, 60);
  }, 260);

  simmer = { gain, src, filter, filterLfo, filterLfoDepth, blipTimer };
}

export function stopSimmer() {
  if (!simmer) return;
  const s = simmer;
  simmer = null;
  clearInterval(s.blipTimer);
  const t = AC.currentTime;
  s.gain.gain.cancelScheduledValues(t);
  s.gain.gain.setValueAtTime(s.gain.gain.value, t);
  s.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  s.src.stop(t + 0.6);
  s.filterLfo.stop(t + 0.6);
}

// ---------------------------------------------------------------------------
// fillArpeggio — satisfying ascending arpeggio (the "filled" completion).
// ---------------------------------------------------------------------------
export function fillArpeggio() {
  if (!ensure()) return;
  const seq = [0, 2, 4, 7, 9, 12, 14]; // pentatonic ascending, wrapping up an octave+
  seq.forEach((step, i) => {
    const f = PENTA[0] * Math.pow(2, step / 12) * 2; // bright octave
    bell(f, { vol: 0.2, dur: 0.55, when: i * 0.07 });
  });
}

// ---------------------------------------------------------------------------
// burstSound — soft noise thud + descending tone, for overheat burst.
// ---------------------------------------------------------------------------
export function burstSound() {
  if (!ensure()) return;
  const t = AC.currentTime;

  // Soft low thud: lowpass-filtered noise.
  const src = AC.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const lp = AC.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(400, t);
  lp.frequency.exponentialRampToValueAtTime(120, t + 0.35);
  const g = AC.createGain();
  g.gain.setValueAtTime(0.25, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  src.connect(lp);
  lp.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + 0.45);

  // Descending tone sliding away.
  tone(440, { type: 'sawtooth', dur: 0.45, vol: 0.12, slide: -360, attack: 0.006 });
  tone(220, { type: 'sine', dur: 0.5, vol: 0.18, slide: -180, attack: 0.004 });
}
