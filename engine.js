// „Wer stiehlt mir die Show?“ – Lokale Spiel-Engine für den Browser.
// Der Host-Browser hält den kompletten Raumzustand im Speicher. Diese Datei ist
// die 1:1-Übertragung der Server-Regeln (src/show-game.js + src/worker.js) ohne
// Datenbank, damit die Show rein statisch (z. B. auf GitHub Pages) läuft.
import {
  ROLE_STUDENT, ROLE_TEACHER, ROLE_SPECTATOR, ROLES,
  ROUND_LEICHTE, ROUND_KATEGORIE,
  LIMIT_EASY_MS, LIMIT_KAT_MS, LIMIT_FINALE_MS, COUNTDOWN_MS,
  FINALE_TARGET, FINALE_MAX, FINALE_COINS, QUIZ_RUNDEN, ROUND_FRAGEN, MAX_PLAYERS, MAX_TEACHERS, SKIN_COUNT,
  EASY_QUESTIONS, kategorieFragen, pickKategorieFragen, shuffleCopy, normalizeOrder, validateOrder,
  checkShowAnswer, roundPoints, estimatePoints, timePoints, finaleApply, finaleWinner, solutionText, teamScores, KATEGORIE_LABEL, KAT_POOL,
  FINALE_DECISION_FALLBACK_MS, namesPerMs, namesIntroMs
} from "./show-core.js";

const ROLE_LABEL = { student: "Kandidat", teacher: "Lehrer", spectator: "Zuschauer", host: "Show-Leitung" };

// ---------- Hilfsfunktionen ----------
function fail(status, error) {
  return { ok: false, status, error };
}
export function cleanText(value, max) {
  return String(value == null ? "" : value).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
export function randomHex(bytes = 24) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}
export function newRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // ohne I, O, 0, 1
  const arr = new Uint8Array(5);
  crypto.getRandomValues(arr);
  let out = "";
  for (let i = 0; i < 5; i++) out += alphabet[arr[i] % alphabet.length];
  return out;
}
function firstFreeSkin(players) {
  const used = new Set(players.map((p) => String(p.avatar || "")));
  for (let i = 1; i <= SKIN_COUNT; i++) if (!used.has(String(i))) return String(i);
  return String(1 + Math.floor(Math.random() * SKIN_COUNT));
}
function findModerator(players, settings) {
  if (settings.hostPlays && settings.hostPlayerId) {
    const seat = players.find((p) => p.id === settings.hostPlayerId) || null;
    if (seat && seat.role === ROLE_TEACHER) return seat;
  }
  return players.find((p) => p.role === ROLE_TEACHER) || null;
}
function stageCount(players) {
  return players.filter((p) => p.role !== ROLE_SPECTATOR).length;
}
function namesCountdownMs(players, qindex) {
  const intro = (Number(qindex) || 0) === 0 ? namesIntroMs(stageCount(players)) : 0;
  return COUNTDOWN_MS + intro;
}
function planRounds(settings) {
  const order = normalizeOrder(settings && settings.order);
  const easy = shuffleCopy(EASY_QUESTIONS).slice(0, ROUND_FRAGEN).map((q) => ({
    text: q.text, typ: "text", answer: [q.answer, ...q.accept.slice(1)], loesung: null, einheit: ""
  }));
  const kats = order.map((k) => ({ key: k, fragen: pickKategorieFragen(k, ROUND_FRAGEN) }));
  return [
    { id: ROUND_LEICHTE, kategorie: "leichte", titel: "Die leichten Fünf", fragen: easy },
    ...kats.map((k) => ({ id: ROUND_KATEGORIE, kategorie: k.key, titel: KATEGORIE_LABEL[k.key] || k.key, fragen: k.fragen }))
  ];
}
function buildFinaleQuestions() {
  const pool = [];
  const cats = ["schlau", "rechnen", "wort", "raten", "detektiv", "schaetzen"];
  for (const c of cats) for (const q of kategorieFragen(c)) pool.push({ ...q, kategorie: c });
  return shuffleCopy(pool).slice(0, FINALE_MAX);
}

// ---------- Raum (Host-Browser = Server) ----------
export class Room {
  constructor(code) {
    this.code = code;
    this.hostToken = randomHex(24);
    this.phase = "lobby";
    this.round = 0;
    this.qindex = 0;
    this.questions = [];
    this.rounds = [];
    this.fin = {};
    this.settings = {};
    this.round_started_at = 0;
    this.reveal_at = 0;
    this.created_at = Date.now();
    this.updated_at = this.created_at;
    this.players = [];
    this.answers = [];
    this.finaleAnswers = [];
    this.duel = null;
    this.reactions = [];
    this.reactionSeq = 0;
    this.seq = 0;
    this.closed = false;
  }

  touch(now = Date.now()) { this.updated_at = now; }

  getSettings() {
    const s = this.settings || {};
    return {
      order: validateOrder(s.order) || normalizeOrder(s.order),
      hostPlays: !!s.hostPlays,
      hostPlayerId: typeof s.hostPlayerId === "string" ? s.hostPlayerId : "",
      hostName: cleanText(s.hostName, 16) || "Host"
    };
  }

  getPlayers() {
    return this.players.slice().sort((a, b) => a.joined_at - b.joined_at || a.seq - b.seq || a.name.localeCompare(b.name, "de"));
  }

  auth(token) {
    if (typeof token !== "string" || token.length < 16 || token.length > 80) return null;
    if (token === this.hostToken) return { host: true, player: null };
    const player = this.players.find((p) => p.token === token) || null;
    if (!player) return null;
    return { host: false, player };
  }

