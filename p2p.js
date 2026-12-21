// „Wer stiehlt mir die Show?“ – Live-Verbindung ohne eigenen Server.
// Der Host-Browser ist das Studio: Er hält den Raumzustand (engine.js) und
// verteilt ihn über öffentliche MQTT-WebSocket-Broker. Spieler und Zuschauer
// schicken ihre Aktionen an den Host und bekommen ihren Zustand persönlich
// zurück. So läuft die Show komplett statisch, z. B. auf GitHub Pages.
import { Room, newRoomCode, randomHex } from "./engine.js";

export const BROKERS = [
  "wss://broker.hivemq.com:8884/mqtt",
  "wss://broker.emqx.io:8084/mqtt",
  "wss://test.mosquitto.org:8081/"
];
const ROOT = "kvl/w2/";
const HOST_TOPIC = ROOT + "__host";
const JOIN_WAIT_MS = 2600; // Wartezeit auf die Antwort des Hosts pro Versuch
const CID_RE = /^[a-f0-9]{16}$/;
const CODE_RE = /^[A-HJ-NP-Z2-9]{5}$/;
const enc = new TextEncoder();
const dec = new TextDecoder();

function failError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

// ---------- Winziger MQTT-3.1.1-Client über WebSocket (QoS 0) ----------
function concatBytes(parts) {
  let len = 0;
  for (const p of parts) len += p.length;
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
function encLen(n) {
  const out = [];
  do {
    let b = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) b |= 128;
    out.push(b);
  } while (n > 0);
  return Uint8Array.from(out);
}
function encStr(s) {
  const b = enc.encode(s);
  return concatBytes([Uint8Array.from([(b.length >> 8) & 255, b.length & 255]), b]);
}
function packet(firstByte, body) {
  return concatBytes([Uint8Array.from([firstByte]), encLen(body.length), body]);
}

class MqttMini {
  constructor(url, handlers = {}) {
    this.url = url;
    this.h = handlers;
    this.ws = null;
    this.buf = new Uint8Array(0);
    this.connected = false;
    this.closed = false;
    this.keepalive = 30;
    this.pid = 0;
    this.subWaiters = new Map();
    this.pingTimer = 0;
    this._done = null;
    this.attempt = null;
  }

  connect(timeoutMs = 4000) {
    // Falls ein alter Verbindungsversuch noch läuft: sauber beenden.
    if (this.attempt) { try { this.attempt.abort(); } catch { /* egal */ } }
    const attempt = { aborted: false, abort: null };
    this.attempt = attempt;
    return new Promise((resolve, reject) => {
      let settled = false;
      let timer = 0;
      const done = (ok, err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (this.attempt === attempt) this.attempt = null;
        if (ok) resolve(true);
        else reject(err || new Error("MQTT-Verbindung fehlgeschlagen."));
      };
      attempt.abort = () => { attempt.aborted = true; done(false, new Error("Verbindung abgebrochen.")); try { this.close(); } catch { /* egal */ } };
      this._done = done;
      timer = setTimeout(() => { done(false, new Error("Zeitüberschreitung.")); try { this.close(); } catch { /* egal */ } }, timeoutMs);
      let ws;
      try {
        ws = new WebSocket(this.url, "mqtt");
      } catch (e) {
        done(false, e);
        return;
      }
      this.ws = ws;
      ws.binaryType = "arraybuffer";
      ws.onopen = () => {
        if (this.closed || attempt.aborted) return;
        const body = concatBytes([
          encStr("MQTT"),
          Uint8Array.from([4, 0x02, (this.keepalive >> 8) & 255, this.keepalive & 255]),
          encStr("kvl" + randomHex(8))
        ]);
        this.sendRaw(packet(0x10, body));
      };
      ws.onmessage = (ev) => { if (attempt.aborted) return; this.onData(ev.data); };
      ws.onerror = () => { if (!attempt.aborted) done(false, new Error("Netzwerkfehler.")); };
      ws.onclose = () => {
        if (attempt.aborted) return;
        clearInterval(this.pingTimer);
        this.pingTimer = 0;
        if (this.closed) return;
        this.closed = true;
        this.connected = false;
        done(false, new Error("Verbindung geschlossen."));
        try { this.h.onClose?.(); } catch { /* egal */ }
      };
    });
  }

