// „Wer stiehlt mir die Show?“ – 3D-Pixel-Art-Show für die Live-Tafel.
// Zeigt eine aufgeräumte Studio-Karte: Tanzfläche mit Mittelgang, Bühne mit
// LED-Wand, Lautsprechern und Lichtkette. Die Kamera fährt in 3D heran und
// schwenkt über die Bühne. Alle Figuren erscheinen sortiert nacheinander
// (Moderator in der Mitte, dann Kandidaten, dann Zuschauer). Jubeln tun sie
// nur, wenn es etwas zu feiern gibt – am Ende des Finales jubelt die Sieger-Seite.
// Die Szene läuft endlos: Die Kamera fährt einmal heran und schwenkt danach
// ruhig hin und zurück. Neue Figuren erscheinen nach und nach, ohne dass die
// Show neu startet – so zeigt der Zuschauer-Modus dauerhaft die 3D-Karte.

import { skinRows, skinColors } from "./skins.js";

const NEAR = 0.25;
const STAGE_Y = 0.9;
const FLY = 5.6;   // Sekunden Anflug
const ORBIT = 14;  // Sekunden pro Schwenk hin und zurück
const PALETTE = ["#ffd257", "#ff8a6b", "#7cc4ff", "#9be07a", "#f5a3d0"];
const PALETTE_RGB = [[255, 210, 87], [255, 138, 107], [124, 196, 255], [155, 224, 122], [245, 163, 208]];
const ROLE_RANK = { teacher: 0, student: 1, spectator: 2 };

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function popScale(t) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
function tint(idx, f) {
  const c = PALETTE_RGB[idx];
  return "rgb(" + Math.round(c[0] * f) + "," + Math.round(c[1] * f) + "," + Math.round(c[2] * f) + ")";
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

// ---------- Platz auf der Bühne: sortiert und von der Mitte nach außen ----------
// Reihenfolge: Moderator zuerst (vorne Mitte), dann Kandidaten, dann Zuschauer.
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

// ---------- 3D-Show starten; liefert eine Stop-Funktion ----------
export function startTafelShow(canvas, players, mood) {
  const ctx = canvas.getContext("2d");
  const cleanMood = (m) => (m === "student-win" || m === "teacher-win" ? m : "idle");
  let moodState = cleanMood(mood);
  let list = layout(players || []);
  const n0 = list.length;
  const step0 = Math.min(0.28, 3.2 / Math.max(1, n0));
  let appearAt = list.map((_, i) => 0.55 + i * step0);

  const confetti = Array.from({ length: 34 }, (_, i) => ({
    x: -7 + ((i * 47 + 11) % 140) / 10,
    z: -5.6 + ((i * 29) % 41) / 10,
    phase: ((i * 17) % 100) / 100,
    speed: 0.9 + ((i * 7) % 11) / 10,
    wob: i * 1.3,
    ci: (i % 5),
    size: 0.1 + (i % 3) * 0.035
  }));

  // LED-Anzeigen (Pixel-Raster, jede Frame neu gezeichnet)
  const ledMain = document.createElement("canvas");
  ledMain.width = 48; ledMain.height = 22;
  const ledCtx = ledMain.getContext("2d");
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
  function drawLeds(t) {
    // Hauptschirm: geordneter Equalizer, Farben von links nach rechts sortiert
    ledCtx.fillStyle = "#0d0a20";
    ledCtx.fillRect(0, 0, 48, 22);
    ledCtx.fillStyle = "#f2b84b";
    ledCtx.fillRect(0, 0, 48, 1); ledCtx.fillRect(0, 21, 48, 1);
    ledCtx.fillRect(0, 0, 1, 22); ledCtx.fillRect(47, 0, 1, 22);
    for (let b = 0; b < 7; b++) {
      const h = 3 + Math.round((0.5 + 0.5 * Math.sin(t * 3.2 + b * 0.75)) * 11);
      ledCtx.fillStyle = PALETTE[Math.floor(b * 5 / 7)];
      ledCtx.fillRect(4 + b * 6, 21 - h, 4, h);
    }
    // Seitenschirme: Pixel-Stern mit Funkeln
    starCtx.fillStyle = "#0d0a20";
    starCtx.fillRect(0, 0, 24, 16);
    starCtx.fillStyle = "#f2b84b";
    starCtx.fillRect(0, 0, 24, 1); starCtx.fillRect(0, 15, 24, 1);
    starCtx.fillRect(0, 0, 1, 16); starCtx.fillRect(23, 0, 1, 16);
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    starCtx.fillStyle = pulse > 0.35 ? "#ffd257" : "#b9832f";
    for (let y = 0; y < STAR.length; y++) {
      for (let x = 0; x < STAR[y].length; x++) {
        if (STAR[y][x] === "X") starCtx.fillRect(8 + x, 4 + y, 1, 1);
      }
    }
    const tw = Math.floor(t * 4) % 4;
    starCtx.fillStyle = "#ffffff";
    starCtx.fillRect(SPARKS[tw][0], SPARKS[tw][1], 1, 1);
    starCtx.fillRect(SPARKS[(tw + 2) % 4][0], SPARKS[(tw + 2) % 4][1], 1, 1);
  }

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

  const t0 = performance.now();
  let raf = 0;
  let stopped = false;
  const badge = canvas.parentElement ? canvas.parentElement.querySelector(".tafel-3d-badge") : null;
  function updateBadge() {
    if (badge) badge.textContent = "3D-Kamera · " + list.length + (list.length === 1 ? " Figur" : " Figuren");
  }
  updateBadge();
  // Neue Mitspieler erscheinen nach und nach, ohne die Show neu zu starten.
  function setPlayers(nextPlayers) {
    const prev = new Map();
    for (let i = 0; i < list.length; i++) prev.set(list[i].p.id || list[i].p.name, appearAt[i]);
    const next = layout(nextPlayers || []);
    const base = Math.max(0, (performance.now() - t0) / 1000);
    let fresh = 0;
    appearAt = next.map((P) => {
      const key = P.p.id || P.p.name;
      return prev.has(key) ? prev.get(key) : base + 0.15 + fresh++ * 0.28;
    });
    list = next;
    updateBadge();
  }
  // Jubel-Stimmung: "idle" (ruhig), "student-win" (die Klasse jubelt) oder "teacher-win" (nur der Moderator jubelt).
  function setMood(nextMood) {
    moodState = cleanMood(nextMood);
  }

  function frame(now) {
    if (stopped) return;
    // Läuft endlos weiter: kein Neustart, kein Ausblenden.
    const t = Math.max(0, (now - t0) / 1000);
    const W = cssW, H = cssH;
    const focal = H * 1.06;

    // Kamera: fährt einmal heran und schwenkt danach endlos ruhig hin und zurück.
    const target = { x: 0, y: 2.15, z: -3.9 };
    const fly = clamp01(t / FLY);
    const dist = lerp(15.8, 8.7, easeOut(fly)) + 0.2 * Math.sin(t * 0.5 + 0.6) * fly;
    const camY = lerp(8.4, 3.1, easeInOut(fly)) + 0.06 * Math.sin(t * 0.7) * fly;
    const yaw = t < FLY ? -0.4 : 0.4 * Math.sin(((t - FLY) / ORBIT) * Math.PI * 2 - Math.PI / 2);
    const px = target.x + Math.sin(yaw) * dist;
    const pz = target.z + Math.cos(yaw) * dist;
    const py = camY;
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

    // Ebenen: -1 Rückwand, 0 Wanddeko (LED, Lichtkette), 1 Boden, 2 Bühne + Türme, 3 Figuren + Konfetti.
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

    drawLeds(t);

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
      const on = (b + Math.floor(t * 6)) % 4 !== 0;
      addPoly(rectXY(bx - 0.16, 6.09, bx + 0.16, 6.41, -6.37), on ? (b % 2 === 0 ? "#ffd257" : "#fff3c4") : "#4a3a78", 0, false);
    }
    addBillboard(ledMain, 0, 4.0, -6.28, 2.7, 0, 0.35);
    addBillboard(ledStar, -5.0, 3.95, -6.28, 1.9, 0, 0.35);
    addBillboard(ledStar, 5.0, 3.95, -6.28, 1.9, 0, 0.35);

    // --- Tanzfläche: Schachbrett, goldener Mittelgang, je ein Lichtfeld links/rechts ---
    for (let ix = -11; ix < 11; ix++) {
      for (let iz = -7; iz < 12; iz++) {
        const cxTile = ix + 0.5;
        const c = toCam(cxTile, 0, iz + 0.5);
        if (c.z < -2) continue;
        let col;
        if (Math.abs(cxTile) < 2) {
          col = iz % 2 === 0
            ? tint(0, 0.5 + 0.22 * Math.sin(t * 2.4 - iz * 0.55))
            : "#2c2166";
        } else if ((Math.abs(cxTile) === 6.5 || Math.abs(cxTile) === 5.5) && (iz === 0 || iz === 1)) {
          col = tint(Math.abs(cxTile) === 5.5 ? 2 : 4, 0.5 + 0.22 * Math.sin(t * 2.2 + (cxTile > 0 ? 0 : 1.5)));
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
      const on = (b + Math.floor(t * 5)) % 4 !== 0;
      addPoly(rectXY(bx - 0.2, 0.34, bx + 0.2, 0.6, -2.28), on ? "#ffd257" : "#4a3a78", 2, false);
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
      const beacon = Math.sin(t * 6 + s * 1.5) > 0 ? "#ff5f8f" : "#5a2e50";
      addPoly(rectXY(cx - 0.16, 6.45, cx + 0.16, 6.77, -5.45), beacon, 2, false);
    }

    // --- Figuren: erscheinen sortiert nacheinander; Jubel nur für die Sieger-Seite ---
    for (let i = 0; i < list.length; i++) {
      const P = list[i];
      const tau = t - appearAt[i];
      if (tau < 0) continue;
      const foot = toCam(P.x, STAGE_Y, P.z);
      if (foot.z < NEAR + 0.3) continue;
      const fp = proj(foot);
      const pxUnit = focal / foot.z;
      const kIn = clamp01(tau / 0.45);
      const sc = kIn >= 1 ? 1 : Math.max(0.02, popScale(kIn));
      // Jubeln nur, wenn die eigene Seite gewonnen hat; sonst stehen die Figuren ruhig da.
      const cheerSide = moodState === "student-win" ? P.p.role !== "teacher" : moodState === "teacher-win" ? P.p.role === "teacher" : false;
      const cheer = cheerSide ? clamp01((tau - 0.45) / 0.45) : 0;
      const wave = Math.sin(t * 3.6 + i * 0.55);
      const idle = Math.abs(Math.sin(t * 1.5 + i * 0.7)) * 0.035;
      const jump = cheer * Math.abs(wave) * 0.3 + idle * (1 - cheer);
      const tilt = cheer * Math.sin(t * 3.6 + i * 0.55 + 1.1) * 0.06;
      const up = cheer > 0 && Math.sin(t * 7.4 + i * 1.15) > -0.15;
      const img = sprite(P.p.avatar, P.p.role, up);
      const alpha = clamp01(tau / 0.16);
      const hpx = P.hgt * pxUnit * sc;
      const wpx = hpx * (img.width / img.height);
      const lift = jump * pxUnit;
      const spark = cheerSide && tau < 0.6 ? tau / 0.6 : -1;
      const sx = fp.x, sy = fp.y;
      objs.push({
        layer: 3,
        d: foot.z,
        draw() {
          ctx.globalAlpha = alpha * 0.38;
          ctx.fillStyle = "#000";
          ctx.beginPath();
          ctx.ellipse(sx, sy, 0.5 * pxUnit * sc, 0.15 * pxUnit * sc, 0, 0, Math.PI * 2);
          ctx.fill();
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
              const c = toCam(P.x + Math.cos(ang) * rad, STAGE_Y + 0.75 + Math.sin(ang) * rad * 0.75, P.z + 0.15);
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

    // --- Konfetti nur beim Jubeln über der Bühne ---
    const confettiOn = moodState !== "idle";
    for (let i = 0; confettiOn && i < confetti.length; i++) {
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
          ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
        }
      });
    }

    objs.sort((a, b) => (a.layer - b.layer) || (b.d - a.d));
    for (let i = 0; i < objs.length; i++) objs[i].draw();

    // --- Scheinwerfer und Vignette ---
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const beam = (x0, x1, alpha) => {
      const g = ctx.createLinearGradient(x0, 0, (x0 + x1) / 2, H * 0.85);
      g.addColorStop(0, "rgba(255, 226, 140, " + alpha.toFixed(3) + ")");
      g.addColorStop(1, "rgba(255, 226, 140, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0 - 8, 0);
      ctx.lineTo(x0 + 8, 0);
      ctx.lineTo(x1 + W * 0.16, H * 0.88);
      ctx.lineTo(x1 - W * 0.16, H * 0.88);
      ctx.closePath();
      ctx.fill();
    };
    beam(W * 0.16, W * 0.44, 0.1 + 0.05 * Math.sin(t * 2.1));
    beam(W * 0.84, W * 0.56, 0.09 + 0.05 * Math.sin(t * 1.7 + 1.3));
    ctx.restore();
    const vg = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.5, H * 1.05);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.42)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    raf = requestAnimationFrame(frame);
  }

  raf = requestAnimationFrame(frame);
  return {
    setPlayers,
    setMood,
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      if (ro) { ro.disconnect(); ro = null; }
    }
  };
}