  // ---------- Duell-Frage: Die Besten aus beiden Teams treten direkt an ----------
  // In jeder Kategorie-Runde ist die letzte Frage ein Duell. Die beiden Besten werden
  // beim Start der Frage bestimmt und bleiben für die ganze Frage gesetzt.
  computeDuel() {
    if (this.phase !== "show") return null;
    const rinfo = this.rounds[this.round] || null;
    if (!rinfo || rinfo.id !== ROUND_KATEGORIE) return null;
    const fragen = rinfo.fragen || [];
    if ((this.qindex || 0) !== fragen.length - 1) return null;
    const players = this.getPlayers();
    const rank = (list) => list.slice().sort((a, b) => (b.score - a.score) || (a.joined_at - b.joined_at) || (a.seq - b.seq) || a.name.localeCompare(b.name, "de"));
    const bestStudent = rank(players.filter((p) => p.role === ROLE_STUDENT))[0] || null;
    const bestTeacher = rank(players.filter((p) => p.role === ROLE_TEACHER))[0] || null;
    if (!bestStudent || !bestTeacher) return null;
    return { studentId: bestStudent.id, teacherId: bestTeacher.id };
  }
  duelInfo() {
    if (this.phase !== "show" || !this.duel) return null;
    const rinfo = this.rounds[this.round] || null;
    if (!rinfo || rinfo.id !== ROUND_KATEGORIE) return null;
    const fragen = rinfo.fragen || [];
    if ((this.qindex || 0) !== fragen.length - 1) return null;
    const players = this.getPlayers();
    const student = players.find((p) => p.id === this.duel.studentId && p.role === ROLE_STUDENT) || null;
    const teacher = players.find((p) => p.id === this.duel.teacherId && p.role === ROLE_TEACHER) || null;
    if (!student || !teacher) return null;
    return { student, teacher };
  }

  // ---------- Beitritt ----------
  join(body) {
    const bodyObj = body && typeof body === "object" ? body : {};
    const token = typeof bodyObj.token === "string" ? bodyObj.token : "";
    if (token) {
      const existing = this.players.find((p) => p.token === token);
      if (existing) return { ok: true, code: this.code, token: existing.token, playerId: existing.id, rejoined: true };
    }
    const rawName = String(bodyObj.name == null ? "" : bodyObj.name).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
    if (!rawName) return fail(400, "Bitte gib einen Namen ein.");
    if (rawName.length > 16) return fail(400, "Der Name darf höchstens 16 Zeichen lang sein.");
    // In der Lobby wird jeder Neue Kandidat. Läuft die Show schon, kommt er als Zuschauer
    // dazu und läuft auf der Live-Tafel ins Studio ein.
    const late = this.phase !== "lobby";
    const players = this.getPlayers();
    if (players.some((p) => p.name.toLowerCase() === rawName.toLowerCase())) {
      return fail(409, "Dieser Name ist schon vergeben. Wähle einen anderen.");
    }
    if (!late) {
      const playerCount = players.filter((p) => p.role !== ROLE_SPECTATOR).length;
      if (playerCount >= MAX_PLAYERS) return fail(409, "Alle 30 Spielplätze sind belegt. Der Host kann Zuschauer freistellen oder jemanden entfernen.");
    }
    if (players.length >= 80) return fail(409, "Der Raum ist voll.");
    const id = crypto.randomUUID();
    const playerToken = randomHex(24);
    const role = late ? ROLE_SPECTATOR : ROLE_STUDENT;
    const avatar = firstFreeSkin(late ? players : players.filter((p) => p.role !== ROLE_SPECTATOR));
    const now = Date.now();
    this.players.push({
      id, token: playerToken, name: rawName, role,
      score: 0, coins: 0, avatar, joined_at: now, seq: this.seq++
    });
    this.touch(now);
    return { ok: true, code: this.code, token: playerToken, playerId: id, rejoined: false, late, role };
  }

  // ---------- Lobby-Einstellungen ----------
  setOrder(order) {
    if (this.phase !== "lobby") return fail(409, "Kategorien können nur in der Lobby geändert werden.");
    const valid = validateOrder(order);
    if (!valid) return fail(400, "Wähle genau drei verschiedene Kategorien.");
    this.settings = { ...this.getSettings(), order: valid };
    this.touch();
    return { ok: true, order: valid };
  }

  setHostPlay(hostPlays, name, roleHint) {
    if (this.phase !== "lobby") return fail(409, "Das geht nur in der Lobby.");
    const settings = this.getSettings();
    const clean = cleanText(name, 16) || cleanText(settings.hostName, 16) || "Host";
    const now = Date.now();
    if (hostPlays) {
      const players = this.getPlayers();
      const prevId = typeof settings.hostPlayerId === "string" ? settings.hostPlayerId : "";
      const existing = prevId ? players.find((p) => p.id === prevId) || null : null;
      const otherTeachers = players.filter((p) => p.role === ROLE_TEACHER && (!existing || p.id !== existing.id));
      const otherTeacher = otherTeachers[0] || null;
      const hint = roleHint === ROLE_STUDENT || roleHint === ROLE_TEACHER ? roleHint : "";
      let hostRole;
      if (hint === ROLE_STUDENT) {
        hostRole = ROLE_STUDENT;
      } else if (hint === ROLE_TEACHER) {
        if (otherTeachers.length >= MAX_TEACHERS) return fail(409, "Es können höchstens " + MAX_TEACHERS + " Lehrer mitspielen. Mache zuerst einen Lehrer zum Kandidaten oder Zuschauer.");
        hostRole = ROLE_TEACHER;
      } else {
        hostRole = otherTeacher ? ROLE_STUDENT : ROLE_TEACHER;
      }
      if (hostRole === ROLE_STUDENT && !otherTeacher) {
        return fail(409, "Wähle zuerst einen Spieler als Lehrer (Moderator). Dann kannst du als Schüler mitspielen.");
      }
      let id = prevId;
      if (!existing) {
        const seats = players.filter((p) => p.role !== ROLE_SPECTATOR);
        if (seats.length >= MAX_PLAYERS) return fail(409, "Alle 30 Spielplätze sind belegt. Mach zuerst jemanden zum Zuschauer.");
        id = "host:" + crypto.randomUUID();
        const avatar = firstFreeSkin(seats);
        this.players.push({
          id, token: randomHex(24), name: clean, role: hostRole,
          score: 0, coins: 0, avatar, joined_at: now, seq: this.seq++
        });
      } else {
        id = existing.id;
        existing.role = hostRole;
        existing.name = clean;
      }
      this.settings = { order: settings.order, hostPlays: true, hostPlayerId: id, hostName: clean };
    } else {
      if (settings.hostPlayerId) this.players = this.players.filter((p) => p.id !== settings.hostPlayerId);
      this.settings = { order: settings.order, hostPlays: false, hostPlayerId: "", hostName: clean };
    }
    this.touch(now);
    return { ok: true, hostPlays: !!hostPlays, hostPlayerId: this.settings.hostPlayerId };
  }

