// „Wer stiehlt mir die Show?“ – 3D-Pixel-Art-Show für die Live-Tafel.
// Zeigt eine aufgeräumte Studio-Bühne: Tanzfläche mit Mittelgang, Bühne mit
// LED-Textwand, Lautsprechern, Lichtkette, Scheinwerfern und Siegerpodest.
// Die Kamera fährt weich heran und schwenkt ruhig über die Bühne. Figuren
// erscheinen sortiert nacheinander. Zuschauer stehen nie auf der Bühne.
// Szenen (setScene): "stage" (normale Bühne), "names" (Namens-Show mit
// hervorgehobener Figur und Namensschild) und "podium" (Siegerpodest mit
// Platz 1–3 und Namensschildern). prefers-reduced-motion wird beachtet.

import { skinRows, skinColors } from "./skins.js";

const NEAR = 0.25;
const STAGE_Y = 0.9;
const FLY = 5.6;   // Sekunden Anflug
const ORBIT = 14;  // Sekunden pro Schwenk hin und zurück
const PALETTE = ["#ffd257", "#ff8a6b", "#7cc4ff", "#9be07a", "#f5a3d0"];
const PALETTE_RGB = [[255, 210, 87], [255, 138, 107], [124, 196, 255], [155, 224, 122], [245, 163, 208]];
const ROLE_RANK = { teacher: 0, student: 1, spectator: 2 };
const PODIUM_SLOTS = [
  { x: 0, z: -3.85, h: 1.32, w: 1.32 },
  { x: -2.55, z: -3.6, h: 0.95, w: 1.18 },
  { x: 2.55, z: -3.6, h: 0.68, w: 1.18 }
];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const cleanMood = (m) => (m === "student-win" || m === "teacher-win" ? m : "idle");
const keyOf = (p) => String(p && (p.id != null && p.id !== "" ? p.id : (p.name != null ? p.name : "")));

function popScale(t) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
function tint(idx, f) {
  const c = PALETTE_RGB[idx];
  return "rgb(" + Math.round(c[0] * f) + "," + Math.round(c[1] * f) + "," + Math.round(c[2] * f) + ")";
}

// Zuschauer stehen nie auf der Bühne.
export function onlyStage(players) {
  if (!Array.isArray(players)) return [];
  return players.filter((p) => p && typeof p === "object" && p.role !== "spectator");
}

function normalizePeople(players) {
  return onlyStage(players).map((p) => ({
    id: p.id != null ? p.id : (p.name != null ? p.name : ""),
    name: String(p.name == null ? "" : p.name),
    role: p.role === "teacher" ? "teacher" : "student",
    avatar: p.avatar != null ? p.avatar : "1",
    score: Number(p.score) || 0,
    coins: Number(p.coins) || 0
  }));
}

function normalizeAudience(players) {
  if (!Array.isArray(players)) return [];
  return players.filter((p) => p && typeof p === "object" && p.role === "spectator").map((p) => ({
    id: p.id != null ? p.id : (p.name != null ? p.name : ""),
    name: String(p.name == null ? "" : p.name),
    role: "spectator",
    avatar: p.avatar != null ? p.avatar : "1",
    score: 0,
    coins: 0
  }));
}

// Zuschauer stehen vor der Bühne (nicht auf der Bühne) in einer kleinen Reihe.
function audienceLayout(list) {
  const n = list.length;
  if (!n) return [];
  const perRow = n <= 8 ? n : Math.ceil(n / 2);
  return list.map((p, i) => {
    const row = i < perRow ? 0 : 1;
    const inRow = row === 0 ? Math.min(n, perRow) : n - perRow;
    const pos = row === 0 ? i : i - perRow;
    const spacing = inRow > 1 ? Math.min(1.18, 11.5 / (inRow - 1)) : 0;
    return { p, x: (pos - (inRow - 1) / 2) * spacing, z: -0.75 + row * 1.05, hgt: 1.16 };
  });
}

// ---------- Pixel-Figuren als kleine Canvas-Bilder (Arme unten / oben) ----------
const sprites = new Map();
function sprite(id, role, up) {
  const r = role === "teacher" ? "teacher" : role === "spectator" ? "spectator" : "student";
  const n = Math.max(1, Math.min(30, Math.floor(Number(id)) || 1));
  const key = n + ":" + r + ":" + (up ? 1 : 0);
  let cv = sprites.get(key);
  if (cv) return cv;
  cv = document.createElement("canvas");
  cv.width = 14; cv.height = 12;
  const c = cv.getContext("2d");
  const rows = skinRows(n);
  const colors = skinColors(n, r);
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const col = colors[row[x]];
      if (!col) continue;
      c.fillStyle = col;
      c.fillRect(1 + x, y, 1, 1);
    }
  }
  c.fillStyle = colors.S;
  if (up) {
    c.fillRect(0, 1, 1, 3);
    c.fillRect(13, 1, 1, 3);
  } else {
    c.fillRect(0, 6, 1, 3);
    c.fillRect(13, 6, 1, 3);
  }
  sprites.set(key, cv);
  return cv;
}

// ---------- Pixel-Lautsprecher für die Seitentürme ----------
let speakerImg = null;
function speakerSprite() {
  if (speakerImg) return speakerImg;
  const cv = document.createElement("canvas");
  cv.width = 16; cv.height = 16;
  const c = cv.getContext("2d");
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 7.3) continue;
      let col = "#f2b84b";
      if (d <= 6.2) col = "#161029";
      if (d <= 4.6) col = "#3a2b6e";
      if (d <= 3.0) col = "#0e0a1c";
      if (d <= 1.4) col = "#ff5f8f";
      c.fillStyle = col;
      c.fillRect(x, y, 1, 1);
    }
  }
  speakerImg = cv;
  return cv;
}

// ---------- Pixel-Spiegelkugel und Siegerkrone ----------
let discoImg = null;
function discoSprite() {
  if (discoImg) return discoImg;
  const cv = document.createElement("canvas");
  cv.width = 16; cv.height = 16;
  const c = cv.getContext("2d");
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 7.1) continue;
      const facet = (x + y * 3) % 5;
      let col = "#9fb4d8";
      if (d > 6.2) col = "#5f6f96";
      else if (facet === 0) col = "#ffffff";
      else if (facet === 1) col = "#cfe4ff";
      else if (facet === 2) col = "#ffd257";
      else if (facet === 3) col = "#f5a3d0";
      c.fillStyle = col;
      c.fillRect(x, y, 1, 1);
    }
  }
  discoImg = cv;
  return cv;
}
let crownImg = null;
function crownSprite() {
  if (crownImg) return crownImg;
  const cv = document.createElement("canvas");
  cv.width = 16; cv.height = 11;
  const c = cv.getContext("2d");
  const rows = [
    "X..X..X..X..X..X",
    "XX.XX.XX.XX.XX.XX",
    "XXXXXXXXXXXXXXXX",
    "XXXXXXXXXXXXXXXX",
    "XXXXXXXXXXXXXXXX",
    "X.XX.X.XX.X.XX.X",
    "XXXXXXXXXXXXXXXX",
    "XXXXXXXXXXXXXXXX",
    "X.XX.X.XX.X.XX.X",
    "XXXXXXXXXXXXXXXX",
    "XXXXXXXXXXXXXXXX"
  ];
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      if (rows[y][x] !== "X") continue;
      c.fillStyle = y < 2 ? "#fff3c4" : (y % 3 === 0 ? "#ffd257" : "#f2a92e");
      c.fillRect(x, y, 1, 1);
    }
  }
  c.fillStyle = "#ff5f8f";
  c.fillRect(1, 4, 2, 2); c.fillRect(13, 4, 2, 2); c.fillRect(7, 5, 2, 2);
  crownImg = cv;
  return cv;
}