  onData(data) {
    if (this.closed || data == null) return;
    if (typeof data === "string") return;
    if (!(data instanceof ArrayBuffer) && !(data instanceof Uint8Array) && typeof data.arrayBuffer === "function") {
      data.arrayBuffer().then((ab) => this.onData(ab)).catch(() => {});
      return;
    }
    const chunk = data instanceof Uint8Array ? data : new Uint8Array(data);
    const merged = new Uint8Array(this.buf.length + chunk.length);
    merged.set(this.buf, 0);
    merged.set(chunk, this.buf.length);
    let offset = 0;
    while (merged.length - offset >= 2) {
      const first = merged[offset];
      let mult = 1, value = 0, i = offset + 1, complete = false;
      for (let n = 0; n < 4; n++) {
        if (i >= merged.length) break;
        const byte = merged[i++];
        value += (byte & 127) * mult;
        mult *= 128;
        if ((byte & 128) === 0) { complete = true; break; }
      }
      if (!complete) break;
      const total = i + value;
      if (merged.length < total) break;
      const body = merged.subarray(i, total);
      offset = total;
      this.onPacket(first, body);
    }
    this.buf = merged.slice(offset);
  }

  onPacket(first, body) {
    const type = first >> 4;
    if (type === 2) { // CONNACK
      const rc = body[1];
      if (rc === 0) {
        this.connected = true;
        clearInterval(this.pingTimer);
        this.pingTimer = setInterval(() => {
          if (this.ws && this.connected) this.sendRaw(Uint8Array.from([0xC0, 0x00]));
        }, Math.max(5000, Math.round(this.keepalive * 600)));
        const done = this._done;
        this._done = null;
        if (done) done(true);
      } else {
        const done = this._done;
        this._done = null;
        if (done) done(false, new Error("Broker lehnt die Verbindung ab."));
        this.close();
      }
      return;
    }
    if (type === 3) { // PUBLISH
      const qos = (first >> 1) & 3;
      const tlen = (body[0] << 8) | body[1];
      const topic = dec.decode(body.subarray(2, 2 + tlen));
      let p = 2 + tlen;
      if (qos > 0) p += 2;
      const payload = dec.decode(body.subarray(p));
      try { this.h.onMessage?.(topic, payload); } catch { /* egal */ }
      return;
    }
    if (type === 9) { // SUBACK
      const pid = (body[0] << 8) | body[1];
      const w = this.subWaiters.get(pid);
      if (w) { this.subWaiters.delete(pid); clearTimeout(w.timer); w.resolve(true); }
    }
  }

  subscribe(topic) {
    return new Promise((resolve) => {
      if (!this.connected || !this.ws) { resolve(false); return; }
      this.pid = (this.pid + 1) & 0xffff;
      if (this.pid === 0) this.pid = 1;
      const pid = this.pid;
      const timer = setTimeout(() => { this.subWaiters.delete(pid); resolve(false); }, 2500);
      this.subWaiters.set(pid, { resolve, timer });
      // Immer zwei Filter in einem SUBSCRIBE: Ziel-Topic und Host-Probe.
      const body = concatBytes([
        Uint8Array.from([(pid >> 8) & 255, pid & 255]),
        encStr(topic), Uint8Array.from([0]),
        encStr(HOST_TOPIC), Uint8Array.from([0])
      ]);
      this.sendRaw(packet(0x82, body));
    });
  }

  publish(topic, payload) {
    if (!this.connected || !this.ws) return false;
    const text = typeof payload === "string" ? payload : JSON.stringify(payload);
    return this.sendRaw(packet(0x30, concatBytes([encStr(topic), enc.encode(text)])));
  }

  sendRaw(bytes) {
    try {
      if (this.ws && this.ws.readyState === 1) { this.ws.send(bytes); return true; }
    } catch { /* egal */ }
    return false;
  }

  close() {
    this.closed = true;
    this.connected = false;
    clearInterval(this.pingTimer);
    this.pingTimer = 0;
    for (const w of this.subWaiters.values()) clearTimeout(w.timer);
    this.subWaiters.clear();
    const done = this._done;
    this._done = null;
    if (done) done(false, new Error("Verbindung geschlossen."));
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
      try { ws.close(); } catch { /* egal */ }
    }
  }
}