  setRole(playerId, role) {
    if (this.phase !== "lobby") return fail(409, "Rollen können nur in der Lobby geändert werden.");
    if (!ROLES.includes(role)) return fail(400, "Ungültige Rolle.");
    const settings = this.getSettings();
    if (playerId === settings.hostPlayerId) return fail(400, "Deinen eigenen Platz steuerst du über „Spielst du selbst mit?“.");
    const players = this.getPlayers();
    const target = players.find((p) => p.id === String(playerId || ""));
    if (!target) return fail(404, "Spieler nicht gefunden.");
    let avatar = target.avatar;
    if (role !== ROLE_SPECTATOR && target.role === ROLE_SPECTATOR) {
      const seats = players.filter((p) => p.id !== target.id && p.role !== ROLE_SPECTATOR);
      if (seats.length >= MAX_PLAYERS) return fail(409, "Alle 30 Spielplätze sind belegt. Mach zuerst jemand anderen zum Zuschauer.");
      if (seats.some((p) => String(p.avatar) === String(target.avatar))) avatar = firstFreeSkin(seats);
    }
    if (role === ROLE_TEACHER) {
      const others = players.filter((p) => p.role === ROLE_TEACHER && p.id !== target.id).length;
      if (others >= MAX_TEACHERS) return fail(409, "Es können höchstens " + MAX_TEACHERS + " Lehrer mitspielen. Mache zuerst einen Lehrer zum Kandidaten oder Zuschauer.");
    }
    target.role = role;
    target.avatar = String(avatar);
    this.touch();
    return { ok: true };
  }

  kickPlayer(playerId) {
    if (this.phase !== "lobby") return fail(409, "Spieler können nur in der Lobby entfernt werden.");
    const settings = this.getSettings();
    const id = String(playerId || "");
    if (id === settings.hostPlayerId) return fail(400, "Dich selbst kannst du nicht entfernen. Wähle bei „Spielst du selbst mit?“ die Option „Nein, nur Show-Leitung“.");
    const before = this.players.length;
    this.players = this.players.filter((p) => p.id !== id);
    if (this.players.length === before) return fail(404, "Spieler nicht gefunden.");
    this.answers = this.answers.filter((a) => a.playerId !== id);
    this.touch();
    return { ok: true };
  }

  setAvatar(actorId, avatarValue) {
    if (this.phase !== "lobby") return fail(409, "Die Figur kannst du nur in der Lobby wählen.");
    const avatar = String(avatarValue == null ? "" : avatarValue);
    if (!/^([1-9]|[12][0-9]|30)$/.test(avatar)) return fail(400, "Diese Figur gibt es nicht.");
    const players = this.getPlayers();
    const actor = players.find((p) => p.id === actorId);
    if (!actor) return fail(404, "Dein Platz wurde nicht gefunden.");
    if (actor.role !== ROLE_SPECTATOR) {
      const taken = players.find((p) => p.id !== actor.id && p.role !== ROLE_SPECTATOR && String(p.avatar) === avatar);
      if (taken) return fail(409, "Figur " + avatar + " ist schon vergeben. Wähle eine andere.");
    }
    actor.avatar = avatar;
    return { ok: true, avatar };
  }

  // ---------- Show starten ----------
  startShow() {
    if (this.phase !== "lobby") return fail(409, "Die Show hat schon begonnen.");
    const settings = this.getSettings();
    const players = this.getPlayers();
    const moderator = findModerator(players, settings);
    const students = players.filter((p) => p.role === ROLE_STUDENT);
    if (!moderator) return fail(400, "Bestimme mindestens einen Spieler als Lehrer (Moderator) oder wähle bei „Spielst du selbst mit?“ die Option „Ja, als Lehrer“.");
    if (!students.length) return fail(400, "Teile mindestens einen Spieler als Kandidat ein.");
    const plan = planRounds(settings);
    const now = Date.now();
    this.answers = [];
    this.finaleAnswers = [];
    this.duel = null;
    this.reactions = [];
    for (const p of this.players) { p.score = 0; p.coins = 0; }
    this.phase = "show";
    this.round = 0;
    this.qindex = 0;
    this.rounds = plan;
    this.questions = [];
    this.round_started_at = now;
    this.reveal_at = now + LIMIT_EASY_MS;
    this.fin = {};
    this.touch(now);
    return { ok: true };
  }

  // ---------- Quiz: Antwort / Auflösung / Weiter ----------
  answerShow(player, body) {
    if (this.phase !== "show") return fail(409, "Gerade läuft keine Frage.");
    if (player.role === ROLE_SPECTATOR) return fail(403, "Zuschauer spielen nicht mit.");
    const rinfo = this.rounds[this.round] || null;
    const q = rinfo && rinfo.fragen ? rinfo.fragen[this.qindex] : null;
    if (!q) return fail(409, "Keine Frage gefunden.");
    const duel = this.duelInfo();
    if (duel && player.id !== duel.student.id && player.id !== duel.teacher.id) {
      return fail(403, "Duell-Frage: Nur " + duel.student.name + " und " + duel.teacher.name + " treten gegeneinander an.");
    }
    const answer = cleanText(body && body.answer, 81);
    if (!answer) return fail(400, "Schreibe zuerst eine Antwort.");
    if (answer.length > 80) return fail(400, "Die Antwort ist zu lang (maximal 80 Zeichen).");
    const limitMs = rinfo.id === ROUND_LEICHTE ? LIMIT_EASY_MS : LIMIT_KAT_MS;
    const now = Date.now();
    const startsAt = this.round_started_at + namesCountdownMs(this.players, this.qindex);
    if (now < startsAt) return fail(409, "Die Frage startet gleich erst.");
    if (now > startsAt + limitMs + 300) return fail(409, "Zu spät! Die Zeit ist um.");
    let pts = 0;
    if (q.typ === "estimate") {
      pts = estimatePoints(answer, q.loesung);
      if (pts > 0 && player.role === ROLE_TEACHER) pts = Math.round(pts * 1.5);
    } else if (checkShowAnswer(q, answer)) {
      // Punkte nach Antwortzeit: je schneller richtig, desto mehr. Lehrer bekommen mehr.
      const taken = Math.min(limitMs, Math.max(0, now - startsAt));
      pts = timePoints(taken, limitMs, player.role);
    }
    if (this.answers.some((a) => a.round === this.round && a.qindex === this.qindex && a.playerId === player.id)) {
      return fail(409, "Du hast schon geantwortet.");
    }
    this.answers.push({ round: this.round, qindex: this.qindex, playerId: player.id, answer, points: pts, createdAt: now });
    player.score = this.answers.filter((a) => a.playerId === player.id).reduce((sum, a) => sum + a.points, 0);
    const activeIds = new Set(this.players.filter((p) => p.role !== ROLE_SPECTATOR).map((p) => p.id));
    const answeredCount = this.answers.filter((a) => a.round === this.round && a.qindex === this.qindex && activeIds.has(a.playerId)).length;
    this.touch(now);
    return { ok: true, answer, points: pts, answeredCount, playerCount: activeIds.size };
  }

