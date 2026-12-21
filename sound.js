// „Wer stiehlt mir die Show?“ – Ton & Musik, komplett im Browser erzeugt (Web Audio).
// Keine Dateien, keine Downloads: Effekte und Musik entstehen aus Oszillatoren und Rauschen.
// Der Ton startet erst nach der ersten Berührung (Browser-Regel) und lässt sich oben rechts stummschalten.

const STORE_KEY = "kvl-sound";
let ctx = null;
let master = null;
let sfxBus = null;
let musicBus = null;
let noiseBuf = null;
let unlocked = false;
let enabled = true;
try {
  enabled = localStorage.getItem(STORE_KEY) !== "off";
} catch {
  enabled = true;
}

let musicMode = "";
let musicTimer = 0;
let musicStep = 0;
let musicNextAt = 0;

const AC = () =>
  typeof window === "undefined" ? null : window.AudioContext || window.webkitAudioContext || null;

function ensure() {
  if (ctx) return ctx;
  const C = AC();
  if (!C) return null;
  try {
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = enabled ? 1 : 0;
    master.connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.5;
    sfxBus.connect(master);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.14;
    musicBus.connect(master);
    const len = Math.floor(ctx.sampleRate * 1.2);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  } catch {
    ctx = null;
    return null;
  }
  return ctx;
}

export function isSoundOn() {
  return enabled;
}
export function soundLabel() {
  return enabled ? "🔊 Ton an" : "🔇 Ton aus";
}

// Nach der ersten Berührung aufrufen: weckt den Audio-Kontext und startet wartende Musik.
export function initSound() {
  const c = ensure();
  if (!c) return;
  if (c.state === "suspended") {
    try {
      c.resume().catch(() => {});
    } catch {}
  }
  unlocked = true;
  if (musicMode) startMusicLoop();
}

export function toggleSound() {
  enabled = !enabled;
  try {
    localStorage.setItem(STORE_KEY, enabled ? "on" : "off");
  } catch {}
  const c = ensure();
  if (c && master) {
    try {
      master.gain.setTargetAtTime(enabled ? 1 : 0, c.currentTime, 0.02);
    } catch {
      master.gain.value = enabled ? 1 : 0;
    }
    if (enabled) {
      if (c.state === "suspended") {
        try {
          c.resume().catch(() => {});
        } catch {}
      }
      unlocked = true;
    }
  }
  return enabled;
}

// ---------- Bausteine für Effekte ----------
function beep(freq, dur, type = "square", vol = 0.3, delay = 0, slideTo = 0) {
  const c = ctx;
  if (!c || !sfxBus) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, freq), t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(sfxBus);
  o.start(t);
  o.stop(t + dur + 0.04);
}

function shh(dur, vol = 0.22, delay = 0, freq = 1200, type = "bandpass", sweepTo = 0) {
  const c = ctx;
  if (!c || !sfxBus || !noiseBuf) return;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(Math.max(40, freq), t);
  f.Q.value = 0.8;
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, sweepTo), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(sfxBus);
  src.start(t);
  src.stop(t + dur + 0.04);
}

function arp(notes, step, dur, type = "triangle", vol = 0.24) {
  notes.forEach((f, i) => beep(f, dur, type, vol, i * step));
}

// ---------- Effekte ----------
export function sfx(name) {
  if (!enabled || !unlocked) return;
  const c = ensure();
  if (!c) return;
  switch (name) {
    case "click":
      beep(520, 0.06, "triangle", 0.24, 0, 760);
      break;
    case "pop":
      beep(480, 0.09, "sine", 0.3, 0, 900);
      break;
    case "tick":
      beep(1280, 0.05, "square", 0.09);
      break;
    case "buzz":
      beep(170, 0.55, "sawtooth", 0.28, 0, 115);
      beep(118, 0.55, "square", 0.16, 0.02, 96);
      break;
    case "whoosh":
      shh(0.3, 0.26, 0, 420, "bandpass", 3000);
      break;
    case "reveal":
      beep(96, 0.36, "sine", 0.6, 0, 54);
      shh(0.55, 0.24, 0, 5200, "highpass", 3200);
      beep(880, 0.16, "triangle", 0.18, 0.03, 1240);
      break;
    case "correct":
      arp([523.25, 659.25, 783.99, 1046.5], 0.085, 0.16, "triangle", 0.24);
      break;
    case "wrong":
      beep(330, 0.16, "triangle", 0.24, 0, 300);
      beep(247, 0.18, "triangle", 0.24, 0.14, 220);
      beep(175, 0.3, "triangle", 0.24, 0.3, 140);
      break;
    case "coin":
      beep(1568, 0.07, "triangle", 0.24);
      beep(2093, 0.26, "triangle", 0.2, 0.06);
      break;
    case "drumroll":
      for (let i = 0; i < 24; i++) shh(0.045, 0.1 + i * 0.006, i * 0.045, 1000, "bandpass", 0);
      shh(0.7, 0.26, 1.1, 5200, "highpass", 3600);
      beep(98, 0.4, "sine", 0.5, 1.1, 60);
      break;
    case "duel":
      beep(220, 0.11, "sawtooth", 0.2);
      beep(330, 0.11, "sawtooth", 0.2, 0.11);
      beep(440, 0.2, "sawtooth", 0.22, 0.22);
      shh(0.4, 0.2, 0.22, 5000, "highpass", 3200);
      break;
    case "win":
      arp([523.25, 659.25, 783.99, 1046.5], 0.12, 0.2, "triangle", 0.26);
      [1046.5, 1318.5, 1568].forEach((f) => beep(f, 0.9, "triangle", 0.16, 0.5));
      shh(1.1, 0.2, 0.5, 5600, "highpass", 3000);
      beep(98, 0.5, "sine", 0.4, 0.5, 60);
      break;
    case "teacher":
      arp([392, 523.25, 659.25, 783.99], 0.12, 0.2, "sawtooth", 0.16);
      [783.99, 987.77, 1174.66].forEach((f) => beep(f, 0.85, "triangle", 0.15, 0.5));
      shh(0.9, 0.16, 0.5, 4200, "highpass", 2400);
      break;
    case "react":
      beep(740, 0.07, "sine", 0.16, 0, 1180);
      break;
    default:
      break;
  }
}