// ---------- Host: Browser des Show-Leiters ist der Server ----------
class HostSession {
  constructor() {
    this.code = newRoomCode();
    this.room = new Room(this.code);
    this.peers = new Map(); // cid → token
    this.mini = null;
    this.brokerIdx = 0;
    this.status = "connecting";
    this.live = null;
    this.stopped = false;
    this.pushTimer = 0;
    this.notifyTimer = 0;
    this.reconnectTimer = 0;
  }
  base() { return ROOT + this.code; }
  setStatus(s) {
    if (this.status === s) return;
    this.status = s;
    try { this.live?.onStatus?.(s); } catch { /* egal */ }
  }
  attachLive(l) { this.live = l; try { l?.onStatus?.(this.status); } catch { /* egal */ } }
  detachLive(l) { if (this.live === l) this.live = null; }
  notify(msg) {
    if (!this.live) return;
    try { this.live.onMessage?.(msg); } catch { /* egal */ }
  }
  notifyUpdate() {
    if (this.notifyTimer || this.stopped) return;
    this.notifyTimer = setTimeout(() => {
      this.notifyTimer = 0;
      if (!this.stopped) this.notify({ type: "broadcast", event: "update", data: { phase: this.room.phase, round: this.room.round } });
    }, 20);
  }

  async start() {
    for (let n = 0; n < BROKERS.length; n++) {
      const idx = n;
      try { await this.openBroker(idx); this.brokerIdx = idx; return; } catch { /* nächster Broker */ }
    }
    throw new Error("Keine Verbindung zum Live-Netzwerk. Prüfe deine Internetverbindung und versuche es noch einmal.");
  }
  async openBroker(idx) {
    const mini = new MqttMini(BROKERS[idx], {
      onMessage: (t, p) => this.onWire(t, p),
      onClose: () => this.onDrop(mini)
    });
    try {
      await mini.connect(4500);
      const ok = await mini.subscribe(this.base() + "/r");
      if (!ok) throw new Error("Abonnieren fehlgeschlagen.");
    } catch (e) {
      mini.close();
      throw e;
    }
    if (this.stopped) { mini.close(); throw new Error("gestoppt"); }
    this.mini = mini;
    this.announceHost();
    clearInterval(this.announceTimer);
    this.announceTimer = setInterval(() => this.announceHost(), 1500);
    this.setStatus("connected");
    this.pushAllNow();
  }
  // Sagt allen Clients, auf welchem Broker der Host sitzt.
  announceHost() {
    if (this.stopped || !this.mini) return;
    try { this.mini.publish(HOST_TOPIC, JSON.stringify({ k: "host", code: this.code, b: BROKERS[this.brokerIdx] })); } catch { /* egal */ }
    try { this.hostBrokerCb?.(this.code, BROKERS[this.brokerIdx]); } catch { /* egal */ }
  }
  onDrop(mini) {
    if (this.stopped || mini !== this.mini) return;
    clearInterval(this.announceTimer);
    this.announceTimer = 0;
    this.mini = null;
    this.setStatus("disconnected");
    this.scheduleReconnect(800);
  }
  scheduleReconnect(delay) {
    clearTimeout(this.reconnectTimer);
    if (this.stopped) return;
    this.reconnectTimer = setTimeout(() => this.reconnectNow(), delay);
  }
  async reconnectNow() {
    if (this.stopped || this.mini) return;
    this.setStatus("connecting");
    for (let k = 0; k < BROKERS.length; k++) {
      if (this.stopped) return;
      const idx = (this.brokerIdx + k) % BROKERS.length;
      try { await this.openBroker(idx); this.brokerIdx = idx; return; } catch { /* nächster Broker */ }
    }
    if (!this.stopped) {
      this.setStatus("disconnected");
      this.scheduleReconnect(2500);
    }
  }

  onWire(topic, payload) {
    if (this.stopped || topic !== this.base() + "/r") return;
    let msg;
    try { msg = JSON.parse(payload); } catch { return; }
    if (!msg || msg.k !== "req") return;
    const cid = String(msg.cid || "");
    if (!CID_RE.test(cid)) return;
    const id = Number.isInteger(msg.id) ? msg.id : 0;
    const path = String(msg.path || "");
    const body = msg.body && typeof msg.body === "object" && !Array.isArray(msg.body) ? msg.body : {};
    const token = typeof msg.token === "string" ? msg.token : "";
    this.dispatch(path, token, body, cid, id);
  }
  publishTo(cid, payload) {
    if (!this.mini) return false;
    return this.mini.publish(this.base() + "/s/" + cid, payload);
  }

