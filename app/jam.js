// Multiplayer for the Studio: several people editing one song at once.
// The song is turned into a flat list of settings, like "c/<clip>/at": 16. A change is just the paths that changed. The server
// puts everyone's changes in one order, so every copy of the song ends up the same, and two people can work on different things
// (or different notes in the same pattern) without losing anything.
(function () {
  'use strict';
  var A = window.App, E = window.T2DEngine, esc = A.esc, S = A.server = {}, H = null, J = null, sel = '#studio';
  var COLORS = ['#f0a35e', '#6fb6d9', '#9ccf7c', '#e07a8b', '#b79be0', '#e3cf6a', '#6fcfb8', '#d98fc0'];
  function col(n) { return COLORS[(n - 1) & 7]; }
  function rid(n) { var s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function plain(v) { return v && typeof v === 'object' && !Array.isArray(v); }

  // ================= a song as a flat list, and back =================
  function enc(v) { if (v === undefined || v === null) return undefined; if (typeof v === 'string') return v[0] === '~' ? '~' + JSON.stringify(v) : v; if (typeof v === 'number') return isFinite(v) ? v : undefined; if (typeof v === 'boolean') return v ? 1 : 0; return '~' + JSON.stringify(v); }
  function dec(v) { if (typeof v !== 'string' || v[0] !== '~') return v; try { return JSON.parse(v.slice(1)); } catch (e) { return undefined; } }
  function lay(o, path, v) { if (plain(v)) Object.keys(v).forEach(function (k) { if (k[0] !== '_') lay(o, path + '/' + k, v[k]); }); else if (Array.isArray(v) && v.length && v.every(plain)) v.forEach(function (q, i) { lay(o, path + '/~' + i, q); }); else { v = enc(v); if (v !== undefined) o[path] = v; } }
  function before(a, ai, b, bi) { return a < b || (a === b && ai < bi); }
  // Positions in a list that others may be adding to. Things that didn't move keep theirs, new ones go in between.
  function place(ids, was) {
    var n = ids.length, v = ids.map(was).map(function (x) { return typeof x === 'number' ? x : undefined; }), i, j, good = true; for (i = 0; i < n; i++) if (v[i] === undefined || (i && !before(v[i - 1], ids[i - 1], v[i], ids[i]))) { good = false; break; } if (good) return v;
    var best = [], from = [], end = -1; for (i = 0; i < n; i++) { if (v[i] === undefined) continue; best[i] = 1; from[i] = -1; for (j = 0; j < i; j++) if (v[j] !== undefined && before(v[j], ids[j], v[i], ids[i]) && best[j] + 1 > best[i]) { best[i] = best[j] + 1; from[i] = j; } if (end < 0 || best[i] > best[end]) end = i; }
    var keep = {}; while (end >= 0) { keep[end] = 1; end = from[end]; } for (i = 0; i < n; i++) if (!keep[i]) v[i] = undefined;
    for (i = 0; i < n; i++) { if (v[i] !== undefined) continue; j = i; while (j < n && v[j] === undefined) j++; var c = j - i, a = i ? v[i - 1] : j < n ? v[j] - c - 1 : 0, b = j < n ? v[j] : a + c + 1; for (var k = 0; k < c; k++) v[i + k] = a + (b - a) * (k + .3 + .4 * Math.random()) / c; i = j; } return v;
  }
  function name(l, k) { var u = {}; l.forEach(function (q) { if (!/^[a-z0-9]{6,24}$/.test(q[k] || '') || u[q[k]]) q[k] = rid(8); u[q[k]] = 1; }); }
  var DEF = null; function defs() { if (DEF) return DEF; DEF = {}; for (var i = 0; i <= E.INS; i++) mixer(DEF, i, E.ins(i), {}); return DEF; }
  function mixer(o, i, t, was) {
    var a = 'm/' + i; Object.keys(t).forEach(function (k) { if (k === 'fx' || k[0] === '_') return; if (k === 'to') o[a + '/to'] = '~' + JSON.stringify(t.to.slice().sort(function (x, y) { return x[0] - y[0]; }).map(function (e) { return [e[0], e[1], e[2] ? 1 : 0]; })); else lay(o, a + '/' + k, t[k]); });
    name(t.fx, 'u'); var pos = place(t.fx.map(function (f) { return f.u; }), function (u) { return was[a + '/f/' + u + '/#']; }); t.fx.forEach(function (f, k) { var b = a + '/f/' + f.u; lay(o, b, f); delete o[b + '/u']; o[b + '/#'] = pos[k]; });
  }
  // was: the last list, so things keep their positions.
  function flat(p, was) {
    var o = {}, d = defs(), pos; was = was || {}; ['name', 'bpm', 'swing', 'key', 'scale'].forEach(function (k) { lay(o, 's/' + k, p[k]); }); if (p.sec && p.sec.length) o['s/sec'] = '~' + JSON.stringify(p.sec);
    name(p.ch, 'u'); name(p.pats, 'u'); name(p.clips, 'i');
    pos = place(p.ch.map(function (c) { return c.u; }), function (u) { return was['h/' + u + '/#']; }); p.ch.forEach(function (c, i) { var a = 'h/' + c.u; lay(o, a, c); delete o[a + '/u']; o[a + '/#'] = pos[i]; });
    pos = place(p.pats.map(function (c) { return c.u; }), function (u) { return was['p/' + u + '/#']; }); p.pats.forEach(function (q, i) { var a = 'p/' + q.u; o[a + '/#'] = pos[i]; ['n', 'len', 'col'].forEach(function (k) { lay(o, a + '/' + k, q[k]); }); q.t.forEach(function (l, k) { if (!p.ch[k]) return; var b = a + '/t/' + p.ch[k].u + '/'; l.forEach(function (n) { o[b + JSON.stringify(n)] = 1; }); }); });
    p.clips.forEach(function (c) { var a = 'c/' + c.i; o[a + '/#'] = 1; Object.keys(c).forEach(function (k) { if (k === 'i' || k[0] === '_') return; if (k === 'p') { if (p.pats[c.p]) o[a + '/p'] = p.pats[c.p].u; } else if (k === 'm') { var m = Object.assign({}, c.m); if (m.k === 'ch') m.c = p.ch[m.c] ? p.ch[m.c].u : ''; o[a + '/m'] = '~' + JSON.stringify(m); } else o[a + '/' + k] = enc(c[k]); if (o[a + '/' + k] === undefined) delete o[a + '/' + k]; }); });
    var m = {}; p.ins.forEach(function (t, i) { mixer(m, i, t, was); }); Object.keys(m).forEach(function (k) { if (m[k] !== d[k]) o[k] = m[k]; });
    p.trk.forEach(function (t, i) { if (t.n) lay(o, 't/' + i + '/n', t.n); if (t.mu) o['t/' + i + '/mu'] = 1; if (t.col) o['t/' + i + '/col'] = t.col; if (t.hex) o['t/' + i + '/hex'] = t.hex; }); return o;
  }
  function tidy(t) { if (t === null || typeof t !== 'object' || Array.isArray(t)) return t; var k = Object.keys(t); if (k.length && k.every(function (q) { return /^~\d+$/.test(q); })) return k.sort(function (a, b) { return a.slice(1) - b.slice(1); }).map(function (q) { return tidy(t[q]); }); var o = {}; k.forEach(function (q) { if (q !== '__proto__') o[q] = tidy(t[q]); }); return o; }
  function build(m, id) {
    var T = {}, ok = /^[a-z0-9]{6,24}$/; function bare() { return Object.create(null); } ['s', 'c', 'h', 'p', 'm', 't'].forEach(function (k) { T[k] = bare(); });
    Object.keys(m).forEach(function (path) { var l = path.split('/'), o = T[l[0]], v = m[path], i; if (!o || v === null) return; if (l[0] === 'p' && l[2] === 't') { o = o[l[1]] = o[l[1]] || bare(); o = o.t = o.t || bare(); o = o[l[3]] = o[l[3]] || []; try { o.push(JSON.parse(l.slice(4).join('/'))); } catch (e) { } return; } for (i = 1; i < l.length - 1; i++) { if (typeof o[l[i]] !== 'object' || !o[l[i]]) o[l[i]] = bare(); o = o[l[i]]; } o[l[i]] = dec(v); });
    function listed(t) { return Object.keys(t).filter(function (u) { return ok.test(u) && t[u] && typeof t[u]['#'] === 'number'; }).sort(function (a, b) { return t[a]['#'] - t[b]['#'] || (a < b ? -1 : 1); }); }
    var hs = listed(T.h), ps = listed(T.p), hi = {}, pi = {}, q = { v: 2, fxv: 2, id: id, name: T.s.name, bpm: T.s.bpm, swing: T.s.swing, key: T.s.key, scale: T.s.scale }; if (T.s.sec) q.sec = T.s.sec; hs.forEach(function (u, i) { hi[u] = i; }); ps.forEach(function (u, i) { pi[u] = i; });
    q.ch = hs.map(function (u) { var c = tidy(T.h[u]); c.u = u; return c; });
    q.pats = ps.map(function (u) { var t = T.p[u], n = t.t || {}; return { u: u, n: t.n, len: t.len, col: t.col, t: hs.map(function (h) { return (n[h] || []).sort(function (a, b) { return a[0] - b[0] || a[2] - b[2]; }); }) }; });
    q.clips = Object.keys(T.c).sort().filter(function (i) { return ok.test(i) && T.c[i]['#']; }).map(function (i) { var c = Object.assign({}, T.c[i]); c.i = i; if ('p' in c) c.p = pi[c.p]; if (plain(c.m) && c.m.k === 'ch') c.m = Object.assign({}, c.m, { c: has(hi, c.m.c) ? hi[c.m.c] : -1 }); return c; }).filter(function (c) { return c.a || c.m || c.p !== undefined; });
    q.ins = []; for (var i = 0; i <= E.INS; i++) { var t = T.m[i] || {}, d = E.ins(i), z = tidy(t), f = t.f || {}; delete z.f; z = Object.assign(d, z, { st: Object.assign(d.st, z.st) }); z.fx = listed(f).map(function (u) { var s = tidy(f[u]); s.u = u; return s; }); q.ins.push(z); }
    q.trk = []; for (i = 0; i < E.TRK; i++) q.trk.push(tidy(T.t[i] || {})); return E.clean(q);
  }
  function diff(a, b) { var o = {}, n = 0, k; for (k in b) if (a[k] !== b[k]) { o[k] = b[k]; n++; } for (k in a) if (!(k in b)) { o[k] = null; n++; } return n ? o : null; }
  function onto(m, o) { for (var k in o) if (o[k] === null) delete m[k]; else m[k] = o[k]; return m; }

  // ================= recordings, packed without losing anything =================
  // Each sample is guessed from the ones before it and only the miss is written down, in as few bits as fit.
  function pack(a) {
    var ch = a.r ? 2 : 1, n = a.d.length, out = new Uint8Array(64 + Math.ceil(n * ch * 3.1)), dv = new DataView(out.buffer), at = 16, acc = 0, nb = 0, B = 4096, buf = new Int32Array(B), R = [0, 1, 2].map(function () { return new Int32Array(B); });
    function w(v, c) { while (c > 0) { var t = Math.min(c, 24 - nb); acc = (acc << t) | ((v >>> (c - t)) & ((1 << t) - 1)); nb += t; c -= t; while (nb >= 8) { out[at++] = (acc >>> (nb - 8)) & 255; nb -= 8; } acc &= (1 << nb) - 1; } }
    out.set([84, 50, 65, 49]); dv.setUint32(4, a.sr, true); dv.setUint32(8, n, true); out[12] = ch; var last = [[0, 0], [0, 0]], s = 0;
    function block() { var m = Math.min(B, n - s); for (var c = 0; c < ch; c++) { var L = last[c], x1 = L[0], x2 = L[1], sum = [0, 0, 0], i; for (i = 0; i < m; i++) { var v = c ? a.r[s + i] - a.d[s + i] : a.d[s + i]; buf[i] = v; R[0][i] = v; R[1][i] = v - x1; R[2][i] = v - 2 * x1 + x2; x2 = x1; x1 = v; sum[0] += Math.abs(R[0][i]); sum[1] += Math.abs(R[1][i]); sum[2] += Math.abs(R[2][i]); } last[c] = [x1, x2]; var o = sum[1] < sum[0] ? 1 : 0; if (sum[2] < sum[o]) o = 2; var k = 0, mean = sum[o] * 2 / m; while (k < 17 && (1 << k) < mean) k++; if (k) k--; if (!sum[o]) { w(3, 2); continue; } w(o, 2); w(k, 5); var r = R[o]; for (i = 0; i < m; i++) { var z = r[i] < 0 ? -2 * r[i] - 1 : 2 * r[i], h = z >>> k; if (h < 20) { w((1 << (h + 1)) - 2, h + 1); if (k) w(z & ((1 << k) - 1), k); } else { w((1 << 20) - 1, 20); w(z, 20); } } } s += m; }
    return new Promise(function (ok) { (function go() { var t = performance.now(); while (s < n && performance.now() - t < 14) block(); if (s < n) { setTimeout(go, 0); return; } w(0, 7); ok(out.slice(0, at + 1)); })(); });
  }
  function unpack(b) {
    var u = new Uint8Array(b), dv = new DataView(b); if (u[0] !== 84 || u[1] !== 50 || u[2] !== 65 || u[3] !== 49) throw new Error('bad'); var sr = dv.getUint32(4, true), n = dv.getUint32(8, true), ch = u[12], B = 4096, at = 16, acc = 0, nb = 0, s = 0; if (sr < 8000 || sr > 192000 || n > sr * 960 || ch < 1 || ch > 2 || n > u.length * 4096) throw new Error('bad');
    var a = { sr: sr, d: new Int16Array(n) }; if (ch > 1) a.r = new Int16Array(n); var last = [[0, 0], [0, 0]];
    function g(c) { var v = 0; while (c > 0) { if (!nb) { acc = at < u.length ? u[at++] : 0; nb = 8; } var t = Math.min(c, nb); v = (v << t) | ((acc >>> (nb - t)) & ((1 << t) - 1)); nb -= t; c -= t; } return v; }
    function block() { var m = Math.min(B, n - s); for (var c = 0; c < ch; c++) { var o = g(2), k = o === 3 ? 0 : g(5), L = last[c], x1 = L[0], x2 = L[1], D = c ? a.r : a.d; for (var i = 0; i < m; i++) { var z = 0, v; if (o < 3) { var h = 0; while (h < 20 && g(1)) h++; z = h < 20 ? k ? (h << k) | g(k) : h : g(20); z = z & 1 ? -(z + 1) / 2 : z / 2; } v = o === 3 || !o ? z : o === 1 ? z + x1 : z + 2 * x1 - x2; x2 = x1; x1 = v; D[s + i] = c ? v + a.d[s + i] : v; } last[c] = [x1, x2]; } s += m; }
    return new Promise(function (ok) { (function go() { var t = performance.now(); while (s < n && performance.now() - t < 14) block(); if (s < n) setTimeout(go, 0); else ok(a); })(); });
  }

  // ================= sending and receiving changes =================
  function said(e) { A.toast(e && e.message || 'Something went wrong. Try again.'); }
  function enter(r, opened) {
    var j = { id: r.id, code: r.code, chan: r.chan, host: r.host, n: r.n, who: r.who, cid: rid(8), k: 0, seq: r.from, srv: Object.assign({}, r.doc), got: {}, fly: [], out: {}, base: {}, undo: [], redo: [], up: {}, need: {}, peers: {}, lit: {}, live: 0, wait: 1000, st: '' };
    onto(j.srv, Object.assign({}, j.srv)); r.ops.forEach(function (q) { onto(j.srv, q.o); }); j.seq = r.seq;
    var go = opened ? Promise.resolve() : H.open(build(j.srv, r.pid)); return go.then(function () { J = j; j.base = opened ? Object.assign({}, j.srv) : flat(H.p(), j.srv); if (opened) local(); else j.undo = []; H.fresh(); link(j); beat(j); share(j); wants(j); ui(); });
  }
  // What this person just changed goes on the undo list, and then out to everyone else.
  function local() {
    var j = J; if (!j) return; var now = flat(H.p(), j.base), d = diff(j.base, now); if (!d) return; note(j, d); j.redo = []; put(j, now, d); share(j);
  }
  function note(j, d, to) { var u = {}; for (var k in d) u[k] = [has(j.base, k) ? j.base[k] : null, d[k]]; (to || j.undo).push(u); if ((to || j.undo).length > 150) (to || j.undo).shift(); }
  function put(j, now, d) { j.base = now; Object.assign(j.out, d); clearTimeout(j.sendT); j.sendT = setTimeout(function () { send(j); }, 110); }
  function send(j) {
    if (j.busy || j.over || !Object.keys(j.out).length) return; var f = { t: j.cid + '-' + (++j.k), o: j.out }; j.out = {}; j.fly.push(f); j.busy = 1; if (!j.gone) ui(); go(700);
    function go(wait) {
      S.rpc('jam_push', { room: j.id, o: f.o, tag: f.t }).then(function (s) { j.busy = 0; j.late = 0; if (s > j.seq) { j.got[s] = j.got[s] || {}; Object.assign(j.got[s], { s: s, n: j.n, t: f.t, o: f.o }); pump(j); } if (j.say && !j.over) j.say({ n: j.n, v: s }); send(j); if (j.then && !j.busy) j.then(); ui(); }, function (e) {
        if (j.over) return; if (e.status && !/Too many changes/.test(e.message) && e.status < 500) { j.busy = 0; j.fly = j.fly.filter(function (q) { return q !== f; }); if (j.then) j.then(); if (J === j) { said(e); here(j); later(j); } return; }
        j.late = 1; ui(); setTimeout(function () { go(Math.min(8000, wait * 1.7)); }, wait);
      });
    }
  }
  function pump(j) {
    if (j.over || J !== j) return; var q, moved = false; while ((q = j.got[j.seq + 1])) { if (!q.o) { here(j); break; } onto(j.srv, q.o); delete j.got[++j.seq]; if (q.t && q.t.indexOf(j.cid + '-') === 0) j.fly = j.fly.filter(function (f) { return f.t !== q.t; }); else { moved = true; j.by = q.n; } }
    Object.keys(j.got).forEach(function (s) { if (+s <= j.seq) delete j.got[s]; }); if (Object.keys(j.got).length) { clearTimeout(j.gapT); j.gapT = setTimeout(function () { if (Object.keys(j.got).length) here(j); }, 350); } if (moved) later(j);
  }
  // Other people's changes wait until this person lets go of whatever they're dragging, or stops recording.
  function later(j) { if (j.appT) return; j.appT = setTimeout(function () { j.appT = 0; if (J !== j) return; if (H.busy()) { later(j); return; } apply(j); }, H.busy() ? 120 : 25); }
  function apply(j) {
    local(); var v = Object.assign({}, j.srv); j.fly.forEach(function (f) { onto(v, f.o); }); onto(v, j.out); var q; try { q = build(v, H.p().id); } catch (e) { return; }
    var d = diff(j.base, flat(q, v)); if (!d) return; glow(j, d); H.graft(q, d); j.base = flat(H.p(), v); wants(j); tell(j, d);
  }
  // Undo only takes back this person's own changes, and leaves alone anything someone else has changed since.
  function step(dir) {
    var j = J; if (!j || H.busy()) return; local(); var from = dir < 0 ? j.undo : j.redo, to = dir < 0 ? j.redo : j.undo;
    while (from.length) { var u = from.pop(), s = {}, n = 0; Object.keys(u).forEach(function (k) { if ((has(j.base, k) ? j.base[k] : null) === u[k][1]) { s[k] = u[k][0]; n++; } }); if (!n) continue; var v = onto(Object.assign({}, j.base), s), q = build(v, H.p().id), d = diff(j.base, flat(q, v)); if (!d) continue; H.graft(q, d); var now = flat(H.p(), v), e = diff(j.base, now); if (!e) continue; note(j, e, to); put(j, now, e); share(j); break; }
    H.undoUI();
  }
  function here(j) {
    if (j.asking || j.over) return; j.asking = 1; S.rpc('jam_here', { room: j.id, since: j.seq }).then(function (r) {
      j.asking = 0; if (J !== j || !r) return; if (r.gone) { over(j, r.gone); return; } j.late = 0; j.who = r.who; j.n = r.n; if (r.doc) { if (r.seq < j.seq) return; j.srv = Object.assign({}, r.doc); r.ops.forEach(function (q) { onto(j.srv, q.o); j.fly = j.fly.filter(function (f) { return f.t !== q.t; }); }); j.seq = r.seq; j.got = {}; later(j); } else { r.ops.forEach(function (q) { if (q.s > j.seq) j.got[q.s] = q; }); pump(j); }
      if (r.chan !== j.chan) { j.chan = r.chan; relink(j); } ui();
    }, function (e) { j.asking = 0; if (J !== j) return; if (e.status === 401 || e.status === 403) over(j, 'out'); else { j.late = 1; ui(); } });
  }
  function beat(j) { clearTimeout(j.beatT); j.beatT = setTimeout(function () { if (J !== j) return; here(j); beat(j); }, j.live ? 25000 : 2500); }

  // ================= the live connection =================
  function link(j) {
    if (J !== j || j.ws) return; S.token().then(function (tok) {
      if (J !== j || j.ws) return; var ws, ref = 0, ups = 0, ts = ['realtime:jam:' + j.chan, 'realtime:cur:' + j.chan], joins = {}, hb, quiet = 0; if (!tok) { over(j, 'out'); return; }
      try { ws = j.ws = new WebSocket(S.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(S.key) + '&vsn=1.0.0'); } catch (e) { return; }
      function tx(t, ev, pl, jr) { if (ws.readyState === 1) ws.send(JSON.stringify({ topic: t, event: ev, payload: pl, ref: String(++ref), join_ref: jr })); return String(ref); }
      ws.onopen = function () { ts.forEach(function (t, i) { joins[t] = String(ref + 1); joins[tx(t, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, postgres_changes: [], private: true }, access_token: tok }, String(ref + 1))] = t; });
        hb = setInterval(function () { if (quiet++ > 1 || ups < 2) { ws.close(); return; } tx('phoenix', 'heartbeat', {}); S.token().then(function (t) { if (t && t !== tok) { tok = t; ts.forEach(function (q) { tx(q, 'access_token', { access_token: t }, joins[q]); }); } }, function () { }); }, 20000); };
      ws.onmessage = function (e) {
        var m; try { m = JSON.parse(e.data); } catch (x) { return; } if (J !== j) return; quiet = 0;
        if (m.event === 'phx_reply' && joins[m.ref] === m.topic) { if (m.payload && m.payload.status === 'ok') { if (++ups === 2) { j.live = 1; j.wait = 1000; j.say = function (o) { tx(ts[1], 'broadcast', { type: 'broadcast', event: 'c', payload: o }, joins[ts[1]]); }; here(j); beat(j); ui(); } } else ws.close(); return; }
        if ((m.event === 'phx_error' || m.event === 'phx_close') && ts.indexOf(m.topic) >= 0) { ws.close(); return; } if (m.event !== 'broadcast' || !m.payload) return; var q = m.payload.payload || {}, ev = m.payload.event;
        if (m.topic === ts[1]) { if (ev === 'c') heard(j, q); return; } if (m.topic !== ts[0]) return;
        if (ev === 'o' && q.s > j.seq) { j.got[q.s] = { s: q.s, n: q.n, t: q.t, o: q.o || (j.got[q.s] || {}).o }; pump(j); } else if (ev === 'who' && Array.isArray(q.w)) { greet(j, q.w); } else if (ev === 'move') here(j); else if (ev === 'end') { if (!j.host) over(j, 'over'); }
      };
      ws.onclose = ws.onerror = function () { clearInterval(hb); if (j.ws !== ws) return; j.ws = null; j.live = 0; j.say = null; if (J !== j) return; ui(); beat(j); setTimeout(function () { link(j); }, j.wait); j.wait = Math.min(15000, j.wait * 1.8); };
    }, function () { setTimeout(function () { link(j); }, 4000); });
  }
  function drop(j) { var w = j.ws; j.ws = null; j.live = 0; j.say = null; if (w) try { w.close(); } catch (e) { } }
  function relink(j) { drop(j); link(j); }
  function greet(j, w) { var was = {}; j.who.forEach(function (q) { if (q.here) was[q.id] = 1; }); j.who = w; var me = w.filter(function (q) { return q.n === j.n && q.id === S.uid(); })[0]; w.forEach(function (q) { if (q.here && !was[q.id] && q !== me && q.id !== S.uid()) A.toast(q.name + ' joined.'); }); ui(); }

  // ================= recordings =================
  function file(j, id) { return '/storage/v1/object/jam/' + j.id + '/' + id; }
  function share(j) { // sends any recording the others don't have yet
    if (j.sending || j.over) return; var pool = H.pool(), id = E.used(H.p()).filter(function (i) { return !E.isStock(i) && pool[i] && !j.up[i]; })[0]; if (!id) { if (j.told) { j.told = 0; ui(); } return; } j.sending = 1; j.told = 1; ui();
    pack(pool[id]).then(function (b) { if (b.length > 26000000) throw Object.assign(new Error('One of your recordings is too long to share.'), { status: 413 }); return S.req(file(j, id), { body: new Blob([b]), headers: { 'Content-Type': 'application/octet-stream' } }); }).then(function () { j.up[id] = 1; if (j.say) j.say({ n: j.n, a: id }); }, function (e) { if (e.status === 409 || /exists|duplicate/i.test(e.message)) j.up[id] = 1; else if (e.status && e.status < 500) { j.up[id] = 1; if (J === j) A.toast(e.status === 413 ? e.message : 'There\'s no room left for that recording, so only you can hear it.'); } else return new Promise(function (ok) { setTimeout(ok, 4000); }); }).then(function () { j.sending = 0; if (J === j) share(j); });
  }
  function wants(j) { // fetches recordings that arrived in someone else's change
    var pool = H.pool(); E.used(H.p()).forEach(function (i) { if (pool[i] || j.need[i]) return; if (E.isStock(i)) { j.need[i] = 1; H.local([i]).then(function () { delete j.need[i]; if (J === j && pool[i]) H.heard(i); }); return; } j.need[i] = 1; H.local([i]).then(function () { if (pool[i]) { j.up[i] = 1; delete j.need[i]; if (J === j) H.heard(i); ui(); } else get(j, i, 1500); }); }); ui();
  }
  function get(j, i, wait) {
    if (J !== j || !j.need[i]) return; if (E.used(H.p()).indexOf(i) < 0) { delete j.need[i]; ui(); return; } j.need[i] = 2;
    S.token().then(function (t) { return fetch(S.url + '/storage/v1/object/authenticated/jam/' + j.id + '/' + i, { headers: { apikey: S.key, Authorization: 'Bearer ' + t } }); }).then(function (r) { if (!r.ok) throw new Error('later'); return r.arrayBuffer(); }).then(unpack).then(function (a) { if (J !== j) return; H.pool()[i] = a; H.dirty(i); j.up[i] = 1; delete j.need[i]; H.heard(i); ui(); }).catch(function () { if (J !== j) return; j.need[i] = 1; setTimeout(function () { if (j.need[i] === 1) get(j, i, Math.min(30000, wait * 1.6)); }, wait); });
  }

  // ================= cursors, and who is doing what =================
  function others(j) { return j.who.filter(function (q) { return q.here && q.n !== j.n; }); }
  function mate(j, n) { return j.who.filter(function (q) { return q.n === n && q.here; })[0] || j.who.filter(function (q) { return q.n === n; })[0]; }
  function heard(j, q) {
    var n = q.n | 0; if (n < 1 || n > 8) return; if (q.v !== undefined) { if (q.v > j.seq) setTimeout(function () { if (J === j && q.v > j.seq) here(j); }, 500); return; } if (typeof q.a === 'string') { if (j.need[q.a] === 1) get(j, q.a, 2000); return; } if (q.p !== undefined) { if (j.sync && !H.recording()) H.play(!!q.p, +q.s || 0, q.m === 'song' ? 'song' : 'pat', String(q.u)); return; }
    if (n === j.n) return; var w = j.peers[n] = j.peers[n] || {}; if (w.w !== q.w) w.sx = undefined; w.w = String(q.w).slice(0, 12); w.k = String(q.k || ''); w.x = +q.x || 0; w.y = +q.y || 0; w.z = q.z | 0; w.at = Date.now(); if (w.l !== w.w) { w.l = w.w; ui(); } draw();
  }
  var raf = 0, idle = 0;
  function draw() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0; var j = J, box = document.querySelector('#sjc'), more = false; if (!box) return; if (!j) { box.innerHTML = ''; return; } var now = Date.now();
    [1, 2, 3, 4, 5, 6, 7, 8].forEach(function (n) {
      var w = j.peers[n], el = box.querySelector('[data-n="' + n + '"]'), m = w && mate(j, n), at = w && m && m.here && now - w.at < 30000 && H.spot(w); if (!at) { if (el) el.hidden = true; if (w) w.sx = undefined; return; }
      if (!el) { el = document.createElement('div'); el.className = 'jcur'; el.dataset.n = n; el.style.setProperty('--c', col(n)); el.innerHTML = '<svg viewBox="0 0 16 20"><path d="M1 1l12.500 11.200-6 .5 3.300 6.300-2.700 1.300-3.200-6.500L1 18z"/></svg><b></b>'; box.appendChild(el); } var b = el.querySelector('b'); if (b.textContent !== m.name) b.textContent = m.name;
      if (w.sx === undefined || el.hidden) { w.sx = at[0]; w.sy = at[1]; } else { w.sx += (at[0] - w.sx) * .3; w.sy += (at[1] - w.sy) * .3; } if (Math.abs(at[0] - w.sx) + Math.abs(at[1] - w.sy) > .5) more = true; el.hidden = false; el.style.transform = 'translate(' + w.sx.toFixed(1) + 'px,' + w.sy.toFixed(1) + 'px)';
    }); if (more) draw();
  }
  setInterval(function () { if (J && document.querySelector(sel) && Object.keys(J.peers).length) draw(); }, 200);
  var mv = { at: 0, t: 0 };
  document.addEventListener('pointermove', function (e) {
    var j = J; if (!j || !j.say || !e.target.closest || !e.target.closest(sel) || !others(j).length) return; var q = H.where(e); if (!q) return; mv.q = q; if (mv.t) return; var gap = others(j).length > 3 ? 330 : 170, w = Math.max(0, mv.at + gap - Date.now()); mv.t = setTimeout(function () { mv.t = 0; mv.at = Date.now(); if (J === j && j.say) j.say(Object.assign({ n: j.n }, mv.q)); }, w);
  }, true);
  // Things someone else just touched light up in their color for a moment.
  function glow(j, d) { var t = Date.now() + 1100, c = col(j.by || 1), n = 0; Object.keys(d).forEach(function (k) { if (d[k] === null) return; var l = k.split('/'); if (l[0] === 'c') j.lit['c' + l[1]] = [t, c]; else if (l[0] === 'p' && l[2] === 't') j.lit['n' + l.slice(1).join('/')] = [t, c]; else return; n++; }); if (n) setTimeout(function () { var x = Date.now(); Object.keys(j.lit).forEach(function (k) { if (j.lit[k][0] <= x) delete j.lit[k]; }); if (J === j) H.redraw(); }, 1150); }
  function tell(j, d) {
    var m = mate(j, j.by), k = Object.keys(d), c = {}, p = H.p(), l, w; if (!m) return; k.forEach(function (q) { var a = q.split('/')[0]; c[a] = c[a] || q.split('/'); });
    if (c.h) { l = p.ch.filter(function (q) { return q.u === c.h[1]; })[0]; w = l ? l.n : 'the channel rack'; } else if (c.p) { l = p.pats.filter(function (q) { return q.u === c.p[1]; })[0]; w = l ? l.n : 'the patterns'; } else if (c.m) w = +c.m[1] ? p.ins[c.m[1]].n + ' in the mixer' : 'the master'; else if (c.c || c.t) w = 'the playlist'; else w = d['s/bpm'] ? 'the tempo' : 'the song settings'; H.hint(m.name + ' changed ' + w);
  }

  // ================= starting, joining and leaving =================
  function link_() { return (/ T2DApp\//.test(navigator.userAgent) || !/^https?:$/.test(location.protocol) ? window.T2D.site.replace(/\/*$/, '/') + 'app/' : location.origin + location.pathname) + '#studio/' + J.code; }
  var M = { code: '', busy: '', mine: null, at: 0 };
  function work(t, f) { if (M.busy) return; M.busy = t; ui(); f().then(function () { M.busy = ''; ui(); }, function (e) { M.busy = ''; ui(); said(e); }); }
  function open() { if (J) return; work('Starting', function () { var p = H.p(), m; m = flat(p); H.keep(); return S.rpc('jam_open', { song: p.name, pid: p.id, doc: m }).then(function (r) { if (H.p() !== p) return; return enter(r, true); }); }); }
  function join(c) { c = String(c || '').replace(/^.*[#\/]studio\//i, '').replace(/[^a-z0-9]/gi, '').toUpperCase(); if (c.length !== 8) { A.toast('That code should be 8 letters and numbers.'); return; } if (J) { if (J.code === c) return; leave(); } work('Joining', function () { return S.rpc('jam_join', { room_code: c }).then(function (r) { M.code = ''; return enter(r); }); }); }
  function wipe(l) { l = l.slice(0, 200); if (l.length) S.req('/storage/v1/object/jam', { method: 'DELETE', json: { prefixes: l } }).catch(function () { }); }
  function shut(j) { if (J === j) J = null; clearTimeout(j.beatT); clearTimeout(j.gapT); clearTimeout(j.appT); drop(j); H.closed(); var b = document.querySelector('#sjc'); if (b) b.innerHTML = ''; M.at = 0; ui(); }
  function over(j, why) { if (j.over) return; j.over = 1; if (J !== j) return; shut(j); A.toast(why === 'removed' ? 'The host removed you from the session. Your copy of the song is saved on this device.' : why === 'out' ? 'You\'ve been logged out, so you left the session.' : 'The session is over. The song is still saved on this device.'); }
  // Anything not sent yet goes out before leaving.
  function leave(forget, quiet) { var j = J; if (!j) return Promise.resolve(); local(); j.gone = 1; clearTimeout(j.sendT); return new Promise(function (ok) { var end = function () { j.then = null; j.over = 1; S.rpc('jam_leave', { room: j.id, forget: !!forget }).then(ok, ok); }; shut(j); send(j); if (j.busy) { j.then = end; setTimeout(function () { if (!j.over) end(); }, 6000); } else end(); if (!quiet) A.toast('You left. The song is saved on this device.'); }); }
  window.addEventListener('pagehide', function () { var j = J; if (!j || !S.now()) return; local(); try { if (Object.keys(j.out).length) { var o = j.out; fetch(S.url + '/rest/v1/rpc/jam_push', { method: 'POST', keepalive: true, headers: { apikey: S.key, Authorization: 'Bearer ' + S.now(), 'Content-Type': 'application/json' }, body: JSON.stringify({ room: j.id, o: o, tag: j.cid + '-' + (++j.k) }) }).catch(function () { }); } fetch(S.url + '/rest/v1/rpc/jam_leave', { method: 'POST', keepalive: true, headers: { apikey: S.key, Authorization: 'Bearer ' + S.now(), 'Content-Type': 'application/json' }, body: JSON.stringify({ room: j.id, forget: false }) }).catch(function () { }); } catch (e) { } });
  function mine() { if (!S.me() || Date.now() - M.at < 8000) return; M.at = Date.now(); if (!M.swept) { M.swept = 1; S.rpc('jam_trash').then(function (l) { wipe(l || []); }, function () { }); } S.rpc('jam_mine').then(function (l) { M.mine = l || []; ui(1); }, function () { }); }

  // ================= the window =================
  function b(t, a, c, x) { return '<button class="btn ' + (c || '') + '" data-s="jm:' + a + '"' + (x || '') + '>' + t + '</button>'; }
  function chip(t, a, on) { return '<button data-s="jm:' + a + '" aria-pressed="' + !!on + '">' + t + '</button>'; }
  function face(q) { return '<i class="jf' + (q.here ? '' : ' off') + '" style="--c:' + col(q.n) + '" title="' + esc(q.name) + '">' + esc(q.name.slice(0, 1).toUpperCase()) + '</i>'; }
  var WH = { pl: 'Playlist', rack: 'Channel rack', roll: 'Piano roll', mix: 'Mixer', plug: 'Channel settings', bar: 'Toolbar', brow: 'Browser' };
  function html() {
    var j = J, h; if (!S.ready) return '<div class="sect"><p class="hint">Multiplayer isn\'t set up here.</p></div>';
    if (j) {
      var here_ = j.who.filter(function (q) { return q.here || q.n === j.n && q.id === S.uid(); }), away = j.who.length - here_.length, nd = Object.keys(j.need).length;
      return '<div class="sect"><h3>Invite people</h3><div class="jcode"><b>' + j.code.slice(0, 4) + ' ' + j.code.slice(4) + '</b>' + b('Copy the link', 'copy', 'fill') + (navigator.share || / T2DApp\//.test(navigator.userAgent) ? b('Share', 'share') : '') + '</div><p class="hint">Anyone with the link can edit this song, so only send it to people you trust. Up to 8 at once, and everyone needs an account.</p></div>' +
        '<div class="sect"><h3>Here now</h3>' + here_.map(function (q) { var w = j.peers[q.n], me = q.id === S.uid(); return '<div class="jp">' + face(Object.assign({}, q, { here: true })) + '<b>' + esc(q.name) + '</b><span>' + (me ? 'You' : (w && Date.now() - w.at < 60000 && WH[w.w] || '')) + (q.host ? (me ? ', host' : ' (host)') : '') + '</span>' + (j.host && !me ? b('Remove', 'kick:' + q.id, 'mini') : '') + '</div>'; }).join('') + (away ? '<p class="hint">' + away + (away === 1 ? ' other person has' : ' others have') + ' been here.</p>' : '') + '</div>' +
        '<div class="sect"><h3>Playback</h3><div class="chips">' + chip('Everyone hears their own', 'sync:0', !j.sync) + chip('Play and stop together', 'sync:1', j.sync) + '</div><p class="hint">Together means Play and Stop follow whoever pressed last. It works for people who picked it too.</p></div>' +
        '<div class="sect"><p class="hint">Undo only takes back your own changes. Everyone gets their own copy on their device. There\'s no chat in here, so talk on a call.</p><p class="jst' + (j.late ? ' bad' : '') + '">' + status(j, nd) + '</p><div class="acts">' + b('Leave', 'leave') + (j.host ? b('End it for everyone', 'end') : '') + '</div></div>';
    }
    if (!S.me()) return '<div class="sect"><h3>Make a song together</h3><p class="hint">Everyone edits the same song at the same time and sees each other\'s changes as they happen. You need an account, so people know who\'s who.</p>' + (M.code ? '<p>You\'ve been invited. Log in and it opens right after.</p>' : '') + '<div class="acts">' + b('Log in', 'login', 'fill') + b('Sign up', 'signup') + '</div></div>';
    if (M.busy) return '<div class="sect"><p>' + M.busy + '</p></div>'; mine();
    h = '<form class="sect" id="sjf"><h3>' + (M.code ? 'You\'ve been invited' : 'Join someone') + '</h3><div class="jcode"><input id="sjcode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Code or link" aria-label="Code or link" value="' + esc(M.code) + '">' + b('Join', 'join', M.code ? 'fill' : '', ' type="submit"') + '</div><p class="hint">The song you have open is saved first.</p></form>';
    var s = '<div class="sect"><h3>Start with this song</h3><p class="hint">You get a link. Whoever opens it edits ' + esc(H.p().name) + ' with you, live.</p><div class="acts">' + b('Start', 'open', M.code ? '' : 'fill') + '</div></div>';
    return (M.code ? h + s : s + h) + (M.mine && M.mine.length ? '<div class="sect"><h3>Your sessions</h3>' + M.mine.map(function (q) { return '<div class="jp"><b>' + esc(q.name) + '</b><span>' + (q.host ? 'Yours' : 'By ' + esc(q.by)) + (q.here ? ', ' + q.here + ' here now' : '') + '</span>' + b('Open', 'join:' + q.code, 'mini') + b(q.host ? 'End' : 'Remove', (q.host ? 'end:' : 'forget:') + q.id, 'mini') + '</div>'; }).join('') + '<p class="hint">Sessions close after 30 days without a change.</p></div>' : '');
  }
  function status(j, nd) { return j.late ? 'Can\'t reach the server. You can keep working, and your changes go out when it\'s back.' : j.sending ? 'Sending a recording' : nd ? 'Getting ' + nd + (nd === 1 ? ' recording' : ' recordings') : j.live ? 'Connected' : 'Connecting'; }
  function ui(light) { if (!H) return; var e = document.querySelector('#sjav'), j = J; if (e) { var h = j ? j.who.filter(function (q) { return q.here && q.id !== S.uid(); }).slice(0, 7).map(face).join('') : ''; if (e._h !== h) { e._h = h; e.innerHTML = h; } } e = document.querySelector('#swinjam'); if (e) e.classList.toggle('on', !!j || H.shows()); var f = document.activeElement; if (f && f.id === 'sjcode') { if (!light) { M.code = f.value; if (j || M.busy) H.paint(); } return; } H.paint(); }
  function act(a) {
    var l = a.split(':'), k = l[0], v = l.slice(1).join(':'), j = J, f = document.querySelector('#sjcode');
    if (k === 'open') open(); else if (k === 'join') { if (f) f.blur(); join(v || (f && f.value)); } else if (k === 'login' || k === 'signup') { if (M.code) A.store('jam-code', M.code); A.go('more', k); }
    else if (k === 'copy') { var t = link_(), done = function () { A.toast('Link copied.'); }, no = function () { window.prompt('Copy this link', t); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, no); else no(); }
    else if (k === 'share') { var m = 'Make a song with me: ' + link_(); if (/ T2DApp\//.test(navigator.userAgent)) window.prompt('t2d:share', m); else navigator.share({ title: H.p().name, text: 'Make a song with me', url: link_() }).catch(function () { }); }
    else if (k === 'sync') { j.sync = +v; ui(); } else if (k === 'leave') leave();
    else if (k === 'kick') { var q = j.who.filter(function (x) { return x.id === v; })[0]; if (q && window.confirm('Remove ' + q.name + '? They can\'t come back to this session. They keep their copy of the song.')) S.rpc('jam_kick', { room: j.id, person: v }).then(function () { here(j); }, said); }
    else if (k === 'end') { if (!window.confirm('End the session for everyone? Everyone keeps their own copy of the song.')) return; var id = v || j.id, go = v ? Promise.resolve() : (function () { local(); j.gone = 1; return new Promise(function (ok) { send(j); if (!j.busy) ok(); else { j.then = ok; setTimeout(ok, 5000); } }); })(); go.then(function () { if (j) { j.over = 1; shut(j); } return S.rpc('jam_end', { room: id }); }).then(function (f) { wipe(f || []); M.at = 0; M.mine = null; ui(); A.toast('Session ended. The song is saved on this device.'); }).catch(said); }
    else if (k === 'forget') S.rpc('jam_leave', { room: v, forget: true }).then(function () { M.at = 0; M.mine = null; ui(); }, said);
  }
  document.addEventListener('submit', function (e) { if (e.target.id === 'sjf') { e.preventDefault(); } }, true);
  // An invite link opens the Studio with the code filled in.
  function invited() { var m = location.hash.match(/^#studio\/([a-z0-9]{8})$/i); if (m) M.code = m[1].toUpperCase(); return !!m; }
  invited(); window.addEventListener('hashchange', function () { if (invited()) { A.go('play', 'maker'); if (H && H.p()) H.show(); } });
  A.jam = {
    on: function () { return !!J; }, host: function (h) { H = h; }, html: html, act: act, local: local, step: step, ui: ui,
    can: function (d) { return J ? (d < 0 ? J.undo : J.redo).length > 0 : false; },
    using: function () { if (J) { leave(false, true); A.toast('You left the session to open another song.'); } },
    same: function (a, b) { try { var f = flat(b); return !diff(f, flat(E.clean(a), f)); } catch (e) { return false; } },
    lit: function () { return J && Object.keys(J.lit).length ? J.lit : null; },
    opened: function () { var c = A.store('jam-code'); if (c && S.me()) { M.code = c; A.store('jam-code', ''); } if (M.code && !J) H.show(); draw(); ui(); },
    played: function (on, s, m, u) { if (J && J.sync && J.say) J.say({ n: J.n, p: on ? 1 : 0, s: +s.toFixed(3), m: m, u: u }); },
    _: { flat: flat, build: build, diff: diff, onto: onto, place: place, pack: pack, unpack: unpack, j: function () { return J; } }
  };
})();