  revealShow() {
    if (this.phase !== "show") return { ok: false };
    this.phase = "reveal";
    this.touch();
    return { ok: true, changed: true };
  }

  nextShow() {
    const now = Date.now();
    if (this.phase === "reveal") {
      const rinfo = this.rounds[this.round] || null;
      const fragen = (rinfo && rinfo.fragen) || [];
      if (this.qindex + 1 < fragen.length) {
        const limit = rinfo.id === ROUND_LEICHTE ? LIMIT_EASY_MS : LIMIT_KAT_MS;
        this.qindex += 1;
        this.phase = "show";
        this.round_started_at = now;
        this.reveal_at = now + limit;
        this.duel = this.computeDuel();
        this.touch(now);
        return { ok: true, kind: "question" };
      }
      const nextRound = this.round + 1;
      if (nextRound < QUIZ_RUNDEN) {
        const ninfo = this.rounds[nextRound] || null;
        if (!ninfo) return fail(409, "Nächste Runde nicht gefunden.");
        const limit = ninfo.id === ROUND_LEICHTE ? LIMIT_EASY_MS : LIMIT_KAT_MS;
        this.round = nextRound;
        this.qindex = 0;
        this.phase = "show";
        this.round_started_at = now;
        this.reveal_at = now + limit;
        this.duel = null;
        this.touch(now);
        return { ok: true, kind: "round" };
      }
      return this.startFinale(now);
    }
    if (this.phase === "finale") {
      const fin = this.fin || {};
      if (fin.step !== "reveal") return fail(409, "Warte, bis die Entscheidung gefallen ist.");
      if (fin.done) {
        this.phase = "ended";
        this.touch(now);
        return { ok: true, kind: "ended" };
      }
      if (fin.q + 1 >= this.questions.length) {
        this.phase = "ended";
        this.touch(now);
        return { ok: true, kind: "ended" };
      }
      this.fin = { ...fin, q: fin.q + 1, step: "answer", qStartedAt: now, roundId: now, lastReveal: null };
      this.round_started_at = now;
      this.duel = null;
      this.touch(now);
      return { ok: true, kind: "finale_question" };
    }
    return fail(409, "Gerade gibt es nichts weiterzuschalten.");
  }