  // Führt eine Aktion aus (lokal vom Host oder per Netzwerk von einem Client) und verteilt das Ergebnis.
  dispatch(path, token, body, cid, reqId) {
    if (this.stopped) return { ok: false, status: 404, error: "Der Raum wurde geschlossen." };
    let result;
    try { result = this.room.handle(path, token, body); }
    catch { result = { ok: false, status: 500, error: "Auf dem Host ist ein Fehler passiert." }; }
    const effectiveToken = result.ok && path === "/api/join" ? result.data.token : token;

    if (cid && effectiveToken && this.room.auth(effectiveToken)) {
      this.peers.delete(cid);
      this.peers.set(cid, effectiveToken);
      if (this.peers.size > 120) this.peers.delete(this.peers.keys().next().value);
    }
    if (cid && reqId) {
      const out = { k: "res", id: reqId, ok: !!result.ok };
      if (result.ok) out.data = result.data;
      else { out.status = result.status || 400; out.error = result.error || "Etwas ist schiefgelaufen."; }
      if (result.ok && path !== "/api/state" && path !== "/api/close" && effectiveToken) {
        const st = this.room.stateFor(effectiveToken);
        if (st) out.state = st;
      }
      this.publishTo(cid, JSON.stringify(out));
    }
    if (!result.ok) return result;

    if (path === "/api/state") return result;
    if (path === "/api/close") {
      const closed = JSON.stringify({ k: "closed" });
      for (const peerCid of [...this.peers.keys()]) this.publishTo(peerCid, closed);
      this.shutdown();
      return result;
    }
    if (path === "/api/answer" && this.room.phase === "show" && result.data && typeof result.data.answeredCount === "number") {
      // Antwortzähler leichtgewichtig an alle verteilen (wie im Server-Betrieb).
      const data = { round: this.room.round, qindex: this.room.qindex, answeredCount: result.data.answeredCount, playerCount: result.data.playerCount };
      const payload = JSON.stringify({ k: "count", data });
      for (const peerCid of [...this.peers.keys()]) this.publishTo(peerCid, payload);
      this.notify({ type: "broadcast", event: "count", data });
      this.notifyUpdate();
      return result;
    }
    this.schedulePush();
    this.notifyUpdate();
    return result;
  }

  schedulePush() {
    if (this.pushTimer || this.stopped) return;
    this.pushTimer = setTimeout(() => {
      this.pushTimer = 0;
      this.pushAllNow();
    }, 140);
  }
  pushAllNow() {
    if (!this.mini || !this.peers.size) return;
    const cache = new Map();
    for (const [cid, token] of [...this.peers]) {
      let payload = cache.get(token);
      if (payload === undefined) {
        const st = this.room.stateFor(token);
        payload = st ? JSON.stringify({ k: "state", data: st }) : null;
        cache.set(token, payload);
      }
      if (payload) this.publishTo(cid, payload);
      else if (!this.room.auth(token)) this.peers.delete(cid);
    }
  }
  shutdown() {
    if (this.stopped) return;
    this.stopped = true;
    clearTimeout(this.pushTimer); clearTimeout(this.notifyTimer); clearTimeout(this.reconnectTimer);
    this.pushTimer = 0; this.notifyTimer = 0; this.reconnectTimer = 0;
    clearInterval(this.announceTimer); this.announceTimer = 0;
    if (this.mini) { try { this.mini.close(); } catch { /* egal */ } this.mini = null; }
    this.status = "closed";
    if (hostSession === this) hostSession = null;
  }
}

// ---------- Client: Spieler, Moderatoren, Zuschauer ----------
class ClientSession {
  constructor(code) {
    this.code = code;
    this.cid = randomHex(8);
    this.token = "";
    this.brokerIdx = 0;
    this.mini = null;
    this.status = "connecting";
    this.live = null;
    this.cache = null;
    this.seq = 0;
    this.awaiting = new Map();
    this.connecting = null;
    this.closed = false;
    this.miss = 0;
    this.reconnectTimer = 0;
    this.hostBroker = "";
    this.hostSeenAt = 0;
    this.autoBroker = false;
    this.miniIdx = -1;
    this.joinReq = null;
    this.resolvers = new Map(); // id -> { resolve, reject, timer }
    this.answers = new Map(); // id -> { resolve, reject, timer }  (fuer request)
    this.hostListeners = [];
  }
  onHostAnnounce(code, url) {
    if (code !== this.code || this.closed) return;
    this.hostBroker = url;
    this.hostSeenAt = Date.now();
  }
  base() { return ROOT + this.code; }
  subTopic() { return this.base() + "/s/" + this.cid; }
  setStatus(s) {
    if (this.status === s) return;
    this.status = s;
    try { this.live?.onStatus?.(s); } catch { /* egal */ }
  }
  emit(msg) { try { this.live?.onMessage?.(msg); } catch { /* egal */ } }
  attachLive(l) {
    this.live = l;
    try { l?.onStatus?.(this.status); } catch { /* egal */ }
    if (!this.closed && !(this.mini && this.status === "connected")) {
      this.ensureConnected().then(() => this.syncState()).catch(() => this.scheduleReconnect(1500));
    }
  }
  detachLive(l) { if (this.live === l) this.live = null; }

