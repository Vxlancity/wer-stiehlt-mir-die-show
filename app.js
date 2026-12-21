import { skinSvg as fe, SKIN_COUNT as Je } from "./skins.js";
import { startTafelShow as Qe } from "./tafel3d.js";
import { p2pApi as Ge, p2pConnectLive as _e, p2pSetRole as G } from "./p2p.js";
import { initSound, sfx, playMusic, toggleSound, soundLabel, isSoundOn } from "./sound.js";
const m = (e) => document.querySelector(e),
  r = (e) =>
    String(e ?? "").replace(
      /[&<>"']/g,
      (t) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[t],
    ),
  qt = (e) => Number(e).toLocaleString("de-DE"),
  _ = {
    student: "Kandidat",
    teacher: "Lehrer",
    spectator: "Zuschauer",
    host: "Show-Leitung",
  },
  pe = /^[A-HJ-NP-Z2-9]{5}$/,
  C = [
    "Bei „Wer stiehlt mir die Show?“ spielen alle Schüler gegen bis zu drei Lehrer.",
    "Die leichten Fünf: 5 einfache Fragen, 25 Sekunden pro Frage. Punkte gibt es nach Antwortzeit.",
    "In den drei Kategorien gibt es je 5 Fragen und 30 Sekunden Zeit.",
    "Richtig und schnell bringt mehr Punkte als richtig und langsam. Alle bekommen gleich viele Punkte. Für das Team zählt der Durchschnitt pro Spieler.",
    "Im Finale „Münzen oder nicht“ tritt der beste Schüler gegen den besten Lehrer an.",
    "Zweifeln kostet eine Münze. Nur wenn die Antwort des Lehrers falsch ist, bleibt sie dir erhalten.",
    "Zweifelst du nicht, bekommt der Lehrer den Punkt sicher.",
    "Wer zuerst 5 Final-Punkte hat, gewinnt. Sind alle Münzen weg, gewinnt der Lehrer.",
    "Jeder Spieler hat eine ei\
gene Pixel-Figur – 30 Figuren für 30 Spielplätze.",
    "Zuschauer schauen nur zu: Sie sehen die Live-Tafel im Vollbild und spielen nicht mit.",
    "Der Host entscheidet selbst, ob er als Lehrer oder Schüler mitspielt oder nur die Show leitet.",
    "Die Live-Tafel für Zuschauer zeigt dauerhaft die 3D-Bühne und die Rangliste.",
    "Im Zuschauer-Modus läuft die Live-Tafel im Vollbild – mit 3D-Bühne und Rangliste.",
    "Der Host-Tab ist das Studio: Bleibt er geöffnet, läuft die Show für alle – ganz ohne Server.",
    "Antworten werden eingetippt – Multiple Choice gibt es hier nicht.",
    "Der beste Schüler und der beste Lehrer kommen ins Finale. Jede Frage zählt also.",
    "Der Lehrer antwortet im Finale geheim. Aufgedeckt wird die Antwort nur beim Zweifeln.",
    "Bei einer Schätzfrage reicht die Zahl. Die Einheit steht in der Frage.",
    "Bis zu drei Lehrer spielen mit – jeder Lehrer sammelt Punkte für das Lehrer-Team.",
    "Wer mitten in der Show dazukommt, läuft als Zuschauer ins Studio ein und schaut auf der Live-Tafel zu.",
  ],
  D = [
    "Lies die Frage genau. Groß- und Kleinschreibung ist bei Antworten egal.",
    "Bei Schätzfragen nur die Zahl tippen – keine Einheit.",
    "Im Finale: Zweifle nur, wenn du sicher bist, dass der Lehrer falsch liegt.",
    "Deine Figur kannst du in der Lobby wechseln. Jede Figur gibt es nur einmal.",
    "Der Host kann Rollen nur in der Lobby ändern.",
    "Mit „Link kopieren“ teilst du den Beit\
ritt mit der Klasse.",
    "Bei Verbindungsproblemen verbindet sich die Show automatisch neu – der Host-Tab muss offen bleiben.",
    "Zuschauer spielen nicht mit: Ihre Ansicht ist die Live-Tafel im Vollbild.",
    "Im Finale antworten der beste Schüler und der beste Lehrer gleichzeitig. Beide können Punkte sammeln.",
    "Der Host kann selbst als Lehrer oder Schüler mitspielen. Dann ist er Spieler und Show-Leitung in einer Person.",
    "Lehrer spielen mit: Sie antworten auf jede Quizfrage wie die Schüler und sammeln Punkte für das Lehrer-Team.",
    "Ein Tippfehler ist okay: Prüfe trotzdem die Zahl, bevor du absendest.",
  ],
  me = m("#landing"),
  T = m("#room"),
  A = m("#hostPanel"),
  H = m("#playerPanel"),
  we = m("#roomHeader"),
  $e = m("#toasts"),
  I = m("#btnCreate"),
  Xe = m("#joinForm"),
  k = m("#joinCode"),
  K = m("#joinName"),
  R = m("#joinError"),
  Z = m("#btnJoin"),
  N = m("#tafelWrap"),
  S = m("#tafel"),
  Ye = m("#tafelStage"),
  ge = m("#ladeOverlay"),
  et = m("#ladeTitel"),
  tt = m("#ladeSub"),
  nt = m("#ladeFact"),
  at = m("#ladeTip"),
  s = {
    view: "landing",
    role: null,
    code: null,
    token: null,
    state: null,
    lastKey: "",
    lastIntro: !1,
    pollBusy: !1,
    submitting: !1,
    tafelMode: "",
    tafelRankSig: "",
    tafelAnnounce: "",
    tafelSceneKey: "",
    tafelDomSig: "",
    tafelDomAt: 0,
    tafelDotsHtml: "",
    tafelSeen: null,
    einlaufTimer: 0,
    duelLockKey: "",
    duelModeKey: "",
    introSeed: Math.floor(Math.random() * 97),
    finFallbackAt: 0,
  };
let j = null,
  M = "closed",
  $ = !1,
  X = !1,
  Y = !1,
  ee = 0,
  W = 0;
const te = new Set();
let landingDemo = null,
  landingQuipTimer = 0,
  landingQuipIdx = 0,
  lastTickSec = -1,
  seenReactions = new Set(),
  lastReactionSfx = 0,
  seenDuels = new Set();
let ne = !1,
  ae = 0,
  se = 0,
  ie = 0,
  ve = Math.floor(Math.random() * C.length),
  be = Math.floor(Math.random() * D.length);
const o = {
  key: null,
  startsInBase: 0,
  limitMs: 0,
  syncedAt: 0,
  expired: !1,
  raf: 0,
  timeout: 0,
  fallback: 0,
};
function re(e, t) {
  return "kvl-" + e + "-" + t;
}
function oe(e, t) {
  try {
    return localStorage.getItem(re(e, t)) || "";
  } catch {
    return "";
  }
}
function ye(e, t, n) {
  try {
    localStorage.setItem(re(e, t), n);
  } catch {}
}
function st(e, t) {
  try {
    localStorage.removeItem(re(e, t));
  } catch {}
}
function ke(e, t) {
  const n =
    location.pathname + "?code=" + encodeURIComponent(e) + (t ? "&host=1" : "");
  history.replaceState(null, "", n);
}
const LANDING_DEMO = [
  { id: "demo-1", name: "Mia", role: "student", avatar: "3", score: 300 },
  { id: "demo-2", name: "Ben", role: "student", avatar: "7", score: 200 },
  { id: "demo-3", name: "Lina", role: "student", avatar: "12", score: 100 },
  { id: "demo-4", name: "Frau Berg", role: "teacher", avatar: "21", score: 300 },
  { id: "demo-5", name: "Herr Klein", role: "teacher", avatar: "25", score: 200 },
];
const LANDING_QUIPS = [
  "„Die leichten Fünf“ – 5 Fragen, 25 Sekunden, volle Konzentration!",
  "Duell-Frage! Die Besten aus beiden Teams treten direkt gegeneinander an.",
  "Lehrer gegen Klasse: Wer holt die Punkte?",
  "Schätzfrage: Je näher an der Lösung, desto mehr Punkte.",
  "Im Finale entscheidet eine Münze, wem die Show gehört.",
  "Richtig getippt? Punkte gibt es nach Antwortzeit – für alle gleich viel.",
];
function updateSoundButton() {
  const e = m("#soundToggle");
  e &&
    ((e.textContent = soundLabel()),
    e.setAttribute("aria-pressed", String(isSoundOn())),
    e.classList.toggle("off", !isSoundOn()));
}
function unlockAudio() {
  initSound();
  updateSoundButton();
  if (s.state) {
    syncMusic(s.state);
    handleReactions(s.state);
  }
}
function startLandingDemo() {
  if (landingDemo || s.view !== "landing") return;
  const cv = m("#landingStage");
  if (cv)
    try {
      landingDemo = Qe(cv, LANDING_DEMO, "idle");
      landingDemo.setScene(
        {
          mode: "stage",
          headline: "Wer stiehlt mir die Show?",
          subline: "Schüler gegen Lehrer · Live-Quiz",
          mood: "idle",
        },
        LANDING_DEMO,
      );
    } catch {
      landingDemo = null;
    }
  const q = m("#landingQuip");
  q &&
    ((q.textContent = LANDING_QUIPS[0]),
    clearInterval(landingQuipTimer),
    (landingQuipTimer = setInterval(() => {
      landingQuipIdx = (landingQuipIdx + 1) % LANDING_QUIPS.length;
      q.classList.remove("swap");
      void q.offsetWidth;
      q.textContent = LANDING_QUIPS[landingQuipIdx];
      q.classList.add("swap");
    }, 4200)));
}
function stopLandingDemo() {
  clearInterval(landingQuipTimer);
  landingQuipTimer = 0;
  if (landingDemo) {
    try {
      landingDemo.stop();
    } catch {}
    landingDemo = null;
  }
}
function syncMusic(e) {
  const mode = !e
    ? ""
    : s.view === "host" || s.tafelMode === "spectator"
      ? e.phase === "lobby"
        ? "lobby"
        : e.phase === "show"
          ? "show"
          : e.phase === "finale"
            ? "finale"
            : ""
      : "";
  playMusic(mode);
}
function reactionBarVisible(e) {
  return (
    !!e &&
    s.view !== "landing" &&
    !he(e) &&
    (e.phase === "show" || e.phase === "reveal" || e.phase === "finale")
  );
}
function syncReactionBar() {
  const bar = m("#reactionBar");
  bar && bar.classList.toggle("hidden", !reactionBarVisible(s.state));
  const trb = m(".tafel-reaction-bar");
  if (trb) trb.classList.toggle("hidden", s.tafelMode === "spectator" && duelTafelActive(s.state));
}
function spawnReactionBubble(layer, rx, big) {
  if (!layer || !rx) return;
  const b = document.createElement("span");
  b.className = "reaction-bubble" + (big ? " big" : "");
  b.style.setProperty("--rx", Math.round(8 + Math.random() * 78) + "%");
  b.style.setProperty("--rd", (Math.random() * 0.45).toFixed(2) + "s");
  b.innerHTML =
    '<span class="rb-emoji">' +
    rx.emoji +
    '</span><span class="rb-name">' +
    r(rx.name) +
    "</span>";
  layer.appendChild(b);
  setTimeout(() => b.remove(), 3900);
}
function handleReactions(e) {
  const list = e && Array.isArray(e.reactions) ? e.reactions : [];
  if (!list.length) return;
  const layer = document.getElementById(
    s.tafelMode === "spectator" ? "tafelReactions" : "reactionLayer",
  );
  if (!layer) return;
  const now = Date.now();
  let fresh = 0;
  for (const rx of list) {
    if (!rx || seenReactions.has(rx.id)) continue;
    seenReactions.add(rx.id);
    if (now - (Number(rx.at) || now) > 7000) continue;
    spawnReactionBubble(layer, rx, s.tafelMode === "spectator");
    fresh++;
  }
  if (fresh && now - lastReactionSfx > 150) {
    lastReactionSfx = now;
    sfx("react");
  }
  const rd = document.getElementById("tafelDuelRead");
  if (rd && fresh && s.tafelMode === "spectator" && duelTafelActive(e)) {
    rd.classList.remove("read-new");
    void rd.offsetWidth;
    rd.classList.add("read-new");
  }
}
function resetShowCues() {
  seenReactions = new Set();
  seenDuels = new Set();
  lastTickSec = -1;
  lastReactionSfx = 0;
}
// ---------- Duell-Tafel: Zuschauer lesen mit, alle anderen bekommen ein Sperrbild ----------
function duelLockOverlayHtml(d) {
  return (
    '<div class="tafel-sperre"><div class="ts-label">⚡ DUELL-FRAGE</div><div class="ts-title">Schau an die Tafel!</div><div class="ts-vs">' +
    '<span class="ts-side student">' + r(d.student.name) + '</span><span class="ts-mid">VS</span><span class="ts-side teacher">' + r(d.teacher.name) + "</span></div>" +
    '<div class="ts-hint">Die Frage und die Antwort stehen nur auf der Live-Tafel in der Mitte des Raums. Dieser Bildschirm ist gesperrt, damit niemand sie hier liest.</div></div>'
  );
}
function duelTafelActive(e) {
  return !!(e && e.phase === "show" && e.show && e.show.duel && e.show.duel.student && e.show.duel.teacher && !namesScreenOn(e) && !(showStartsIn(e) > 0));
}
function lockedDuel(e) {
  return e && e.phase === "show" && e.show && e.show.duel && e.show.duel.student ? e.show.duel : null;
}
function isDuelistId(e, d) {
  const id = e && e.you ? e.you.id : null;
  return !!id && !!d && (d.student.id === id || d.teacher.id === id);
}
function makeTafelStageSpark() {
  const st = document.querySelector(".tafel-show-stage");
  if (!st || st.classList.contains("duel-mode")) return;
  const s1 = document.createElement("span");
  s1.className = "td-spark";
  const s2 = document.createElement("span");
  s2.className = "td-spark td-spark-b";
  st.appendChild(s1);
  st.appendChild(s2);
}
function syncDuelMode(e) {
  const on = duelTafelActive(e);
  const d = lockedDuel(e);
  const key = d ? [e.show.round, e.show.qindex, e.show.roundStartedAt, d.student.id, d.teacher.id].join("|") : "";
  if (key && d && !seenDuels.has(key)) {
    seenDuels.add(key);
    sfx("duel");
    if (s.role === "player" && !isDuelistId(e, d)) v("⚡ Duell-Frage: " + d.student.name + " gegen " + d.teacher.name + " – schau an die Tafel!", "info");
  }
  const st = document.querySelector(".tafel-show-stage");
  if (st) {
    st.classList.toggle("duel-mode", on);
    if (on) makeTafelStageSpark();
    else st.querySelectorAll(".td-spark").forEach((sp) => sp.remove());
  }
  const rd = document.getElementById("tafelDuelRead");
  if (rd) {
    rd.classList.toggle("read-new", on);
    if (on && key !== s.duelModeKey) {
      rd.classList.remove("read-new");
      void rd.offsetWidth;
      rd.classList.add("read-new");
    }
  }
  if (key !== s.duelModeKey) {
    s.duelModeKey = key;
    syncDuelLock(e);
    syncReactionBar();
  }
}
function duelLockHtml(e, mode) {
  const d = lockedDuel(e);
  if (!d) return "";
  const youDuel = isDuelistId(e, d);
  return (
    '<div class="duel-lock" role="dialog" aria-modal="true" aria-label="Duell-Frage – schau an die Tafel"><div class="duel-lock-box">' +
    '<div class="duel-lock-lights" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>' +
    '<p class="duel-lock-kicker">⚡ Duell-Frage</p>' +
    '<h2 class="duel-lock-title">Schau an die Tafel!</h2>' +
    '<p class="duel-lock-sub">' +
    r(d.student.name) +
    " gegen " +
    r(d.teacher.name) +
    " – die Frage steht nur auf der Live-Tafel." +
    (youDuel && mode === "player" ? " Du bist im Duell! Lies sie auf der Tafel." : "") +
    "</p>" +
    '<div class="duel-lock-vs">' +
    '<div class="duel-lock-side student">' +
    y(d.student.avatar, "student", "md") +
    "<strong>" +
    r(d.student.name) +
    "</strong><small>Team Schüler</small>" +
    '<em data-role="duel-student">' +
    (d.student.answered ? "✓ hat geantwortet" : "tippt noch …") +
    '</em></div><span class="duel-lock-vsmark" aria-hidden="true">VS</span><div class="duel-lock-side teacher">' +
    y(d.teacher.avatar, "teacher", "md") +
    "<strong>" +
    r(d.teacher.name) +
    "</strong><small>Team Lehrer</small>" +
    '<em data-role="duel-teacher">' +
    (d.teacher.answered ? "✓ hat geantwortet" : "tippt noch …") +
    "</em></div></div>" +
    (youDuel
      ? '<p class="duel-lock-note">Du bist im Duell! Lies die Frage auf der Tafel in der Mitte des Raums. Die Antwort steht dort, sobald das Duell aufgelöst ist.</p>'
      : '<p class="duel-lock-note">Lies die Frage auf der Tafel in der Mitte des Raums. Die Antwort steht dort, sobald das Duell aufgelöst ist.</p>') +
    (mode === "host" && youDuel
      ? '<button type="button" class="btn primary big" data-action="reveal" id="btnReveal" disabled>Jetzt auflösen</button><p class="hint center">Als Duellist siehst du die Frage nur auf der Tafel. Auflösen geht, sobald die Zeit um ist – es geht auch automatisch.</p>'
      : '<div class="waiting small">Warte auf das Duell …</div>') +
    "</div></div>"
  );
}
function duelLockEnter(e, mode) {
  const el = mode === "host" ? A : H;
  const box = el && el.querySelector(".duel-lock-box");
  if (!box) return;
  if (el.dataset.lock !== "on") {
    el.dataset.lock = "on";
    if (s.role === mode && !N.contains(document.activeElement)) {
      try {
        if (document.querySelector(".duel-lock #btnReveal")) N.focus({ preventScroll: !0 });
      } catch {}
    }
  }
  const now = document.querySelector(".duel-lock #btnReveal");
  if (now && o.expired) now.disabled = false;
}
function duelLockLeave(mode) {
  const el = mode === "host" ? A : H;
  if (el) {
    delete el.dataset.lock;
    el.removeAttribute("inert");
    el.removeAttribute("aria-hidden");
  }
}
function handleSoundCues(prev, e) {
  if (!e || s.view === "landing") return;
  const pPh = prev ? prev.phase : "";
  if (prev && pPh !== e.phase) {
    if (e.phase === "show") {
      sfx("whoosh");
      lastTickSec = -1;
    } else if (e.phase === "reveal") sfx("reveal");
    else if (e.phase === "finale") sfx("duel");
  } else if (
    e.phase === "show" &&
    prev.show &&
    e.show &&
    (prev.show.qindex !== e.show.qindex || prev.round !== e.round)
  ) {
    sfx("whoosh");
    lastTickSec = -1;
  } else if (
    e.phase === "finale" &&
    e.fin &&
    prev.fin &&
    e.fin.step === "decision" &&
    prev.fin.step !== "decision"
  ) {
    sfx("drumroll");
  }
  const doneNow =
    (e.phase === "finale" && e.fin && e.fin.done && e.fin.winner) ||
    (e.phase === "ended" && e.final && e.final.winner);
  const doneBefore =
    prev &&
    ((prev.phase === "finale" && prev.fin && prev.fin.done && prev.fin.winner) ||
      (prev.phase === "ended" && prev.final && prev.final.winner));
  if (doneNow && !doneBefore) {
    const w = e.phase === "ended" ? e.final.winner : e.fin.winner;
    sfx(w === "student" ? "win" : "teacher");
  }
}
function pickLine(lines, seed) {
  return lines[Math.abs(Math.floor(seed)) % lines.length];
}
function commentFor(rv) {
  if (!rv) return "";
  const results = Array.isArray(rv.results) ? rv.results : [];
  const seed = (Number(rv.round) || 0) * 17 + (Number(rv.qindex) || 0) * 7 + 3;
  const students = results.filter((x) => x.role !== "teacher");
  const teachers = results.filter((x) => x.role === "teacher");
  const answered = results.filter((x) => x.answer != null);
  const cS = students.filter((x) => x.correct).length;
  const cT = teachers.filter((x) => x.correct).length;
  if (rv.duel) {
    const d = rv.duel;
    if (d.winner === "both")
      return "Duell-Unentschieden! " + d.student.name + " und " + d.teacher.name + " liefern beide ab.";
    if (d.winner === "student")
      return "Duell gewonnen! " + d.student.name + " lässt " + d.teacher.name + " stehen – die Klasse jubelt.";
    if (d.winner === "teacher")
      return "Duell gewonnen! " + d.teacher.name + " zeigt " + d.student.name + ", wo die Kreide hängt.";
    return "Duell ohne Sieger! " + d.student.name + " und " + d.teacher.name + " tippen beide daneben.";
  }
  if (rv.question && rv.question.typ === "estimate") {
    if (!answered.length)
      return pickLine(["Funkstille! Niemand traut sich zu schätzen.", "Keine einzige Zahl – das Studio hält den Atem an."], seed);
    if (!cS && !cT)
      return pickLine(["Knapp vorbei ist auch daneben – diesmal gab es keine Punkte.", "Alle haben wild geschätzt. Die Lösung lag woanders."], seed);
    return pickLine(["Gut geschätzt! Die Zahlen liegen nah an der Lösung.", "Schätzen ist Glückssache – heute mit Punkten."], seed);
  }
  if (!answered.length)
    return pickLine(["Funkstille im Studio! Niemand wollte antworten.", "Der Stift bleibt liegen – keine Antwort eingetippt."], seed);
  if (!cS && !cT)
    return pickLine(["Autsch! Die Frage war wohl zu gemein.", "Alle daneben – der Lehrer grinst, die Klasse auch."], seed);
  if (!cS && cT)
    return pickLine(["Die Lehrer zeigen, wo der Hammer hängt!", "Lehrer-Punkte! Die Klasse muss aufpassen."], seed);
  if (cS && !cT)
    return pickLine(["Die Klasse räumt ab – die Lehrer schauen in die Röhre!", "Schüler-Punkte! Da wird der Lehrer blass."], seed);
  if (students.length && teachers.length && cS === students.length && cT === teachers.length)
    return pickLine(["Alle richtig! Die Frage war ein Volltreffer.", "Volle Punktzahl für alle – so mag man das."], seed);
  return pickLine(["Beide Teams punkten – das Duell bleibt spannend.", "Die Klasse ist wach: richtige Antworten auf beiden Seiten."], seed);
}
function commentHtml(rv) {
  const t = commentFor(rv);
  return t
    ? '<div class="show-comment" role="note"><span class="show-comment-mic" aria-hidden="true">🎤</span><div><span class="show-comment-label">Show-Leitung</span><p>' +
        r(t) +
        "</p></div></div>"
    : "";
}
function duelShowHtml(d) {
  if (!d) return "";
  return (
    '<div class="duel-banner show" role="note"><div class="duel-tag">⚡ Duell-Frage</div><div class="duel-row">' +
    '<div class="duel-side student">' +
    y(d.student.avatar, "student", "sm") +
    '<div class="duel-side-info"><strong>' +
    r(d.student.name) +
    '</strong><small>Team Schüler</small><em id="duelStatusStudent">' +
    (d.student.answered ? "hat geantwortet ✓" : "tippt noch …") +
    "</em></div></div>" +
    '<div class="duel-vs" aria-hidden="true">VS</div>' +
    '<div class="duel-side teacher">' +
    y(d.teacher.avatar, "teacher", "sm") +
    '<div class="duel-side-info"><strong>' +
    r(d.teacher.name) +
    '</strong><small>Team Lehrer</small><em id="duelStatusTeacher">' +
    (d.teacher.answered ? "hat geantwortet ✓" : "tippt noch …") +
    "</em></div></div></div>" +
    '<p class="duel-note">Nur die beiden Besten treten an. ' +
    (d.points === "bis 500" ? "Punkte je nach Nähe zur Lösung." : "Richtig = Punkte nach Antwortzeit.") +
    "</p></div>"
  );
}
function duelRevealHtml(d) {
  if (!d) return "";
  const win =
    d.winner === "student"
      ? "Team Schüler holt das Duell!"
      : d.winner === "teacher"
        ? "Team Lehrer holt das Duell!"
        : d.winner === "both"
          ? "Unentschieden – beide Teams punkten!"
          : "Kein Team holt das Duell.";
  const row = (p, role, lbl) =>
    '<div class="duel-side ' +
    role +
    (p.correct ? " ok" : " bad") +
    '">' +
    y(p.avatar, role, "sm") +
    '<div class="duel-side-info"><strong>' +
    r(p.name) +
    "</strong><small>" +
    lbl +
    " · " +
    (p.correct ? "+" + p.points + " Punkte" : "leider falsch") +
    '</small></div><span class="duel-mark" aria-hidden="true">' +
    (p.correct ? "✓" : "✗") +
    "</span></div>";
  return (
    '<div class="duel-banner reveal ' +
    d.winner +
    '"><div class="duel-tag">⚡ Duell-Ergebnis</div><div class="duel-row">' +
    row(d.student, "student", "Schüler") +
    '<div class="duel-vs" aria-hidden="true">VS</div>' +
    row(d.teacher, "teacher", "Lehrer") +
    '</div><p class="duel-note"><strong>' +
    r(win) +
    "</strong></p></div>"
  );
}
function tafelDuelHtml(d, live) {
  if (!d) return "";
  const side = (p, role, label) =>
    '<div class="td-side ' +
    role +
    (live ? "" : p.correct ? " ok" : " bad") +
    '">' +
    y(p.avatar, role, "sm") +
    '<div class="td-info"><strong>' +
    r(p.name) +
    "</strong><small>" +
    label +
    (live ? (p.answered ? " ✓" : " …") : p.correct ? " ✓ +" + p.points : " ✗") +
    "</small></div></div>";
  const note = live
    ? "Nur die beiden Besten treten an · " + (d.points === "bis 500" ? "Punkte je nach Nähe zur Lösung" : "Richtig = Punkte nach Antwortzeit")
    : d.winner === "both"
      ? "Unentschieden – beide Teams punkten!"
      : d.winner === "student"
        ? "Team Schüler holt das Duell!"
        : d.winner === "teacher"
          ? "Team Lehrer holt das Duell!"
          : "Kein Team holt das Duell.";
  return (
    '<div class="td-tag">⚡ ' +
    (live ? "Duell-Frage" : "Duell-Ergebnis") +
    '</div><div class="td-row">' +
    side(d.student, "student", "Schüler") +
    '<span class="td-vs">VS</span>' +
    side(d.teacher, "teacher", "Lehrer") +
    '</div><div class="td-note">' +
    note +
    "</div>"
  );
}
function confettiHtml() {
  let out = "";
  const cols = ["#ffd84d", "#b3261e", "#2f5fb3", "#1f7a43", "#ff8a6b"];
  for (let i = 0; i < 26; i++)
    out +=
      '<span style="--x:' +
      Math.round(Math.random() * 100) +
      "%;--d:" +
      (Math.random() * 0.8).toFixed(2) +
      "s;--c:" +
      cols[i % 5] +
      '"></span>';
  return '<div class="winner-confetti" aria-hidden="true">' + out + "</div>";
}
async function x(e, t = {}) {
  try {
    return await Ge(e, t);
  } catch (n) {
    const a = new Error(
      (n && n.message) || "Etwas ist schiefgelaufen. Versuche es noch einmal.",
    );
    throw ((a.status = n && typeof n.status == "number" ? n.status : 0), a);
  }
}
async function b(e, t, n) {
  if (te.has(n)) return !1;
  te.add(n);
  try {
    return (
      await x(e, {
        method: "POST",
        body: { code: s.code, token: s.token, ...t },
      }),
      !0
    );
  } catch (a) {
    return v(a.message || "Aktion fehlgeschlagen.", "error"), !1;
  } finally {
    te.delete(n);
  }
}
function v(e, t = "info") {
  const n = document.createElement("div");
  (n.className = "toast " + t),
    (n.textContent = e),
    $e.appendChild(n),
    setTimeout(() => {
      (n.style.transition = "opacity .25s"),
        (n.style.opacity = "0"),
        setTimeout(() => n.remove(), 260);
    }, 3600);
}
function Me() {
  (nt.textContent = C[ve % C.length]),
    (at.textContent = D[be % D.length]),
    ve++,
    be++;
}
function O(e, t, n = {}) {
  clearTimeout(ie),
    (ne = !0),
    (ae = Date.now() + (n.minMs || 0)),
    (et.textContent = e || "Einen Moment …"),
    (tt.textContent = t || ""),
    ge.classList.remove("hidden"),
    Me(),
    clearInterval(se),
    (se = setInterval(Me, 2600));
}
function F(e) {
  if (ne) {
    if (!e && Date.now() < ae) {
      clearTimeout(ie), (ie = setTimeout(() => F(!1), ae - Date.now() + 10));
      return;
    }
    (ne = !1), clearInterval(se), ge.classList.add("hidden");
  }
}
function it() {
  return M === "connected"
    ? "Live"
    : M === "connecting"
      ? "Verbinde …"
      : M === "disconnected"
        ? "Offline – verbinde neu …"
        : "Offline";
}
function V() {
  const e = m("#liveBadge");
  e &&
    ((e.className = "live-status " + M),
    (e.innerHTML = '<span class="dot"></span>' + r(it())));
}
function U() {
  if (j) {
    try {
      j.close();
    } catch {}
    j = null;
  }
  (M = "closed"), V();
}
function Se() {
  U();
  try {
    j = _e({
      room: "room:" + s.code,
      ticketBody: { token: s.token },
      onStatus(e) {
        (M = e), V(), e === "connected" && Le();
      },
      onMessage(e) {
        if (e)
          if (e.type === "broadcast" && e.event === "update") {
            if ((e.data || {}).phase === "closed") {
              (s.view === "host" || s.view === "player") &&
                z("Der Raum wurde geschlossen.");
              return;
            }
            Le();
          } else e.type === "broadcast" && e.event === "count" && rt(e.data);
      },
    });
  } catch {
    (M = "disconnected"), V();
  }
}
function Le() {
  ee ||
    (ee = setTimeout(() => {
      (ee = 0), w();
    }, 60));
}
function rt(e) {
  const t = s.state;
  !t ||
    t.phase !== "show" ||
    !t.show ||
    !e ||
    e.round !== t.show.round ||
    e.qindex !== t.show.qindex ||
    (typeof e.answeredCount == "number" &&
      (t.show.answeredCount = e.answeredCount),
    typeof e.playerCount == "number" && (t.show.playerCount = e.playerCount),
    E(t),
    s.tafelMode === "spectator" && syncTafel());
}
function Te() {
  (we.innerHTML =
    '<div class="room-code-box"><span class="label">Show-Code</span><strong>' +
    r(s.code) +
    '</strong></div><button type="button" class="btn ghost small" data-action="copy">Link kopieren</button><span class="spacer"></span><span class="live-status" id="liveBadge"><span class="dot"></span>Verbinde …</span>'),
    V();
}
function xe(e) {
  me.classList.add("hidden"),
    document.body.classList.add("in-room"),
    T.classList.remove("hidden"),
    A.classList.toggle("hidden", e !== "host"),
    H.classList.toggle("hidden", e !== "player"),
    e === "host" ? (H.innerHTML = "") : (A.innerHTML = ""),
    stopLandingDemo(),
    syncReactionBar();
}
async function Fe(e, t) {
  U(),
    le(),
    G("host"),
    (s.view = "host"),
    (s.role = "host"),
    (s.code = e),
    (s.token = t),
    (s.state = null),
    (s.lastKey = ""),
    (s.submitting = !1),
    (s.tafelMode = ""),
    (s.tafelRankSig = ""),
    (s.duelLockKey = ""),
    (s.duelModeKey = ""),
    resetShowCues(),
    ke(e, !0),
    xe("host"),
    Te(),
    (A.innerHTML =
      '<div class="card"><div class="waiting"><span class="spinner"></span> Raum wird geladen …</div></div>'),
    Se(),
    (await w()) && syncTafel();
}
async function Ce(e, t) {
  U(),
    le(),
    G("player"),
    (s.view = "player"),
    (s.role = "player"),
    (s.code = e),
    (s.token = t),
    (s.state = null),
    (s.lastKey = ""),
    (s.submitting = !1),
    (s.tafelMode = ""),
    (s.tafelRankSig = ""),
    (s.duelLockKey = ""),
    (s.duelModeKey = ""),
    resetShowCues(),
    ke(e, !1),
    xe("player"),
    Te(),
    (H.innerHTML =
      '<div class="card"><div class="waiting"><span class="spinner"></span> Raum wird geladen …</div></div>'),
    Se(),
    (await w()) && syncTafel();
}
function z(e, t = "info") {
  U(),
    le(),
    s.role && s.code && st(s.role, s.code),
    G(null),
    cancelAnimationFrame(o.raf),
    clearTimeout(o.timeout),
    clearTimeout(o.fallback),
    (o.key = null),
    (s.view = "landing"),
    (s.role = null),
    (s.code = null),
    (s.token = null),
    (s.state = null),
    (s.lastKey = ""),
    (s.submitting = !1),
    (s.tafelMode = ""),
    (s.tafelRankSig = ""),
    (s.duelLockKey = ""),
    (s.duelModeKey = ""),
    T.classList.add("hidden"),
    document.body.classList.remove("in-room"),
    closeTafel(),
    me.classList.remove("hidden"),
    (A.innerHTML = ""),
    (H.innerHTML = ""),
    (we.innerHTML = ""),
    (R.textContent = ""),
    F(!0),
    history.replaceState(null, "", location.pathname),
    playMusic(""),
    resetShowCues(),
    syncReactionBar(),
    updateSoundButton(),
    startLandingDemo(),
    e && v(e, t);
}
async function w() {
  if (!s.code || !s.token || s.pollBusy) return !1;
  const e = s.code,
    t = s.role;
  s.pollBusy = !0;
  try {
    const n = await x(
      "/api/state?code=" +
        encodeURIComponent(e) +
        "&token=" +
        encodeURIComponent(s.token),
    );
    return s.code !== e || s.role !== t ? !1 : (ot(n), !0);
  } catch (n) {
    return (
      s.code !== e ||
        (n.status === 404
          ? z(
              t === "host"
                ? "Der Raum ist nicht mehr aktiv. Erstelle eine neue Show."
                : "Der Raum wurde geschlossen.",
            )
          : n.status === 403
            ? z(
                t === "host"
                  ? "Kei\
n Host-Zugang zu diesem Raum."
                  : "Du bist nicht (mehr) in diesem Raum.",
              )
            : F(!0)),
      !1
    );
  } finally {
    s.pollBusy = !1;
  }
}
function ot(e) {
  const t = s.state;
  if (
    s.role === "player" &&
    t &&
    t.phase === "lobby" &&
    e.phase === "lobby" &&
    e.you &&
    t.you &&
    t.you.role !== e.you.role
  ) {
    const a =
      e.you.role === "teacher"
        ? "Der Host hat dich zum Lehrer gemacht!"
        : e.you.role === "spectator"
          ? "Der Host hat dich zum Zuschauer gemacht."
          : "Der Host hat dich zum Kandidaten gemacht!";
    v(a, "info");
  }
  (!t ||
    t.phase !== e.phase ||
    t.round !== e.round ||
    (e.show && t.show && e.show.qindex !== t.show.qindex) ||
    (e.fin && t.fin && e.fin.step !== t.fin.step)) &&
    ((s.submitting = !1), clearTimeout(o.fallback)),
    handleSoundCues(t, e),
    (s.state = e),
    (W = Date.now()),
    (s.finFallbackAt = 0),
    e.phase === "finale" &&
      e.fin &&
      e.fin.step === "decision" &&
      e.fin.decisionAt &&
      (s.finFallbackAt =
        Date.now() +
        Math.max(0, e.fin.decisionAt + (e.fin.decisionMs || 0) - e.serverNow)),
    lt(e),
    F(!1),
    syncDuelLock(e),
    Q(),
    syncTafel(),
    handleReactions(e),
    syncMusic(e),
    syncReactionBar(),
    syncDuelMode(e),
    E(e),
    B();
}
function le() {
  cancelAnimationFrame(o.raf),
    clearTimeout(o.timeout),
    clearTimeout(o.fallback),
    (o.raf = 0),
    (o.timeout = 0),
    (o.fallback = 0),
    (o.key = null),
    (o.expired = !1);
}
function lt(e) {
  cancelAnimationFrame(o.raf),
    clearTimeout(o.timeout),
    clearTimeout(o.fallback),
    (o.raf = 0),
    (o.timeout = 0),
    (o.fallback = 0);
  let t = null;
  if (
    (e.phase === "show" && e.show
      ? (t = {
          startsAt: e.show.roundStartedAt + e.show.countdownMs,
          limit: e.show.limitMs,
          key:
            "q|" +
            e.show.round +
            "|" +
            e.show.qindex +
            "|" +
            e.show.roundStartedAt,
        })
      : e.phase === "finale" &&
        e.fin &&
        e.fin.step === "answer" &&
        (t = {
          startsAt: e.fin.qStartedAt + e.fin.countdownMs,
          limit: e.fin.limitMs,
          key: "f|" + e.fin.q + "|" + e.fin.roundId,
        }),
    !t)
  ) {
    (o.key = null), (o.expired = !1);
    return;
  }
  o.key !== t.key && ((o.key = t.key), (o.expired = !1)),
    (o.startsInBase = t.startsAt - e.serverNow),
    (o.limitMs = t.limit),
    (o.syncedAt = Date.now()),
    o.startsInBase + o.limitMs <= 0 && (o.expired = !0);
  const n = Math.max(0, o.startsInBase + o.limitMs);
  (o.timeout = setTimeout(() => {
    B(), !o.expired && o.key && ce();
  }, n + 40)),
    (o.raf = requestAnimationFrame(ce));
}
function de() {
  const e = Date.now() - o.syncedAt,
    t = o.startsInBase - e;
  return { startsIn: t, remaining: t + o.limitMs };
}
function De() {
  const e = s.state;
  return !e ||
    !o.key ||
    o.expired ||
    (e.phase !== "show" &&
      !(e.phase === "finale" && e.fin && e.fin.step === "answer"))
    ? !1
    : de().startsIn > 0;
}
function ce() {
  !s.state ||
    !o.key ||
    o.expired ||
    (B(), !(o.expired || !o.key) && (o.raf = requestAnimationFrame(ce)));
}
function syncDuelLock(e) {
  const d = lockedDuel(e);
  const key = d ? [s.role, d.student.id, d.teacher.id, d.student.answered ? 1 : 0, d.teacher.answered ? 1 : 0, e.show.round, e.show.qindex, e.show.roundStartedAt].join("|") : "";
  if (key === s.duelLockKey) return;
  const prev = s.duelLockKey;
  s.duelLockKey = key;
  if (!d) {
    if (prev) {
      duelLockLeave(s.role === "host" ? "host" : "player");
      if (s.state) {
        s.lastKey = "";
        Q();
      }
    }
    return;
  }
  if (s.role === "host") {
    if (!isDuelistId(e, d)) {
      A.innerHTML = duelLockHtml(e, "host");
      duelLockEnter(e, "host");
      E(e);
      return;
    }
    duelLockLeave("host");
    s.lastKey = "";
    Q();
    return;
  }
  if (s.role === "player") {
    if (!isDuelistId(e, d)) {
      H.innerHTML = duelLockHtml(e, "player");
      duelLockEnter(e, "player");
      E(e);
    } else {
      duelLockLeave("player");
      s.lastKey = "";
      Q();
    }
  }
}
function B() {
  const e = s.state;
  if (!e || !o.key) return;
  const { startsIn: t, remaining: n } = de();
      if (t > 0) {
    ltIntroDom(e, t);
    !s.lastIntro && o.startsInBase > 0 && ((s.lastKey = ""), Q());
    dt(t, n, o.limitMs, e);
    s.tafelMode === "spectator" && tafelTick(e);
    return;
  }
  s.lastIntro && ((s.lastKey = ""), Q(), E(e)),
    dt(t, n, o.limitMs, e),
    ct(t, n, e),
    s.tafelMode === "spectator" && tafelTick(e),
    n <= 0 && !o.expired && ht();
}
function dt(e, t, n, a) {
  if (e <= 0 && t > 0 && !o.expired && t <= 5000) {
    const sec = Math.ceil(t / 1000);
    if (sec !== lastTickSec) {
      lastTickSec = sec;
      sfx("tick");
    }
  }
  const c = document.getElementById("showTimerFill"),
    l = document.getElementById("showTimerText");
  if (c) {
    const u = Math.max(0, Math.min(100, (t / n) * 100));
    (c.style.width = u + "%"), c.classList.toggle("low", e <= 0 && t <= 8e3);
  }
  if (
    (l &&
      (l.classList.remove("countdown", "over"),
      e > 30
        ? ((l.textContent = "Gleich geht's los … " + Math.ceil(e / 1e3)),
          l.classList.add("countdown"))
        : t > 0
          ? ((l.textContent = Math.ceil(t / 1e3) + " s"),
            t <= 8e3 && l.classList.add("over"))
          : ((l.textContent = "Zeit um!"), l.classList.add("over"))),
    a && a.phase === "show" && a.show)
  ) {
    const u = document.getElementById("answeredCount");
    u && (u.textContent = a.show.answeredCount);
    const d = document.getElementById("playerCount");
    d && (d.textContent = a.show.playerCount);
  }
}
function ct(e, t, n) {
  if (!n) return;
  const a = document.getElementById("answerInput"),
    c = document.getElementById("answerSubmit");
  if (a && c) {
    const u = e <= 0 && t > 0 && !o.expired,
      d = !u || s.submitting;
    a.disabled !== d &&
      ((a.disabled = d),
      !d &&
        !a.dataset.focused &&
        ((a.dataset.focused = "1"), a.focus({ preventScroll: !0 }))),
      c.disabled !== d && !s.submitting && (c.disabled = d);
    const h =
        n.phase === "show"
          ? n.show.question && n.show.question.typ === "estimate"
          : n.fin.question && n.fin.question.typ === "estimate",
      f = u
        ? h
          ? "Zahl eintippen …"
          : "Antwort eintippen …"
        : t <= 0 || o.expired
          ? "Zeit um!"
          : "Gleich geht's los …";
    a.placeholder !== f && !a.value && (a.placeholder = f);
  }
  const l = document.getElementById("btnReveal");
  l && n.phase === "show" && o.key && (l.disabled = !(t <= 0 || o.expired));
}
function E(e) {
  if (e && e.phase === "show" && e.show) {
    const duel = e.show.duel || null;
    const t = document.getElementById("answeredCount");
    t && (t.textContent = duel ? (duel.student.answered ? 1 : 0) + (duel.teacher.answered ? 1 : 0) : e.show.answeredCount);
    const n = document.getElementById("playerCount");
    n && (n.textContent = duel ? 2 : e.show.playerCount);
    if (duel) {
      document.querySelectorAll("[data-role=\"duel-student\"]").forEach((x) => (x.textContent = duel.student.answered ? "✓ hat geantwortet" : "tippt noch …"));
      document.querySelectorAll("[data-role=\"duel-teacher\"]").forEach((x) => (x.textContent = duel.teacher.answered ? "✓ hat geantwortet" : "tippt noch …"));
    }
    const a = document.getElementById("submittedCount");
    a && (a.textContent = duel ? (duel.student.answered ? 1 : 0) + (duel.teacher.answered ? 1 : 0) : e.show.answeredCount);
    const c = document.getElementById("submittedTotal");
    c && (c.textContent = duel ? 2 : e.show.playerCount);
    const tt = e.teams || {};
    const hide = scoreHidden(e);
    const sV = hide ? "–" : "Ø " + ((tt.students && tt.students.score) || 0);
    const tV = hide ? "–" : "Ø " + ((tt.teachers && tt.teachers.score) || 0);
    const sEl = document.getElementById("teamScoreStudents");
    sEl && sEl.textContent !== sV && (sEl.textContent = sV);
    const tEl = document.getElementById("teamScoreTeachers");
    tEl && tEl.textContent !== tV && (tEl.textContent = tV);
  }
}
function ut() {
  const e = s.state;
  if (!e || e.phase !== "finale" || !e.fin || e.fin.step !== "decision") return;
  const t = document.getElementById("btnFinFallback");
  if (!t) return;
  const n = s.finFallbackAt > Date.now();
  t.disabled !== n && (t.disabled = n);
}
function ht() {
  const e = s.state;
  if (
    !e ||
    ((o.expired = !0), sfx("buzz"), he(e)) ||
    (E(e),
    !(
      e.phase === "show" ||
      (e.phase === "finale" && e.fin && e.fin.step === "answer")
    ))
  )
    return;
  const n = document.querySelector(".duel-lock #btnReveal") || document.getElementById("btnReveal");
  n && (n.disabled = !1),
    s.role === "host"
      ? ue(!0)
      : (clearTimeout(o.fallback),
        (o.fallback = setTimeout(() => ue(!0), 1400)));
}
async function ue(e) {
  if (!(Y || !s.state)) {
    Y = !0;
    try {
      await x("/api/reveal", {
        method: "POST",
        body: { code: s.code, token: s.token },
      });
    } catch (n) {
      e ||
        v(
          n.message || "Auflösen hat nicht geklappt.",
          n.status === 409 ? "info" : "error",
        );
    } finally {
      Y = !1;
    }
    w();
  }
}
async function ft() {
  const e = s.state;
  if (!e || he(e)) return;
  const t = e.phase === "show" && e.show,
    n = e.phase === "finale" && e.fin && e.fin.step === "answer";
  if (
    (!t && !n) ||
    s.submitting ||
    (t && ((e.you.role !== "student" && e.you.role !== "teacher") || e.show.myAnswer != null)) ||
    (n &&
      (e.fin.myAnswer != null || !(e.fin.isChallenger || e.fin.isModerator)))
  )
    return;
  const a = document.getElementById("answerInput"),
    c = document.getElementById("answerSubmit"),
    l = document.getElementById("answerError");
  if (!a || !c || !l || a.disabled) return;
  const u = a.value.replace(/\s+/g, " ").trim();
  if (!u) {
    (l.textContent = "Schreibe zuerst eine Antwort."), a.focus();
    return;
  }
  if (u.length > 80) {
    l.textContent = "Die Antwort ist zu lang (maximal 80 Zeichen).";
    return;
  }
  if (o.expired) {
    l.textContent = "Zeit um! Warte auf die Auflösung.";
    return;
  }
  (s.submitting = !0),
    (c.disabled = !0),
    (c.textContent = "Wird gesendet …"),
    (l.textContent = "");
  try {
    const d = await x("/api/answer", {
      method: "POST",
      body: { code: s.code, token: s.token, answer: u },
    });
    s.submitting = !1;
    sfx("pop");
    const h = s.state;
    h &&
      (h.phase === "show" && h.show
        ? ((h.show.myAnswer = u),
          d &&
            typeof d.answeredCount == "number" &&
            (h.show.answeredCount = d.answeredCount),
          d &&
            typeof d.playerCount == "number" &&
            (h.show.playerCount = d.playerCount))
        : h.phase === "finale" &&
          h.fin &&
          ((h.fin.myAnswer = u),
          h.fin.isChallenger && (h.fin.answered.chr = !0),
          h.fin.isModerator && (h.fin.answered.mod = !0)),
      (s.lastKey = ""),
      Q(),
      syncTafel(),
      E(h)),
      w();
  } catch (d) {
    s.submitting = !1;
    const h = document.getElementById("answerSubmit");
    h && ((h.disabled = !1), (h.textContent = "Antwort senden"));
    const f = document.getElementById("answerError");
    f && (f.textContent = d.message || "Antwort konnte nicht gesendet werden."),
      d.status === 409 && w();
  }
}
function y(e, t, n) {
  const a =
    t === "teacher" ? "teacher" : t === "spectator" ? "spectator" : "student";
  return (
    '<span class="av av-' +
    (n || "sm") +
    '" aria-hidden="true">' +
    fe(e || 1, a) +
    "</span>"
  );
}
function J(e) {
  return e === "teacher"
    ? "teacher"
    : e === "spectator"
      ? "spectator"
      : "student";
}
function Kt(e) {
  return '<span class="pill ' + J(e) + '">' + r(_[e] || e) + "</span>";
}
function Ae(e) {
  let t = "";
  for (let n = 0; n < 3; n++)
    t +=
      '<span class="coin' +
      (n < e ? " full" : "") +
      '" aria-hidden="true"></span>';
  return '<span class="coins">' + t + "</span>";
}
function pt(e) {
  const t = C[(s.introSeed + e * 3) % C.length],
    n = D[(s.introSeed * 2 + e * 5) % D.length];
  return { fact: t, tip: n };
}
function He(e) {
  if (!De()) return null;
  if (e.phase === "show" && e.show) {
    const t = e.show;
    return {
      seed: t.round * 5 + t.qindex,
      kicker: "Runde " + t.roundNo + " von " + t.roundsTotal + " · " + t.titel + (t.duel ? " · ⚡ Duell-Frage" : ""),
      title: t.duel ? "Duell!" : t.round === 0 ? "Die leichten Fünf" : t.titel,
      sub:
        "Frage " +
        (t.qindex + 1) +
        " von " +
        t.qTotal +
        " · " +
        Math.round(t.limitMs / 1e3) +
        " Sekunden",
    };
  }
  if (e.phase === "finale" && e.fin && e.fin.step === "answer") {
    const t = e.fin;
    return {
      seed: 20 + t.q,
      kicker:
        "Finale · Münzen oder nicht · Frage " + (t.q + 1) + " von " + t.qTotal,
      title: "Finale!",
      sub:
        (t.challenger ? t.challenger.name : "Herausforderer") +
        " gegen " +
        t.moderator.name,
    };
  }
  return null;
}
function ltIntroDom(e, t) {
  const a = document.getElementById("introCount"),
    w = document.getElementById("introWaitText");
  if (namesScreenOn(e)) {
    const p = namesPositions(e),
      c = p[namesTick(e)];
    if (a) {
      const d = c ? c.name : "…";
      a.textContent !== d && (a.textContent = d);
      a.classList.add("is-name");
    }
    w && w.textContent !== "Namen werden vorgestellt …" && (w.textContent = "Namen werden vorgestellt …");
  } else {
    if (a) {
      const d = String(Math.max(1, Math.min(3, Math.ceil(t / 1e3))));
      a.textContent !== d && (a.textContent = d);
      a.classList.remove("is-name");
    }
    w && w.textContent !== "Die Show startet gleich …" && (w.textContent = "Die Show startet gleich …");
  }
}
function scoreHidden(e) {
  return !!(e && (e.phase === "show" || e.phase === "lobby"));
}
function stagePeople(e) {
  const hide = scoreHidden(e);
  return ((e && e.players) || []).filter((p) => p && p.role !== "spectator").map((p) => (hide ? { ...p, score: 0 } : p));
}
function namesBaseMs(e) {
  const t = e && e.show;
  return t ? Math.max(0, (Number(t.countdownMs) || 0) - (Number(t.namesIntroMs) || 0)) : 0;
}
function showStartsIn(e) {
  if (!e || !e.show) return 0;
  const sh = e.show;
  const elapsed = o.key && o.key.indexOf("q|") === 0 && !o.expired
    ? Math.max(0, Date.now() - o.syncedAt)
    : W ? Math.max(0, Date.now() - W) : 0;
  return (Number(sh.roundStartedAt) || 0) + (Number(sh.countdownMs) || 0) - (Number(e.serverNow) || 0) - elapsed;
}
function namesScreenOn(e) {
  return !!(e && e.phase === "show" && e.show && (Number(e.show.namesIntroMs) || 0) > 0 && showStartsIn(e) > namesBaseMs(e));
}
function namesPositions(e) {
  const rank = (role) => (role === "teacher" ? 0 : role === "spectator" ? 2 : 1);
  return stagePeople(e).slice().sort((a, b) => rank(a.role) - rank(b.role) || String(a.name || "").localeCompare(String(b.name || ""), "de"));
}
function namesTick(e) {
  const pos = namesPositions(e);
  if (!pos.length) return 0;
  const sh = e && e.show;
  if (!sh || !(Number(sh.namesIntroMs) > 0)) return 0;
  const intro = Number(sh.namesIntroMs);
  const base = namesBaseMs(e);
  const left = Math.max(0, Math.min(intro, showStartsIn(e) - base));
  const elapsed = intro - left;
  const per = Math.max(1, Number(sh.namesPerMs) || 1000);
  return Math.max(0, Math.min(pos.length - 1, Math.floor(elapsed / per)));
}
function hostIsTeacher(e) {
  return !!(e && e.you && e.you.isHost && (e.you.mode === "hostteacher" || e.you.role === "teacher"));
}
function hostIsStudent(e) {
  return !!(e && e.you && e.you.isHost && (e.you.mode === "hoststudent" || e.you.role === "student"));
}
function hostIsPlayer(e) {
  return hostIsStudent(e) || hostIsTeacher(e);
}
function Ie(e, t) {
  const { fact: n, tip: a } = pt(e.seed);
  const showingNames = !!t && namesScreenOn(t);
  const positions = showingNames ? namesPositions(t) : [];
  const cur = showingNames ? positions[namesTick(t)] : null;
  const count = showingNames ? (cur ? cur.name : "…") : Math.max(1, Math.min(3, Math.ceil(de().startsIn / 1e3)));
  const waitText = showingNames ? "Namen werden vorgestellt …" : "Die Show startet gleich …";
  return (
    '<section class="card show-stage intro-stage"><div class="intro-lights" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div><p class="intro-kicker">' +
    r(e.kicker) +
    '</p><h2 class="intro-title">' +
    r(e.title) +
    '</h2><p class="intro-sub">' +
    r(e.sub) +
    '</p><div class="intro-count' +
    (showingNames ? " is-name" : "") +
    '" id="introCount" aria-live="polite">' +
    r(count) +
    '</div><p class="intro-wait"><span class="spinner"></span> <span id="introWaitText">' +
    waitText +
    '</span></p><div class="lade-fact"><span class="lade-label">Fakt</span><p>' +
    r(n) +
    '</p></div><div class="lade-fact tip"><span class="lade-label">Tipp</span><p>' +
    r(a) +
    "</p></div></section>"
  );
}
function Re(e, t, n, a) {
  const c = new Set(n.map(String));
  let l = "";
  for (let u = 1; u <= Je; u++) {
    const d = String(u) === String(t),
      h = c.has(String(u)) && !d;
    l +=
      '<button type="button" class="skin-cell' +
      (d ? " active" : "") +
      (h ? " taken" : "") +
      '" data-action="avatar" data-avatar="' +
      u +
      '"' +
      (h ? " disabled" : "") +
      ' aria-pressed="' +
      (d ? "true" : "false") +
      '" aria-label="Figur ' +
      u +
      (h ? " – schon vergeben" : "") +
      '" title="Figur ' +
      u +
      (h ? " – schon vergeben" : "") +
      '">' +
      fe(u, a) +
      "<span>" +
      u +
      "</span></button>";
  }
  return (
    '<div class="skin-grid" role="group" aria-label="Figur wählen">' +
    l +
    "</div>"
  );
}
function mt(e) {
  const t = e.players,
    n = e.settings.hostPlays ? e.settings.hostPlayerId : "",
    a = t.find((i) => i.id === n) || null,
    hostRole = a ? a.role : "",
    teacherCount = t.filter((i) => i.role === "teacher").length,
    otherTeachers = t.filter((i) => i.role === "teacher" && i.id !== n && !i.isHostSeat),
    otherTeacher = otherTeachers[0] || null,
    maxTeachers = e.maxTeachers || 3;
  let c = "";
  for (const i of t) {
    const p = i.isHostSeat || i.id === n,
      g = J(i.role);
    if (p) {
      c +=
        '<li class="player-row host-seat">' +
        y(i.avatar, J(i.role), "sm") +
        '<span class="player-name">' +
        r(i.name) +
        ' <span class="pill ' +
        g +
        '">Du · ' +
        r(_[i.role] || "Lehrer") +
        "</span></span></li>";
      continue;
    }
    const Ue = i.role !== "teacher" && teacherCount >= maxTeachers
        ? ' disabled title="Es spielen schon ' + maxTeachers + ' Lehrer mit"'
        : "";
    c +=
      '<li class="\
player-row">' +
      y(i.avatar, i.role, "sm") +
      '<span class="player-name">' +
      r(i.name) +
      '</span><div class="seg role-seg" role="group" aria-label="Rolle von ' +
      r(i.name) +
      '"><button type="button" class="seg-btn student' +
      (i.role === "student" ? " active" : "") +
      '" data-action="role" data-player-id="' +
      r(i.id) +
      '" data-role="student">Kandidat</button><button type="button" class="seg-btn teacher' +
      (i.role === "teacher" ? " active" : "") +
      '" data-action="role" data-player-id="' +
      r(i.id) +
      '" data-role="teacher"' +
      Ue +
      '>Lehrer</button><button type="button" class="seg-btn spectator' +
      (i.role === "spectator" ? " active" : "") +
      '" data-action="role" data-player-id="' +
      r(i.id) +
      '" data-role="spectator">Zuschauer</button></div><button type="button" class="icon-btn" data-action="kick" data-player-id="' +
      r(i.id) +
      '" title="Entfernen" aria-label="' +
      r(i.name) +
      ' entfernen">✕</button></li>';
  }
  t.length ||
    (c =
      '<li class="empty">Noch niemand da. Teile den Code <strong>' +
      r(e.code) +
      "</strong> mit deiner Klasse.</li>");
  const l = e.settings.order,
    u = [0, 1, 2]
      .map((i) => {
        const p = e.catPool
          .map(
            (g) =>
              '<option value="' +
              r(g.key) +
              '"' +
              (l[i] === g.key ? " selected" : "") +
              (l.includes(g.key) && l[i] !== g.key ? " disabled" : "") +
              ">" +
              r(g.titel) +
              "</option>",
          )
          .join("");
        return (
          '<label clas\
s="cat-slot"><span>Runde ' +
          (i + 2) +
          '</span><select class="input cat-select" data-cat-slot="' +
          i +
          '" aria-label="Kategorie für Runde ' +
          (i + 2) +
          '">' +
          p +
          "</select></label>"
        );
      })
      .join(""),
    d = l.map((i) => {
      const p = e.catPool.find((g) => g.key === i);
      return p ? p.titel : i;
    }),
    h = a
      ? t
          .filter((i) => i.role !== "spectator" && i.id !== a.id)
          .map((i) => String(i.avatar || ""))
      : [],
    f = a
      ? '<div class="host-figure"><div class="my-fig">' +
        y(a.avatar, J(a.role), "xl") +
        '</div><div class="host-figure-pick"><h3>Deine Figur als ' +
        (a.role === "student" ? "Schüler" : "Lehrer") +
        "</h3>" +
        Re(e, a.avatar, h, J(a.role)) +
        "</div></div>"
      : "";
  return (
    '<div class="grid-2"><section class="card"><div class="section-head"><h2>Spieler &amp; Rollen</h2><span class="pill">' +
    e.counts.players +
    " / " +
    e.maxPlayers +
    ' Plätze</span></div><p class="lobby-counts">' +
    e.counts.students +
    (e.counts.students === 1 ? " Kandidat" : " Kandidaten") +
    " · " +
    e.counts.teachers +
    " Lehrer" +
    " · " +
    e.counts.spectators +
    ' Zuschauer</p><div class="lobby-teams"><span class="team-chip students"><span class="team-dot" aria-hidden="true"></span>Team Schüler: <strong>' +
    e.counts.students +
    '</strong></span><span class="team-chip teachers"><span class="team-dot" aria-hidden="true"></span>Team Lehrer: <strong>' +
    e.counts.teachers +
    " / " +
    maxTeachers +
    '</strong></span></div><ul class="player-list">' +
    c +
    '</ul><p class="hint">Alle <strong>Schüler</strong> spielen gegen bis zu <strong>3 Lehrer</strong>: Jeder tippt Antworten und sammelt Punkte für sein Team. Der beste Schüler und der beste Lehrer kommen ins Finale. <strong>Zuschauer</strong> schauen auf der Live-Tafel zu.</p></sectio\
n><section class="card"><h2>Show-Einstellungen</h2><div class="field-label">Spielst du selbst mit?</div><div class="choice-row"><button type="button" class="choice' +
    (e.settings.hostPlays && hostRole === "teacher" ? " active" : "") +
    '" data-action="hostplay" data-value="1" data-role="teacher">Ja, als Lehrer</button><button type="button" class="choice' +
    (e.settings.hostPlays && hostRole === "student" ? " active" : "") +
    '" data-action="hostplay" data-value="1" data-role="student">Ja, als Schüler</button><button type="button" class="choice' +
    (e.settings.hostPlays ? "" : " active") +
    '" data-action="hostplay" data-value="0">Nein, nur Show-Leitung</button></div><p class="hint">' +
    (e.settings.hostPlays && hostRole === "student"
      ? "Du spielst als Schüler im Team der Klasse. " + (otherTeacher ? otherTeacher.name + " ist als Lehrer dabei." : "Wähle zuerst einen anderen Spieler als Lehrer – der Start ist gesperrt, bis einer da ist.")
      : e.settings.hostPlays
        ? "Du spielst als Lehrer im Lehrer-Team und leitest die Show weiterhin."
        : otherTeacher
          ? "Du leitest die Show und schaust zu. " + otherTeacher.name + " ist als Lehrer dabei – du kannst auch als Schüler oder Lehrer mitspielen."
          : "Du leitest die Show und schaust zu. Ein Spieler übernimmt die Rolle des Lehrers.") +
    '</p><div class="hostname-row"><label class="field-label" for="hostNameInput">Dein Name in der Show</label><div class="hostname-inputs"><input id="hostNameInput" class="input" type="text" maxlength="16" value="' +
    r(e.settings.hostName) +
    '" autocomplete="off" spellcheck="false"><button type="button" class="btn ghost small" data-action="hostname">Speichern</button></div></div>' +
    f +
    '<div class="field-label cat-label">Kategorien für die Runden 2–4</div><p class="hint cat-hint">Runde 1 sind immer „Die leichten Fünf“.</p><div class="cat-slots">' +
    u +
    '</div\
><p class="cat-order-line">Reihenfolge: ' +
    d.map(r).join(" → ") +
    '</p><button type="button" class="btn primary big" data-action="start"' +
    (e.canStart ? "" : " disabled") +
    ">Show starten</button>" +
    (e.canStart
      ? '<p class="hint">4 Quizrunden mit je 5 Fragen, dann das Finale „Münzen oder nicht“. Lass dieses Fenster geöffnet – dein Browser ist das Studio.</p>'
      : '<p class="hint warn">' + r(e.startHint) + "</p>") +
    '<div class="row-gap"><button type="button" class="btn ghost small" data-action="close">Raum schließen</button></div></section></div>'
  );
}
function wt(e) {
  const t = e.you,
    n = t.role,
    a =
      n === "teacher"
        ? "Du bist Lehrer. Du spielst wie die Schüler mit: Tippe richtige Antworten und sammle Punkte für das Lehrer-Team. Als bester Lehrer kommst du ins Finale."
        : n === "spectator"
          ? "Du bist Zuschauer. Du siehst die Live-Tafel im Vollbild mit der 3D-Bühne, dem Einlauf neuer Zuschauer und der Rangliste. Du spielst nicht mit."
          : "Du bist Kandidat im Team der Klasse. Tippe richtige Antworten und sammle Punkte. Der beste Schüler kommt ins Finale.",
    c =
      n === "spectator"
        ? []
        : e.players
            .filter((d) => d.id !== t.id && d.role !== "spectator")
            .map((d) => String(d.avatar || "")),
    l =
      n === "teacher" ? "teacher" : n === "spectator" ? "spectator" : "student",
    u = e.players
      .map((d) => {
        const h = J(d.role);
        return (
          '<\
span class="chip ' +
          h +
          '">' +
          y(d.avatar, h, "xs") +
          " " +
          r(d.name) +
          " <small>" +
          r(_[d.role] || "") +
          "</small></span>"
        );
      })
      .join("");
  return (
    '<div class="lobby-stack"><section class="card stage player-hero"><div class="player-hero-fig">' +
    y(t.avatar, l, "xl") +
    '</div><div class="player-hero-info"><div class="eyebrow">Du spielst als</div><h2 class="role-title ' +
    J(n) +
    '">' +
    r(_[n] || n) +
    "</h2><p>" +
    r(a) +
    '</p></div></section><section class="card"><div class="section-head"><h2>Deine Figur</h2><span class="pill">' +
    (n === "spectator" ? "Freie Wahl" : "Nur einmal pro Figur") +
    '</span></div><p class="hint">Tippe auf eine Figur. Deine Figur sehen alle auf der Bühne und auf der Live-Tafel.</p>' +
    Re(e, t.avatar, c, l) +
    '</section><section class="card"><div class="waiting"><span class="spinner"></span> Warte auf den Host …</div><div class="lobby-info">Runde 1: <strong>Die leichten Fünf</strong> · danach 3 Kategorien · Finale „Münzen oder nicht“</div><div class="players-mini"><h3>Im Studio (' +
    e.players.length +
    ')</h3><div class="chips">' +
    u +
    '</div></div><p class="hint center">Der Host ändert Rollen und Kategorien, solange die Show nicht gestartet ist.</p></section></div>'
  );
}
function gt(e) {
  return e
    ? e.typ === "estimate"
      ? "Schätzfr\
age: Tippe eine Zahl" +
        (e.einheit ? " in " + e.einheit : "") +
        ". Je näher dran, desto mehr Punkte."
      : "Tippe deine Antwort ein, drücke Enter und warte dann auf die Auflösung. Punkte gibt es nach Antwortzeit, für alle gleich viel."
    : "";
}
function teamTotals(e) {
  const t = (e && e.teams) || {};
  const hide = scoreHidden(e);
  return {
    students: hide ? 0 : Number(t.students && t.students.score) || 0,
    teachers: hide ? 0 : Number(t.teachers && t.teachers.score) || 0,
    studentCount: Number(t.students && t.students.count) || 0,
    teacherCount: Number(t.teachers && t.teachers.count) || 0,
  };
}
function teamKey(e) {
  const t = teamTotals(e);
  return t.students + ":" + t.teachers;
}
function teamBarHtml(e) {
  const t = teamTotals(e);
  return (
    '<div class="team-bar" aria-label="Spielstand im Schnitt pro Spieler: Schüler gegen Lehrer" title="Durchschnitt pro Spieler">' +
    '<div class="team-side students"><span class="team-dot" aria-hidden="true"></span><span class="team-name">Schüler</span><strong id="teamScoreStudents">' + (scoreHidden(e) ? "–" : "Ø " + t.students) + "</strong></div>" +
    '<span class="team-vs" aria-hidden="true">:</span>' +
    '<div class="team-side teachers"><strong id="teamScoreTeachers">' + (scoreHidden(e) ? "–" : "Ø " + t.teachers) + '</strong><span class="team-name">Lehrer</span><span class="team-dot" aria-hidden="true"></span></div>' +
    "</div>"
  );
}
function ze(e, t) {
  const n = e.show,
    a = n.question;
  if (!a)
    return '<div class="card"><div class="waiting">Lade Frage …</div></div>';
  const c = a.typ === "estimate",
    duel = n.duel || null,
    l = duel
      ? "Duell · " + (duel.points === "bis 500" ? "bis 500 Punkte" : "Punkte nach Antwortzeit")
      : c
        ? "bis 500 Punkte"
        : "Punkte nach Antwortzeit",
    hostView = t === "host",
    asStudent = t === "student" || (hostView && hostIsPlayer(e)),
    youId = e.you && e.you.id,
    isDuelist = !duel || (!!youId && (duel.student.id === youId || duel.teacher.id === youId));
  let u = "";
  return (
    asStudent && !isDuelist
      ? (u =
          '<div class="show-duel-wait"><strong>⚡ Duell-Frage!</strong><p>' +
          r(duel.student.name) +
          " gegen " +
          r(duel.teacher.name) +
          " – die beiden Besten treten direkt an. Du bist diesmal Zuschauer und kannst mitfiebern.</p></div>")
      : asStudent
      ? n.myAnswer != null
        ? (u =
            '<div class="show-submitted"><span class="tick" aria-hidden="true">✓</span><div><strong>Antwort abgegeben!</strong><p class="show-myanswer">„' +
            r(n.myAnswer) +
            '“</p><p class="hint">Warte auf die anderen … <span id="submittedCount">' +
            n.answeredCount +
            '</span> von <span id="submittedTotal">' +
            n.playerCount +
            "</span> haben geantwortet.</p></div></div>")
        : (u =
            '<form id="answerForm" class="show-answer-form" autocomplete="off" novalidate><input id="answerInput" class="input show-answer-input" type="text" name="answer" maxlength="80" ' +
            (c ? 'inputmode="decimal" ' : "") +
            'placeholder="' +
            (c ? "Zahl eintippen …" : "Antwort eintippen …") +
            '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" aria-label="Deine Antwort"><\
button type="submit" id="answerSubmit" class="btn primary show-submit">Antwort senden</button></form><div id="answerError" class="answer-error" role="alert"></div><p class="hint center">' +
            r(gt(a)) +
            "</p>")
      : hostView
        ? (u =
            '<p class="hint center">' +
            (duel
              ? "Duell-Frage: " + r(duel.student.name) + " gegen " + r(duel.teacher.name) + " antworten. Danach löst du auf."
              : "Die Kandidaten und Lehrer tippen ihre Antworten. Danach löst du auf.") +
            "</p>")
        : (u =
            '<p class="hint center">' +
            (e.you.role === "teacher"
              ? "Du bist Lehrer und antwortest gleich mit."
              : "Du bist Zuschauer und schaust zu. Der Host löst die Frage auf.") +
            "</p>"),
    '<section class="card show-stage"><div class="show-top"><span class="pill show-pill">Runde ' +
      n.roundNo +
      " / " +
      n.roundsTotal +
      " · " +
      r(n.titel) +
      '</span><span class="pill">Frage ' +
      (n.qindex + 1) +
      " / " +
      n.qTotal +
      '</span><span class="pill">' +
      l +
      "</span>" +
      (asStudent && e.you.avatar
        ? '<span class="pill ' + J(e.you.role) + '">' + r(e.you.name) + "</span>"
        : "") +
      "</div>" + teamBarHtml(e) + duelShowHtml(duel) + '<div class="show-q">' +
      r(a.text) +
      "</div>" +
      (c
        ? '<p class="show-qhint">Schätzf\
rage' +
          (a.einheit ? " in " + r(a.einheit) : "") +
          " – tippe nur die Zahl.</p>"
        : "") +
      '<div class="show-timer"><div class="show-timer-fill" id="showTimerFill"></div><div class="show-timer-text" id="showTimerText">…</div></div><div class="show-count">' +
      (duel
        ? '⚡ Duell-Frage: <strong id="answeredCount">' +
          ((duel.student.answered ? 1 : 0) + (duel.teacher.answered ? 1 : 0)) +
          '</strong> von <span id="playerCount">2</span> Duellisten haben geantwortet'
        : '<strong id="answeredCount">' +
          n.answeredCount +
          '</strong> von <span id="playerCount">' +
          n.playerCount +
          "</span> Spieler haben geantwortet") +
      "</div>" +
      u +
      (hostView
        ? '<button type="button" class="btn primary big" data-action="reveal" id="btnReveal" disabled>Jetzt auflösen</button><p class="hint center">Nach Ablauf der Zeit kannst du auflösen. Es geht auch automatisch.</p>'
        : "") +
      "</section>"
  );
}
function Be(e, t) {
  const n = e.reveal,
    a = n.question,
    c = a && a.typ === "estimate",
    duel = n.duel || null,
    myResult = n.myResult,
    myInDuel = !duel || (!!myResult && (myResult.id === duel.student.id || myResult.id === duel.teacher.id));
  let l = "";
  if ((t === "student" || (t === "host" && hostIsPlayer(e))) && myInDuel) {
    const i = n.myResult;
    !i || i.answer == null
      ? (l =
          '<div class="show-verdict bad"><h3>Keine Antwort</h3><p>Du hast in dieser Frage nicht geantwortet.</p><p class="pts">0 Punkte</p></div>')
      : i.correct
        ? (l =
            '<div class="show-verdict good"><h3>Richtig!</h3><p>Deine Antwort: „' +
            r(i.answer) +
            '“</p><p class="pts pts-pop">+' +
            i.points +
            " Punkte</p></div>")
        : (l =
            '<div class="show-verdict bad"><h3>Leider falsch</h3><p>Deine Antwort: „' +
            r(i.answer) +
            '“</p><p class="pts">0 Punkte</p></div>');
  }
  const u = n.winners
      .map((i) => {
        const p = n.results.find((g) => g.id === i);
        return p ? p.name : "";
      })
      .filter(Boolean),
    d = u.length
      ? "Beste in dieser Frage: <strong>" +
        r(u.join(", ")) +
        "</strong> (" +
        n.results
          .filter((i) => n.winners.includes(i.id))
          .map((i) => "+" + i.points)
          .join(", +") +
        " Punkte)"
      : "Niemand hatte die richtige Antwort.",
    h = n.results
      .map((i) => {
        const inDuel = !duel || i.id === duel.student.id || i.id === duel.teacher.id,
          p = duel && !inDuel ? "–" : i.correct ? "✓" : i.answer == null ? "–" : "✗",
          g =
            duel && !inDuel
              ? '<span class="muted">nicht im Duell</span>'
              : i.answer == null
                ? '<span class="muted">keine Antwort</span>'
                : r(i.answer),
          q =
            (duel && inDuel ? ' <span class="pill duel-pill">Duell</span>' : "") +
            (n.winners.includes(i.id) && inDuel ? ' <span class="pill">Beste</span>' : ""),
          role = i.role === "teacher" ? "teacher" : "student";
        return (
          '<li class="res-row ' +
          (i.correct ? "ok" : "bad") +
          " " + role +
          '">' +
          y(i.avatar, role, "xs") +
          '<span class="res-name">' +
          r(i.name) +
          (role === "teacher" ? ' <span class="pill teacher">Lehrer</span>' : "") +
          q +
          '</span><span class="res-answer">' +
          g +
          '</span><span class="res-mark" aria-hidden="true">' +
          p +
          '</span><span class="res-pts">' +
          i.points +
          "</span></li>"
        );
      })
      .join("");
  let f = "";
  return (
    t === "host"
      ? (f =
          '<button type="button" class="btn primary big" data-action="next">' +
          (n.next.hasMoreInRound
            ? "Nächste Frage →"
            : n.next.hasMoreRounds
              ? "Nächste Runde →"
              : "Zum Finale →") +
          "</button>")
      : (f = '<div class="waiting small">Warte auf den Host …</div>'),
    '<section class="card show-stage"><div class="show-top"><span class="pill show-pill">Runde ' +
      n.roundNo +
      " / " +
      n.roundsTotal +
      " · " +
      r(n.titel) +
      '</span><span class="pill">Frage ' +
      (n.qindex + 1) +
      " / " +
      n.qTotal +
      " · Auflösung</span></div>" +
      teamBarHtml(e) +
      (a ? '<div class="show-qsmall">' + r(a.text) + "</div>" : "") +
      duelRevealHtml(duel) +
      '<div class="show-sol"><span>Richtige Antwort</span><strong>' +
      r(n.solution) +
      "</strong></div>" +
      commentHtml(n) +
      l +
      '<p class="hint center">' +
      (c ? "Schätzfrage: Je näher an der Lösung, desto mehr Punkte. " : "") +
      "Punkte nach Antwortzeit: je schneller richtig, desto mehr. Für alle gleich viel.</p>" +
      '<p class="show-winner-line">' +
      d +
      '</p><ul class="show-results">' +
      h +
      "</ul>" +
      f +
      "</section>"
  );
}
function Ee(e) {
  const t = e.challenger || { name: "Herausforderer", avatar: "" },
    n = e.moderator || { name: "Lehrer", avatar: "" };
  return (
    '<div class="fin-board"><div class="fin-side">' +
    y(t.avatar, "student", "lg") +
    '<div class="fin-side-info"><strong>' +
    r(t.name) +
    '</strong><small>Herausforderer</small></div></div><div class="fin-mid"><div class="fin-score"><span>' +
    e.points.student +
    "</span><em>:</em><span>" +
    e.points.teacher +
    '</span></div><div class="fin-target">Zuerst ' +
    e.target +
    ' Punkte</div><div class="fin-coins-line">' +
    Ae(e.coins) +
    " <small>" +
    e.coins +
    " " +
    (e.coins === 1 ? "Münze" : "Münzen") +
    '</small></div></div><div class="fin-side teacher"><div class="fin-side-info"><strong>' +
    r(n.name) +
    "</strong><small>Lehrer</small></div>" +
    y(n.avatar, "teacher", "lg") +
    "</div></div>"
  );
}
function Pe(e, t) {
  const n = e.fin,
    a = n.question,
    c = n.challenger ? n.challenger.name : "Herausforderer",
    l = n.moderator ? n.moderator.name : "Lehrer";
  let u =
    '<div class="show-top"><span class="pill show-pill">Finale · Frage ' +
    (n.q + 1) +
    " / " +
    n.qTotal +
    "</span>" +
    (a && a.kategorieLabel
      ? '<span class="pill">' +
        r(a.kategorieLabel) +
        "</sp\
an>"
      : "") +
    "</div>" +
    Ee(n);
  if (n.step === "answer") {
    const p = a && a.typ === "estimate";
    let g = "";
    if (n.isChallenger || n.isModerator) {
      const q = n.isChallenger ? "herausforderer" : "moderator";
      n.myAnswer != null
        ? (g =
            '<div class="show-submitted"><span class="tick" aria-hidden="true">✓</span><div><strong>Antwort abgegeben (geheim)</strong><p class="show-myanswer">„' +
            r(n.myAnswer) +
            '“</p><p class="hint">' +
            (n.isChallenger
              ? "Warte auf den Lehrer …"
              : "Warte auf den Herausforderer …") +
            "</p></div></div>")
        : (g =
            '<form id="answerForm" class="show-answer-form" autocomplete="off" novalidate><input id="answerInput" class="input show-answer-input" type="text" name="answer" maxlength="80" ' +
            (p ? 'inputmode="decimal" ' : "") +
            'placeholder="' +
            (p ? "Zahl eintippen …" : "Antwort eintippen …") +
            '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" aria-label="Deine Final-Antwort"><button type="submit" id="answerSubmit" class="btn primary show-submit">Antwort senden</button></form><div id="answerError" class="answer-error" role="alert"></div><p class="hint center">' +
            (q === "herausforderer"
              ? "Deine Antwort bleibt geheim. Danach entscheidest du, ob du zweifelst."
              : "Du antwortest als Lehrer – geheim. Der Herausforderer sieht deine Antwort nicht.") +
            "</p>");
    } else
      g =
        '<p class="hint center">' +
        (t === "host"
          ? "Herausforderer und Lehrer antworten gerade geheim."
          : "Herausforderer und Lehrer antworten geheim. Danach wird entschieden.") +
        "</p>";
    return (
      '<section class="card show-stage">' +
      u +
      (a ? '<div class="show-q">' + r(a.text) + "</div>" : "") +
      (p
        ? '<p class="show-qhint">Schätzfrage' +
          (a.einheit ? " in " + r(a.einheit) : "") +
          " – tippe nur die Zahl.</p>"
        : "") +
      '<div class="show-timer"><div class="show-timer-fill" id="showTimerFill"></div><div class="show-timer-text" id="showTimerText">…</div></div><div class="fin-status"><span class="fin-chip' +
      (n.answered.chr ? " done" : "") +
      '">' +
      r(c) +
      ": " +
      (n.answered.chr ? "hat geantwortet ✓" : "antwortet …") +
      '</span><span class="fin-chip' +
      (n.answered.mod ? " done" : "") +
      '">' +
      r(l) +
      ": " +
      (n.answered.mod ? "hat geantwortet ✓" : "antwortet …") +
      "</span></div>" +
      g +
      "</section>"
    );
  }
  if (n.step === "decision") {
    let p;
    return (
      n.isChallenger
        ? (p =
            '<div class="fin-decide"><h3>Zweifelst du?</h3><p>Deine Antwort: <strong>„' +
            r(n.myAnswer == null ? "keine Antwort" : n.myAnswer) +
            '“</strong></p><p class="fin-coins-line">' +
            Ae(n.coins) +
            " Du hast <strong>" +
            n.coins +
            " " +
            (n.coins === 1
              ? "Münze"
              : "Münz\
en") +
            '</strong>.</p><div class="fin-decide-btns"><button type="button" class="btn primary big" data-action="zweifel" data-value="1"' +
            (n.coins <= 0 ? " disabled" : "") +
            '>Zweifeln – 1 Münze setzen</button><button type="button" class="btn ghost big" data-action="zweifel" data-value="0">Nicht zweifeln</button></div><p class="hint">Bei <strong>Zweifeln</strong> wird die Antwort des Lehrers aufgedeckt. Liegt er falsch, behältst du deine Münze. Liegt er richtig, bekommt er den Punkt und du verlierst eine Münze. Bei <strong>Nicht zweifeln</strong> bekommt der Lehrer den Punkt sofort.</p></div>')
        : (p =
            '<div class="fin-wait"><span class="spinner"></span><div><strong>' +
            r(c) +
            ' entscheidet, ob gezweifelt wird …</strong><p class="hint">' +
            (n.isModerator
              ? n.answered.mod
                ? "Deine Antwort ist abgegeben und bleibt verdeckt, bis der Herausforderer entscheidet."
                : "Du hast nicht geantwortet. Der Herausforderer entscheidet jetzt."
              : "Der Herausforderer kann eine Münze setzen und die Antwort des Lehrers anzweifeln.") +
            "</p></div></div>" +
            (t === "host"
              ? '<div class="fin-host-fallback"><button type="button" class="btn ghost" data-action="reveal" id="btnFinFallback" disabled>Ohne Zweifel weiter (falls keine Ant\
wort kommt)</button><p class="hint center">Der Herausforderer hat 20 Sekunden Zeit. Danach kannst du hier weiterschalten: Der Lehrer bekommt den Punkt, seine Antwort bleibt verdeckt.</p></div>'
              : "")),
      '<section class="card show-stage">' +
        u +
        (a ? '<div class="show-qsmall">' + r(a.text) + "</div>" : "") +
        p +
        "</section>"
    );
  }
  const d = n.lastReveal || {},
    h = d.modReveal
      ? '<div class="fin-result-row ' +
        (d.modOk ? "ok" : "bad") +
        '"><span class="fin-rl">Lehrer</span><strong>„' +
        r(d.modAnswer || "keine Antwort") +
        '“</strong><span class="mark" aria-hidden="true">' +
        (d.modOk ? "✓" : "✗") +
        "</span></div>"
      : '<div class="fin-result-row hidden-answer"><span class="fin-rl">Lehrer</span><em>verdeckt – nicht gezweifelt</em><span class="mark" aria-hidden="true">?</span></div>';
  let f;
  d.zweifel && d.coinUsed
    ? (f = d.modWrong
        ? "Zweifel erfolgreich! " +
          l +
          " lag falsch – " +
          c +
          " behält die Münze."
        : "Zweifel verloren! " +
          l +
          " hatte recht – er bekommt den Punkt, die Münze ist weg.")
    : (f = "Nicht gezweifelt: " + l + " bekommt den Punkt sicher.");
  let i = "";
  if (n.done) {
    const p =
      n.winner === "student"
        ? c + " stiehlt den Lehrern die Show!"
        : l + " verteidigt die Show!";
    i =
      confettiHtml() +
      '<div class="show-winner celebrate ' +
      (n.winner === "student" ? "win" : "lose") +
      '"><p class="show-winner-kicker\
">Finale entschieden</p><h2>' +
      r(p) +
      "</h2><p>Endstand " +
      n.points.student +
      " : " +
      n.points.teacher +
      ". " +
      (n.coins <= 0
        ? "Die Münzen des Herausforderers sind aufgebraucht."
        : "") +
      "</p></div>" +
      (t === "host"
        ? '<button type="button" class="btn primary big" data-action="next">Ergebnis anzeigen</button>'
        : '<div class="waiting small">Warte auf den Host …</div>');
  } else
    i =
      t === "host"
        ? '<button type="button" class="btn primary big" data-action="next">Nächste Finale-Frage →</button>'
        : '<div class="waiting small">Warte auf den Host …</div>';
  return (
    '<section class="card show-stage">' +
    u +
    '<div class="show-top"><span class="pill">Auflösung · Frage ' +
    (Number(d.qIndex || 0) + 1) +
    " / " +
    n.qTotal +
    "</span></div>" +
    (a ? '<div class="show-qsmall">' + r(a.text) + "</div>" : "") +
    '<div class="show-sol"><span>Richtige Antwort</span><strong>' +
    r(d.solution || "") +
    '</strong></div><div class="fin-result"><div class="fin-result-row ' +
    (d.chOk ? "ok" : "bad") +
    '"><span class="fin-rl">' +
    r(c) +
    "</span><strong>„" +
    r(d.chrAnswer || "keine Antwort") +
    '“</strong><span class="mark" aria-hidden="true">' +
    (d.chOk ? "✓" : "✗") +
    "</span></div>" +
    h +
    '</div><p class="show-winner-line">' +
    r(f) +
    (d.chOk ? " " + r(c) + " bekommt +1 Punkt." : "") +
    "</p>" +
    i +
    "</section>"
  );
}
function qe(e, t) {
  const n = e.final,
    a = n.challenger || { name: "Herausforderer", avatar: "" },
    c = n.moderator || { name: "Lehrer", avatar: "" },
    l = n.winner === "student",
    u = (e.ranking || [])
      .map(
        (f) =>
          '<li class="tafel-rank' +
          (f.id === a.id ? " finalist" : "") +
          (f.rank <= 3 ? " top" : "") +
          '"><span class="tafel-place">' +
          f.rank +
          ".</span>" +
          y(f.avatar, "student", "sm") +
          '<span class="tafel-name">' +
          r(f.name) +
          (f.id === a.id ? ' <span class="pill">Finalist</span>' : "") +
          '</span><span class="tafel-pts">' +
          f.score +
          "</span></li>",
      )
      .join(""),
    ut = (e.teacherRanking || [])
      .map(
        (f) =>
          '<li class="tafel-rank teacher' +
          (f.rank <= 3 ? " top" : "") +
          '"><span class="tafel-place">' +
          f.rank +
          ".</span>" +
          y(f.avatar, "teacher", "sm") +
          '<span class="tafel-name">' +
          r(f.name) +
          '</span><span class="tafel-pts">' +
          f.score +
          "</span></li>",
      )
      .join(""),
    d = (n.history || [])
      .map((f, i) => {
        const p = f.zweifel
          ? f.modWrong
            ? "Zweifel erfolgreich"
            : "Zweifel verloren"
          : "nicht gezweifelt";
        return (
          '<li class="hist-row"><span>Frage ' +
          (i + 1) +
          "</span><span>Herausforderer " +
          (f.chOk ? "✓" : "✗") +
          "</span><span>" +
          p +
          '</span><span class="pts">' +
          f.chr +
          " : " +
          f.mod +
          "</span></li>"
        );
      })
      .join(""),
    h =
      t === "host"
        ? '<button type="button" class="btn primary big" data-action="reset">Nochmal spielen</button><div class="row-gap center"><button type="button" class="btn ghost small" data-action="close">Raum schließen</button></div>'
        : '<div class="waiting small">Warte auf den Host … er kann eine neue Show starten.</div>';
  return (
    '<section class="card show-stage">' +
    confettiHtml() +
    '<div class="show-winner celebrate ' +
    (l ? "win" : "lose") +
    '">' +
    y(l ? a.avatar : c.avatar, l ? "student" : "teacher", "xl") +
    '<div><p class="show-winner-kicker">Finale ' +
    n.points.student +
    " : " +
    n.points.teacher +
    " · " +
    n.qTotal +
    " Fragen</p><h2>" +
    r(
      l
        ? a.name + " stiehlt den Lehrern die Show!"
        : c.name + " verteidigt die Show!",
    ) +
    "</h2><p>" +
    r(
      l
        ? c.name +
            " hatte das Nachsehen. " +
            (n.coins > 0
              ? a.name + " behält " + n.coins + " Münzen."
              : a.name + " gewinnt das Finale.")
        : c.name +
            " gewinnt das Finale gegen " +
            a.name +
            ". " +
            (n.coins <= 0
              ? "Die Münzen des Herausforderers sind aufgebraucht."
              : "Der Herausforderer kam nicht an 5 Punkte heran."),
    ) +
    "</p></div></div>" +
    Ee(n) +
    teamBarHtml(e) +
    '<div class="ended-grid"><div><h3>Quiz-Rangliste</h3><h4 class="ended-team-head students">Team Schüler</h4><ol class="tafel-ranks">' +
    (u || '<li class="tafel-empty-p">Keine Schüler.</li>') +
    '</ol><h4 class="ended-team-head teachers">Team Lehrer</h4><ol class="tafel-ranks">' +
    (ut || '<li class="tafel-empty-p">Keine Lehrer.</li>') +
    '</ol></div><div><h3>Finale-Verlauf</h3><ul class="hist-list">' +
    (d || '<li class="hist-row">Keine Finalfragen gespielt.</li>') +
    "</ul></div></div>" +
    h +
    "</section>"
  );
}
function hostHTML(e) {
  const t = He(e);
  return t
    ? Ie(t, e)
    : e.phase === "lobby"
      ? mt(e)
      : e.phase === "show"
        ? ze(e, "host")
        : e.phase === "reveal"
          ? Be(e, "host")
          : e.phase === "finale"
            ? Pe(e, "host")
            : e.phase === "ended"
              ? qe(e, "host")
              : '<div class="card"><div class="waiting">Lade …</div></div>';
}
function bt(e) {
  if (e.you && e.you.role === "spectator") return "";
  if (e.phase === "lobby") return wt(e);
  const t = He(e);
  return t
    ? Ie(t, e)
    : e.phase === "show"
      ? ze(e, e.you.role === "student" || e.you.role === "teacher" ? "student" : "observer")
      : e.phase === "reveal"
        ? Be(e, e.you.role === "student" || e.you.role === "teacher" ? "student" : "observer")
        : e.phase === "finale"
          ? Pe(e, "player")
          : e.phase === "ended"
            ? qe(e, "player")
            : '<div class="card"><div class="waiting">Lade …</div></div>';
}
function Ke(e) {
  return e.players
    .map((t) => t.id + ":" + t.role + ":" + t.avatar + ":" + t.name)
    .join(",");
}
function yt(e) {
  const t = e.you || {};
  if (e.phase === "lobby")
    return [
      "H",
      "lobby",
      e.settings.order.join("."),
      e.settings.hostPlays ? 1 : 0,
      e.settings.hostName,
      e.settings.hostPlayerId,
      t.avatar || "",
      t.role,
      e.canStart ? 1 : 0,
      Ke(e),
    ].join("|");
  if (e.phase === "show") {
    const n = e.show;
    return [
      "H",
      "show",
      n.round,
      n.qindex,
      n.roundStartedAt,
      t.role,
      n.myAnswer != null ? 1 : 0,
      n.myAnswer || "",
      n.question ? n.question.text : "",
    ].join("|");
  }
  if (e.phase === "reveal") {
    const n = e.reveal;
    return ["H", "reveal", n.round, n.qindex, t.role, n.myResult ? 1 : 0, n.myResult ? n.myResult.points : "x", teamKey(e)].join("|");
  }
  return e.phase === "finale"
    ? ["H", "fin", t.id || "", t.role, Ze(e.fin)].join("|")
    : e.phase === "ended"
      ? ["H", "ended", Ne(e.final)].join("|")
      : "H|" + e.phase;
}
function kt(e) {
  const t = e.you || {};
  if (e.phase === "lobby")
    return [
      "P",
      "lobby",
      e.settings.order.join("."),
      e.settings.hostPlays ? 1 : 0,
      t.id,
      t.role,
      t.avatar || "",
      Ke(e),
    ].join("|");
  if (e.phase === "show") {
    const n = e.show;
    return [
      "P",
      "show",
      n.round,
      n.qindex,
      n.roundStartedAt,
      t.role,
      n.myAnswer != null ? 1 : 0,
    ].join("|");
  }
  if (e.phase === "reveal") {
    const n = e.reveal;
    return ["P", "reveal", n.round, n.qindex, t.role, n.myResult ? 1 : 0, n.myResult ? n.myResult.points : "x", teamKey(e)].join(
      "|",
    );
  }
  return e.phase === "finale"
    ? ["P", "fin", t.id, t.role, t.avatar || "", Ze(e.fin)].join("|")
    : e.phase === "ended"
      ? ["P", "ended", t.id, t.role, Ne(e.final)].join("|")
      : "P|" + e.phase;
}
function Ze(e) {
  return [
    e.q,
    e.step,
    e.roundId,
    e.points.student,
    e.points.teacher,
    e.coins,
    e.answered.chr ? 1 : 0,
    e.answered.mod ? 1 : 0,
    e.myAnswer != null ? 1 : 0,
    e.myAnswer || "",
    e.isChallenger ? 1 : 0,
    e.isModerator ? 1 : 0,
    e.done ? 1 : 0,
    e.winner || "",
    e.lastReveal ? e.lastReveal.qIndex : "x",
    e.challenger ? e.challenger.id + ":" + e.challenger.avatar : "",
    e.moderator ? e.moderator.id + ":" + e.moderator.avatar : "",
  ].join("~");
}
function Ne(e) {
  return [
    e.winner || "",
    e.points.student,
    e.points.teacher,
    e.coins,
    e.challenger ? e.challenger.id + ":" + e.challenger.avatar : "",
    e.moderator ? e.moderator.id + ":" + e.moderator.avatar : "",
    (e.history || []).length,
    (e.history || [])
      .map(
        (t) =>
          (t.chOk ? 1 : 0) + "" + (t.zweifel ? 1 : 0) + (t.modWrong ? 1 : 0),
      )
      .join("."),
  ].join("~");
}
function Q() {
  const e = s.state;
  if (!e) return;
  const t = De();
  s.lastIntro = t;
  const n = t ? "|intro" : "|q";
  if (s.role === "host") {
    const a = yt(e) + n;
    a !== s.lastKey && ((s.lastKey = a), (A.innerHTML = hostHTML(e)));
  } else if (s.role === "player") {
    const a = kt(e) + n;
    a !== s.lastKey && ((s.lastKey = a), (H.innerHTML = bt(e)));
  }
}
function tafelRankHtml(e) {
  const students = e.ranking || [];
  const teachers = e.teacherRanking || [];
  const tot = teamTotals(e);
  if (!students.length && !teachers.length) return '<p class="tafel-empty-p">Noch keine Spieler im Studio.</p>';
  const fin = (e.fin && e.fin.challenger && e.fin.challenger.id) || (e.final && e.final.challenger && e.final.challenger.id) || null;
  const list = (rows, role) =>
    rows.length
      ? '<ol class="tafel-ranks">' +
        rows.map((a) =>
          '<li class="tafel-rank ' + role + (a.rank <= 3 ? " top" : "") + (a.id === fin ? " finalist" : "") + '">' +
          '<span class="tafel-place">' + a.rank + '.</span>' +
          y(a.avatar, role, "sm") +
          '<span class="tafel-name">' + r(a.name) + (a.id === fin ? ' <span class="pill">Finalist</span>' : "") + '</span>' +
          '<span class="tafel-pts">' + a.score + "</span></li>",
        ).join("") +
        "</ol>"
      : '<p class="tafel-empty-p">Noch keine ' + (role === "teacher" ? "Lehrer" : "Schüler") + ".</p>";
  return (
    '<div class="tafel-team-block students"><h4><span>Team Schüler</span><strong>Ø ' + tot.students + ' Pkt.</strong></h4>' + list(students, "student") + "</div>" +
    '<div class="tafel-team-block teachers"><h4><span>Team Lehrer</span><strong>Ø ' + tot.teachers + ' Pkt.</strong></h4>' + list(teachers, "teacher") + "</div>"
  );
}
function doubtOutcomeText(d) {
  if (!d) return "";
  if (d.zweifel && d.coinUsed) {
    return d.modWrong
      ? "Zweifel erfolgreich: Der Lehrer lag falsch, die Münze bleibt."
      : "Zweifel verloren: Der Lehrer hatte recht, eine Münze ist weg.";
  }
  return "Nicht gezweifelt: Der Lehrer bekommt den Punkt sicher.";
}
function doubtShort(d) {
  if (!d) return "";
  if (d.zweifel && d.coinUsed) return d.modWrong ? "Zweifel erfolgreich" : "Zweifel verloren";
  return "Nicht gezweifelt";
}
function roundPodiumTop(e) {
  return (e.ranking || []).slice(0, 3).map((a) => ({
    id: a.id, name: a.name, avatar: a.avatar, role: "student", score: a.score, rank: a.rank,
  }));
}
function finalPodiumTop(f) {
  if (!f) return [];
  const chr = f.challenger ? { id: f.challenger.id, name: f.challenger.name, avatar: f.challenger.avatar, role: "student", score: f.points ? f.points.student : 0 } : null;
  const mod = f.moderator ? { id: f.moderator.id, name: f.moderator.name, avatar: f.moderator.avatar, role: "teacher", score: f.points ? f.points.teacher : 0 } : null;
  const list = f.winner === "teacher" ? [mod, chr] : [chr, mod];
  return list.filter(Boolean).map((p, i) => ({ ...p, rank: i + 1 }));
}
function finalWinnerName(f) {
  if (!f) return "";
  return f.winner === "teacher"
    ? f.moderator ? f.moderator.name : "Der Lehrer"
    : f.challenger ? f.challenger.name : "Der Herausforderer";
}
function tafelStatusText(e) {
  if (e.phase === "lobby") return "Die Show startet gleich – zuerst kommen „Die leichten Fünf“.";
  if (e.phase === "show" && e.show) {
    const a = e.show;
    const tt = teamTotals(e);
    const base = "Runde " + a.roundNo + " von " + a.roundsTotal + " · " + a.titel + " · Frage " + (a.qindex + 1) + " von " + a.qTotal + " · Team Schüler " + tt.students + " : " + tt.teachers + " Team Lehrer";
    if (namesScreenOn(e)) return "Namen-Show · Runde " + a.roundNo + " von " + a.roundsTotal + " · " + a.titel + " · Gleich geht's los";
    if (showStartsIn(e) > 0) return base + " startet gleich";
    return base + " läuft";
  }
  if (e.phase === "reveal" && e.reveal) {
    const a = e.reveal;
    if (a.next && !a.next.hasMoreInRound) return "Podium nach Runde " + a.roundNo + " · " + a.titel;
    return "Runde " + a.roundNo + " von " + a.roundsTotal + " · " + a.titel + " · Frage " + (a.qindex + 1) + " von " + a.qTotal + " ist aufgelöst";
  }
  const t = e.phase === "finale" ? e.fin : e.final;
  if (!t) return "";
  if (e.phase === "ended")
    return (
      (e.final.winner === "student"
        ? "Finale beendet – " + finalWinnerName(e.final) + " stiehlt den Lehrern die Show!"
        : "Finale beendet – " + finalWinnerName(e.final) + " verteidigt die Show!") +
      " · Münzen: " +
      (t.coins || 0)
    );
  let n = "Antworten sind geheim";
  if (t.step === "decision") n = "Der Herausforderer entscheidet: Zweifeln?";
  else if (t.step === "reveal") n = "Auflösung der Finalfrage";
  return "Finale · Frage " + ((t.q || 0) + 1) + " von " + t.qTotal + " · Münzen: " + t.coins + " · " + n;
}
let L = null;
let tafelPrevFocus = null;
function je() {
  if (L) {
    try {
      L.stop();
    } catch {}
    L = null;
  }
}
function Lt(e) {
  if (!e) return "idle";
  let t = null;
  return (
    e.phase === "ended" && e.final
      ? (t = e.final.winner)
      : e.phase === "finale" && e.fin && e.fin.done && (t = e.fin.winner),
    t === "student" ? "student-win" : t === "teacher" ? "teacher-win" : "idle"
  );
}
function We(e) {
  return e === "student-win"
    ? "Die Klasse jubelt!"
    : e === "teacher-win"
      ? "Die Lehrer jubeln!"
      : "Auf der Bühne";
}
function he(e) {
  return s.role === "player" && !!e && !!e.you && e.you.role === "spectator";
}
function tafelHTML() {
  return (
    '<div class="tafel-slide tafel-spectator"><div class="tafel-spectator-show"><div class="tafel-spectator-head"><div class="tafel-head-row"><h2 id="tafelShowTitle" class="tafel-title" role="heading" aria-level="2">Auf der Bühne</h2><span class="tafel-tag">Live-Tafel</span></div><p id="tafelLiveStatus" class="tafel-live-status" aria-live="off"></p></div>' +
    '<div class="tafel-show-stage"><canvas id="tafel3d" class="tafel-3d" role="img" aria-label="Pixel-Art-Show in 3D mit allen Figuren auf der Bühne"></canvas><span class="tafel-3d-badge">3D-Kamera · Live</span><div id="tafelEinlauf" class="tafel-einlauf hidden" aria-live="polite"></div><div id="tafelDuel" class="tafel-duel hidden" aria-live="off"></div><div id="tafelDuelRead" class="tafel-duel-read hidden"><span class="td-read-badge">⚡ LIVE-DUELL · NUR AUF DER TAFEL</span><h3 class="td-read-title">Duell: Wer weiß die Antwort?</h3><p class="td-read-sub"></p><p class="td-read-live"><span class="td-read-dot" aria-hidden="true"></span>Live auf der Tafel – du siehst die Frage exklusiv.</p></div><div id="tafelComment" class="tafel-comment hidden" aria-live="off"></div><div id="tafelReactions" class="tafel-reactions-layer" aria-hidden="true"></div>' +
    '<div id="tafelHud" class="tafel-hud"><div class="tafel-hud-top"><span id="tafelHudRound" class="tafel-hud-pill tafel-hud-round"></span><span id="tafelHudCat" class="tafel-hud-pill tafel-hud-cat"></span><span id="tafelHudDots" class="tafel-hud-dots" aria-hidden="true"></span><span id="tafelHudQLabel" class="tafel-hud-pill tafel-hud-qlabel"></span></div><div id="tafelHudQ" class="tafel-hud-headline"></div><div class="tafel-hud-timer"><div class="tafel-timer-track"><div id="showTimerFill" class="show-timer-fill tafel-timer-fill"></div><span id="showTimerText" class="show-timer-text tafel-timer-text">…</span></div><div class="tafel-hud-count"><strong id="answeredCount">0</strong><span class="sep">/</span><span id="playerCount">0</span><span class="tafel-hud-count-label">haben geantwortet</span></div></div></div>' +
    '<div id="tafelChamp" class="tafel-champ hidden" aria-live="off"></div>' +
    '<div id="tafelQuestion" class="tafel-qcard hidden"><p id="tafelQKicker" class="tafel-q-kicker"></p><p id="tafelQText" class="tafel-q-text"></p><p id="tafelQSol" class="tafel-q-sol hidden"></p><div id="tafelReveal" class="tafel-reveal hidden"></div><p id="tafelQNote" class="tafel-q-note hidden"></p></div>' +
    '<div id="tafelFinale" class="tafel-finale hidden"><div class="tafel-finale-side"><span class="tafel-finale-role">Herausforderer</span><strong id="tafelFinChrName" class="tafel-finale-name"></strong><span id="tafelFinChrPts" class="tafel-finale-pts">0</span></div><div class="tafel-finale-mid">:</div><div class="tafel-finale-side teacher"><span class="tafel-finale-role">Lehrer</span><strong id="tafelFinModName" class="tafel-finale-name"></strong><span id="tafelFinModPts" class="tafel-finale-pts">0</span></div><p id="tafelFinMeta" class="tafel-fin-meta"></p></div>' +
    '<p class="tafel-empty-p tafel-empty-overlay hidden">Noch keine Charaktere im Studio. Sobald jemand beitritt, treten hier alle auf.</p><div class="tafel-shade" aria-hidden="true"></div></div>' +
    '<p id="tafelAnnounce" class="sr-only" aria-live="polite" aria-atomic="true"></p><div id="tafelLock" class="tafel-lock hidden" aria-hidden="true"></div></div>' +
    '<aside class="tafel-spectator-side" aria-label="Spielstand und Rangliste"><div class="tafel-spectator-side-head"><div id="tafelTeamBoard" class="tafel-team-board"><div class="tafel-team-side students"><span class="tafel-team-label">Schüler</span><strong id="tafelTeamStudents">0</strong></div><span class="tafel-team-vs" aria-hidden="true">:</span><div class="tafel-team-side teachers"><span class="tafel-team-label">Lehrer</span><strong id="tafelTeamTeachers">0</strong></div></div><h3>Rangliste <small>Schüler &amp; Lehrer</small></h3><p id="tafelModLine" class="tafel-mod-line"></p></div><div id="tafelRankLive" class="tafel-rank-live" role="region" aria-label="Live-Rangliste von Schülern und Lehrern" tabindex="0"></div><div class="tafel-reaction-bar" role="group" aria-label="Reaktion senden"><span class="trb-label">Reaktion</span><button type="button" class="trb-btn" data-action="reaction" data-emoji="🔥" aria-label="Feuer">🔥</button><button type="button" class="trb-btn" data-action="reaction" data-emoji="😂" aria-label="Lachen">😂</button><button type="button" class="trb-btn" data-action="reaction" data-emoji="👏" aria-label="Applaus">👏</button><button type="button" class="trb-btn" data-action="reaction" data-emoji="🤯" aria-label="Krasses">🤯</button><button type="button" class="trb-btn" data-action="reaction" data-emoji="❤️" aria-label="Herz">❤️</button></div></aside></div>'
  );
}
function setTafelText(id, text) {
  const el = document.getElementById(id);
  if (el && el.textContent !== text) el.textContent = text;
}
function setTafelHidden(id, hidden) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle("hidden", !!hidden);
}
function buildTafelScene(e) {
  if (!e || e.phase === "lobby") {
    return { mode: "stage", headline: "Wer stiehlt mir die Show?", subline: "Die Show startet gleich", mood: "idle" };
  }
  if (e.phase === "show" && e.show) {
    const a = e.show;
    if (namesScreenOn(e)) {
      const pos = namesPositions(e), tick = namesTick(e), now = pos[tick];
      return {
        mode: "names", nowId: now ? now.id : null, tick,
        headline: "Runde " + a.roundNo + " · " + a.titel,
        subline: "Namen-Show · Gleich geht's los", mood: "idle",
      };
    }
    if (showStartsIn(e) > 0) {
      return { mode: "stage", headline: "Gleich geht's los …", subline: "Runde " + a.roundNo + " · " + a.titel, mood: "idle" };
    }
    const tt = teamTotals(e);
    return { mode: "stage", headline: "Runde " + a.roundNo + " · " + a.titel, subline: "Frage " + (a.qindex + 1) + " von " + a.qTotal + " · Schüler " + tt.students + " : " + tt.teachers + " Lehrer", mood: "idle" };
  }
  if (e.phase === "reveal" && e.reveal) {
    const a = e.reveal;
    if (a.next && !a.next.hasMoreInRound) {
      return {
        mode: "podium", headline: "Runde " + a.roundNo + " · Podium",
        subline: "Platz 1–3 nach Runde " + a.roundNo, top: roundPodiumTop(e), mood: "idle",
      };
    }
    return { mode: "stage", headline: "Auflösung · " + a.titel, subline: "Frage " + (a.qindex + 1) + " von " + a.qTotal, mood: "idle" };
  }
  if (e.phase === "finale" && e.fin) {
    const f = e.fin;
    if (f.done && f.winner) {
      return {
        mode: "podium", champion: !0, winner: f.winner, top: finalPodiumTop(f),
        headline: finalWinnerName(f) + (f.winner === "student" ? " stiehlt die Show!" : " verteidigt die Show!"),
        subline: "Finale " + f.points.student + " : " + f.points.teacher,
        mood: f.winner === "student" ? "student-win" : "teacher-win",
      };
    }
    return {
      mode: "stage", headline: "Finale · Münzen oder nicht",
      subline: "Frage " + ((f.q || 0) + 1) + " von " + f.qTotal + (f.challenger ? " · " + f.challenger.name + " gegen " + (f.moderator ? f.moderator.name : "Lehrer") : ""),
      mood: "idle",
    };
  }
  if (e.phase === "ended" && e.final) {
    const f = e.final;
    return {
      mode: "podium", champion: !0, winner: f.winner, top: finalPodiumTop(f),
      headline: finalWinnerName(f) + (f.winner === "student" ? " stiehlt die Show!" : " verteidigt die Show!"),
      subline: "Finale " + f.points.student + " : " + f.points.teacher,
      mood: f.winner === "student" ? "student-win" : "teacher-win",
    };
  }
  return { mode: "stage", headline: "", subline: "", mood: "idle" };
}
function tafelEinlauf(p) {
  const el = document.getElementById("tafelEinlauf");
  if (!el) return;
  const spec = p.role === "spectator";
  el.innerHTML = '<span class="tafel-einlauf-badge">Einlauf</span><span class="tafel-einlauf-text"><strong>' + r(p.name) + "</strong> " + r(spec ? "läuft ein – neu im Studio!" : "läuft auf die Bühne!") + "</span>";
  el.classList.remove("hidden", "show");
  void el.offsetWidth;
  el.classList.add("show");
  el.dataset.einlauf = p.id + ":" + p.name;
  clearTimeout(s.einlaufTimer);
  s.einlaufTimer = setTimeout(() => {
    el.classList.remove("show");
    el.classList.add("hidden");
    delete el.dataset.einlauf;
  }, 5200);
}
function syncTafelScene(e) {
  if (!L) return;
  const scene = buildTafelScene(e);
  const all = (e.players || []).filter((p) => p && p.id);
  const key = JSON.stringify({ scene, people: all.map((p) => [p.id, p.name, p.role, p.avatar, p.score]) });
  if (key === s.tafelSceneKey) return;
  s.tafelSceneKey = key;
  const seen = s.tafelSeen;
  let newcomer = null;
  if (seen) {
    for (const p of all) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        newcomer = p;
      }
    }
  }
  L.setScene(scene, all);
  if (newcomer) tafelEinlauf(newcomer);
}
function paintTafelTimer(e) {
  const c = document.getElementById("showTimerFill"), l = document.getElementById("showTimerText");
  if (!c || !l) return;
  const active = !!o.key && !o.expired && o.limitMs > 0 && (e.phase === "show" || (e.phase === "finale" && e.fin && e.fin.step === "answer"));
  if (active) {
    const { startsIn: t, remaining: n } = de();
    c.style.width = Math.max(0, Math.min(100, (n / o.limitMs) * 100)) + "%";
    c.classList.toggle("low", t <= 0 && n <= 8e3);
    l.classList.remove("countdown", "over");
    if (t > 0) {
      if (namesScreenOn(e)) {
        const p = namesPositions(e), cur = p[namesTick(e)];
        l.textContent = "Namen-Show · " + (cur ? cur.name : "…") + " · " + Math.ceil(t / 1e3) + " s";
      } else l.textContent = "Gleich geht's los … " + Math.ceil(t / 1e3) + " s";
    } else if (n > 0) {
      l.textContent = Math.ceil(n / 1e3) + " s";
      n <= 8e3 && l.classList.add("over");
    } else {
      l.textContent = "Zeit um!";
      l.classList.add("over");
    }
    return;
  }
  let label = "…";
  c.style.width = "0%";
  c.classList.remove("low");
  l.classList.remove("countdown", "over");
  if (e.phase === "lobby") label = "Bereit";
  else if (e.phase === "show") {
    if (!o.expired && showStartsIn(e) > 0) {
      label = namesScreenOn(e) ? "Namen-Show" : "Gleich geht's los …";
      c.style.width = "100%";
    } else label = "Zeit um!";
  } else if (e.phase === "reveal") label = "Zeit um!";
  else if (e.phase === "finale") {
    if (e.fin && e.fin.step === "decision") label = "Entscheidung";
    else if (e.fin && e.fin.step === "reveal") label = "Auflösung";
    else if (e.fin && e.fin.step === "answer") label = "Zeit um!";
  } else if (e.phase === "ended") label = "Ende";
  l.textContent = label;
}
function tafelDomSig(e) {
  const sh = e.show, rv = e.reveal, fin = e.fin, f = e.final, people = stagePeople(e);
  return [
    e.phase, e.round, e.qindex,
    sh && e.phase === "show" ? [namesScreenOn(e) ? 1 : 0, showStartsIn(e) > 0 ? 1 : 0, namesTick(e), sh.answeredCount, sh.playerCount, sh.question ? sh.question.text : "", sh.duel ? (sh.duel.student.answered ? 1 : 0) + "" + (sh.duel.teacher.answered ? 1 : 0) + sh.duel.student.name + "|" + sh.duel.teacher.name : ""].join("~") : "",
    rv && e.phase === "reveal" ? [rv.round, rv.qindex, rv.solution, (rv.winners || []).join(","), rv.maxPoints, (rv.results || []).map((x) => x.id + ":" + x.points).join(","), rv.duel ? rv.duel.winner : ""].join("~") : "",
    fin && e.phase === "finale" ? [fin.q, fin.step, fin.points.student, fin.points.teacher, fin.coins, fin.done ? 1 : 0, fin.winner || "", fin.myAnswer || "", fin.lastReveal ? fin.lastReveal.qIndex : "x"].join("~") : "",
    f ? [f.winner, f.points.student, f.points.teacher, f.coins].join("~") : "",
    people.map((p) => [p.id, p.name, p.role, p.avatar, p.score].join(":")).join(","),
    (e.ranking || []).map((r) => [r.id, r.name, r.score, r.avatar].join(":")).join(","),
    (e.teacherRanking || []).map((r) => [r.id, r.name, r.score, r.avatar].join(":")).join(","),
    teamKey(e),
    (e.players || []).filter((p) => p.role === "spectator").map((p) => [p.id, p.name, p.avatar].join(":")).join(","),
    e.moderator ? e.moderator.name : "",
    (e.reactions || []).map((x) => x.id).join(","),
  ].join("|");
}
function tafelTick(e) {
  if (!e || s.tafelMode !== "spectator" || N.classList.contains("hidden")) return;
  paintTafelTimer(e);
  const sig = tafelDomSig(e);
  if (sig !== s.tafelDomSig || Date.now() - s.tafelDomAt > 400) updateTafel(e, !1);
  else syncTafelScene(e);
}
function closeTafel() {
  const wasOpen = !N.classList.contains("hidden");
  N.classList.add("hidden");
  N.classList.remove("tafel-fullscreen");
  document.body.classList.remove("spectator-mode");
  (s.tafelMode || S.innerHTML) && je();
  s.tafelMode = "";
  s.tafelRankSig = "";
  s.tafelSceneKey = "";
  s.tafelDomSig = "";
  s.tafelDotsHtml = "";
  s.tafelAnnounce = "";
  s.tafelSeen = null;
  s.einlaufTimer && clearTimeout(s.einlaufTimer);
  s.einlaufTimer = 0;
  S.innerHTML && (S.innerHTML = "");
  const e = document.getElementById("tafelFsBtn");
  e && (e.classList.add("hidden"), (e.textContent = "Vollbild"));
  T.inert = !1;
  T.removeAttribute("aria-hidden");
  if (document.fullscreenElement && document.exitFullscreen)
    try {
      document.exitFullscreen().catch(() => {});
    } catch {}
  let focusTarget =
    wasOpen && tafelPrevFocus && tafelPrevFocus.isConnected && !N.contains(tafelPrevFocus)
      ? tafelPrevFocus
      : null;
  if (wasOpen && !focusTarget)
    focusTarget = T.querySelector("button:not([disabled]), input:not([disabled]), [tabindex='0']");
  if (focusTarget)
    try {
      focusTarget.focus({ preventScroll: !0 });
    } catch {}
  tafelPrevFocus = null;
}
function updateTafel(e, force) {
  if (!e || s.tafelMode !== "spectator") return;
  const tt = teamTotals(e);
  const hideScores = scoreHidden(e);
  setTafelText("tafelTeamStudents", hideScores ? "–" : String(tt.students));
  setTafelText("tafelTeamTeachers", hideScores ? "–" : String(tt.teachers));
  const boardEl = document.getElementById("tafelTeamBoard");
  if (boardEl) {
    boardEl.querySelectorAll(".tafel-team-side").forEach((el) => {
      const isS = el.classList.contains("students");
      el.classList.toggle("leading", !hideScores && (isS ? tt.students > tt.teachers : tt.teachers > tt.students));
    });
  }
  const people = stagePeople(e);
  const emptyEl = S.querySelector(".tafel-empty-overlay");
  emptyEl && emptyEl.classList.toggle("hidden", people.length > 0);
  let roundText = "Lobby", catText = "Die leichten Fünf", qLabelText = "Warte auf Start", dots = "", hudQ = "Die Show startet gleich", showTitle = "Auf der Bühne";
  let qVisible = !1, qKicker = "", qText = "", qSol = "", solVisible = !1, revealRows = "", qNote = "", noteVisible = !1;
  let lockOverlayVisible = !1, lockOverlayHtml = "";
  let finVisible = !1, chrName = "Herausforderer", chrPts = 0, modName = "Lehrer", modPts = 0, finMeta = "";
  let champVisible = !1, champClass = "", champHtml = "", announce = "";
  let duelVisible = !1, duelHtml = "", duelRead = !1, duelReadSub = "", commentText = "", commentVisible = !1;
  const dotsFor = (total, current, allDone) => {
    let out = "";
    for (let i = 0; i < total; i++) out += '<span class="dot' + (allDone || i < current ? " done" : "") + (!allDone && i === current ? " current" : "") + '"></span>';
    return out;
  };
  if (e.phase === "lobby") {
    announce = "Live-Tafel geöffnet. Die Show startet gleich.";
  } else if (e.phase === "show" && e.show) {
    const a = e.show, q = a.question, namesOn = namesScreenOn(e), before = showStartsIn(e) > 0;
    roundText = "Runde " + a.roundNo + " / " + a.roundsTotal;
    catText = a.titel || a.kategorieLabel || "";
    qLabelText = "Frage " + (a.qindex + 1) + " / " + a.qTotal;
    dots = dotsFor(a.qTotal, a.qindex, !1);
    if (namesOn) {
      const p = namesPositions(e), cur = p[namesTick(e)];
      showTitle = "Namen-Show";
      hudQ = "Namen-Show · " + (cur ? cur.name : "…");
      announce = "Namen-Show vor Runde " + a.roundNo + ". " + a.titel + ".";
    } else if (before) {
      showTitle = "Gleich geht's los";
      hudQ = "Gleich geht's los … " + a.titel;
      announce = "Runde " + a.roundNo + " startet gleich. " + a.titel + ".";
    } else {
      showTitle = "Auf der Bühne";
      hudQ = q && q.typ === "estimate" ? "Schätzfrage · " + a.titel : "Wer weiß die Antwort? · " + a.titel;
      if (q) {
        qVisible = !0;
        qKicker = "Frage " + (a.qindex + 1) + " von " + a.qTotal + " · Runde " + a.roundNo + " · " + a.titel;
        qText = q.text;
        if (q.typ === "estimate") {
          qNote = "Schätzfrage" + (q.einheit ? " in " + q.einheit : "") + " – tippe nur die Zahl.";
          noteVisible = !0;
        }
        announce = "Frage " + (a.qindex + 1) + " von " + a.qTotal + ": " + q.text;
      }
    }
    if (a.duel) {
      duelRead = duelTafelActive(e);
      if (!duelRead && !namesOn && !before) {
        qVisible = !1;
        lockOverlayVisible = !0;
        lockOverlayHtml = duelLockOverlayHtml(a.duel);
      }
      duelVisible = !0;
      duelHtml = tafelDuelHtml(a.duel, !0);
      duelReadSub = a.duel.student.name + " gegen " + a.duel.teacher.name + " – die Frage steht unten auf der Tafel. Alle anderen sehen nur ein Sperrbild.";
      hudQ = "⚡ Duell-Frage · " + a.duel.student.name + " gegen " + a.duel.teacher.name;
    }
  } else if (e.phase === "reveal" && e.reveal) {
    const a = e.reveal, q = a.question, pod = a.next && !a.next.hasMoreInRound;
    roundText = "Runde " + a.roundNo + " / " + a.roundsTotal;
    catText = a.titel || a.kategorieLabel || "";
    qLabelText = "Frage " + (a.qindex + 1) + " / " + a.qTotal;
    dots = dotsFor(a.qTotal, a.qindex, !1);
    showTitle = pod ? "Podium" : "Auflösung";
    hudQ = pod ? "Podium nach Runde " + a.roundNo : "Auflösung · " + a.titel;
    qVisible = !0;
    qKicker = "Auflösung · Frage " + (a.qindex + 1) + " von " + a.qTotal;
    qText = q ? q.text : "";
    qSol = a.solution || "";
    solVisible = !!qSol;
    const winners = (a.winners || []).map((id) => {
      const res = (a.results || []).find((x) => x.id === id);
      return res ? res.name : "";
    }).filter(Boolean);
    revealRows = winners.length
      ? '<div class="tafel-reveal-row"><span>Beste:</span> <strong>' + r(winners.join(", ")) + '</strong> <span class="ok">' + (a.results || []).filter((x) => (a.winners || []).includes(x.id)).map((x) => "+" + x.points).join(", ") + " Punkte</span></div>"
      : '<div class="tafel-reveal-row muted">Niemand hatte die richtige Antwort.</div>';
    if (pod) {
      qNote = "Podium nach Runde " + a.roundNo + ": Platz 1–3 stehen auf der Bühne.";
      noteVisible = !0;
    } else if (q && q.typ === "estimate") {
      qNote = "Schätzfrage: je näher an der Lösung, desto mehr Punkte.";
      noteVisible = !0;
    }
    announce = "Auflösung. Richtige Antwort: " + a.solution + ". " + (winners.length ? "Beste: " + winners.join(", ") : "Niemand hatte die richtige Antwort.") + (pod ? " Podium nach Runde " + a.roundNo + "." : "");
    if (a.duel) {
      duelVisible = !0;
      duelHtml = tafelDuelHtml(a.duel, !1);
    }
    commentText = commentFor(a) || "";
    commentVisible = !!commentText;
  } else if (e.phase === "finale" && e.fin) {
    const f = e.fin, q = f.question, d = f.lastReveal, step = f.step;
    roundText = "Finale";
    catText = (q && q.kategorieLabel) || "Münzen oder nicht";
    qLabelText = "Frage " + ((f.q || 0) + 1) + " / " + (f.qTotal || 0);
    dots = dotsFor(f.qTotal || 0, f.q || 0, step === "reveal" && f.done);
    showTitle = step === "reveal" ? (f.done ? "Finale entschieden" : "Finale-Auflösung") : step === "decision" ? "Finale · Entscheidung" : "Finale";
    hudQ = step === "decision" ? "Zweifeln oder nicht?" : step === "reveal" ? (f.done ? "Finale entschieden" : "Finale-Auflösung") : "Finale · Münzen oder nicht";
    qVisible = !!q;
    qText = q ? q.text : "";
    if (step === "answer") {
      qKicker = "Finale · Frage " + ((f.q || 0) + 1) + " von " + (f.qTotal || 0) + (q && q.kategorieLabel ? " · " + q.kategorieLabel : "");
      qNote = "Antworten sind geheim. Herausforderer und Lehrer antworten gleichzeitig.";
      noteVisible = !0;
      announce = "Finale, Frage " + ((f.q || 0) + 1) + " von " + (f.qTotal || 0) + ": " + (q ? q.text : "") + ". Antworten sind geheim.";
    } else if (step === "decision") {
      qKicker = "Finale · Entscheidung · Frage " + ((f.q || 0) + 1) + " von " + (f.qTotal || 0);
      qNote = (f.challenger ? f.challenger.name : "Der Herausforderer") + " entscheidet, ob gezweifelt wird.";
      noteVisible = !0;
      announce = "Finale: " + (f.challenger ? f.challenger.name : "Der Herausforderer") + " entscheidet, ob gezweifelt wird.";
    } else if (step === "reveal" && d) {
      qKicker = "Finale-Auflösung · Frage " + ((Number(d.qIndex) || 0) + 1) + " von " + (f.qTotal || 0);
      qSol = d.solution || "";
      solVisible = !!qSol;
      const chrN = f.challenger ? f.challenger.name : "Herausforderer", modN = f.moderator ? f.moderator.name : "Lehrer";
      revealRows =
        '<div class="tafel-reveal-row"><span>' + r(chrN) + ':</span> <strong>„' + r(d.chrAnswer || "keine Antwort") + '“</strong> <span class="' + (d.chOk ? "ok" : "bad") + '">' + (d.chOk ? "✓ richtig (+1)" : "✗ falsch") + "</span></div>" +
        (d.modReveal
          ? '<div class="tafel-reveal-row"><span>' + r(modN) + ':</span> <strong>„' + r(d.modAnswer || "keine Antwort") + '“</strong> <span class="' + (d.modOk ? "ok" : "bad") + '">' + (d.modOk ? "✓ richtig" : "✗ falsch") + "</span></div>"
          : '<div class="tafel-reveal-row"><span>' + r(modN) + ':</span> <span class="muted">Antwort verdeckt – nicht gezweifelt</span></div>') +
        '<div class="tafel-reveal-row"><strong>' + r(doubtOutcomeText(d)) + "</strong></div>";
      announce = "Finale-Auflösung. Stand " + f.points.student + " zu " + f.points.teacher + ". " + doubtOutcomeText(d);
    }
    finVisible = !0;
    chrName = f.challenger ? f.challenger.name : "Herausforderer";
    modName = f.moderator ? f.moderator.name : "Lehrer";
    chrPts = f.points.student;
    modPts = f.points.teacher;
    finMeta = step === "reveal" && d
      ? "Stand " + f.points.student + " : " + f.points.teacher + " · " + doubtOutcomeText(d) + " · " + f.coins + (f.coins === 1 ? " Münze" : " Münzen")
      : "Ziel " + f.target + " Punkte · " + f.coins + (f.coins === 1 ? " Münze" : " Münzen") + (step === "decision" ? " · Zweifel?" : " · Antworten geheim");
  } else if (e.phase === "ended" && e.final) {
    const f = e.final, d = f.lastReveal, mood = Lt(e);
    roundText = "Finale";
    catText = "Münzen oder nicht";
    qLabelText = "Endstand";
    dots = dotsFor(f.qTotal || 0, f.qTotal || 0, !0);
    showTitle = We(mood);
    const winName = finalWinnerName(f);
    hudQ = f.winner === "student" ? winName + " stiehlt den Lehrern die Show!" : winName + " verteidigt die Show!";
    finVisible = !0;
    chrName = f.challenger ? f.challenger.name : "Herausforderer";
    modName = f.moderator ? f.moderator.name : "Lehrer";
    chrPts = f.points.student;
    modPts = f.points.teacher;
    const metaParts = ["Endstand " + f.points.student + " : " + f.points.teacher];
    if (d) metaParts.push(doubtOutcomeText(d));
    metaParts.push(f.coins + (f.coins === 1 ? " Münze" : " Münzen"));
    finMeta = metaParts.join(" · ");
    champVisible = !0;
    champClass = f.winner === "student" ? "win" : "lose";
    champHtml = '<span class="tafel-champ-kicker">Finale entschieden</span><strong>' + r(hudQ) + "</strong><small>Endstand " + f.points.student + " : " + f.points.teacher + (f.coins <= 0 ? " · Münzen aufgebraucht" : "") + "</small>";
    announce = "Sieger: " + hudQ + " Endstand " + f.points.student + " zu " + f.points.teacher + ".";
  }
  setTafelText("tafelHudRound", roundText);
  setTafelText("tafelHudCat", catText);
  setTafelText("tafelHudQLabel", qLabelText);
  setTafelText("tafelHudQ", hudQ);
  const dotsEl = document.getElementById("tafelHudDots");
  if (dotsEl && s.tafelDotsHtml !== dots) {
    s.tafelDotsHtml = dots;
    dotsEl.innerHTML = dots;
  }
  setTafelHidden("tafelDuelRead", !duelRead);
  setTafelHidden("tafelDuel", duelRead || !duelVisible);
  if (duelRead) {
    setTafelText("tafelDuelReadSub", duelReadSub);
  }
  setTafelHidden("tafelQuestion", !qVisible);
  setTafelText("tafelQKicker", qVisible ? qKicker : "");
  setTafelText("tafelQText", qVisible ? qText : "");
  const solEl = document.getElementById("tafelQSol");
  if (solEl) {
    if (qVisible && solVisible && qSol) {
      solEl.textContent !== qSol && (solEl.textContent = qSol);
      solEl.classList.remove("hidden");
    } else {
      solEl.textContent !== "" && (solEl.textContent = "");
      solEl.classList.add("hidden");
    }
  }
  const rvEl = document.getElementById("tafelReveal");
  if (rvEl) {
    if (qVisible && revealRows) {
      rvEl.innerHTML !== revealRows && (rvEl.innerHTML = revealRows);
      rvEl.classList.remove("hidden");
    } else {
      rvEl.innerHTML && (rvEl.innerHTML = "");
      rvEl.classList.add("hidden");
    }
  }
  const qnEl = document.getElementById("tafelQNote");
  if (qnEl) {
    if (qVisible && noteVisible && qNote) {
      qnEl.textContent !== qNote && (qnEl.textContent = qNote);
      qnEl.classList.remove("hidden");
    } else {
      qnEl.textContent !== "" && (qnEl.textContent = "");
      qnEl.classList.add("hidden");
    }
  }
  setTafelHidden("tafelFinale", !finVisible);
  if (finVisible) {
    setTafelText("tafelFinChrName", chrName);
    setTafelText("tafelFinChrPts", String(chrPts));
    setTafelText("tafelFinModName", modName);
    setTafelText("tafelFinModPts", String(modPts));
    setTafelText("tafelFinMeta", finMeta);
  } else setTafelText("tafelFinMeta", "");
  const finBox = document.getElementById("tafelFinale");
  if (finBox && finBox.parentElement) {
    const finH = finVisible ? finBox.offsetHeight : 0;
    finBox.parentElement.style.setProperty("--tafel-fin-h", finH + "px");
  }
  const champEl = document.getElementById("tafelChamp");
  if (champEl) {
    if (champVisible) {
      champEl.innerHTML !== champHtml && (champEl.innerHTML = champHtml);
      champEl.className = "tafel-champ " + champClass;
    } else {
      champEl.innerHTML && (champEl.innerHTML = "");
      champEl.className = "tafel-champ hidden";
    }
  }
  const duelEl = document.getElementById("tafelDuel");
  if (duelEl) {
    if (duelVisible && duelHtml) {
      duelEl.innerHTML !== duelHtml && (duelEl.innerHTML = duelHtml);
      duelEl.classList.remove("hidden");
    } else {
      duelEl.innerHTML && (duelEl.innerHTML = "");
      duelEl.classList.add("hidden");
    }
  }
  if (duelRead) setTafelHidden("tafelDuel", !0);
  if (lockOverlayVisible) setTafelHidden("tafelHud", !0);
  else setTafelHidden("tafelHud", !1);
  const commentEl = document.getElementById("tafelComment");
  if (commentEl) {
    if (commentVisible && commentText) {
      commentEl.textContent !== commentText && (commentEl.textContent = "🎤 " + commentText);
      commentEl.classList.remove("hidden");
    } else {
      commentEl.textContent !== "" && (commentEl.textContent = "");
      commentEl.classList.add("hidden");
    }
  }
  const lockEl = document.getElementById("tafelLock");
  if (lockEl) {
    if (lockOverlayVisible && lockOverlayHtml) {
      lockEl.innerHTML !== lockOverlayHtml && (lockEl.innerHTML = lockOverlayHtml);
      lockEl.classList.remove("hidden");
    } else {
      if (lockEl.innerHTML) lockEl.innerHTML = "";
      lockEl.classList.add("hidden");
    }
  }
  setTafelText("tafelShowTitle", showTitle);
  setTafelText("tafelLiveStatus", tafelStatusText(e));
  syncDuelMode(e);
  const modLine = document.getElementById("tafelModLine");
  if (modLine) {
    const teacherNames = (e.teacherRanking || []).map((x) => x.name);
    const modHtml = teacherNames.length
      ? "Lehrer-Team: <strong>" + r(teacherNames.join(", ")) + "</strong>"
      : "Noch kein Lehrer eingeteilt.";
    modLine.innerHTML !== modHtml && (modLine.innerHTML = modHtml);
  }
  const rankEl = document.getElementById("tafelRankLive");
  if (hideScores) {
    s.tafelRankSig = "";
    rankEl && rankEl.innerHTML && (rankEl.innerHTML = "");
  } else {
    const rankHtml = tafelRankHtml(e);
    if (s.tafelRankSig !== rankHtml) {
      s.tafelRankSig = rankHtml;
      rankEl && (rankEl.innerHTML = rankHtml);
    }
  }
  if (announce && announce !== s.tafelAnnounce) {
    s.tafelAnnounce = announce;
    setTafelText("tafelAnnounce", announce);
  }
  paintTafelTimer(e);
  syncTafelScene(e);
  s.tafelDomAt = Date.now();
  s.tafelDomSig = tafelDomSig(e);
}
function syncTafel() {
  const e = s.state, t = he(e);
  if (!e || s.view === "landing" || !t) {
    closeTafel();
    return;
  }
  const wasOpen = !N.classList.contains("hidden");
  if (!wasOpen)
    tafelPrevFocus = document.activeElement && document.activeElement.focus ? document.activeElement : null;
  N.classList.remove("hidden");
  N.classList.add("tafel-fullscreen");
  document.body.classList.add("spectator-mode");
  T.inert = !0;
  T.setAttribute("aria-hidden", "true");
  Ye.textContent = "Zuschauer-Modus · Live-Tafel";
  const n = document.getElementById("tafelFsBtn");
  n && (n.classList.toggle("hidden", !document.documentElement.requestFullscreen), Ve());
  if (s.tafelMode !== "spectator") {
    s.tafelMode = "spectator";
    s.tafelRankSig = "";
    s.tafelSceneKey = "";
    s.tafelDomSig = "";
    s.tafelDomAt = 0;
    s.tafelDotsHtml = "";
    s.tafelAnnounce = "";
    s.tafelSeen = new Set((e.players || []).filter((p) => p && p.id).map((p) => p.id));
    seenReactions = new Set();
    s.duelModeKey = "";
    je();
    S.innerHTML = tafelHTML();
    S.classList.remove("tafel-anim");
    S.offsetWidth;
    S.classList.add("tafel-anim");
    const i = document.getElementById("tafel3d");
    i && (L = Qe(i, e.players || [], Lt(e)));
  }
  if (!wasOpen) {
    try {
      N.focus({ preventScroll: !0 });
    } catch {
      try { N.focus(); } catch {}
    }
  }
  updateTafel(e, !0);
}
async function xt() {
  try {
    document.fullscreenElement
      ? await document.exitFullscreen()
      : document.documentElement.requestFullscreen &&
        (await document.documentElement.requestFullscreen());
  } catch {
    v(
      "Vollbild wurde vom Browser abgelehnt – die Live-Tafel füllt den Bildschirm trotzdem.",
      "info",
    );
  }
}
function Ve() {
  const e = document.getElementById("tafelFsBtn");
  if (!e) return;
  e.textContent = document.fullscreenElement ? "Vollbild beenden" : "Vollbild";
}
async function Ft() {
  const e = location.origin + location.pathname + "?code=" + s.code;
  try {
    await navigator.clipboard.writeText(e),
      v("Einladungslink kopiert!", "success");
  } catch {
    const t = document.createElement("textarea");
    (t.value = e),
      (t.style.position = "fixed"),
      (t.style.opacity = "0"),
      document.body.appendChild(t),
      t.select();
    let n = !1;
    try {
      n = document.execCommand("copy");
    } catch {
      n = !1;
    }
    t.remove(),
      v(n ? "Einladungslink kopiert!" : "Link: " + e, n ? "success" : "info");
  }
}
async function Ct(e, t) {
  const n = s.state;
  if (!n || n.phase !== "lobby") return;
  const a = n.settings.order.slice();
  if (t === a[e]) return;
  if (a.includes(t)) {
    v("Diese Kategorie ist schon gewählt.", "error"), w();
    return;
  }
  const c = a[e];
  a[e] = t;
  const l = await b("/api/config", { order: a }, "config");
  w();
}
async function Dt(e, t) {
  const n = s.state;
  if (n) {
    if (e === "copy") {
      Ft();
      return;
    }
    if (e === "tafel-fs") {
      xt();
      return;
    }
    if (e === "reaction") {
      sfx("pop");
      await b("/api/reaction", { emoji: t.emoji }, "reaction");
      return;
    }
    if (e === "hostplay") {
      const a = t.value === "1";
      if (!a) {
        if (!n.settings.hostPlays) return;
        (await b("/api/config", { hostPlays: !1 }, "hostplay")) && w();
        return;
      }
      const otherTeachers = n.players.filter(
          (i) => i.role === "teacher" && i.id !== n.settings.hostPlayerId && !i.isHostSeat,
        ),
        otherTeacher = otherTeachers[0] || null,
        maxTeachers = n.maxTeachers || 3,
        want = t.role === "student" ? "student" : "teacher",
        role = want === "teacher" && otherTeachers.length >= maxTeachers ? "student" : want;
      if (role === "student" && !otherTeacher) {
        v("Wähle zuerst einen anderen Spieler als Lehrer. Dann kannst du als Schüler mitspielen.", "error");
        return;
      }
      const cur = n.settings.hostPlays ? n.you && n.you.role : "";
      if (n.settings.hostPlays && cur === role) {
        if (want === "teacher" && role === "student")
          v("Es spielen schon " + maxTeachers + " Lehrer mit – du bleibst als Schüler dabei.", "info");
        return;
      }
      (await b("/api/config", { hostPlays: !0, hostRole: role }, "hostplay")) && w();
      return;
    }
    if (e === "hostname") {
      const a = document.getElementById("hostNameInput"),
        c = a ? a.value.replace(/\s+/g, " ").trim() : "";
      if (!c) {
        v("Gib zuerst einen Namen ein.", "error"), a && a.focus();
        return;
      }
      const cfg = { hostPlays: n.settings.hostPlays, hostName: c };
      if (n.settings.hostPlays && n.settings.hostRole) cfg.hostRole = n.settings.hostRole;
      (await b("/api/config", cfg, "hostname")) &&
        (v("Name gespeichert.", "success"), w());
      return;
    }
    if (e === "avatar") {
      (await b("/api/avatar", { avatar: String(t.avatar) }, "avatar")) && w();
      return;
    }
    if (e === "role") {
      (await b(
        "/api/role",
        { playerId: t.playerId, role: t.role },
        "role:" + t.playerId,
      )) && w();
      return;
    }
    if (e === "kick") {
      (await b("/api/kick", { playerId: t.playerId }, "kick:" + t.playerId)) &&
        w();
      return;
    }
    if (e === "start") {
      (await b("/api/start", {}, "start")) && w();
      return;
    }
    if (e === "reveal") {
      await ue(!1);
      return;
    }
    if (e === "next") {
      (await b("/api/next", {}, "next")) && w();
      return;
    }
    if (e === "zweifel") {
      const a = t.value === "1";
      (await b("/api/finale/zweifel", { zweifel: a }, "zweifel")) && w();
      return;
    }
    if (e === "reset") {
      (await b("/api/reset", {}, "reset")) && w();
      return;
    }
    if (e === "close") {
      if (
        !window.confirm(
          "Raum wirklich schließen? Alle Spieler werden getrennt.",
        )
      )
        return;
      (await b("/api/close", {}, "close")) &&
        z("Du hast den Raum geschlossen.");
    }
  }
}
const soundBtn = m("#soundToggle");
soundBtn &&
  soundBtn.addEventListener("click", () => {
    initSound();
    toggleSound();
    updateSoundButton();
    if (isSoundOn()) sfx("click");
  });