  startFinale(now) {
    const players = this.getPlayers();
    const settings = this.getSettings();
    const moderator = findModerator(players, settings);
    if (!moderator) return fail(409, "Kein Lehrer gefunden.");
    const students = players.filter((p) => p.role === ROLE_STUDENT)
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "de"));
    const best = students[0];
    if (!best) return fail(409, "Kein Kandidat für das Finale gefunden.");
    // Der beste Lehrer (bei Gleichstand zuerst der Moderator) fordert den besten Schüler heraus.
    const teachers = players.filter((p) => p.role === ROLE_TEACHER).sort((a, b) =>
      (b.score - a.score) ||
      ((b.id === moderator.id ? 1 : 0) - (a.id === moderator.id ? 1 : 0)) ||
      (a.joined_at - b.joined_at) || a.name.localeCompare(b.name, "de"));
    const bestTeacher = teachers[0] || moderator;
    if (!bestTeacher) return fail(409, "Kein Lehrer für das Finale gefunden.");
    const fqs = buildFinaleQuestions();
    const fin = {
      finalists: [{ id: best.id, name: best.name }],
      modId: bestTeacher.id, modName: bestTeacher.name,
      q: 0, qTotal: fqs.length, chr: 0, mod: 0, coins: FINALE_COINS,
      step: "answer", qStartedAt: now, roundId: now, lastReveal: null, history: [], done: false, winner: null
    };
    this.finaleAnswers = [];
    for (const p of this.players) p.coins = 0;
    best.coins = FINALE_COINS;
    this.phase = "finale";
    this.round = QUIZ_RUNDEN;
    this.qindex = 0;
    this.questions = fqs;
    this.round_started_at = now;
    this.reveal_at = 0;
    this.duel = null;
    this.fin = fin;
    this.touch(now);
    return { ok: true, kind: "finale" };
  }

  // ---------- Finale ----------
  answerFinale(actor, body) {
    if (this.phase !== "finale") return fail(409, "Das Finale läuft nicht.");
    const fin = this.fin || {};
    if (fin.done) return fail(409, "Das Finale ist vorbei.");
    if (fin.step === "decision") return fail(409, "Der Herausforderer entscheidet gerade.");
    if (fin.step !== "answer") return fail(409, "Warte auf die nächste Frage.");
    if (!actor) return fail(403, "Nur der Herausforderer und der Lehrer antworten im Finale.");
    if (actor.role === ROLE_SPECTATOR) return fail(403, "Zuschauer spielen nicht mit.");
    const q = this.questions[fin.q];
    if (!q) return fail(409, "Keine Frage gefunden.");
    const challenger = (fin.finalists || [])[0];
    const isChr = !!(challenger && actor.id === challenger.id);
    const isMod = actor.id === fin.modId;
    if (!isChr && !isMod) return fail(403, "Du bist nicht im Finale.");
    const answer = cleanText(body && body.answer, 81);
    if (!answer) return fail(400, "Schreibe zuerst eine Antwort.");
    if (answer.length > 80) return fail(400, "Die Antwort ist zu lang (maximal 80 Zeichen).");
    const now = Date.now();
    const startsAt = Number(fin.qStartedAt) || 0;
    if (now < startsAt) return fail(409, "Die Frage startet gleich erst.");
    if (now > startsAt + COUNTDOWN_MS + LIMIT_FINALE_MS + 500) return fail(409, "Zu spät! Die Zeit ist um.");
    if (this.finaleAnswers.some((a) => a.qindex === fin.q && a.playerId === actor.id)) return fail(409, "Du hast schon geantwortet.");
    this.finaleAnswers.push({ qindex: fin.q, playerId: actor.id, answer, createdAt: now });
    let both = false;
    if (challenger) {
      both = [challenger.id, fin.modId].every((id) => this.finaleAnswers.some((a) => a.qindex === fin.q && a.playerId === id));
    }
    if (both && this.fin.step === "answer") this.fin = { ...this.fin, step: "decision", decisionAt: now };
    this.touch(now);
    return { ok: true, answer, both };
  }

  // Zeit abgelaufen, aber noch nicht beide Antworten da → Entscheidung öffnen.
  advanceFinale() {
    if (this.phase !== "finale") return { ok: false };
    const fin = this.fin || {};
    if (fin.step !== "answer") return { ok: false };
    const deadline = (Number(fin.qStartedAt) || 0) + COUNTDOWN_MS + LIMIT_FINALE_MS;
    if (Date.now() < deadline - 100) return { ok: false, tooEarly: true };
    const now = Date.now();
    this.fin = { ...fin, step: "decision", decisionAt: now };
    this.touch(now);
    return { ok: true, changed: true };
  }

  resolveFinale(actorId, zweifel) {
    if (this.phase !== "finale") return fail(409, "Das Finale läuft nicht.");
    const fin = this.fin || {};
    if (fin.done) return fail(409, "Das Finale ist vorbei.");
    if (fin.step !== "decision") return fail(409, "Gerade wird nicht entschieden.");
    const challenger = (fin.finalists || [])[0];
    if (!challenger || actorId !== challenger.id) return fail(403, "Nur der Herausforderer entscheidet über das Zweifeln.");
    if (zweifel && fin.coins <= 0) return fail(409, "Du hast keine Münzen mehr.");
    const q = this.questions[fin.q];
    if (!q) return fail(409, "Keine Frage gefunden.");
    const answerOf = (id) => {
      const a = this.finaleAnswers.find((x) => x.qindex === fin.q && x.playerId === id);
      return a ? a.answer : "";
    };
    const chrAnswer = answerOf(challenger.id);
    const modAnswer = answerOf(fin.modId);
    const r = finaleApply(
      { typ: q.typ, loesung: q.loesung, answer: q.answer ? q.answer[0] : undefined, accept: q.answer ? q.answer.slice(1) : [], chr: fin.chr, mod: fin.mod, coins: fin.coins },
      { chAnswer: chrAnswer, modAnswer, zweifel: !!zweifel }
    );
    const lastReveal = {
      qIndex: fin.q, kategorie: q.kategorie || "finale",
      chrAnswer, modAnswer: r.coinUsed ? modAnswer : null, modReveal: r.coinUsed,
      chOk: r.chOk, modOk: r.coinUsed ? r.modOk : null,
      zweifel: r.zweifel, coinUsed: r.coinUsed, modWrong: r.modWrong,
      chr: r.chr, mod: r.mod, coins: r.coins,
      solution: solutionText(q), typ: q.typ, einheit: q.einheit || ""
    };
    let winner = finaleWinner(r.chr, r.mod, r.coins);
    if (!winner && fin.q + 1 >= (Number(fin.qTotal) || this.questions.length)) {
      winner = r.chr > r.mod ? "student" : r.mod > r.chr ? "teacher" : (r.coins > 0 ? "student" : "teacher");
    }
    const history = (fin.history || []).concat([{
      qIndex: fin.q, chOk: r.chOk, modReveal: r.coinUsed, modOk: r.coinUsed ? r.modOk : null, zweifel: r.zweifel, coinUsed: r.coinUsed, modWrong: r.modWrong, chr: r.chr, mod: r.mod, coins: r.coins
    }]);
    const now = Date.now();
    this.fin = { ...fin, chr: r.chr, mod: r.mod, coins: r.coins, step: "reveal", lastReveal, history, done: !!winner, winner };
    this.touch(now);
    return { ok: true, winner };
  }

  resetShow() {
    if (this.phase !== "ended") return fail(409, "Die Show ist noch nicht zu Ende.");
    this.answers = [];
    this.finaleAnswers = [];
    this.duel = null;
    this.reactions = [];
    for (const p of this.players) { p.score = 0; p.coins = 0; }
    const now = Date.now();
    this.phase = "lobby";
    this.round = 0;
    this.qindex = 0;
    this.rounds = [];
    this.questions = [];
    this.round_started_at = 0;
    this.reveal_at = 0;
    this.fin = {};
    this.touch(now);
    return { ok: true };
  }

  // ---------- Zustand für Host, Spieler und Zuschauer (wie worker.js buildState) ----------
  buildState(auth) {
    const { host, player } = auth;
    const now = Date.now();
    const players = this.getPlayers();
    const settings = this.getSettings();
    const hostSeat = settings.hostPlays ? players.find((p) => p.id === settings.hostPlayerId) || null : null;
    const fresh = host ? null : (players.find((p) => p.id === player.id) || player);
    const students = players.filter((p) => p.role === ROLE_STUDENT)
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "de"));
    const teachers = players.filter((p) => p.role === ROLE_TEACHER);
    const teacherRanking = teachers.slice()
      .sort((a, b) => b.score - a.score || a.joined_at - b.joined_at || a.name.localeCompare(b.name, "de"));
    const moderator = hostSeat && hostSeat.role === ROLE_TEACHER ? hostSeat : (teachers[0] || null);
    const actorId = host ? (hostSeat ? hostSeat.id : null) : fresh.id;
    const self = host ? (hostSeat && hostSeat.role !== ROLE_SPECTATOR ? hostSeat : null) : fresh;
    const ts = teamScores(players);
    const you = host
      ? {
          isHost: true,
          id: hostSeat ? hostSeat.id : null,
          actorId,
          role: hostSeat ? hostSeat.role : "host",
          displayRole: hostSeat ? (ROLE_LABEL[hostSeat.role] || hostSeat.role) : "Show-Leitung",
          mode: hostSeat ? (hostSeat.role === ROLE_STUDENT ? "hoststudent" : "hostteacher") : "host",
          name: hostSeat ? hostSeat.name : settings.hostName,
          avatar: hostSeat ? String(hostSeat.avatar || "") : ""
        }
      : {
          isHost: false,
          id: fresh.id,
          actorId,
          role: fresh.role,
          displayRole: ROLE_LABEL[fresh.role] || fresh.role,
          mode: fresh.role === ROLE_STUDENT ? "student" : fresh.role === ROLE_TEACHER ? "teacher" : "spectator",
          name: fresh.name,
          avatar: String(fresh.avatar || "")
        };

    const state = {
      code: this.code,
      phase: this.phase,
      round: this.round,
      qindex: this.qindex || 0,
      serverNow: now,
      youAreHost: !!host,
      you,
      players: players.map((p) => ({
        id: p.id, name: p.name, role: p.role, score: p.score, coins: p.coins,
        avatar: String(p.avatar || ""), isHostSeat: p.id === settings.hostPlayerId
      })),
      ranking: students.map((p, i) => ({ rank: i + 1, id: p.id, name: p.name, score: p.score, avatar: String(p.avatar || "") })),
      teacherRanking: teacherRanking.map((p, i) => ({ rank: i + 1, id: p.id, name: p.name, score: p.score, avatar: String(p.avatar || "") })),
      teams: {
        students: { score: ts.studentScore, count: ts.students },
        teachers: { score: ts.teacherScore, count: ts.teachers }
      },
      maxTeachers: MAX_TEACHERS,
      counts: {
        students: students.length,
        teachers: teachers.length,
        spectators: players.length - students.length - teachers.length,
        players: students.length + teachers.length
      },
      settings: {
        order: settings.order,
        hostPlays: settings.hostPlays,
        hostName: settings.hostName,
        hostPlayerId: settings.hostPlays ? settings.hostPlayerId : "",
        hostRole: hostSeat ? hostSeat.role : ""
      },
      moderator: moderator ? {
        id: moderator.id, name: moderator.name, avatar: String(moderator.avatar || ""),
        isHostSeat: !!hostSeat && moderator.id === hostSeat.id
      } : null,
      catPool: KAT_POOL,
      maxPlayers: MAX_PLAYERS,
      limits: {
        countdownMs: COUNTDOWN_MS, easyMs: LIMIT_EASY_MS, katMs: LIMIT_KAT_MS,
        finaleMs: LIMIT_FINALE_MS, target: FINALE_TARGET, coins: FINALE_COINS
      },
      reactions: (this.reactions || []).filter((r) => now - r.at < 8000).map((r) => ({ id: r.id, emoji: r.emoji, name: r.name, role: r.role, at: r.at }))
    };

    if (this.phase === "lobby") {
      state.canStart = !!(moderator && students.length >= 1);
      state.startHint = !moderator
        ? "Bestimme mindestens einen Spieler als Lehrer (Moderator) oder wähle bei „Spielst du selbst mit?“ die Option „Ja, als Lehrer“."
        : (!students.length ? "Teile mindestens einen Spieler als Kandidat ein." : "");
      return state;
    }

    if (this.phase === "show") {
      const rounds = this.rounds || [];
      const rinfo = rounds[this.round] || null;
      const fragen = (rinfo && rinfo.fragen) || [];
      const q = fragen[this.qindex] || null;
      const kat = rinfo ? rinfo.kategorie : "leichte";
      const activePlayers = players.filter((p) => p.role !== ROLE_SPECTATOR);
      const activeIds = new Set(activePlayers.map((p) => p.id));
      const answeredCount = this.answers.filter((a) => a.round === this.round && a.qindex === (this.qindex || 0) && activeIds.has(a.playerId)).length;
      let myAnswer = null;
      if (self && self.role !== ROLE_SPECTATOR) {
        const mine = this.answers.find((a) => a.round === this.round && a.qindex === (this.qindex || 0) && a.playerId === self.id);
        myAnswer = mine ? mine.answer : null;
      }
      const namesN = stageCount(players);
      const namesIntro = (this.qindex || 0) === 0 ? namesIntroMs(namesN) : 0;
      state.show = {
        round: this.round,
        roundNo: this.round + 1,
        roundsTotal: QUIZ_RUNDEN,
        qindex: this.qindex || 0,
        qTotal: fragen.length || ROUND_FRAGEN,
        titel: rinfo ? rinfo.titel : "",
        kategorie: kat,
        kategorieLabel: KATEGORIE_LABEL[kat] || kat,
        roundStartedAt: this.round_started_at,
        countdownMs: COUNTDOWN_MS + namesIntro,
        namesIntroMs: namesIntro,
        namesPerMs: namesPerMs(namesN),
        limitMs: rinfo && rinfo.id === "leichte" ? LIMIT_EASY_MS : LIMIT_KAT_MS,
        question: q ? { text: q.text, typ: q.typ, einheit: q.einheit || "" } : null,
        answeredCount,
        playerCount: activePlayers.length,
        myAnswer,
        plan: rounds.map((r) => ({ kategorie: r.kategorie, titel: r.titel }))
      };
      const duel = this.duelInfo();
      if (duel) {
        const answeredBy = (id) => this.answers.some((a) => a.round === this.round && a.qindex === (this.qindex || 0) && a.playerId === id);
        state.show.duel = {
          points: q && q.typ === "estimate" ? "bis 500" : "nach Zeit",
          student: { id: duel.student.id, name: duel.student.name, avatar: String(duel.student.avatar || ""), score: duel.student.score, answered: answeredBy(duel.student.id) },
          teacher: { id: duel.teacher.id, name: duel.teacher.name, avatar: String(duel.teacher.avatar || ""), score: duel.teacher.score, answered: answeredBy(duel.teacher.id) }
        };
      }
      return state;
    }

    if (this.phase === "reveal") {
      const rounds = this.rounds || [];
      const rinfo = rounds[this.round] || null;
      const fragen = (rinfo && rinfo.fragen) || [];
      const q = fragen[this.qindex] || null;
      const rows = this.answers.filter((a) => a.round === this.round && a.qindex === (this.qindex || 0));
      const by = new Map(rows.map((r) => [r.playerId, r]));
      const results = players.filter((p) => p.role !== ROLE_SPECTATOR).map((p) => {
        const a = by.get(p.id);
        return {
          id: p.id, name: p.name, avatar: String(p.avatar || ""), role: p.role,
          answer: a ? a.answer : null,
          points: a ? a.points : 0,
          correct: !!(a && a.points > 0)
        };
      }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, "de"));
      const maxPoints = Math.max(0, ...results.map((r) => r.points));
      const winners = maxPoints > 0 ? results.filter((r) => r.points === maxPoints).map((r) => r.id) : [];
      const kat = rinfo ? rinfo.kategorie : "leichte";
      state.reveal = {
        round: this.round,
        roundNo: this.round + 1,
        roundsTotal: QUIZ_RUNDEN,
        qindex: this.qindex || 0,
        qTotal: fragen.length || ROUND_FRAGEN,
        titel: rinfo ? rinfo.titel : "",
        kategorie: kat,
        kategorieLabel: KATEGORIE_LABEL[kat] || kat,
        question: q ? { text: q.text, typ: q.typ, einheit: q.einheit || "" } : null,
        solution: solutionText(q),
        results,
        winners,
        maxPoints,
        myResult: self && self.role !== ROLE_SPECTATOR ? (results.find((r) => r.id === self.id) || null) : null,
        next: {
          hasMoreInRound: (this.qindex || 0) + 1 < fragen.length,
          hasMoreRounds: this.round + 1 < QUIZ_RUNDEN
        }
      };
      if (this.duel && rinfo && rinfo.id === ROUND_KATEGORIE && (this.qindex || 0) === fragen.length - 1) {
        const stP = players.find((p) => p.id === this.duel.studentId) || null;
        const teP = players.find((p) => p.id === this.duel.teacherId) || null;
        const stR = stP ? results.find((r) => r.id === stP.id) : null;
        const teR = teP ? results.find((r) => r.id === teP.id) : null;
        if (stR && teR) {
          state.reveal.duel = {
            points: q && q.typ === "estimate" ? "bis 500" : "nach Zeit",
            student: { id: stR.id, name: stR.name, avatar: stR.avatar, correct: stR.correct, points: stR.points },
            teacher: { id: teR.id, name: teR.name, avatar: teR.avatar, correct: teR.correct, points: teR.points },
            winner: stR.correct && teR.correct ? "both" : stR.correct ? "student" : teR.correct ? "teacher" : "none"
          };
        }
      }
      return state;
    }

    if (this.phase === "finale" || this.phase === "ended") {
      const fin = this.fin || {};
      const raw = (fin.finalists || [])[0] || null;
      const chrP = raw ? players.find((p) => p.id === raw.id) : null;
      const modP = players.find((p) => p.id === fin.modId) || null;
      const meta = {
        challenger: raw ? {
          id: raw.id,
          name: chrP ? chrP.name : raw.name,
          avatar: chrP ? String(chrP.avatar || "") : "",
          score: chrP ? chrP.score : 0
        } : null,
        moderator: {
          id: fin.modId || (modP ? modP.id : ""),
          name: modP ? modP.name : (fin.modName || "Lehrer"),
          avatar: modP ? String(modP.avatar || "") : ""
        }
      };
      const history = fin.history || [];
      if (this.phase === "ended") {
        state.final = {
          winner: fin.winner || null,
          points: { student: fin.chr || 0, teacher: fin.mod || 0 },
          coins: fin.coins || 0,
          target: FINALE_TARGET,
          qTotal: fin.qTotal || 0,
          challenger: meta.challenger,
          moderator: meta.moderator,
          history,
          lastReveal: fin.lastReveal || null
        };
        return state;
      }
      const qs = this.questions || [];
      const q = qs[fin.q] || null;
      const by = new Map(this.finaleAnswers.filter((a) => a.qindex === (fin.q || 0)).map((a) => [a.playerId, a.answer]));
      const isChr = !!(self && meta.challenger && self.id === meta.challenger.id && self.role === ROLE_STUDENT);
      const isModActor = !!(actorId && actorId === fin.modId);
      const step = fin.step || "answer";
      const chrAnswered = !!(meta.challenger && by.has(meta.challenger.id));
      const modAnswered = by.has(fin.modId);
      let myAnswer = null;
      if (step !== "reveal") {
        if (isChr) myAnswer = by.get(meta.challenger.id) ?? null;
        else if (isModActor) myAnswer = by.get(fin.modId) ?? null;
      }
      state.fin = {
        q: fin.q || 0,
        qTotal: fin.qTotal || qs.length,
        step,
        roundId: fin.roundId || 0,
        qStartedAt: fin.qStartedAt || 0,
        decisionAt: step === "decision" ? (Number(fin.decisionAt) || 0) : 0,
        decisionMs: FINALE_DECISION_FALLBACK_MS,
        countdownMs: COUNTDOWN_MS,
        limitMs: LIMIT_FINALE_MS,
        points: { student: fin.chr || 0, teacher: fin.mod || 0 },
        coins: fin.coins || 0,
        target: FINALE_TARGET,
        challenger: meta.challenger,
        moderator: meta.moderator,
        question: q ? {
          text: q.text, typ: q.typ, einheit: q.einheit || "",
          kategorieLabel: KATEGORIE_LABEL[q.kategorie] || "Finale"
        } : null,
        myAnswer,
        answered: { chr: chrAnswered, mod: modAnswered },
        isChallenger: isChr,
        isModerator: isModActor,
        lastReveal: step === "reveal" ? (fin.lastReveal || null) : null,
        history,
        done: !!fin.done,
        winner: fin.winner || null
      };
      return state;
    }
    return state;
  }

  stateFor(token) {
    const auth = this.auth(token);
    if (!auth) return null;
    return this.buildState(auth);
  }

  // ---------- API-Router (wie worker.js handleApi) ----------
  // Liefert immer { ok: true, data } oder { ok: false, status, error }.
  handle(path, token, body) {
    const b = body && typeof body === "object" && !Array.isArray(body) ? body : {};
    if (this.closed) return fail(404, "Der Raum wurde geschlossen.");
    const wrap = (res) => {
      if (!res.ok) return res;
      const { ok, ...data } = res;
      return { ok: true, data };
    };

    if (path === "/api/join") return wrap(this.join(b));

    const auth = this.auth(token);
    if (path === "/api/state") {
      if (!auth) return fail(403, "Du bist nicht in diesem Raum.");
      return { ok: true, data: this.buildState(auth) };
    }
    if (!auth) return fail(403, "Kein Zugang zu diesem Raum.");

    if (path === "/api/config") {
      if (!auth.host) return fail(403, "Nur der Host darf die Einstellungen ändern.");
      if (this.phase !== "lobby") return fail(409, "Das geht nur in der Lobby.");
      const out = {};
      if (b.order !== undefined) {
        const res = this.setOrder(b.order);
        if (!res.ok) return res;
        out.order = res.order;
      }
      if (b.hostPlays !== undefined) {
        const res = this.setHostPlay(!!b.hostPlays, b.hostName, b.hostRole || b.role);
        if (!res.ok) return res;
        out.hostPlays = res.hostPlays;
      }
      return { ok: true, data: out };
    }

    if (path === "/api/role") {
      if (!auth.host) return fail(403, "Nur der Host darf Rollen verteilen.");
      const res = this.setRole(b.playerId, String(b.role || ""));
      if (!res.ok) return res;
      return { ok: true, data: {} };
    }

    if (path === "/api/kick") {
      if (!auth.host) return fail(403, "Nur der Host darf Spieler entfernen.");
      const res = this.kickPlayer(String(b.playerId || ""));
      if (!res.ok) return res;
      return { ok: true, data: {} };
    }

    if (path === "/api/avatar") {
      let actorId;
      if (auth.host) {
        const st = this.getSettings();
        if (!st.hostPlays || !st.hostPlayerId) return fail(400, "Wähle zuerst bei „Spielst du selbst mit?“ eine Option, um eine Figur zu wählen.");
        actorId = st.hostPlayerId;
      } else {
        actorId = auth.player.id;
      }
      const res = this.setAvatar(actorId, b.avatar);
      if (!res.ok) return res;
      return { ok: true, data: { ok: true, avatar: res.avatar } };
    }

    if (path === "/api/start") {
      if (!auth.host) return fail(403, "Nur der Host darf die Show starten.");
      const res = this.startShow();
      if (!res.ok) return res;
      return { ok: true, data: {} };
    }

    if (path === "/api/answer") {
      if (this.phase === "show") {
        let actor = null;
        if (auth.host) {
          const st = this.getSettings();
          if (st.hostPlays && st.hostPlayerId) actor = this.players.find((p) => p.id === st.hostPlayerId) || null;
        } else {
          actor = auth.player || null;
        }
        if (!actor) return fail(403, "Nur Kandidaten antworten auf die Quizfragen.");
        const res = this.answerShow(actor, b);
        if (!res.ok) return res;
        return wrap(res);
      }
      if (this.phase === "finale") {
        let actor = null;
        if (auth.host) {
          const st = this.getSettings();
          if (st.hostPlays && st.hostPlayerId) actor = this.players.find((p) => p.id === st.hostPlayerId) || null;
        } else {
          actor = auth.player;
        }
        const res = this.answerFinale(actor, b);
        if (!res.ok) return res;
        return wrap(res);
      }
      return fail(409, "Gerade läuft keine Frage.");
    }

    if (path === "/api/reveal") {
      if (this.phase === "show") {
        const now = Date.now();
        const rinfo = this.rounds[this.round] || null;
        const limit = rinfo && rinfo.id === "leichte" ? LIMIT_EASY_MS : LIMIT_KAT_MS;
        if (!auth.host && now < this.round_started_at + namesCountdownMs(this.players, this.qindex) + limit - 100) {
          return fail(403, "Vor Ablauf der Zeit darf nur der Host auflösen.");
        }
        const res = this.revealShow();
        return { ok: true, data: { changed: !!res.changed } };
      }
      if (this.phase === "finale") {
        const res = this.advanceFinale();
        if (res.ok) return { ok: true, data: { changed: true } };
        if (res.tooEarly) return fail(409, "Der Lehrer antwortet noch.");
        // Hängt die Entscheidung (Herausforderer offline), darf der Host nach Ablauf ohne Zweifel weitergehen.
        const fin = this.fin || {};
        if (fin.step === "decision" && !fin.done && auth.host) {
          const deadline = (Number(fin.decisionAt) || 0) + FINALE_DECISION_FALLBACK_MS;
          if (Date.now() < deadline) return fail(409, "Der Herausforderer entscheidet noch. Der Host kann nach 20 Sekunden ohne Entscheidung weiterschalten.");
          const challenger = (fin.finalists || [])[0];
          if (challenger) {
            const r2 = this.resolveFinale(challenger.id, false);
            if (r2.ok) return { ok: true, data: { changed: true, forced: true } };
            return fail(r2.status || 409, r2.error || "Hat nicht geklappt. Versuche es noch einmal.");
          }
        }
        return { ok: true, data: { changed: false } };
      }
      return fail(409, "Gerade gibt es nichts aufzulösen.");
    }

    if (path === "/api/reaction") {
      const emoji = String(b.emoji || "");
      if (!["🔥", "😂", "👏", "🤯", "❤️"].includes(emoji)) return fail(400, "Diese Reaktion gibt es nicht.");
      if (this.phase === "lobby") return fail(409, "Reaktionen gehen erst in der Show.");
      const now = Date.now();
      let rName = "Show-Leitung", rRole = "host";
      if (auth.player) { rName = auth.player.name; rRole = auth.player.role; }
      else {
        const st = this.getSettings();
        const seat = st.hostPlays && st.hostPlayerId ? this.players.find((p) => p.id === st.hostPlayerId) || null : null;
        if (seat) { rName = seat.name; rRole = seat.role; }
      }
      this.reactions = (this.reactions || []).filter((r) => now - r.at < 8000);
      this.reactions.push({ id: ++this.reactionSeq, emoji, name: rName, role: rRole, at: now });
      if (this.reactions.length > 40) this.reactions = this.reactions.slice(-40);
      this.touch(now);
      return { ok: true, data: { ok: true } };
    }

    if (path === "/api/next") {
      if (!auth.host) return fail(403, "Nur der Host darf weiterschalten.");
      const res = this.nextShow();
      if (!res.ok) return res;
      return { ok: true, data: { ok: true, kind: res.kind } };
    }

    if (path === "/api/finale/zweifel") {
      let actorId = null;
      if (auth.host) {
        const st = this.getSettings();
        const seat = st.hostPlays && st.hostPlayerId ? this.players.find((p) => p.id === st.hostPlayerId) || null : null;
        actorId = seat ? seat.id : null;
      } else {
        actorId = auth.player.id;
      }
      const res = this.resolveFinale(actorId, !!b.zweifel);
      if (!res.ok) return res;
      return { ok: true, data: { ok: true, winner: res.winner || null } };
    }

    if (path === "/api/reset") {
      if (!auth.host) return fail(403, "Nur der Host darf eine neue Show starten.");
      const res = this.resetShow();
      if (!res.ok) return res;
      return { ok: true, data: {} };
    }

    if (path === "/api/close") {
      if (!auth.host) return fail(403, "Nur der Host darf den Raum schließen.");
      this.closed = true;
      return { ok: true, data: {} };
    }

    return fail(404, "Nicht gefunden.");
  }
}