  ensureConnected() {
    if (this.closed) return Promise.reject(new Error("Verbindung beendet."));
    if (this.mini && this.mini.connected) return Promise.resolve();
    if (this.connecting) return this.connecting;
    const p = this.connectAny().finally(() => { if (this.connecting === p) this.connecting = null; });
    this.connecting = p;
    return p;
  }
  async connectAny() {
    this.setStatus("connecting");
    let lastErr = null;
    // Reihenfolge: Host-Broker (falls bekannt) zuerst, sonst fester Start-Index (0).
    const hb = BROKERS.indexOf(this.hostBroker);
    const startIdx = hb >= 0 ? hb : (this.autoBroker ? this.brokerIdx : 0);
    let tries = 0;
    for (let k = 0; k < BROKERS.length; k++) {
      if (this.closed) break;
      const idx = (startIdx + k) % BROKERS.length;
      if (k > 0 && idx === (this.autoBroker ? this.brokerIdx : 0) && tries > 0) continue;
      tries++;
      try { await this.openBroker(idx); this.brokerIdx = idx; return; } catch (e) { lastErr = e; }
    }
    if (!this.closed) this.setStatus("disconnected");
    throw lastErr || new Error("Keine Verbindung.");
  }
  async openBroker(idx) {
    let sawHost = false;
    const mini = new MqttMini(BROKERS[idx], {
      onMessage: (t, p) => {
        if (t === HOST_TOPIC) {
          try { const m = JSON.parse(p); if (m && m.k === "host") { sawHost = true; this.onHostAnnounce(m.code, m.b); this.notifyHostListeners(); } } catch { /* egal */ }
          return;
        }
        this.onWire(t, p);
      },
      onClose: () => this.onDrop(mini)
    });
    try {
      await mini.connect(3500);
      const ok = await mini.subscribe(this.subTopic());
      if (!ok) throw new Error("Abonnieren fehlgeschlagen.");
      // Kurz auf die Host-Probe hören: sitzt der Host auf diesem Broker?
      if (!sawHost) await new Promise((r) => setTimeout(r, 150));
    } catch (e) {
      mini.close();
      throw e;
    }
    if (this.closed) { mini.close(); throw new Error("Verbindung beendet."); }
    const oldMini = this.mini;
    this.mini = mini;
    this.miniIdx = idx;
    this.openIdx = idx;
    if (oldMini && oldMini !== mini) { try { oldMini.onClose = null; oldMini.close(); } catch { /* egal */ } }
    this.miss = 0;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = 0;
    this.setStatus("connected");
  }
  onDrop(mini) {
    if (this.closed || mini !== this.mini) return;
    this.mini = null;
    this.miniIdx = -1;
    this.failPending();
    if (this.status !== "connecting") this.setStatus("disconnected");
    this.scheduleReconnect(700);
  }
  failPending() {
    this.joinReq = 0;
    for (const [id, rv] of [...this.resolvers]) { this.resolvers.delete(id); clearTimeout(rv.timer); const e = new Error("Verbindung unterbrochen."); e.timeout = true; try { rv.reject(e); } catch { /* egal */ } }
    for (const [id, p] of [...this.answers]) {
      this.answers.delete(id);
      clearTimeout(p.timer);
      const e = new Error("Verbindung unterbrochen.");
      e.timeout = true;
      p.reject(e);
    }
  }
  scheduleReconnect(delay = 700) {
    if (this.closed || this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = 0;
      if (this.closed || (this.mini && this.mini.connected)) return;
      this.ensureConnected().then(() => this.syncState()).catch(() => this.scheduleReconnect(1500));
    }, delay);
  }
  dropAndAdvance(skipStaleHost = true) {
    if (this.closed) return;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = 0;
    this.autoBroker = true;
    if (skipStaleHost && this.hostBroker && Date.now() - this.hostSeenAt > 2500) this.hostBroker = "";
    const old = this.mini;
    const cur = this.miniIdx >= 0 ? this.miniIdx : this.brokerIdx;
    this.mini = null;
    this.miniIdx = -1;
    if (old) { try { old.onClose = null; old.close(); } catch { /* egal */ } }
    this.failPending();
    this.brokerIdx = (cur + 1) % BROKERS.length;
    if (this.status !== "connecting") this.setStatus("connecting");
    this.scheduleReconnect(80);
  }

  request(path, body, token, timeoutMs = 4500) {
    return new Promise((resolve, reject) => {
      if (this.closed || !this.mini || !this.mini.connected) {
        const e = new Error("Keine Verbindung zum Host.");
        e.timeout = true;
        reject(e);
        return;
      }
      const id = ++this.seq;
      const session = this;
      const timer = setTimeout(() => {
        session.answers.delete(id);
        const e = new Error("Zeitüberschreitung.");
        e.timeout = true;
        reject(e);
      }, timeoutMs);
      this.answers.set(id, { resolve, reject, timer });
      const ok = this.mini.publish(this.base() + "/r", JSON.stringify({ k: "req", id, cid: this.cid, path, body: body || {}, token: token || "" }));
      if (!ok) {
        this.answers.delete(id);
        clearTimeout(timer);
        const e = new Error("Senden fehlgeschlagen.");
        e.timeout = true;
        reject(e);
      }
    });
  }

  requestJoin(path, body, timeoutMs) {
    return new Promise((resolve, reject) => {
      if (this.closed || !this.mini || !this.mini.connected) {
        const e = new Error("Keine Verbindung zum Host.");
        e.timeout = true;
        reject(e);
        return;
      }
      const id = ++this.seq;
      const session = this;
      const timer = setTimeout(() => {
        session.resolvers.delete(id);
        if (session.joinReq === id) session.joinReq = 0;
        const e = new Error("Zeitüberschreitung.");
        e.timeout = true;
        reject(e);
      }, timeoutMs);
      this.joinReq = id;
      this.resolvers.set(id, { resolve, reject, timer });
      const ok = this.mini.publish(this.base() + "/r", JSON.stringify({ k: "req", id, cid: this.cid, path, body: body || {}, token: "" }));
      if (!ok) {
        this.joinReq = 0;
        this.resolvers.delete(id);
        clearTimeout(timer);
        const e = new Error("Senden fehlgeschlagen.");
        e.timeout = true;
        reject(e);
      }
    });
  }

  onWire(topic, payload) {
    if (this.closed || topic !== this.subTopic()) return;
    let msg;
    try { msg = JSON.parse(payload); } catch { return; }
    if (!msg) return;
    if (msg.k === "res") {
      const rv = this.resolvers.get(msg.id);
      if (rv) {
        this.resolvers.delete(msg.id);
        clearTimeout(rv.timer);
        if (this.joinReq === msg.id) this.joinReq = 0;
        if (msg.state) this.cache = msg.state;
        rv.resolve(msg);
        return;
      }
      const p = this.answers.get(msg.id);
      if (!p) return;
      this.answers.delete(msg.id);
      clearTimeout(p.timer);
      if (msg.state) this.cache = msg.state;
      p.resolve(msg);
      return;
    }
    if (msg.k === "state" && msg.data) {
      this.cache = msg.data;
      this.emit({ type: "broadcast", event: "update", data: { phase: msg.data.phase, round: msg.data.round } });
      return;
    }
    if (msg.k === "count" && msg.data) {
      this.emit({ type: "broadcast", event: "count", data: msg.data });
      return;
    }
    if (msg.k === "closed") {
      this.cache = null;
      this.emit({ type: "broadcast", event: "update", data: { phase: "closed", round: 0 } });
    }
  }

  async syncState() {
    if (this.closed || !this.token) return;
    try {
      const st = await this.fetchState(this.token, 3000);
      if (st && !this.closed) this.emit({ type: "broadcast", event: "update", data: { phase: st.phase, round: st.round } });
    } catch { /* callState/fetchState kümmern sich um Broker-Wechsel */ }
  }
  async fetchState(token, timeoutMs = 3200) {
    await this.ensureConnected();
    let res;
    try {
      res = await this.request("/api/state", {}, token, timeoutMs);
    } catch (e) {
      if (e && e.timeout) {
        this.miss++;
        if (this.miss >= 2) { this.miss = 0; this.dropAndAdvance(); }
      }
      throw e;
    }
    this.miss = 0;
    if (res.ok && res.data) { this.cache = res.data; return res.data; }
    throw failError(res.status || 403, res.error || "Kein Zugang zu diesem Raum.");
  }
  async callState(token) {
    const hadCache = !!this.cache;
    try {
      return await this.fetchState(token);
    } catch (e) {
      if (e && e.timeout) {
        if (hadCache) return this.cache;
        throw failError(404, "Der Raum wurde geschlossen oder der Host ist offline.");
      }
      if (e && e.status) throw e;
      if (hadCache) return this.cache;
      throw failError(0, "Keine Verbindung zum Host. Prüfe dein Internet.");
    }
  }
  async action(path, body, token) {
    try { await this.ensureConnected(); }
    catch { throw failError(0, "Keine Verbindung zum Host. Prüfe dein Internet."); }
    let res;
    try {
      res = await this.request(path, body, token, 4500);
    } catch (e) {
      if (e && e.timeout) {
        this.miss++;
        if (this.miss >= 2) { this.miss = 0; this.dropAndAdvance(); }
        throw failError(0, "Der Host antwortet gerade nicht. Versuche es noch einmal.");
      }
      throw failError(0, "Senden fehlgeschlagen. Versuche es noch einmal.");
    }
    this.miss = 0;
    if (res.ok) return res.data;
    throw failError(res.status || 400, res.error || "Aktion fehlgeschlagen.");
  }

  notifyHostListeners() {
    for (const fn of this.hostListeners) { try { fn(this.code, this.hostBroker); } catch { /* egal */ } }
  }
  async join(name, storedToken) {
    // Bis zu zwei Runden über alle Broker. Pro Broker wird JOIN_WAIT_MS gewartet.
    // Nutzt der Host denselben Broker, kommt die Antwort sofort. Sonst weiter zum nächsten Broker.
    let network = false, timedOut = false, hostAnswered = false;
    const st = this.code.charAt(0).charCodeAt(0);
    for (let round = 0; round < 2; round++) {
      for (let k = 0; k < BROKERS.length; k++) {
        if (this.closed) break;
        const idx = (st + (round * BROKERS.length) + k) % BROKERS.length;
        // Falls noch eine alte Verbindung offen ist: schließen.
        if (this.mini || this.connecting) this.dropAndAdvance(false);
        this.autoBroker = false;
        this.brokerIdx = idx;
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = 0;
        try {
          if (typeof navigator !== "undefined" && navigator.onLine === false) {
            network = true;
            throw new Error("offline");
          }
          await this.ensureConnected();
        } catch {
          network = true;
          continue;
        }
        let res;
        try {
          res = await this.requestJoin("/api/join", { code: this.code, name, token: storedToken || undefined }, JOIN_WAIT_MS);
        } catch (e) {
          if (e && e.status) throw e;
          timedOut = true;
          continue;
        }
        hostAnswered = true;
        if (res.ok) {
          this.token = res.data.token;
          if (res.state) this.cache = res.state;
          this.miss = 0;
          return res.data;
        }
        // 409 = Name schon vergeben (echte Antwort des Hosts).
        if (res.status === 409) throw failError(409, res.error || "Dieser Name ist schon vergeben.");
        // Andere Fehler (z. B. falscher Code) = der Host hat geantwortet.
      }
      if (this.closed || network && !timedOut) break;
    }
    if (network && !timedOut) throw failError(0, "Keine Verbindung zum Live-Netzwerk. Prüfe dein Internet und versuche es noch einmal.");
    if (hostAnswered) throw failError(0, "Der Host antwortet gerade nicht. Versuche es noch einmal.");
    throw failError(404, "Kein Host für diesen Code gefunden. Prüfe den Code und ob der Host die Seite geöffnet hat.");
  }

  shutdown() {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = 0;
    if (this.mini) { try { this.mini.close(); } catch { /* egal */ } this.mini = null; }
    this.miniIdx = -1;
    for (const [id, p] of [...this.awaiting]) {
      this.awaiting.delete(id);
      clearTimeout(p.timer);
      p.reject(failError(0, "Verbindung beendet."));
    }
    this.status = "closed";
    this.live = null;
  }
}