const heroStartBtn = m("#btnHeroStart");
heroStartBtn &&
  heroStartBtn.addEventListener("click", () => {
    sfx("click");
    const c = m("#btnCreate");
    c &&
      (c.scrollIntoView({ behavior: "smooth", block: "center" }),
      setTimeout(() => {
        try {
          c.focus({ preventScroll: true });
        } catch {}
      }, 350));
  });
const heroJoinBtn = m("#btnHeroJoin");
heroJoinBtn &&
  heroJoinBtn.addEventListener("click", () => {
    sfx("click");
    const c = m("#joinCode");
    c &&
      (c.scrollIntoView({ behavior: "smooth", block: "center" }),
      setTimeout(() => {
        try {
          c.focus({ preventScroll: true });
        } catch {}
      }, 350));
  });
document.addEventListener("pointerdown", unlockAudio, { passive: true });
document.addEventListener("keydown", unlockAudio);
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-action]");
  !t || t.disabled || Dt(t.dataset.action, t.dataset);
}),
  document.addEventListener("change", (e) => {
    const t = e.target.closest("[data-cat-slot]");
    t && Ct(Number(t.dataset.catSlot), t.value);
  }),
  document.addEventListener("submit", (e) => {
    e.target && e.target.id === "answerForm" && (e.preventDefault(), ft());
  }),
  Xe.addEventListener("submit", (e) => {
    e.preventDefault(), Ht();
  }),
  k.addEventListener("input", () => {
    k.value = k.value.toUpperCase().replace(/\s+/g, "").slice(0, 5);
  }),
  I.addEventListener("click", At),
  document.addEventListener("fullscreenchange", Ve),
  N.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const f = [...N.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(
      (el) => !el.classList.contains("hidden") && !el.hidden && el.getClientRects().length > 0,
    );
    if (!f.length) {
      e.preventDefault(), N.focus();
      return;
    }
    const first = f[0],
      last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === N))
      e.preventDefault(), last.focus();
    else if (!e.shiftKey && document.activeElement === last) e.preventDefault(), first.focus();
  }),
  window.addEventListener("beforeunload", (e) => {
    s.view === "host" &&
      s.role === "host" &&
      (e.preventDefault(), (e.returnValue = ""));
  });
