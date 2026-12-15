// Pixelia — online presence + chat.
// The site is static (GitHub Pages), so players meet through a free public MQTT broker
// over WebSocket. This file contains a tiny MQTT 3.1.1 client (connect, subscribe,
// publish QoS 0, ping) — no libraries. Everything sent is visible to anyone who knows
// the room name, so it only carries the avatar, position and chat.
'use strict';
const Net = (() => {
  const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const PREFIX = 'pixelia/v1/';
  const EMOTES = ['👋', '❤️', '😂', '😮', '😢', '⭐', '🎵', '👍'];
  const DIRS = ['down', 'up', 'left', 'right'];
  const enc = new TextEncoder(), dec = new TextDecoder();

  let id = sessionStorage.getItem('pixelia.netid');
  if (!id) { id = 'p' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('pixelia.netid', id); }

  let ws = null, inbuf = new Uint8Array(0), pingT = 0, pid = 1, brokerIdx = 0, retryT = 0, retries = 0, wantOnline = false;
  let topic = '', room = '';
  const peers = new Map();
  const log = [];
  const ev = { change: () => {}, chat: () => {} };
  const st = { status: 'off', broker: '' };
  let lastState = null, lastSent = 0, lastAvatar = 0, avatarKey = '', helloT = 0;

  // ---------------------------------------------------------------- MQTT packets
  const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  function varlen(n) { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; }
  function packet(type, body) {
    const head = [type, ...varlen(body.length)], out = new Uint8Array(head.length + body.length);
    out.set(head, 0); out.set(body, head.length); return out;
  }
  function concat(a, b) { const o = new Uint8Array(a.length + b.length); o.set(a, 0); o.set(b, a.length); return o; }
  function rawSend(bytes) { if (ws && ws.readyState === 1) ws.send(bytes); }

  function connect(roomName) {
    room = cleanRoom(roomName);
    topic = PREFIX + room;
    wantOnline = true; retries = 0;
    U.store.set('net.room', room);
    U.store.set('net.on', true);
    open();
  }
  function open() {
    closeSocket();
    peers.clear();
    const url = BROKERS[brokerIdx % BROKERS.length];
    st.status = 'connecting'; st.broker = url.split('/')[2]; ev.change();
    let s;
    try { s = new WebSocket(url, ['mqtt']); } catch (e) { return fail(); }
    ws = s; s.binaryType = 'arraybuffer'; inbuf = new Uint8Array(0);
    const timeout = setTimeout(() => { if (ws === s && st.status === 'connecting') fail(); }, 7000);
    s.onopen = () => {
      // CONNECT: protocol "MQTT" level 4, clean session, keep-alive 60s
      rawSend(packet(0x10, [...str('MQTT'), 4, 0x02, 0, 60, ...str(id + Math.random().toString(36).slice(2, 6))]));
    };
    s.onmessage = e => { inbuf = concat(inbuf, new Uint8Array(e.data)); parse(); };
    s.onerror = () => {};
    s.onclose = () => { clearTimeout(timeout); if (ws === s) { ws = null; if (wantOnline) fail(); } };
  }
  function fail() {
    closeSocket();
    if (!wantOnline) return;
    st.status = 'error'; ev.change();
    retries++;
    if (retries % 2 === 0) brokerIdx++; // try the backup server every other attempt
    clearTimeout(retryT);
    retryT = setTimeout(() => { if (wantOnline) open(); }, Math.min(15000, 1500 * retries));
  }
  function closeSocket() {
    clearInterval(pingT);
    if (ws) { const s = ws; ws = null; try { s.onclose = null; if (s.readyState === 1) s.send(new Uint8Array([0xE0, 0])); s.close(); } catch (e) { /* ignore */ } }
  }
  function disconnect() {
    if (ws && ws.readyState === 1) send({ t: 'b' });
    wantOnline = false; clearTimeout(retryT);
    U.store.set('net.on', false);
    closeSocket(); peers.clear();
    st.status = 'off'; ev.change();
  }
  function parse() {
    while (inbuf.length >= 2) {
      let mult = 1, len = 0, i = 1, byte;
      do { if (i >= inbuf.length) return; byte = inbuf[i++]; len += (byte & 127) * mult; mult *= 128; } while (byte & 128);
      if (inbuf.length < i + len) return;
      const type = inbuf[0] >> 4, flags = inbuf[0] & 15, body = inbuf.slice(i, i + len);
      inbuf = inbuf.slice(i + len);
      if (type === 2) { // CONNACK
        if (body[1] !== 0) { fail(); return; }
        rawSend(packet(0x82, [pid >> 8, pid & 255, ...str(topic), 0])); pid = (pid % 60000) + 1;
        clearInterval(pingT); pingT = setInterval(() => rawSend(new Uint8Array([0xC0, 0])), 30000);
      } else if (type === 9) { // SUBACK
        st.status = 'online'; retries = 0; ev.change();
        send({ t: 'h' }); lastSent = 0; lastAvatar = 0; avatarKey = '';
        sys(`Connected to room “${room}”.`);
      } else if (type === 3) { // PUBLISH
        const tl = (body[0] << 8) | body[1], qos = (flags >> 1) & 3;
        const t = dec.decode(body.slice(2, 2 + tl));
        const payload = body.slice(2 + tl + (qos ? 2 : 0));
        if (t === topic && payload.length < 8000) handle(dec.decode(payload));
      }
    }
  }
  function send(obj) {
    if (!ws || ws.readyState !== 1 || st.status !== 'online' && obj.t !== 'b') return false;
    obj.id = id;
    rawSend(packet(0x30, [...str(topic), ...enc.encode(JSON.stringify(obj))]));
    return true;
  }

  // ---------------------------------------------------------------- messages
  const cleanText = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').trim().slice(0, n);
  const num = (v, max) => { v = +v; return Number.isFinite(v) ? U.clamp(v, 0, max) : 0; };
  function cleanRoom(r) { return (String(r || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24)) || 'lobby'; }
  function peer(pid) {
    let p = peers.get(pid);
    if (!p) {
      if (peers.size >= 40) return null;
      p = { id: pid, name: '…', cfg: null, sc: '', x: 0, y: 0, rx: null, ry: null, dir: 'down', fr: 0, pet: '', last: performance.now(), say: null, emote: null, asked: 0 };
      peers.set(pid, p);
    }
    p.last = performance.now();
    return p;
  }
  function handle(text) {
    let m;
    try { m = JSON.parse(text); } catch (e) { return; }
    if (!m || typeof m !== 'object' || typeof m.id !== 'string' || m.id === id || m.id.length > 20) return;
    if (m.t === 'b') { const p = peers.get(m.id); if (p) { sys(`${p.name} left.`); peers.delete(m.id); ev.change(); } return; }
    const fresh = !peers.has(m.id);
    const p = peer(m.id); if (!p) return;
    if (m.t === 'h') { clearTimeout(helloT); helloT = setTimeout(() => { lastSent = 0; lastAvatar = 0; }, 300 + Math.random() * 500); }
    else if (m.t === 's') {
      p.sc = cleanText(m.sc, 40); p.x = num(m.x, 9999); p.y = num(m.y, 9999);
      p.dir = DIRS.includes(m.d) ? m.d : 'down'; p.fr = Math.floor(num(m.f, 3));
      p.pet = typeof m.p === 'string' && window.Pets && Pets.has(m.p) ? m.p : '';
      p.name = cleanText(m.n, 14) || p.name;
      if (!p.cfg && performance.now() - p.asked > 4000) { p.asked = performance.now(); send({ t: 'h' }); }
    } else if (m.t === 'a') {
      if (m.c && typeof m.c === 'object') { p.cfg = AV.sanitize(m.c); p.name = p.cfg.name; }
    } else if (m.t === 'c') {
      const msg = cleanText(m.m, 160); if (!msg) return;
      p.say = { text: msg, until: performance.now() + 6000 };
      push({ name: p.name, text: msg, from: p.id, sc: p.sc });
    } else if (m.t === 'e') {
      if (EMOTES.includes(m.e)) p.emote = { e: m.e, until: performance.now() + 2600 };
    }
    if (fresh) ev.change();
    if (!p.announced && p.name !== '…') { p.announced = true; sys(`${p.name} is here! 👋`); ev.change(); }
  }
  function push(entry) { log.push(entry); if (log.length > 60) log.shift(); ev.chat(entry); }
  function sys(text) { push({ sys: true, text }); }

  // ---------------------------------------------------------------- called every frame by the game
  function tick(me) {
    const now = performance.now();
    for (const [k, p] of peers) if (now - p.last > 20000) { peers.delete(k); ev.change(); }
    if (st.status !== 'online') return;
    const s = { t: 's', n: me.name, sc: me.sc, x: Math.round(me.x), y: Math.round(me.y), d: me.dir, f: me.fr, p: me.pet || '' };
    const moved = !lastState || s.x !== lastState.x || s.y !== lastState.y || s.sc !== lastState.sc || s.d !== lastState.d || s.p !== lastState.p;
    if ((moved && now - lastSent > 120) || now - lastSent > 2500) { send(s); lastSent = now; lastState = s; }
    const ak = JSON.stringify(me.cfg);
    if (ak !== avatarKey || now - lastAvatar > 10000) { send({ t: 'a', c: me.cfg }); avatarKey = ak; lastAvatar = now; }
  }
  function say(text, me) {
    text = cleanText(text, 160); if (!text) return false;
    const ok = send({ t: 'c', m: text });
    push({ name: me.name, text, mine: true });
    if (!ok) sys('Not online — only you can see this. Open 🌐 to connect.');
    return true;
  }
  function emote(e) { if (EMOTES.includes(e)) send({ t: 'e', e }); }

  addEventListener('pagehide', () => { if (st.status === 'online') send({ t: 'b' }); });

  return {
    id, EMOTES, peers, log, st, ev, connect, disconnect, tick, say, emote, cleanRoom,
    room: () => room || U.store.get('net.room', 'lobby'),
    wanted: () => U.store.get('net.on', true),
  };
})();