// ---------- Modul-Zustand ----------
let hostSession = null;
const clientSessions = new Map();
let currentRole = null;

export function p2pSetRole(role) { currentRole = role || null; }
// Meldet allen Client-Sessions im Tab, auf welchem Broker ein Host sitzt.
export function p2pHostSeen(code, b) {
  for (const s of clientSessions.values()) { try { s.onHostAnnounce?.(code, b); s.notifyHostListeners?.(); } catch { /* egal */ } }
}

// Ersetzt fetch("/api/…"): gleiche Pfade und Antwortformen wie der Server.
export async function p2pApi(path, options = {}) {
  let url;
  try { url = new URL(path, "http://kvl.local"); } catch { throw failError(400, "Ungültige Anfrage."); }
  const method = (options.method || "GET").toUpperCase();
  const body = options.body && typeof options.body === "object" ? options.body : {};
  const p = url.pathname;
  const code = String(body.code || url.searchParams.get("code") || "").trim().toUpperCase();
  const token = String(body.token || url.searchParams.get("token") || "");

  if (p === "/api/rooms" && method === "POST") {
    if (hostSession) hostSession.shutdown();
    const s = new HostSession();
    try {
      await s.start();
    } catch (e) {
      s.shutdown();
      throw failError(0, (e && e.message) || "Raum konnte nicht erstellt werden.");
    }
    hostSession = s;
    return { code: s.code, hostToken: s.room.hostToken };
  }

  if (p === "/api/join" && method === "POST") {
    if (!CODE_RE.test(code)) throw failError(400, "Bitte gib einen gültigen 5-stelligen Code ein.");
    let s = clientSessions.get(code);
    if (!s || s.closed) { s = new ClientSession(code); clientSessions.set(code, s); }
    const hadSession = !!(s.token && s.cache);
    try {
      const data = await s.join(body.name, token);
      s.token = data.token;
      return data;
    } catch (e) {
      // Eine schon angemeldete Sitzung (z. B. Tippfehler beim zweiten Beitrittsversuch) nicht zerstören.
      if (!hadSession) {
        try { s.shutdown(); } catch { /* egal */ }
        if (clientSessions.get(code) === s) clientSessions.delete(code);
      }
      throw e;
    }
  }

  if (currentRole === "host") {
    if (!hostSession || hostSession.code !== code || token !== hostSession.room.hostToken) {
      throw failError(404, "Der Raum ist nicht mehr aktiv.");
    }
    if (p === "/api/state") {
      const st = hostSession.room.stateFor(token);
      if (!st) throw failError(403, "Kein Zugang zu diesem Raum.");
      return st;
    }
    const result = hostSession.dispatch(p, token, body, null, 0);
    if (!result.ok) throw failError(result.status || 400, result.error || "Aktion fehlgeschlagen.");
    return result.data;
  }

  if (!CODE_RE.test(code)) throw failError(404, "Der Raum existiert nicht mehr.");
  let s = clientSessions.get(code);
  if (!s || s.closed) { s = new ClientSession(code); clientSessions.set(code, s); }
  if (token) s.token = token;
  if (p === "/api/state") return s.callState(token);
  return s.action(p, body, token);
}