async function At() {
  if (!$) {
    ($ = !0),
      (I.disabled = !0),
      (I.textContent = "Bühne wird aufgebaut …"),
      O("Bühne wird vorbereitet …", "Dein Show-Raum entsteht.", { minMs: 900 });
    try {
      const e = await x("/api/rooms", { method: "POST", body: {} });
      ye("host", e.code, e.hostToken), await Fe(e.code, e.hostToken);
    } catch (e) {
      F(!0), v(e.message || "Raum konnte nicht erstellt werden.", "error"), z();
    } finally {
      ($ = !1), (I.disabled = !1), (I.textContent = "Show als Host erstellen");
    }
  }
}
async function Ht() {
  if (X) return;
  R.textContent = "";
  const e = k.value.trim().toUpperCase(),
    t = K.value.replace(/\s+/g, " ").trim();
  if (!pe.test(e)) {
    (R.textContent = "Der Code hat 5 Zeichen (Buchstaben und Zahlen)."),
      k.focus();
    return;
  }
  if (!t) {
    (R.textContent =
      "Bitte gib deinen \
Namen ein."),
      K.focus();
    return;
  }
  (X = !0),
    (Z.disabled = !0),
    (Z.textContent = "Trete bei …"),
    O("Du betrittst das Studio …", "Dein Platz wird vorbereitet.", {
      minMs: 800,
    });
  try {
    const n = oe("player", e),
      a = await x("/api/join", {
        method: "POST",
        body: { code: e, name: t, token: n || void 0 },
      });
    ye("player", a.code, a.token),
      (k.value = ""),
      (K.value = ""),
      await Ce(a.code, a.token);
  } catch (n) {
    F(!0), (R.textContent = n.message || "Beitritt fehlgeschlagen.");
  } finally {
    (X = !1), (Z.disabled = !1), (Z.textContent = "Beitreten");
  }
}
function It() {
  if (document.hidden || s.view === "landing" || !s.code) return;
  const e = M === "connected" ? 8e3 : 3e3;
  Date.now() - W < e || ((W = Date.now()), w());
}
function Rt() {
  (W = Date.now()), w();
}
async function zt() {
  updateSoundButton();
  startLandingDemo();
  const e = new URLSearchParams(location.search),
    t = (e.get("code") || "").trim().toUpperCase(),
    n = e.get("host") === "1";
  if (
    (setInterval(It, 1e3),
    setInterval(() => {
      s.view !== "landing" &&
        s.state &&
        (B(), ut(), s.tafelMode === "spectator" && tafelTick(s.state));
    }, 250),
    document.addEventListener("visibilitychange", () => {
      !document.hidden && s.view !== "landing" && (Rt(), B(), syncTafel());
    }),
    t && pe.test(t))
  )
    if (((k.value = t), n)) {
      const a = oe("host", t);
      if (a) {
        O("Zurück in der Show …", "Wir verbinden dich mit deinem Raum.", {
          minMs: 400,
        }),
          await Fe(t, a);
        return;
      }
      v(
        "Kein Host-Zugang für diesen Raum gefunden. Erstelle eine neue Show.",
        "error",
      ),
        history.replaceState(null, "", location.pathname);
    } else {
      const a = oe("player", t);
      if (a) {
        if (
          (O("Zurück in der Show …", "Wir verbinden dich mit deinem Raum.", {
            minMs: 400,
          }),
          await Ce(t, a),
          s.view === "player")
        )
          return;
        k.value = t;
      }
      K.focus();
    }
}
zt();
