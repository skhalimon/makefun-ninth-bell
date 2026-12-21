// audio.js — every sound is synthesized with WebAudio. No files, no network.
let ctx = null;
let master = null;

function ensure() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, { type = "sine", dur = 0.15, gain = 0.2, delay = 0, slide = null } = {}) {
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.08, gain = 0.15, delay = 0, freq = 1800 } = {}) {
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const filter = ac.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = freq; filter.Q.value = 0.9;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

const bell = (freq, delay = 0, gain = 0.22) => {
  tone(freq, { dur: 1.6, gain, delay });
  tone(freq * 2.76, { dur: 0.7, gain: gain * 0.35, delay });
  tone(freq * 5.4, { dur: 0.25, gain: gain * 0.12, delay });
};

export const sfx = {
  click()   { noise({ dur: 0.04, gain: 0.12, freq: 2600 }); tone(620, { type: "triangle", dur: 0.05, gain: 0.06 }); },
  pickup()  { tone(880, { type: "triangle", dur: 0.12, gain: 0.14 }); tone(1318, { type: "triangle", dur: 0.18, gain: 0.12, delay: 0.07 }); },
  unlock()  { noise({ dur: 0.06, gain: 0.2, freq: 900 }); tone(196, { type: "square", dur: 0.09, gain: 0.08, delay: 0.05 }); tone(392, { type: "triangle", dur: 0.22, gain: 0.14, delay: 0.12 }); },
  deny()    { tone(160, { type: "square", dur: 0.14, gain: 0.07 }); tone(150, { type: "square", dur: 0.16, gain: 0.07, delay: 0.1 }); },
  beep()    { tone(1174, { type: "sine", dur: 0.09, gain: 0.12 }); },
  buzz()    { tone(110, { type: "sawtooth", dur: 0.35, gain: 0.12 }); tone(116, { type: "sawtooth", dur: 0.35, gain: 0.1 }); },
  power()   { tone(220, { type: "sawtooth", dur: 0.3, gain: 0.05, slide: 880 }); tone(1760, { dur: 0.2, gain: 0.08, delay: 0.28 }); },
  safe()    { noise({ dur: 0.12, gain: 0.22, freq: 500 }); bell(659, 0.1, 0.16); bell(988, 0.28, 0.14); },
  dial()    { noise({ dur: 0.05, gain: 0.16, freq: 1400 }); tone(440, { type: "triangle", dur: 0.07, gain: 0.08 }); },
  hint()    { bell(1568, 0, 0.1); },
  creak()   { tone(90, { type: "sawtooth", dur: 0.5, gain: 0.05, slide: 140 }); },
  win()     { [523, 659, 784, 1046].forEach((f, i) => bell(f, i * 0.22, 0.2)); bell(1318, 0.95, 0.24); },
  start()   { bell(392, 0, 0.18); bell(587, 0.35, 0.14); },
};