// Ersetzt connectRealtime(): gleiche Rückrufe (Status + Broadcasts) wie zuvor.
export function p2pConnectLive({ room, ticketBody = {}, onStatus = () => {}, onMessage = () => {} } = {}) {
  const code = String(room || "").replace(/^room:/i, "").trim().toUpperCase();
  const token = String(ticketBody.token || "");
  const listener = { onStatus, onMessage };
  let session = null;
  let kind = "";
  if (currentRole === "host" && hostSession && hostSession.code === code && hostSession.room.hostToken === token) {
    session = hostSession;
    kind = "host";
  } else {
    let s = clientSessions.get(code);
    if (!s || s.closed) { s = new ClientSession(code); clientSessions.set(code, s); }
    if (token) s.token = token;
    session = s;
    kind = "client";
  }
  if (kind === "host" && typeof listener.hostSeen === "function") {
    const hs = listener.hostSeen;
    session.hostBrokerCb = (c, b) => { try { hs(c, b); } catch { /* egal */ } };
  }
  if (kind === "client" && session.hostListeners && typeof listener.hostSeen === "function") {
    session.hostListeners.push(listener.hostSeen);
  }
  session.attachLive(listener);
  return {
    broadcast() { return false; },
    presence() { return false; },
    close() {
      if (!session) return;
      const s = session;
      session = null;
      s.detachLive(listener);
      try { s.shutdown(); } catch { /* egal */ }
      if (kind === "client" && clientSessions.get(code) === s) clientSessions.delete(code);
    }
  };
}
