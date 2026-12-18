// 30 Pixel-Figuren für die Show. Jede Figur ist ein 12×12-Raster und wird als SVG gezeichnet.
// Farben je Rolle: Kandidaten bunt, Moderatoren (Lehrer) rot, Zuschauer grau.

export const SKIN_COUNT = 30;

const HAIR_COLORS = ["#3a2a1e", "#1f1f24", "#c98a2e", "#a8452f", "#8a8f98"];
const SHIRT_COLORS = ["#2f6db5", "#2f7d4f", "#7a4b9c", "#d07a2f", "#1f8a8a", "#b8457a"];
const SKIN_TONES = ["#f4c79c", "#e0a97b", "#a86f4a"];

// Oberkopf (Reihen 0–2) und optionale seitliche Haare in Reihe 4
const HAIR_STYLES = [
  { top: ["....HHHH....", "...HHHHHH...", "..HHSSSSHH.."], side: "...SSSSSS..." }, // kurz
  { top: ["..H.H.HH.H..", "...HHHHHH...", "..HHSSSSHH.."], side: "...SSSSSS..." }, // stachelig
  { top: ["....HHHH....", "...HHHHHH...", "..HHSSSSHH.."], side: "..HSSSSSSH.." }, // lang
  { top: ["..HHHHHHHH..", ".HHHHHHHHHH.", "..HHSSSSHH.."], side: "..HSSSSSSH.." }, // lockig
  { top: ["...CCCCCC...", "..CCCCCCCC..", "..CCSSSSCC.."], side: "...SSSSSS..." }, // Mütze
  { top: ["....HHHH....", "...HHHHHHH..", "..HHSSSSHHH."], side: "..HSSSSSSH.." }  // Zopf
];

const BASE_LOWER = {
  neck: "....SSSS....",
  shirt1: "..TTTTTTTT..",
  shirt2: ".TTTTTTTTTT.",
  shirt3: ".TTTTTTTTTT.",
  legs: "..PPPPPPPP..",
  shoes: "..BB....BB.."
};

const ACCESSORY_ROWS = [
  "..SESSSSES..", // ohne
  "..GEGSSGEG..", // Brille
  "..DDDDDDDD.."  // Sonnenbrille
];

// 30 verschiedene Kombinationen: 6 Frisuren × 5 Haarfarben, dazu variierende Hauttöne,
// Hemdfarben und Brillen. Auch in Rollenfarbe (Lehrer/Zuschauer) bleibt jede Figur anders.
const CAP_ACC = [0, 1, 2, 1, 2];
const COMBOS = Array.from({ length: SKIN_COUNT }, (_, i) => {
  const hair = i % HAIR_STYLES.length;
  const k = Math.floor(i / HAIR_STYLES.length); // 0..4
  const hairColor = k % HAIR_COLORS.length;
  const acc = hair === 4 ? CAP_ACC[k] : (k < 2 ? 0 : (hair % 2 === 0 ? 1 : 2));
  const skinTone = (hair === 4 ? k : k + hair) % SKIN_TONES.length;
  const shirt = (k + hair) % SHIRT_COLORS.length;
  return { hair, hairColor, acc, skinTone, shirt };
});

export function skinParts(id) {
  const n = Math.max(1, Math.min(SKIN_COUNT, Math.floor(Number(id)) || 1));
  const combo = COMBOS[n - 1];
  return {
    id: n,
    hair: HAIR_STYLES[combo.hair],
    hairColor: HAIR_COLORS[combo.hairColor],
    acc: combo.acc,
    shirt: SHIRT_COLORS[combo.shirt],
    skin: SKIN_TONES[combo.skinTone]
  };
}

export function skinRows(id) {
  const p = skinParts(id);
  return [
    p.hair.top[0],
    p.hair.top[1],
    p.hair.top[2],
    ACCESSORY_ROWS[p.acc],
    p.hair.side,
    "...SSMMSS...",
    BASE_LOWER.neck,
    BASE_LOWER.shirt1,
    BASE_LOWER.shirt2,
    BASE_LOWER.shirt3,
    BASE_LOWER.legs,
    BASE_LOWER.shoes
  ];
}

const cache = new Map();

// Farbtabelle je Figur und Rolle (Buchstabe im 12×12-Raster → Farbe).
export function skinColors(id, role) {
  const r = role === "teacher" ? "teacher" : role === "spectator" ? "spectator" : "student";
  const n = Math.max(1, Math.min(SKIN_COUNT, Math.floor(Number(id)) || 1));
  const p = skinParts(n);
  return {
    H: p.hairColor,
    S: p.skin,
    E: "#1f2a37",
    M: "#bd4436",
    T: r === "teacher" ? "#bd4436" : r === "spectator" ? "#7c7f86" : p.shirt,
    P: r === "teacher" ? "#4a2f28" : r === "spectator" ? "#4b5563" : "#2f3f52",
    B: "#1f2a37",
    G: "#1f2a37",
    D: "#111827",
    C: r === "teacher" ? "#8c2f2a" : r === "spectator" ? "#6b7078" : p.hairColor
  };
}

// Liefert das SVG für Figur 1–30 in der Farbe der Rolle (student | teacher | spectator).
export function skinSvg(id, role) {
  const r = role === "teacher" ? "teacher" : role === "spectator" ? "spectator" : "student";
  const n = Math.max(1, Math.min(SKIN_COUNT, Math.floor(Number(id)) || 1));
  const key = n + ":" + r;
  if (cache.has(key)) return cache.get(key);
  const colors = skinColors(n, r);
  const rows = skinRows(n);
  let body = "";
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const c = colors[row[x]];
      if (c) body += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + c + '"/>';
    }
  }
  const svg = '<svg class="pix" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true" focusable="false">' + body + "</svg>";
  cache.set(key, svg);
  return svg;
}