// ---------- Platz auf der Bühne: sortiert und von der Mitte nach außen ----------
// Reihenfolge: Moderator zuerst (vorne Mitte), dann Kandidaten.
function layout(players) {
  const n = players.length;
  if (!n) return [];
  const rows = n <= 7 ? 1 : n <= 16 ? 2 : n <= 27 ? 3 : 4;
  const cols = Math.ceil(n / rows);
  const spacing = cols > 1 ? Math.min(cols <= 7 ? 1.9 : 1.62, 13.6 / (cols - 1)) : 0;
  const rowZ = rows <= 3 ? [-3.1, -4.35, -5.6] : [-2.95, -3.95, -4.95, -5.95];
  const hgt = rows >= 4 ? 1.16 : cols >= 8 ? 1.34 : cols >= 5 ? 1.46 : 1.58;
  const slots = [];
  for (let r = 0; r < rows; r++) {
    const cnt = r === rows - 1 ? n - r * cols : cols;
    let left = Math.floor((cnt - 1) / 2);
    let right = left + 1;
    const order = [];
    if (cnt % 2 === 1) { order.push(left); left--; }
    while (order.length < cnt) {
      if (left >= 0) order.push(left--);
      if (right < cnt) order.push(right++);
    }
    for (const idx of order) slots.push({ x: (idx - (cnt - 1) / 2) * spacing, z: rowZ[r] });
  }
  const sorted = players.slice().sort((a, b) => {
    const ra = ROLE_RANK[a.role] == null ? 3 : ROLE_RANK[a.role];
    const rb = ROLE_RANK[b.role] == null ? 3 : ROLE_RANK[b.role];
    if (ra !== rb) return ra - rb;
    return String(a.name || "").localeCompare(String(b.name || ""), "de");
  });
  return slots.map((s, i) => ({ p: sorted[i], x: s.x, z: s.z, hgt }));
}

function roundedRect(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.lineTo(x + w - rr, y);
  c.quadraticCurveTo(x + w, y, x + w, y + rr);
  c.lineTo(x + w, y + h - rr);
  c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  c.lineTo(x + rr, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - rr);
  c.lineTo(x, y + rr);
  c.quadraticCurveTo(x, y, x + rr, y);
  c.closePath();
}