// ---------- Musik (leiser Loop, nur auf der großen Bühne: Host und Live-Tafel) ----------
const MUSIC_BPM = { lobby: 96, show: 124, finale: 138 };
const MUSIC_CHORDS = {
  lobby: [
    [130.81, 164.81, 196.0],
    [110.0, 130.81, 164.81],
    [87.31, 110.0, 130.81],
    [98.0, 123.47, 146.83]
  ],
  show: [
    [130.81, 164.81, 196.0],
    [174.61, 220.0, 261.63],
    [130.81, 164.81, 196.0],
    [98.0, 123.47, 146.83]
  ],
  finale: [
    [110.0, 130.81, 164.81],
    [87.31, 110.0, 130.81],
    [98.0, 116.54, 146.83],
    [82.41, 103.83, 123.47]
  ]
};

function mTone(freq, dur, type, vol, t) {
  const c = ctx;
  if (!c || !musicBus) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(musicBus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function mNoise(dur, vol, freq, t) {
  const c = ctx;
  if (!c || !musicBus || !noiseBuf) return;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = "highpass";
  f.frequency.setValueAtTime(freq, t);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(musicBus);
  src.start(t);
  src.stop(t + dur + 0.05);
}

function musicStepPlay(mode, step, t) {
  const chords = MUSIC_CHORDS[mode] || MUSIC_CHORDS.lobby;
  const bar = Math.floor(step / 8) % 4;
  const inBar = step % 8;
  const ch = chords[bar];
  if (mode === "lobby") {
    if (inBar === 0 || inBar === 4) mTone(ch[0] / 2, 0.34, "triangle", 0.34, t);
    if (inBar === 2 || inBar === 6) {
      mTone(ch[0], 0.2, "triangle", 0.12, t);
      mTone(ch[1], 0.2, "triangle", 0.1, t);
      mTone(ch[2], 0.2, "triangle", 0.1, t);
    }
    if (inBar % 2 === 1) mNoise(0.04, 0.05, 6000, t);
  } else if (mode === "show") {
    if (inBar === 0 || inBar === 2 || inBar === 4 || inBar === 6) mTone(ch[0] / 2, 0.2, "triangle", 0.36, t);
    if (inBar === 3 || inBar === 7) mTone(ch[1] * 2, 0.14, "square", 0.055, t);
    if (inBar === 0 || inBar === 4) {
      mTone(ch[0] * 2, 0.16, "triangle", 0.09, t);
      mTone(ch[1] * 2, 0.16, "triangle", 0.075, t);
      mTone(ch[2] * 2, 0.16, "triangle", 0.075, t);
    }
    if (inBar % 2 === 1) mNoise(0.035, 0.06, 7000, t);
  } else {
    // finale: treibender Puls
    mTone(inBar % 2 === 0 ? ch[0] / 2 : ch[0], 0.16, "sawtooth", 0.2, t);
    if (inBar % 4 === 0) {
      mTone(ch[0] * 2, 0.12, "triangle", 0.09, t);
      mTone(ch[1] * 2, 0.12, "triangle", 0.08, t);
    }
    if (inBar % 2 === 0) mNoise(0.03, 0.055, 6500, t);
  }
}

function scheduleMusic() {
  const c = ctx;
  if (!c || !musicBus || !musicMode) return;
  const stepDur = 60 / (MUSIC_BPM[musicMode] || 110) / 2;
  while (musicNextAt < c.currentTime + 0.25) {
    musicStepPlay(musicMode, musicStep, musicNextAt);
    musicStep++;
    musicNextAt += stepDur;
  }
}

function startMusicLoop() {
  if (musicTimer || !ctx || !unlocked || !musicMode) return;
  musicNextAt = ctx.currentTime + 0.08;
  musicTimer = setInterval(scheduleMusic, 60);
  scheduleMusic();
}

export function playMusic(mode) {
  const next = mode === "lobby" || mode === "show" || mode === "finale" ? mode : "";
  if (next === musicMode) return;
  musicMode = next;
  clearInterval(musicTimer);
  musicTimer = 0;
  musicStep = 0;
  if (next) {
    const c = ensure();
    if (c && c.state === "suspended" && unlocked) {
      try {
        c.resume().catch(() => {});
      } catch {}
    }
    startMusicLoop();
  }
}