// ---------- 3D-Show starten; liefert die Szene-Steuerung ----------
export function startTafelShow(canvas, players, mood) {
  const ctx = canvas.getContext("2d");
  let motionQuery = null;
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    try { motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)"); } catch { motionQuery = null; }
  }
  const isReduced = () => !!(motionQuery && motionQuery.matches);

  const t0 = performance.now();
  let moodState = cleanMood(mood);
  let peopleList = normalizePeople(players || []);
  let audienceList = normalizeAudience(players || []);
  let stageLayout = layout(peopleList);
  let audienceSlots = audienceLayout(audienceList);
  const appearMap = new Map();
  const arrivalMap = new Map();
  const seenKeys = new Set();
  let arrivalCount = 0;
  const WALK_STAGE_S = 1.7;
  const WALK_AUD_S = 2.5;
  const NEW_PLATE_S = 6.2;
  const sceneState = {
    mode: "stage", nowId: null, tick: 0, headline: "", subline: "",
    top: null, champion: false, winner: null
  };
  let namesNowKey = null;
  let namesNowName = "";
  let namesNowIndex = -1;
  let ledKey = "";
  let ledDirty = true;
  let raf = 0;
  let stopped = false;
  let lastNow = 0;
  const cam = { dist: 15.8, yaw: -0.38, camY: 8.4, tx: 0, ty: 2.15, tz: -3.9, ready: false };

  const nowSec = () => Math.max(0, (performance.now() - t0) / 1000);

  function registerInitial() {
    let fresh = 0;
    for (const p of peopleList) {
      const key = keyOf(p);
      if (appearMap.has(key)) continue;
      appearMap.set(key, 0.15 + fresh * 0.28);
      seenKeys.add(key);
      fresh++;
    }
    for (const p of audienceList) {
      const key = keyOf(p);
      if (appearMap.has(key)) continue;
      appearMap.set(key, 0.4 + fresh * 0.2);
      seenKeys.add(key);
      fresh++;
    }
  }

  // Neue Figuren und Zuschauer kommen dazu und laufen von der Seite herein.
  function syncPeople(next) {
    const all = Array.isArray(next) ? next : [];
    const before = peopleList.concat(audienceList).map(keyOf).join("|");
    peopleList = normalizePeople(all);
    audienceList = normalizeAudience(all);
    stageLayout = layout(peopleList);
    audienceSlots = audienceLayout(audienceList);
    const base = nowSec();
    let fresh = 0;
    const addArrival = (p, aud) => {
      const key = keyOf(p);
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      const at = base + 0.05 + fresh * 0.25;
      fresh++;
      appearMap.set(key, at);
      arrivalMap.set(key, { at, side: arrivalCount++ % 2 === 0 ? -1 : 1, aud, name: String(p.name || "?") });
    };
    for (const p of peopleList) addArrival(p, false);
    for (const p of audienceList) addArrival(p, true);
    return before !== peopleList.concat(audienceList).map(keyOf).join("|");
  }

  function newestArrival(t) {
    let best = null;
    for (const [key, a] of arrivalMap) {
      if (t >= a.at + 0.05 && t <= a.at + 5.2 && (!best || a.at > best.at)) best = { key, ...a };
    }
    return best;
  }

  // ---------- LED-Textwand (Offscreen, wird nur bei Szenenwechsel gezeichnet) ----------
  const LED_W = 288, LED_H = 112;
  const ledMain = document.createElement("canvas");
  ledMain.width = LED_W; ledMain.height = LED_H;
  const ledCtx = ledMain.getContext("2d");

  function drawLedText(headline, subline, nowName) {
    const c = ledCtx;
    c.imageSmoothingEnabled = false;
    c.fillStyle = "#0b0820";
    c.fillRect(0, 0, LED_W, LED_H);
    // Goldrahmen
    c.fillStyle = "#f2b84b";
    c.fillRect(0, 0, LED_W, 3); c.fillRect(0, LED_H - 3, LED_W, 3);
    c.fillRect(0, 0, 3, LED_H); c.fillRect(LED_W - 3, 0, 3, LED_H);
    c.fillStyle = "#3a2b6e";
    c.fillRect(3, 3, LED_W - 6, 2); c.fillRect(3, LED_H - 5, LED_W - 6, 2);
    c.fillRect(3, 3, 2, LED_H - 6); c.fillRect(LED_W - 5, 3, 2, LED_H - 6);
    c.fillStyle = "#0d0a20";
    c.fillRect(5, 5, LED_W - 10, LED_H - 10);

    const head = String(headline || "Wer stiehlt mir die Show?").trim() || "Wer stiehlt mir die Show?";
    const sub = String(subline || "").trim();
    const now = String(nowName || "").trim();
    const maxW = LED_W - 30;

    const fit = (text, y, maxSize, minSize, weight, color) => {
      let size = maxSize;
      const setFont = () => { c.font = weight + " " + size + "px \"Trebuchet MS\", Verdana, Arial, sans-serif"; };
      setFont();
      while (size > minSize && c.measureText(text).width > maxW) {
        size -= 1;
        setFont();
      }
      c.fillStyle = color;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, LED_W / 2, y, maxW);
    };

    if (now) {
      fit(head.toUpperCase(), 25, 20, 11, "800", "#ffd257");
      fit(now, 56, 34, 16, "900", "#fff3c4");
      if (sub) fit(sub, 89, 15, 9, "600", "#d8cdb8");
    } else if (sub) {
      fit(head.toUpperCase(), 40, 29, 12, "900", "#ffd257");
      fit(sub, 83, 17, 10, "600", "#e9dfcb");
    } else {
      fit(head.toUpperCase(), 58, 32, 12, "900", "#ffd257");
    }

    // LED-Punktmatrix als leichte Überlagerung
    c.fillStyle = "rgba(6, 4, 16, 0.4)";
    for (let y = 7; y < LED_H - 7; y += 4) {
      for (let x = 7; x < LED_W - 7; x += 4) c.fillRect(x, y, 1, 1);
    }
  }

  function syncLed(arrName) {
    const key = [sceneState.mode, sceneState.headline, sceneState.subline,
      sceneState.mode === "names" ? namesNowName : "", arrName || ""].join("|");
    if (!ledDirty && key === ledKey) return;
    ledKey = key;
    ledDirty = false;
    if (arrName) drawLedText("Neu im Studio!", arrName + " läuft ein", "");
    else drawLedText(sceneState.headline, sceneState.subline, sceneState.mode === "names" ? namesNowName : "");
  }

  // ---------- Seitenschirme: Pixel-Stern mit Funkeln ----------
  const ledStar = document.createElement("canvas");
  ledStar.width = 24; ledStar.height = 16;
  const starCtx = ledStar.getContext("2d");
  const STAR = [
    "....X....",
    "...XXX...",
    "XXXXXXXXX",
    ".XXXXXXX.",
    "..XXXXX..",
    ".XXX.XXX.",
    ".XX...XX."
  ];
  const SPARKS = [[4, 3], [19, 4], [5, 11], [18, 11]];
  function drawStars(time) {
    starCtx.fillStyle = "#0d0a20";
    starCtx.fillRect(0, 0, 24, 16);
    starCtx.fillStyle = "#f2b84b";
    starCtx.fillRect(0, 0, 24, 1); starCtx.fillRect(0, 15, 24, 1);
    starCtx.fillRect(0, 0, 1, 16); starCtx.fillRect(23, 0, 1, 16);
    const pulse = 0.5 + 0.5 * Math.sin(time * 3);
    starCtx.fillStyle = pulse > 0.35 ? "#ffd257" : "#b9832f";
    for (let y = 0; y < STAR.length; y++) {
      for (let x = 0; x < STAR[y].length; x++) {
        if (STAR[y][x] === "X") starCtx.fillRect(8 + x, 4 + y, 1, 1);
      }
    }
    const tw = Math.floor(time * 4) % 4;
    starCtx.fillStyle = "#ffffff";
    starCtx.fillRect(SPARKS[tw][0], SPARKS[tw][1], 1, 1);
    starCtx.fillRect(SPARKS[(tw + 2) % 4][0], SPARKS[(tw + 2) % 4][1], 1, 1);
  }

  // ---------- Namensschilder (Plaketten) ----------
  const plateCache = new Map();
  function makePlateCanvas(name, sub, kind) {
    const W = 256, H = 72;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, W, H);
    roundedRect(c, 3, 3, W - 6, H - 6, 12);
    c.fillStyle = kind === "names" ? "#241743" : "#1b1238";
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = "#f2b84b";
    c.stroke();
    roundedRect(c, 9, 9, W - 18, H - 18, 8);
    c.lineWidth = 1.5;
    c.strokeStyle = "rgba(255, 220, 140, 0.45)";
    c.stroke();
    const fit = (text, y, maxSize, minSize, weight, color) => {
      let size = maxSize;
      const setFont = () => { c.font = weight + " " + size + "px \"Trebuchet MS\", Verdana, Arial, sans-serif"; };
      setFont();
      while (size > minSize && c.measureText(text).width > W - 36) {
        size -= 1;
        setFont();
      }
      c.fillStyle = color;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, W / 2, y, W - 34);
    };
    const nm = String(name || "?").trim() || "?";
    const sb = String(sub || "").trim();
    if (sb) {
      fit(nm, 27, 27, 13, "900", kind === "names" ? "#fff3c4" : "#f8efdc");
      fit(sb, 52, 15, 9, "700", "#f4c95d");
    } else {
      fit(nm, 37, 30, 13, "900", "#fff3c4");
    }
    return cv;
  }
  function getPlate(name, sub, kind) {
    const key = kind + "|" + name + "|" + sub;
    let cv = plateCache.get(key);
    if (cv) return cv;
    if (plateCache.size > 160) plateCache.clear();
    cv = makePlateCanvas(name, sub, kind);
    plateCache.set(key, cv);
    return cv;
  }

  // ---------- Szene / Personen ----------
  function computeNamesNow() {
    namesNowKey = null;
    namesNowName = "";
    namesNowIndex = -1;
    if (sceneState.mode !== "names") return;
    const n = stageLayout.length;
    if (!n) return;
    let idx = -1;
    if (sceneState.nowId != null) {
      idx = stageLayout.findIndex((s) => keyOf(s.p) === String(sceneState.nowId));
    }
    if (idx < 0) {
      const tick = Math.max(0, Math.floor(Number(sceneState.tick) || 0));
      idx = ((tick % n) + n) % n;
    }
    const slot = stageLayout[idx];
    namesNowKey = keyOf(slot.p);
    namesNowName = String(slot.p.name || "?");
    namesNowIndex = idx;
  }

  function derivePodiumTop() {
    const students = peopleList.filter((p) => p.role === "student")
      .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) ||
        String(a.name || "").localeCompare(String(b.name || ""), "de"));
    const teachers = peopleList.filter((p) => p.role === "teacher");
    const rest = peopleList.filter((p) => p.role !== "student" && p.role !== "teacher");
    return [...students, ...teachers, ...rest].slice(0, 3)
      .map((p, i) => ({ ...p, rank: i + 1, score: Number(p.score) || 0 }));
  }

  function podiumEntries() {
    const source = Array.isArray(sceneState.top) && sceneState.top.length ? sceneState.top : derivePodiumTop();
    const out = [];
    for (const raw of source) {
      if (!raw || typeof raw !== "object") continue;
      const p = raw.id != null ? peopleList.find((x) => String(x.id) === String(raw.id)) || null : null;
      const role = (p && p.role) || (raw.role === "teacher" ? "teacher" : "student");
      out.push({
        id: raw.id != null ? raw.id : (p ? p.id : null),
        name: String((p && p.name) || raw.name || "?"),
        avatar: String((p && p.avatar) || raw.avatar || "1"),
        role,
        score: Number(raw.score != null ? raw.score : (p && p.score) || 0) || 0,
        rank: Number(raw.rank) || out.length + 1
      });
      if (out.length >= 3) break;
    }
    return out;
  }

  const badge = canvas.parentElement ? canvas.parentElement.querySelector(".tafel-3d-badge") : null;
  function updateBadge() {
    if (!badge) return;
    let text;
    if (sceneState.mode === "names" && namesNowIndex >= 0) {
      text = "Namen-Show · " + (namesNowIndex + 1) + "/" + Math.max(1, stageLayout.length);
    } else if (sceneState.mode === "podium") {
      const n = podiumEntries().length;
      text = sceneState.champion ? "Podium · Sieger" : "Podium · " + n + (n === 1 ? " Platz" : " Plätze");
    } else {
      text = "3D-Kamera · " + peopleList.length + (peopleList.length === 1 ? " Figur" : " Figuren");
      if (audienceList.length) text += " · " + audienceList.length + " Zuschauer";
    }
    if (badge.textContent !== text) badge.textContent = text;
  }

  function applyScene(incoming, people) {
    if (people !== undefined && people !== null) syncPeople(people);
    const prevMode = sceneState.mode;
    if (incoming && typeof incoming === "object") {
      if (incoming.mode === "names" || incoming.mode === "stage" || incoming.mode === "podium") sceneState.mode = incoming.mode;
      if (incoming.nowId !== undefined) sceneState.nowId = incoming.nowId;
      if (incoming.tick !== undefined) sceneState.tick = incoming.tick;
      if (incoming.headline !== undefined) sceneState.headline = String(incoming.headline == null ? "" : incoming.headline);
      if (incoming.subline !== undefined) sceneState.subline = String(incoming.subline == null ? "" : incoming.subline);
      if (incoming.top !== undefined) sceneState.top = Array.isArray(incoming.top) ? incoming.top.slice(0, 3) : null;
      if (incoming.champion !== undefined) sceneState.champion = !!incoming.champion;
      if (incoming.winner === "student" || incoming.winner === "teacher") sceneState.winner = incoming.winner;
      else if (incoming.winner !== undefined) sceneState.winner = null;
      if (sceneState.mode !== "podium") {
        if (incoming.champion === undefined) sceneState.champion = false;
        if (incoming.top === undefined) sceneState.top = null;
      }
      if (incoming.mood !== undefined) {
        moodState = cleanMood(incoming.mood);
      } else if (sceneState.mode === "podium") {
        if (sceneState.winner === "student") moodState = "student-win";
        else if (sceneState.winner === "teacher") moodState = "teacher-win";
      } else if (prevMode === "podium") {
        moodState = "idle";
      }
    }
    computeNamesNow();
    syncLed();
    updateBadge();
  }

  // ---------- Canvas-Größe ----------
  let cssW = 420, cssH = 250, dpr = 1;
  function resize() {
    cssW = Math.max(200, Math.round(canvas.clientWidth) || 420);
    cssH = Math.max(140, Math.round(canvas.clientHeight) || 250);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }
  resize();
  let ro = null;
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(resize);
    ro.observe(canvas);
  }

  // ---------- Frame ----------
  function frame(now) {
    if (stopped) return;
    const t = Math.max(0, (now - t0) / 1000);
    const dt = lastNow ? Math.min(0.06, Math.max(0.001, (now - lastNow) / 1000)) : 0.016;
    lastNow = now;
    const reduced = isReduced();
    const motion = reduced ? 0 : 1;
    const anim = reduced ? 0 : t;
    const mode = sceneState.mode;
    const W = cssW, H = cssH;
    const focal = H * 1.06;
    const arrivalNow = newestArrival(t);
    syncLed(arrivalNow ? arrivalNow.name : "");

    // Weiche Kamera-Glättung: Zielwerte je Modus, exponentiell gedämpft.
    const cfg = mode === "names"
      ? { dist: 7.7, y: 2.8, ty: 2.0, tz: -3.55, orbit: 0.12 }
      : mode === "podium"
        ? { dist: 7.35, y: 2.45, ty: 2.25, tz: -3.5, orbit: 0.16 }
        : { dist: 8.7, y: 3.1, ty: 2.15, tz: -3.9, orbit: 0.36 };
    const fly = reduced ? 1 : clamp01(t / FLY);
    const settle = easeInOut(fly);
    const orbit = motion
      ? Math.sin((t / ORBIT) * Math.PI * 2 + (mode === "stage" ? -Math.PI / 2 : 0)) * cfg.orbit
      : 0;
    const desired = {
      dist: lerp(15.8, cfg.dist + 0.18 * Math.sin(t * 0.5 + 0.6) * motion, easeOut(fly)),
      yaw: (1 - settle) * -0.38 + orbit,
      camY: lerp(8.4, cfg.y + 0.06 * Math.sin(t * 0.7) * motion, settle)
    };
    if (!cam.ready) {
      cam.ready = true;
      if (reduced) {
        cam.dist = cfg.dist; cam.yaw = 0.16; cam.camY = cfg.y;
        cam.tx = 0; cam.ty = cfg.ty; cam.tz = cfg.tz;
      } else {
        cam.dist = 15.8; cam.yaw = -0.38; cam.camY = 8.4;
        cam.tx = 0; cam.ty = cfg.ty; cam.tz = cfg.tz;
      }
    }
    const ease = reduced ? 1 : 1 - Math.exp(-dt * 2.2);
    cam.dist = lerp(cam.dist, reduced ? cfg.dist : desired.dist, ease);
    cam.yaw = lerp(cam.yaw, reduced ? 0.16 : desired.yaw, ease);
    cam.camY = lerp(cam.camY, reduced ? cfg.y : desired.camY, ease);
    cam.tx = lerp(cam.tx, 0, ease);
    cam.ty = lerp(cam.ty, cfg.ty, ease);
    cam.tz = lerp(cam.tz, cfg.tz, ease);

    const target = { x: cam.tx, y: cam.ty, z: cam.tz };
    const px = target.x + Math.sin(cam.yaw) * cam.dist;
    const pz = target.z + Math.cos(cam.yaw) * cam.dist;
    const py = cam.camY;
    let fx = target.x - px, fy = target.y - py, fz = target.z - pz;
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz, rz = fx;
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl; rz /= rl;
    const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;

    const toCam = (x, y, z) => {
      const dx = x - px, dy = y - py, dz = z - pz;
      return {
        x: dx * rx + dz * rz,
        y: dx * ux + dy * uy + dz * uz,
        z: dx * fx + dy * fy + dz * fz
      };
    };
    const proj = (c) => ({ x: W / 2 + (c.x / c.z) * focal, y: H * 0.5 - (c.y / c.z) * focal });

    function fillClipped(cp, color, outline) {
      const out = [];
      for (let i = 0; i < cp.length; i++) {
        const a = cp[i], b = cp[(i + 1) % cp.length];
        const ain = a.z >= NEAR, bin = b.z >= NEAR;
        if (ain) out.push(a);
        if (ain !== bin) {
          const k = (NEAR - a.z) / (b.z - a.z);
          out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: NEAR });
        }
      }
      if (out.length < 3) return;
      ctx.beginPath();
      for (let i = 0; i < out.length; i++) {
        const p = proj(out[i]);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      if (outline) { ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke(); }
    }

    // Ebenen: -1 Rückwand, 0 Wanddeko (LED, Lichtkette), 1 Boden, 2 Bühne + Türme + Podest, 3 Figuren + Schilder + Konfetti.
    const objs = [];
    function addPoly(pts, color, layer, outline) {
      const cp = pts.map((p) => toCam(p[0], p[1], p[2]));
      let sum = 0, front = false;
      for (const c of cp) { sum += c.z; if (c.z > NEAR) front = true; }
      if (!front) return;
      const d = sum / cp.length;
      objs.push({ layer, d, draw() { fillClipped(cp, color, outline); } });
    }
    function addBillboard(img, wx, wy, wz, worldH, layer, pull) {
      const c = toCam(wx, wy, wz);
      if (c.z < NEAR + 0.2) return;
      const p = proj(c);
      const hpx = worldH * focal / c.z;
      const wpx = hpx * (img.width / img.height);
      objs.push({
        layer,
        d: c.z - (pull || 0),
        draw() { ctx.drawImage(img, p.x - wpx / 2, p.y - hpx / 2, wpx, hpx); }
      });
    }
    const rectXY = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];

    drawStars(anim);

    // Studio-Hintergrund
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#1c1446");
    bg.addColorStop(0.5, "#120e2c");
    bg.addColorStop(1, "#0a0817");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // --- Rückwand mit Lichtkette und LED-Anzeigen ---
    addPoly(rectXY(-9, 0, 9, 7.3, -6.4), "#191235", -1, true);
    addPoly(rectXY(-9, 0, 9, 1.15, -6.39), "#150f2e", -1, false);
    for (let b = 0; b < 13; b++) {
      const bx = -7.8 + b * 1.3;
      const on = (b + Math.floor(anim * 6)) % 4 !== 0;
      addPoly(rectXY(bx - 0.16, 6.09, bx + 0.16, 6.41, -6.37), on ? (b % 2 === 0 ? "#ffd257" : "#fff3c4") : "#4a3a78", 0, false);
    }
    addBillboard(ledMain, 0, 4.25, -6.28, 2.45, 0, 0.35);
    addBillboard(ledStar, -5.6, 4.1, -6.28, 1.65, 0, 0.35);
    addBillboard(ledStar, 5.6, 4.1, -6.28, 1.65, 0, 0.35);
    // Laufkette unter der LED-Wand
    addPoly(rectXY(-6.7, 2.5, 6.7, 2.88, -6.36), "#120d28", 0, true);
    const chaseStep = Math.floor(anim * 10);
    for (let i = 0; i < 26; i++) {
      const cx = -6.5 + i * 0.52;
      const lit = (i + chaseStep) % 4 === 0 || (i + chaseStep + 1) % 8 === 0;
      const col = !lit ? "#4a3a78" : i % 3 === 0 ? "#ff8f6b" : i % 3 === 1 ? "#ffd257" : "#fff3c4";
      addPoly(rectXY(cx - 0.11, 2.61, cx + 0.11, 2.79, -6.35), col, 0, false);
    }
    // Spiegelkugel mit Funkeln über der Bühne
    const ballX = 0, ballY = 5.86, ballZ = -4.9;
    const ballBob = motion ? Math.sin(anim * 1.1) * 0.04 : 0;
    addPoly(rectXY(ballX - 0.025, ballY + ballBob + 0.26, ballX + 0.025, 7.1, ballZ), "#b7a98f", 0, false);
    addBillboard(discoSprite(), ballX + (motion ? Math.sin(anim * 0.7) * 0.05 : 0), ballY + ballBob, ballZ, 0.64, 0, 0.32);
    {
      const bc = toCam(ballX, ballY + ballBob, ballZ);
      if (bc.z > NEAR + 0.5) {
        const bp = proj(bc);
        const rpx = Math.max(5, 0.34 * focal / bc.z);
        objs.push({
          layer: 0,
          d: bc.z - 0.4,
          draw() {
            if (!motion) return;
            for (let k = 0; k < 6; k++) {
              const tw = Math.sin(anim * 4.2 + k * 1.9);
              if (tw < 0.25) continue;
              const ang = (k / 6) * Math.PI * 2 + anim * 0.5;
              const rr = rpx * (1.05 + 0.25 * Math.sin(anim * 2.3 + k));
              const sx2 = bp.x + Math.cos(ang) * rr, sy2 = bp.y + Math.sin(ang) * rr * 0.85;
              const sz = Math.max(1.5, rpx * 0.2 * (0.6 + tw * 0.4));
              ctx.globalAlpha = Math.min(1, tw);
              ctx.fillStyle = k % 2 ? "#fff3c4" : "#ffffff";
              ctx.fillRect(sx2 - sz, sy2 - sz * 0.35, sz * 2, sz * 0.7);
              ctx.fillRect(sx2 - sz * 0.35, sy2 - sz, sz * 0.7, sz * 2);
            }
            ctx.globalAlpha = 1;
          }
        });
      }
    }

    // --- Tanzfläche: Schachbrett, goldener Mittelgang, je ein Lichtfeld links/rechts ---
    for (let ix = -11; ix < 11; ix++) {
      for (let iz = -7; iz < 12; iz++) {
        const cxTile = ix + 0.5;
        const c = toCam(cxTile, 0, iz + 0.5);
        if (c.z < -2) continue;
        let col;
        if (Math.abs(cxTile) < 2) {
          col = iz % 2 === 0
            ? tint(0, 0.5 + 0.22 * Math.sin(anim * 2.4 - iz * 0.55))
            : "#2c2166";
        } else if ((Math.abs(cxTile) === 6.5 || Math.abs(cxTile) === 5.5) && (iz === 0 || iz === 1)) {
          col = tint(Math.abs(cxTile) === 5.5 ? 2 : 4, 0.5 + 0.22 * Math.sin(anim * 2.2 + (cxTile > 0 ? 0 : 1.5)));
        } else if ((Math.abs(cxTile) === 9.5 || Math.abs(cxTile) === 8.5) && (iz === 2 || iz === 3)) {
          col = tint(Math.abs(cxTile) === 8.5 ? 3 : 1, 0.5 + 0.22 * Math.sin(anim * 2.0 + (cxTile > 0 ? 0.7 : 2.2)));
        } else {
          col = Math.abs(ix + iz) % 2 === 0 ? "#201741" : "#251b4b";
        }
        addPoly([[ix, 0, iz], [ix + 1, 0, iz], [ix + 1, 0, iz + 1], [ix, 0, iz + 1]], col, 1, true);
      }
    }

    // --- Bühne ---
    addPoly([[-7.5, STAGE_Y, -6.4], [7.5, STAGE_Y, -6.4], [7.5, STAGE_Y, -2.3], [-7.5, STAGE_Y, -2.3]], "#3b2a6e", 2, true);
    addPoly([[-7.5, 0, -2.3], [7.5, 0, -2.3], [7.5, STAGE_Y, -2.3], [-7.5, STAGE_Y, -2.3]], "#241a48", 2, true);
    addPoly([[-7.5, 0.8, -2.29], [7.5, 0.8, -2.29], [7.5, STAGE_Y, -2.29], [-7.5, STAGE_Y, -2.29]], "#f2b84b", 2, true);
    addPoly([[-7.5, 0, -6.4], [-7.5, 0, -2.3], [-7.5, STAGE_Y, -2.3], [-7.5, STAGE_Y, -6.4]], "#1b1437", 2, true);
    addPoly([[7.5, 0, -6.4], [7.5, 0, -2.3], [7.5, STAGE_Y, -2.3], [7.5, STAGE_Y, -6.4]], "#1b1437", 2, true);
    for (let b = 0; b < 12; b++) {
      const bx = -6.6 + b * 1.2;
      const on = (b + Math.floor(anim * 5)) % 4 !== 0;
      addPoly(rectXY(bx - 0.2, 0.34, bx + 0.2, 0.6, -2.28), on ? "#ffd257" : "#4a3a78", 2, false);
    }

    // --- Stufen links und rechts vor der Bühne ---
    const stairs = [[0.6, 0.9, -2.06], [0.3, 0.6, -1.82], [0, 0.3, -1.58]];
    for (const s of [-1, 1]) {
      const x0 = s * 5.2 - 0.95, x1 = s * 5.2 + 0.95;
      for (const [y0, y1, z1] of stairs) {
        addPoly([[x0, y1, -2.3], [x1, y1, -2.3], [x1, y1, z1], [x0, y1, z1]], "#4a3585", 2, true);
        addPoly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], "#2c2060", 2, true);
        addPoly([[x0, y1 - 0.05, z1 + 0.006], [x1, y1 - 0.05, z1 + 0.006], [x1, y1, z1 + 0.006], [x0, y1, z1 + 0.006]], "#f2b84b", 2, false);
        const sx0 = s < 0 ? x0 : x1;
        addPoly([[sx0, y0, -2.3], [sx0, y0, z1], [sx0, y1, z1], [sx0, y1, -2.3]], "#1b1437", 2, true);
      }
    }

    // --- Seitentürme mit Lautsprechern ---
    for (const s of [-1, 1]) {
      const xa = s > 0 ? 7.7 : -8.6, xb = s > 0 ? 8.6 : -7.7;
      const xi = s > 0 ? 7.7 : -7.7;
      const cx = s * 8.15;
      addPoly([[xa, 0, -5.5], [xb, 0, -5.5], [xb, 6.4, -5.5], [xa, 6.4, -5.5]], "#2a1f57", 2, true);
      addPoly([[xi, 0, -6.4], [xi, 0, -5.5], [xi, 6.4, -5.5], [xi, 6.4, -6.4]], "#1d1640", 2, true);
      addPoly([[xa, 6.4, -6.4], [xb, 6.4, -6.4], [xb, 6.4, -5.5], [xa, 6.4, -5.5]], "#3a2c78", 2, true);
      addBillboard(speakerSprite(), cx, 4.65, -5.44, 0.82, 2, 0.2);
      addBillboard(speakerSprite(), cx, 3.2, -5.44, 1.1, 2, 0.2);
      const beacon = Math.sin(anim * 6 + s * 1.5) > 0 ? "#ff5f8f" : "#5a2e50";
      addPoly(rectXY(cx - 0.16, 6.45, cx + 0.16, 6.77, -5.45), beacon, 2, false);
    }

    // --- Licht-Truss links und rechts über der Bühne ---
    const trussZ = -2.72, trussY0 = 4.44, trussY1 = 4.66;
    for (const s of [-1, 1]) {
      const xa = s > 0 ? 3.55 : -8.0, xb = s > 0 ? 8.0 : -3.55;
      addPoly(rectXY(xa, trussY1 - 0.07, xb, trussY1, trussZ), "#c9a24a", 2, true);
      addPoly(rectXY(xa, trussY0, xb, trussY0 + 0.07, trussZ), "#c9a24a", 2, true);
      const segs = 6;
      for (let k = 0; k < segs; k++) {
        const x0 = xa + ((xb - xa) * k) / segs, x1 = xa + ((xb - xa) * (k + 1)) / segs;
        addPoly([[x0, trussY0 + 0.07, trussZ + 0.01], [x1, trussY1 - 0.07, trussZ + 0.01], [x1, trussY1 - 0.07, trussZ + 0.09], [x0, trussY0 + 0.07, trussZ + 0.09]], "#8f7233", 2, false);
        addPoly([[x0, trussY1 - 0.07, trussZ], [x1, trussY0 + 0.07, trussZ], [x1, trussY0 + 0.07, trussZ + 0.08], [x0, trussY1 - 0.07, trussZ + 0.08]], "#8f7233", 2, false);
      }
      for (let k = 0; k < 3; k++) {
        const lx = s * (4.6 + k * 1.35);
        const pulse = 0.55 + 0.45 * Math.sin(anim * 3.2 + k * 1.7 + (s > 0 ? 0.8 : 0));
        const lampCol = ["#ffd257", "#7cc4ff", "#f5a3d0"][k];
        addPoly(rectXY(lx - 0.16, trussY0 - 0.16, lx + 0.16, trussY0, trussZ + 0.02), "#241a48", 2, true);
        addPoly(rectXY(lx - 0.11, trussY0 - 0.26, lx + 0.11, trussY0 - 0.17, trussZ + 0.03), pulse > 0.45 ? lampCol : "#3a2b6e", 2, false);
      }
    }

    // --- Siegerpodest (nur im Podium-Modus) ---
    const podiumRows = mode === "podium"
      ? podiumEntries().map((e, i) => {
          const slot = PODIUM_SLOTS[Math.min(i, PODIUM_SLOTS.length - 1)];
          return {
            p: e, x: slot.x, z: slot.z, w: slot.w, h: slot.h,
            footY: STAGE_Y + slot.h, hgt: 1.5, key: keyOf(e)
          };
        })
      : null;
    if (podiumRows) {
      for (let i = 0; i < podiumRows.length; i++) {
        const row = podiumRows[i];
        const x0 = row.x - row.w / 2, x1 = row.x + row.w / 2;
        const z0 = row.z - 0.55, z1 = row.z + 0.55;
        const y0 = STAGE_Y, y1 = STAGE_Y + row.h;
        const front = i === 0 ? "#5a3b7a" : "#40306e";
        const topCol = i === 0 ? "#7d57a3" : "#5a468f";
        const side = "#2a1f57";
        addPoly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], topCol, 2, true);
        addPoly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], front, 2, true);
        addPoly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], side, 2, true);
        addPoly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], side, 2, true);
        addPoly([[x0, y1 - 0.1, z1 + 0.012], [x1, y1 - 0.1, z1 + 0.012], [x1, y1, z1 + 0.012], [x0, y1, z1 + 0.012]], "#f2b84b", 2, false);
        addPoly([[row.x - 0.28, y0 + 0.02, z1 + 0.012], [row.x + 0.28, y0 + 0.02, z1 + 0.012], [row.x + 0.28, y0 + 0.14, z1 + 0.012], [row.x - 0.28, y0 + 0.14, z1 + 0.012]], i === 0 ? "#ffd257" : "#c9a24a", 2, false);
        const plate = getPlate(row.p.name, (i + 1) + ". Platz · " + row.p.score + " Pkt.", "podium");
        const plH = Math.min(0.66, row.h * 0.68);
        addBillboard(plate, row.x, STAGE_Y + row.h * 0.5, z1 + 0.02, plH, 3, 0.25);
        if (i === 0 && sceneState.champion) {
          const crownY = STAGE_Y + row.h + 1.78 + (motion ? Math.sin(anim * 3.2) * 0.06 : 0);
          addBillboard(crownSprite(), row.x, crownY, row.z + 0.06, 0.62, 3, 0.5);
        }
      }
    }

    // --- Figuren: erscheinen sortiert nacheinander; neue laufen herein; Jubel nur für die Sieger-Seite ---
    const figs = podiumRows || stageLayout.map((s) => ({
      p: s.p, x: s.x, z: s.z, footY: STAGE_Y, hgt: s.hgt, key: keyOf(s.p)
    }));
    let focusWorld = null;
    for (let i = 0; i < figs.length; i++) {
      const F = figs[i];
      const key = F.key || keyOf(F.p);
      if (!appearMap.has(key)) {
        appearMap.set(key, Math.max(0, (performance.now() - t0) / 1000) + 0.15);
      }
      const tau = t - (appearMap.get(key) || 0);
      if (tau < 0) continue;
      const arr = arrivalMap.get(key);
      // Neue Figuren laufen von der Seite auf ihren Platz.
      let fx = F.x, fz = F.z, walkP = 1;
      if (arr) {
        walkP = reduced ? 1 : clamp01((t - arr.at) / WALK_STAGE_S);
        if (walkP < 1) {
          const we = easeOut(walkP);
          fx = lerp(arr.side * 9.8, F.x, we);
          fz = lerp(F.z + 1.7, F.z, we);
        }
      }
      const foot = toCam(fx, F.footY, fz);
      if (foot.z < NEAR + 0.3) continue;
      const fp = proj(foot);
      const pxUnit = focal / foot.z;
      const kIn = reduced ? 1 : clamp01(tau / 0.45);
      const isNow = mode === "names" && !!namesNowKey && key === namesNowKey;
      if (isNow) focusWorld = { x: fx, y: F.footY + 0.7, z: fz };
      const cheerSide = moodState === "student-win" ? F.p.role !== "teacher" : moodState === "teacher-win" ? F.p.role === "teacher" : false;
      const cheer = cheerSide && motion ? clamp01((tau - 0.45) / 0.45) : 0;
      const wave = Math.sin(anim * 3.6 + i * 0.55);
      const walking = walkP < 1 && motion > 0;
      const walkBob = walking ? Math.abs(Math.sin(t * 12)) * 0.14 * (1 - walkP * 0.4) : 0;
      const idle = motion ? Math.abs(Math.sin(anim * 1.5 + i * 0.7)) * 0.035 : 0;
      const nameBob = isNow && motion ? 0.05 + Math.abs(Math.sin(anim * 4.2)) * 0.09 : 0;
      const jump = cheer * Math.abs(wave) * 0.3 + (walking ? walkBob : idle * (1 - cheer)) + nameBob;
      const tilt = (cheer * Math.sin(anim * 3.6 + i * 0.55 + 1.1) * 0.06) + (isNow && motion ? Math.sin(anim * 4.2) * 0.025 : 0) + (walking ? Math.sin(t * 12) * 0.08 : 0);
      const up = (cheer > 0 && Math.sin(anim * 7.4 + i * 1.15) > -0.15) || (walking && Math.sin(t * 12) > 0);
      const img = sprite(F.p.avatar, F.p.role, up);
      const dim = mode === "names" && namesNowKey && !isNow ? 0.32 : 1;
      const alpha = (reduced || arr ? 1 : clamp01(tau / 0.16)) * dim * (arr ? clamp01((t - arr.at + 0.12) / 0.2) : 1);
      const sc = (kIn >= 1 ? 1 : Math.max(0.02, popScale(kIn))) * (isNow ? 1.16 : 1);
      const hpx = F.hgt * pxUnit * sc;
      const wpx = hpx * (img.width / img.height);
      const lift = jump * pxUnit;
      const spark = cheerSide && tau < 0.6 && motion ? tau / 0.6 : -1;
      const sx = fp.x, sy = fp.y;
      const glowCol = F.p.role === "teacher" ? "#ffb347" : "#6fd0ff";
      objs.push({
        layer: 3,
        d: foot.z,
        draw() {
          // Team-Lichtkreis am Boden
          ctx.globalAlpha = alpha * (0.3 + 0.12 * Math.sin(anim * 2.6 + i * 1.3));
          ctx.fillStyle = glowCol;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 0.72 * pxUnit * sc, 0.2 * pxUnit * sc, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha * 0.38;
          ctx.fillStyle = "#000";
          ctx.beginPath();
          ctx.ellipse(sx, sy, 0.5 * pxUnit * sc, 0.15 * pxUnit * sc, 0, 0, Math.PI * 2);
          ctx.fill();
          // Goldener Scheinwerfer-Ring für die Figur in der Namens-Show
          if (isNow) {
            const ringPulse = motion ? 1 + 0.08 * Math.sin(anim * 4.6) : 1;
            ctx.globalAlpha = alpha * 0.9;
            ctx.strokeStyle = "#ffd257";
            ctx.lineWidth = Math.max(1.5, 0.05 * pxUnit);
            ctx.beginPath();
            ctx.ellipse(sx, sy, 0.82 * pxUnit * sc * ringPulse, 0.24 * pxUnit * sc * ringPulse, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = alpha;
          ctx.save();
          ctx.translate(sx, sy - lift);
          ctx.rotate(tilt);
          ctx.drawImage(img, -wpx / 2, -hpx, wpx, hpx);
          ctx.restore();
          if (spark >= 0) {
            const rad = 0.35 + spark * 1.5;
            for (let k = 0; k < 8; k++) {
              const ang = (k / 8) * Math.PI * 2 + i;
              const c = toCam(F.x + Math.cos(ang) * rad, F.footY + 0.75 + Math.sin(ang) * rad * 0.75, F.z + 0.15);
              if (c.z < NEAR) continue;
              const q = proj(c);
              const sz = Math.max(2, 0.11 * (focal / c.z));
              ctx.globalAlpha = alpha * (1 - spark);
              ctx.fillStyle = PALETTE[k % 5];
              ctx.fillRect(q.x - sz / 2, q.y - sz / 2, sz, sz);
            }
          }
          ctx.globalAlpha = 1;
        }
      });
    }

    // --- Zuschauer: stehen vor der Bühne; neue laufen herein, winken und bekommen ein Schild ---
    for (let i = 0; i < audienceSlots.length; i++) {
      const A = audienceSlots[i];
      const key = keyOf(A.p);
      if (!appearMap.has(key)) {
        appearMap.set(key, Math.max(0, (performance.now() - t0) / 1000) + 0.15);
      }
      const tau = t - (appearMap.get(key) || 0);
      if (tau < 0) continue;
      const arr = arrivalMap.get(key);
      let ax = A.x, az = A.z, walkP = 1;
      if (arr) {
        walkP = reduced ? 1 : clamp01((t - arr.at) / WALK_AUD_S);
        if (walkP < 1) {
          const we = easeOut(walkP);
          ax = lerp(arr.side * 11.6, A.x, we);
          az = lerp(A.z + 2.1, A.z, we);
        }
      }
      const foot = toCam(ax, 0, az);
      if (foot.z < NEAR + 0.35) continue;
      const fp = proj(foot);
      const pxUnit = focal / foot.z;
      const walking = walkP < 1 && motion > 0;
      const arrivedAt = arr ? arr.at + WALK_AUD_S : 0;
      const waving = !!arr && motion > 0 && t >= arrivedAt - 0.1 && t < arrivedAt + 2.8;
      const hop = waving ? Math.abs(Math.sin(anim * 5.2 + i * 0.8)) * 0.07 : 0;
      const walkBob = walking ? Math.abs(Math.sin(t * 11 + i)) * 0.09 * (1 - walkP * 0.4) : 0;
      const sway = motion && !walking ? Math.sin(anim * 1.4 + i * 0.9) * 0.025 : 0;
      const up = waving && Math.sin(anim * 10 + i * 1.4) > -0.2;
      const img = sprite(A.p.avatar, "spectator", up);
      const kIn = reduced || arr ? 1 : clamp01(tau / 0.45);
      const sc = kIn >= 1 ? 1 : Math.max(0.02, popScale(kIn));
      const alpha = (reduced || arr ? 1 : clamp01(tau / 0.16)) * (arr ? clamp01((t - arr.at + 0.1) / 0.2) : 1);
      const hpx = A.hgt * pxUnit * sc;
      const wpx = hpx * (img.width / img.height);
      const lift = (hop + walkBob + sway) * pxUnit;
      const sx = fp.x, sy = fp.y;
      objs.push({
        layer: 3,
        d: foot.z,
        draw() {
          // Goldener Ring am Boden
          ctx.globalAlpha = alpha * (arr ? 0.85 : 0.3);
          ctx.strokeStyle = "#ffd257";
          ctx.lineWidth = Math.max(1, 0.045 * pxUnit);
          ctx.beginPath();
          ctx.ellipse(sx, sy, 0.55 * pxUnit * sc * (motion && arr ? 1 + 0.08 * Math.sin(anim * 3.4 + i) : 1), 0.16 * pxUnit * sc, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = alpha * 0.32;
          ctx.fillStyle = "#000";
          ctx.beginPath();
          ctx.ellipse(sx, sy, 0.42 * pxUnit * sc, 0.12 * pxUnit * sc, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha;
          ctx.save();
          ctx.translate(sx, sy - lift);
          ctx.rotate(walking ? Math.sin(t * 11 + i) * 0.06 : 0);
          ctx.drawImage(img, -wpx / 2, -hpx, wpx, hpx);
          ctx.restore();
          ctx.globalAlpha = 1;
        }
      });
      // Namensschild „Neu im Studio“ für frisch eingelaufene Zuschauer
      if (arr && t >= arr.at && t < arr.at + NEW_PLATE_S) {
        const bob = motion ? Math.sin(anim * 3.4 + i) * 0.04 : 0;
        addBillboard(getPlate(arr.name, "Neu im Studio", "names"), ax, 1.5 + bob, az + 0.02, 0.54, 3, 0.5);
      }
    }

    // --- Namensschild vorne auf der Bühne (Namens-Show) ---
    if (mode === "names" && namesNowName) {
      const plate = getPlate(namesNowName, sceneState.headline || "Namen-Show", "names");
      addBillboard(plate, 0, 1.38, -2.02, 0.72, 3, 0.4);
    }

    // --- Konfetti nur beim Jubeln über der Bühne (nicht bei reduzierter Bewegung) ---
    const confettiOn = moodState !== "idle" && motion > 0;
    const confetti = confettiOn ? confettiPieces() : null;
    if (confettiOn && confetti) {
      for (let i = 0; i < confetti.length; i++) {
        const c = confetti[i];
        const y = 6.9 - ((t * c.speed + c.phase * 7.2) % 7.2);
        const x = c.x + Math.sin(t * 1.6 + c.wob) * 0.4;
        const cp = toCam(x, y, c.z);
        if (cp.z < NEAR + 0.4) continue;
        const p = proj(cp);
        const sz = Math.min(10, Math.max(2, c.size * (focal / cp.z) * 1.8));
        const col = PALETTE[c.ci];
        objs.push({
          layer: 3,
          d: cp.z + 0.25,
          draw() {
            ctx.fillStyle = col;
            if (c.long) {
              ctx.save();
              ctx.translate(p.x, p.y);
              ctx.rotate(t * c.spin + c.phase * 6.3);
              ctx.fillRect(-sz * 0.22, -sz * c.len / 2, sz * 0.44, sz * c.len);
              ctx.restore();
            } else {
              ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
            }
          }
        });
      }
    }

    objs.sort((a, b) => (a.layer - b.layer) || (b.d - a.d));
    for (let i = 0; i < objs.length; i++) objs[i].draw();

    // --- Scheinwerfer: bewegte Kegel, Fokus auf aktive Figur / Platz 1 ---
    let focusX = W / 2;
    if (focusWorld) {
      const fc = toCam(focusWorld.x, focusWorld.y, focusWorld.z);
      if (fc.z > NEAR) focusX = proj(fc).x;
    } else if (mode === "podium" && podiumRows && podiumRows.length) {
      const topRow = podiumRows[0];
      const fc = toCam(topRow.x, topRow.footY + 0.7, topRow.z);
      if (fc.z > NEAR) focusX = proj(fc).x;
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const beam = (x0, x1, alpha, topHalf, bottomHalf, rgb) => {
      if (alpha <= 0) return;
      const g = ctx.createLinearGradient(x0, 0, x1, H * 0.9);
      g.addColorStop(0, "rgba(" + rgb + ", " + alpha.toFixed(3) + ")");
      g.addColorStop(1, "rgba(" + rgb + ", 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0 - topHalf, 0);
      ctx.lineTo(x0 + topHalf, 0);
      ctx.lineTo(x1 + bottomHalf, H * 0.93);
      ctx.lineTo(x1 - bottomHalf, H * 0.93);
      ctx.closePath();
      ctx.fill();
    };
    const lampCount = 4;
    for (let i = 0; i < lampCount; i++) {
      const lx = W * (0.1 + i * 0.27);
      const sway = motion ? Math.sin(t * 0.55 + i * 1.7) * W * 0.11 : Math.sin(i * 1.7) * W * 0.03;
      const tx = lx + sway + (i - 1.5) * W * 0.03;
      const a = 0.065 + (motion ? 0.02 * Math.sin(t * 1.9 + i) : 0);
      beam(lx, tx, a, 7, W * 0.12, "255, 226, 140");
    }
    if (mode === "names" || mode === "podium") {
      const pulse = motion ? 0.035 * Math.sin(t * 2.4) : 0;
      beam(W * 0.5, focusX, 0.16 + pulse, 11, W * 0.1, "255, 240, 190");
    }
    ctx.restore();
    // Lichtpunkte oben
    ctx.fillStyle = "#ffd257";
    for (let i = 0; i < lampCount; i++) {
      const lx = W * (0.1 + i * 0.27);
      ctx.fillRect(lx - 5, 0, 10, 4);
    }

    // Vignette
    const vg = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.5, H * 1.05);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.42)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // --- Kamera-Blitzgewitter beim Podium / Champion ---
    if (mode === "podium" && motion && (sceneState.champion || sceneState.winner)) {
      const flashRate = sceneState.champion ? 1.55 : 0.85;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let k = 0; k < 7; k++) {
        const cyc = (t * flashRate + k * 0.37) % 1;
        if (cyc > 0.14) continue;
        const strength = 1 - cyc / 0.14;
        const fx2 = W * (k % 2 === 0 ? 0.05 + ((k * 37) % 36) / 100 : 0.6 + ((k * 53) % 36) / 100);
        const fy2 = H * (0.16 + ((k * 41) % 66) / 100);
        const size = (k % 2 === 0 ? 10 : 7) * (0.7 + 0.5 * strength) * Math.min(1.3, W / 420);
        ctx.globalAlpha = 0.85 * strength;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(fx2, fy2, size * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(fx2 - size, fy2 - size * 0.09, size * 2, size * 0.18);
        ctx.fillRect(fx2 - size * 0.09, fy2 - size, size * 0.18, size * 2);
        ctx.globalAlpha = 0.4 * strength;
        ctx.fillStyle = "#ffe9a8";
        ctx.beginPath();
        ctx.arc(fx2, fy2, size * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    raf = requestAnimationFrame(frame);
  }

  // Konfetti-Parameter einmalig (stabil)
  let confettiCache = null;
  function confettiPieces() {
    if (confettiCache) return confettiCache;
    confettiCache = Array.from({ length: 58 }, (_, i) => ({
      x: -7.4 + ((i * 47 + 11) % 148) / 10,
      z: -5.8 + ((i * 29) % 45) / 10,
      phase: ((i * 17) % 100) / 100,
      speed: 0.85 + ((i * 7) % 13) / 10,
      wob: i * 1.3,
      ci: (i % 5),
      size: 0.09 + (i % 3) * 0.035,
      long: i % 6 === 0,
      len: 2.2 + (i % 4) * 0.45,
      spin: (i % 2 ? 1 : -1) * (1.4 + (i % 5) * 0.35)
    }));
    return confettiCache;
  }

  // Startwerte
  registerInitial();
  computeNamesNow();
  syncLed();
  updateBadge();
  raf = requestAnimationFrame(frame);

  return {
    setScene(scene, people) {
      applyScene(scene, people);
    },
    setPlayers(people) {
      syncPeople(people);
      computeNamesNow();
      syncLed();
      updateBadge();
    },
    setMood(nextMood) {
      moodState = cleanMood(nextMood);
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      if (ro) { ro.disconnect(); ro = null; }
    }
  };
}
