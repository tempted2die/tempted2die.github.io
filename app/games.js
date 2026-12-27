// The Play tab's games. All of them are built from the live catalogue, so new releases join in by themselves.
(function () {
  'use strict';
  var A = window.App, $ = A.$, esc = A.esc, svg = A.svg, P = A.games = {};
  var INFO = A.GAMES = {
    hits: ['Hit the note', 'Tap along. The notes are the real drums in the song', '#e0101c'],
    rat: ['Rat run', 'Skate, jump, don\'t eat the cone', '#8a35bb'],
    quiz: ['Guess the song', 'Ten previews, four choices each', '#4a55d6'],
    cover: ['Cover up', 'Name the cover before it sharpens', '#5cc42a'],
    scramble: ['Scramble', 'Unscramble song titles for 60 seconds', '#ea6a24'],
    match: ['Match the covers', 'Find the pairs in as few turns as you can', '#eba3a0'],
    first: ['Which came first?', 'Keep the streak going', '#dcdcde'],
    order: ['Track order', 'Put the tracklist back together', '#6f8060']
  };
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function btn(label, attr, fill) { return '<button class="btn' + (fill ? ' fill' : '') + '" ' + attr + '>' + label + '</button>'; }
  function top(k) { return A.topBack(INFO[k][0]); }
  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; if (/^https:/.test(src)) i.crossOrigin = 'anonymous'; i.src = src; }); }
  function uniqueCovers() { var s = {}; return A.releases().filter(function (r) { var k = A.key(r.title); if (s[k]) return false; s[k] = 1; return true; }); }
  function songs() {
    var s = {}, o = [];
    A.releases().forEach(function (r) { r.tracks.forEach(function (t) { var k = A.key(t.title).replace(/(remix|djversion)$/, ''); if (t.preview && !s[k]) { s[k] = 1; o.push({ t: A.noFeat(t.title), p: t.preview, r: r }); } }); });
    return o;
  }
  function needSongs(go) { if (songs().length > 7) go(); else A.goLive().then(function () { if (songs().length > 7) go(); else A.toast('Couldn\'t load the songs. Check your connection and try again.'); }); }

  // ---- one game at a time: st holds it ----
  var st = null;
  function begin(k) { st = { k: k, ticket: A.game ? A.game.begin(k) : null }; return st; }
  function over(score, line) {
    var s = st, k = s.k, best = A.store('best-' + k) || 0, rec = score > best; if (rec) A.store('best-' + k, score);
    st = { k: k, over: true, score: score, line: line, rec: rec && best > 0, best: Math.max(best, score), note: '' }; var mine = st; A.render(); window.scrollTo(0, 0);
    if (A.game && s.ticket) A.game.finish(s.ticket, score).then(function (n) { mine.note = n; if ($('#earned') && st === mine) $('#earned').textContent = n; });
  }
  function intro(k, how, extra) {
    var o = st && st.k === k && st.over ? st : null; A.theme(INFO[k][2]);
    return top(k) + '<div class="pad"><h1 class="big mid">' + esc(o ? o.line : INFO[k][0]) + '</h1><p class="sub">' + (o ? (o.rec ? 'New personal best.' : 'Your best: ' + o.best.toLocaleString()) + '<br><span id="earned">' + esc(o.note) + '</span>' : esc(how) + (A.game && A.game.hint ? '<br><span id="earned">' + esc(A.game.hint()) + '</span>' : '')) + '</p>' + (extra || '<div class="acts">' + btn(svg('play') + (o ? 'Play again' : 'Start'), 'data-gstart="' + k + '"', 1) + (A.game ? btn('This week\'s scores', 'data-go="play:board"') : '') + '</div>') + '</div>';
  }
  function live(k) { return st && st.k === k && !st.over; }

  // ================= Hit the note =================
  var ac = null, src = null, raf = 0, hard = false;
  function ctx() { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); return ac; }
  function stopSrc() { if (src) { try { src.onended = null; src.stop(); } catch (e) { } src = null; } }
  function band(buf, type, f, q) {
    var o = new OfflineAudioContext(1, buf.length, buf.sampleRate), s = o.createBufferSource(), b = o.createBiquadFilter(); s.buffer = buf; b.type = type; b.frequency.value = f; if (q) b.Q.value = q;
    s.connect(b); b.connect(o.destination); s.start(); return o.startRendering().then(function (r) { return r.getChannelData(0); });
  }
  // Finds sudden jumps in loudness: kicks and 808s low down, snares and voice in the middle, hats up top.
  function onsets(d, sr, kind) {
    var H = 512, n = Math.floor(d.length / H), e = new Float32Array(n), f = new Float32Array(n), i, k, out = [];
    for (i = 0; i < n; i++) { var q = 0; for (k = 0; k < H; k++) { var v = d[i * H + k]; q += v * v; } e[i] = Math.log(1 + 400 * Math.sqrt(q / H)); }
    for (i = 2; i < n; i++) f[i] = Math.max(0, e[i] - (e[i - 1] + e[i - 2]) / 2);
    var ref = Array.prototype.slice.call(f).sort(function (a, b) { return a - b; })[Math.floor(n * .97)] || 1;
    for (i = 3; i < n - 3; i++) if (f[i] > f[i - 1] && f[i] >= f[i + 1] && f[i] > f[i - 2] && f[i] > ref * .3) out.push({ t: (i * H) / sr, s: Math.min(2.5, f[i] / ref) * (kind === 0 ? 1.25 : kind === 1 ? 1.1 : .8), kind: kind });
    return out;
  }
  P.chart = function (buf, isHard) {
    return Promise.all([band(buf, 'lowpass', 140), band(buf, 'bandpass', 1800, .8), band(buf, 'highpass', 7000)]).then(function (b) {
      var c = []; b.forEach(function (d, k) { c = c.concat(onsets(d, buf.sampleRate, k)); });
      var gap = isHard ? .17 : .31, most = isHard ? 95 : 48, end = buf.duration - .5, take = [];
      c.filter(function (x) { return x.t > 1 && x.t < end; }).sort(function (x, y) { return y.s - x.s || x.t - y.t; }).forEach(function (x) { if (take.length < most && !take.some(function (y) { return Math.abs(y.t - x.t) < gap; })) take.push(x); });
      if (take.length < 12) for (var t = 1.2; t < end; t += .6) if (!take.some(function (y) { return Math.abs(y.t - t) < .4; })) take.push({ t: t, kind: Math.round(t / .6) % 3 });
      take.sort(function (x, y) { return x.t - y.t; }); var low = 0, last = -1;
      return take.map(function (x) { var l = x.kind === 0 ? (low = 1 - low) : x.kind === 1 ? 2 : 3; if (l === last && x.kind) l = l === 2 ? 3 : 2; last = l; return { t: x.t, lane: l, hit: 0 }; });
    });
  };
  var COL = ['#ff3b46', '#ffd23b', '#52e08a', '#5ab4ff'], KEYS = ['d', 'f', 'j', 'k'];
  function hitsStart(i) {
    var s = songs()[i], g = begin('hits'); if (!s) return; g.song = s; g.i = i; g.loading = true; A.stopMusic(); if (A.quiet) A.quiet(); var a = ctx(); A.render(); window.scrollTo(0, 0);
    fetch(s.p).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { a.decodeAudioData(b, ok, no); }); }).then(function (buf) { return P.chart(buf, hard).then(function (n) { return [buf, n]; }); })
      .then(function (x) {
        if (st !== g) return; g.buf = x[0]; g.notes = x[1]; g.loading = false; g.combo = 0; g.top = 0; g.pts = 0; g.word = ''; g.wordAt = -9; g.press = [-9, -9, -9, -9]; g.lat = Math.min(.25, a.outputLatency || a.baseLatency || 0); A.render();
        src = a.createBufferSource(); src.buffer = g.buf; src.connect(a.destination); g.at = a.currentTime + 2.4; src.start(g.at); src.onended = function () { if (st === g) hitsEnd(); };
      }).catch(function () { if (st === g) { st = null; A.render(); A.toast('That song didn\'t load. Pick another one.'); } });
  }
  function hitsEnd() { var g = st; stopSrc(); var pct = Math.round(g.pts / g.notes.length * (hard ? 100 : 85)); over(pct, pct + '%'); st.i = g.i; }
  function hitLane(l) {
    var g = st; if (!live('hits') || g.loading) return; var t = ac.currentTime - g.at - g.lat, best = null; g.press[l] = ac.currentTime;
    g.notes.forEach(function (n) { if (!n.hit && n.lane === l && Math.abs(n.t - t) < .17 && (!best || Math.abs(n.t - t) < Math.abs(best.t - t))) best = n; });
    if (!best) return; var e = t - best.t, p = Math.abs(e) < .075; best.hit = 1; best.gone = ac.currentTime; g.pts += p ? 1 : .6; g.combo++; g.top = Math.max(g.top, g.combo); g.word = p ? 'Perfect' : e < 0 ? 'Early' : 'Late'; g.wordAt = ac.currentTime;
    g.lat = Math.max(0, Math.min(.35, g.lat + e * .06)); // phones delay sound by different amounts, so follow the player
  }
  function hitsDraw() {
    var c = $('#game'), g = st; if (!c || !live('hits') || g.loading) return; raf = requestAnimationFrame(hitsDraw);
    var q = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * q)) { c.width = Math.round(w * q); c.height = Math.round(h * q); }
    var x = c.getContext('2d'), t = ac.currentTime - g.at - g.lat, lw = w / 4, line = h - 78, sp = line / (hard ? 1.05 : 1.45), i; x.setTransform(q, 0, 0, q, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    for (i = 0; i < 4; i++) { var on = Math.max(0, 1 - (ac.currentTime - g.press[i]) / .18); if (on) { x.globalAlpha = on * .4; x.fillStyle = COL[i]; x.fillRect(i * lw, 0, lw, h); x.globalAlpha = 1; } if (i) { x.fillStyle = '#333'; x.fillRect(i * lw, 0, 1, h); } }
    x.lineWidth = 3; for (i = 0; i < 4; i++) { x.strokeStyle = COL[i]; x.beginPath(); x.arc((i + .5) * lw, line, Math.min(34, lw * .36), 0, 7); x.stroke(); }
    var R = Math.min(30, lw * .32);
    g.notes.forEach(function (n) {
      var y = line - (n.t - t) * sp, cx = (n.lane + .5) * lw; if (!n.hit && n.t - t < -.17) { n.hit = 2; g.combo = 0; g.word = 'Miss'; g.wordAt = ac.currentTime; }
      if (n.hit === 1) { var a = (ac.currentTime - n.gone) / .25; if (a < 1) { x.fillStyle = COL[n.lane]; for (var k = 0; k < 12; k++) { x.beginPath(); x.arc(cx + Math.cos(k * .5236) * R * (1 + a * 1.4), line + Math.sin(k * .5236) * R * (1 + a * 1.4), 6 * (1 - a), 0, 7); x.fill(); } } return; }
      if (y < -40 || y > h + 40) return; x.globalAlpha = n.hit === 2 ? .25 : 1; x.fillStyle = COL[n.lane]; x.beginPath(); x.arc(cx, y, R, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(cx, y, R * .42, 0, 7); x.fill(); x.globalAlpha = 1;
    });
    x.textAlign = 'center'; x.fillStyle = '#fff'; if (t < 0) { x.font = '90px Jacquard'; x.fillText(Math.ceil(-t), w / 2, h * .42); }
    else { if (ac.currentTime - g.wordAt < .5) { x.font = '44px Jacquard'; x.fillText(g.word, w / 2, h * .3); } if (g.combo > 4) { x.font = '700 20px Archivo'; x.fillText(g.combo + ' in a row', w / 2, h * .3 + 34); } }
    if (matchMedia('(hover:hover)').matches) { x.font = '700 16px Archivo'; x.fillStyle = '#aaa'; for (i = 0; i < 4; i++) x.fillText(KEYS[i].toUpperCase(), (i + .5) * lw, h - 16); }
    x.fillStyle = '#fff'; x.fillRect(0, 0, w * Math.max(0, t / g.buf.duration), 4);
  }
  P.hits = function () {
    A.leave = function () { cancelAnimationFrame(raf); if (live('hits') && !st.loading && !src) return; };
    if (live('hits')) {
      A.theme('#000000'); if (st.loading) return top('hits') + '<p class="pad sub">Listening to ' + esc(st.song.t) + ' and writing down the notes</p>';
      A.after = function () { cancelAnimationFrame(raf); hitsDraw(); };
      return top('hits') + '<canvas id="game" class="game" data-lanes role="img" aria-label="Notes falling in four lanes. Press D, F, J and K, or tap the lanes."></canvas>';
    }
    var l = songs(); if (l.length < 8) needSongs(function () { if (A.view().id === 'hits') A.render(true); });
    var o = st && st.k === 'hits' && st.over;
    return intro('hits', 'Tap a lane when its dot reaches the ring. On a keyboard use D, F, J and K.', '<div class="chips" style="padding:20px 0 0"><button data-hard="0" aria-pressed="' + !hard + '">Normal</button><button data-hard="1" aria-pressed="' + hard + '">Hard</button></div><p style="font-size:14px;margin-top:8px">' + (hard ? 'About twice the notes. Scores go up to 100%.' : 'Scores go up to 85%. Hard goes to 100%.') + '</p>' + (o && st.i != null ? '<div class="acts">' + btn(svg('play') + 'Same song again', 'data-hits="' + st.i + '"', 1) + (A.game ? btn('This week\'s scores', 'data-go="play:board"') : '') + '</div>' : '')) +
      '<h2>Pick a song</h2>' + (l.length ? '<div class="cols">' + l.map(function (s, i) { return '<button class="row" data-hits="' + i + '"><img loading="lazy" src="' + esc(s.r.art) + '" alt=""><span class="t"><b>' + esc(s.t) + '</b><i>' + esc(A.noFeat(s.r.title)) + '</i></span></button>'; }).join('') + '</div>' : '<p class="pad">Loading the songs</p>');
  };

  // ================= Rat run =================
  var tune = new Audio(), ratCovers = [];
  function ratTune() { var l = songs(); if (!l.length) return; tune.src = pick(l).p; tune.volume = .75; var p = tune.play(); if (p) p.catch(function () { }); }
  tune.addEventListener('ended', function () { if (live('rat')) ratTune(); });
  function ell(x, c, cx, cy, rx, ry, rot) { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot || 0, 0, 7); x.fill(); }
  function drawRat(x, px, py, air, t, img) { // feet at px,py on a 240-wide world
    x.save(); x.translate(Math.round(px), Math.round(py)); if (air) x.rotate(-.14);
    if (!img) [[0, -15, 12, 9], [7, -26, 8, 7], [14, -24, 5, 3.6], [2, -32, 4, 4], [19, -24, 1.7, 1.5]].forEach(function (e) { ell(x, '#fff', e[0], e[1], e[2] + 1.6, e[3] + 1.6); });
    if (!img) { x.strokeStyle = '#d98a94'; x.lineWidth = 2; x.beginPath(); x.moveTo(-9, -10); x.quadraticCurveTo(-20, -10 + Math.sin(t * 9) * 3, -23, -20); x.stroke(); }
    x.fillStyle = '#c79a5c'; x.fillRect(-15, -4, 31, 2); x.fillRect(-17, -5, 3, 2); x.fillRect(15, -5, 3, 2); ell(x, '#fff', -9, -1, 2, 2); ell(x, '#fff', 10, -1, 2, 2);
    x.fillStyle = '#fff'; x.fillRect(-8, -8, 8, 4); x.fillRect(3, -8, 8, 4);
    if (img) { x.drawImage(img, -23, -52, 46, 46); x.restore(); return; }
    ell(x, '#c41822', 0, -15, 12, 9); ell(x, '#8f0f18', -1, -9, 9, 3); ell(x, '#6d6a72', 7, -26, 8, 7); ell(x, '#6d6a72', 14, -24, 5, 3.6); ell(x, '#e79aa5', 19, -24, 1.7, 1.5);
    ell(x, '#6d6a72', 2, -32, 4, 4); ell(x, '#e79aa5', 2, -32, 2.3, 2.3); ell(x, '#fff', 9, -28, 2.2, 2.2); ell(x, '#000', 10, -28, 1.2, 1.2);
    ell(x, '#c41822', 8, -17, 4, 2.6, -.3); x.fillStyle = '#eee'; x.fillRect(12, -22, 5, 7); x.fillStyle = '#a04fe0'; x.fillRect(12, -22, 5, 2); x.restore();
  }
  function ratStart() {
    var g = begin('rat'); A.stopMusic(); ratTune(); g.m = 0; g.t = 0; g.coins = 0; g.y = 0; g.v = 0; g.jumps = 0; g.obs = []; g.gold = []; g.next = 1.6; g.boards = []; g.nb = .5; g.list = shuffle(uniqueCovers()); g.last = 0; A.render(); window.scrollTo(0, 0);
    var look = A.myLook && A.myLook(); if (look) load(A.char.picture(look)).then(function (i) { g.img = i; }).catch(function () { });
    g.list.slice(0, 10).forEach(function (r) { load(r.art).then(function (i) { ratCovers.push(i); if (ratCovers.length > 14) ratCovers.shift(); }).catch(function () { }); });
  }
  function jump() { var g = st; if (!live('rat') || g.dead) return; if (g.jumps < 2) { g.v = g.jumps ? 205 : 235; g.jumps++; } }
  P.jump = jump;
  function ratStep(d) {
    var g = st, W = 240, mps = 6 + Math.min(4.6, g.t / 11), v = mps * 15; g.t += d; g.m += mps * d; g.v -= 640 * d; g.y += g.v * d; if (g.y <= 0) { g.y = 0; g.v = 0; g.jumps = 0; }
    if ((g.next -= d) <= 0) {
      var k = pick(g.m < 60 ? ['cone', 'cone', 'barrel'] : ['cone', 'barrel', 'amp', 'cones']), o = { cone: [11, 14], cones: [24, 14], barrel: [14, 19], amp: [17, 27] }[k]; g.obs.push({ k: k, x: W + 20, w: o[0], h: o[1] }); g.next = Math.max(.82, 1.7 - g.t / 70) + Math.random() * .8;
      if (Math.random() < .6) for (var i = 0; i < 3; i++) g.gold.push({ x: W + 24 + o[0] / 2 + (i - 1) * 16, y: o[1] + 26 - Math.abs(i - 1) * 7 });
    }
    if ((g.nb -= d) <= 0 && ratCovers.length) { g.boards.push({ x: W + 40, i: pick(ratCovers) }); g.nb = 3.4 + Math.random() * 2; }
    g.obs.forEach(function (o) { o.x -= v * d; if (o.x < 46 + 11 && o.x + o.w > 46 - 9 && g.y < o.h - 3) g.dead = true; }); g.gold.forEach(function (c) { c.x -= v * d; if (!c.got && Math.abs(c.x - 48) < 15 && Math.abs(c.y - (g.y + 18)) < 19) { c.got = true; g.coins++; } }); g.boards.forEach(function (b) { b.x -= v * .45 * d; });
    g.obs = g.obs.filter(function (o) { return o.x > -40; }); g.gold = g.gold.filter(function (c) { return c.x > -20 && !c.got; }); g.boards = g.boards.filter(function (b) { return b.x > -60; });
  }
  P.score = function () { return st && Math.floor(st.m) + st.coins * 3; };
  function ratDraw(now) {
    var c = $('#game'), g = st; if (!c || !live('rat')) return; var d = Math.min(.034, g.last ? (now - g.last) / 1000 : .016); g.last = now; if (!g.dead) ratStep(d);
    var w = c.clientWidth, h = c.clientHeight, W = 240, H = Math.round(W * h / w), z = Math.min(3, Math.max(2, Math.round(w / W))); if (c.width !== W * z || c.height !== H * z) { c.width = W * z; c.height = H * z; }
    var x = c.getContext('2d'), G = H - Math.max(34, Math.round(H * .2)), r = g.list[Math.floor(g.m / 120) % g.list.length], col = A.colorOf(r), dark = A.lum(col) < .2, ink = dark ? '#fff' : '#000', i; x.setTransform(z, 0, 0, z, 0, 0); x.imageSmoothingEnabled = true; x.fillStyle = col; x.fillRect(0, 0, W, H);
    x.fillStyle = ink; x.globalAlpha = .13; for (i = 0; i < 9; i++) { var bx = ((i * 41 - g.m * 2.2) % 369 + 369) % 369 - 50, bh = 40 + (i * 53 % 70); for (var yy = G - bh; yy < G; yy += 5) for (var xx = 0; xx < 30; xx += 5) { x.beginPath(); x.arc(bx + xx + (Math.round(yy / 5) % 2 ? 2.5 : 0), yy, 1.2 + (yy - G + bh) / bh, 0, 7); x.fill(); } } x.globalAlpha = 1;
    g.boards.forEach(function (b) { x.fillStyle = '#000'; x.fillRect(b.x + 22, G - 50, 4, 50); x.fillRect(b.x - 2, G - 98, 52, 52); x.drawImage(b.i, b.x, G - 96, 48, 48); });
    x.fillStyle = '#000'; x.fillRect(0, G, W, H - G); x.fillStyle = '#fff'; for (i = 0; i < 8; i++) x.fillRect(((i * 40 - g.m * 15) % 320 + 320) % 320 - 40, G + (H - G) / 2, 18, 2);
    g.gold.forEach(function (o) { ell(x, '#000', o.x, G - o.y, 6, 6); ell(x, '#f5b81c', o.x, G - o.y, 5, 5); x.fillStyle = '#000'; x.font = '8px Jacquard'; x.textAlign = 'center'; x.fillText('2', o.x, G - o.y + 3); });
    g.obs.forEach(function (o) {
      var b = G; if (o.k === 'cone' || o.k === 'cones') for (i = 0; i < (o.k === 'cones' ? 2 : 1); i++) { var cx = o.x + 5.5 + i * 13; x.fillStyle = '#ff6a1a'; x.beginPath(); x.moveTo(cx, b - 14); x.lineTo(cx + 5, b - 1); x.lineTo(cx - 5, b - 1); x.fill(); x.fillStyle = '#fff'; x.fillRect(cx - 2.6, b - 8, 5.2, 2.4); x.fillStyle = '#ff6a1a'; x.fillRect(cx - 6, b - 2, 12, 2); }
      else if (o.k === 'barrel') { x.fillStyle = '#ff6a1a'; x.fillRect(o.x, b - 19, 14, 19); x.fillStyle = '#fff'; x.fillRect(o.x, b - 15, 14, 3); x.fillRect(o.x, b - 8, 14, 3); }
      else { x.fillStyle = '#111'; x.fillRect(o.x, b - 27, 17, 27); x.strokeStyle = '#fff'; x.lineWidth = 1; x.strokeRect(o.x + .5, b - 26.5, 16, 26); ell(x, '#555', o.x + 8.5, b - 19, 5, 5); ell(x, '#555', o.x + 8.5, b - 8, 5, 5); }
    });
    drawRat(x, 46, G - g.y, g.y > 1, g.t, g.img); x.fillStyle = ink; x.textAlign = 'left'; x.font = '26px Jacquard'; x.fillText(P.score(), 10, 28); x.textAlign = 'right'; x.font = '700 8px Archivo'; x.fillText(A.noFeat(r.title), W - 10, 20);
    if (g.m < 14) { x.textAlign = 'center'; x.font = '700 10px Archivo'; x.fillText('Tap to jump. Tap again in the air.', W / 2, 60); }
    if (g.dead) { if (!g.end) g.end = now; if (now - g.end > 700) { tune.pause(); var s = P.score(); over(s, s.toLocaleString() + ' points'); return; } }
    raf = requestAnimationFrame(ratDraw);
  }
  P.rat = function () {
    A.leave = function () { cancelAnimationFrame(raf); };
    if (live('rat')) { A.theme('#000000'); A.after = function () { cancelAnimationFrame(raf); st.last = 0; raf = requestAnimationFrame(ratDraw); }; return top('rat') + '<canvas id="game" class="game" data-jump role="img" aria-label="A rat on a skateboard. Press space or tap to jump."></canvas>'; }
    if (songs().length < 8) A.goLive();
    return intro('rat', 'Tap or press space to jump, and again for a double jump. Coins are worth 3 points. The street changes with every cover, and one of my songs plays while you skate. Once you\'ve made a character, it does the skating.');
  };

  // ================= Cover up =================
  function coverNext() {
    var g = st; g.pick = null; if (g.n >= 8) { over(g.score, g.score + ' of 40'); return; } g.r = g.list[g.n]; g.opts = shuffle(shuffle(g.all.filter(function (r) { return r !== g.r; })).slice(0, 3).concat(g.r)); g.img = null; g.t0 = 0; A.render(true);
    load(g.r.art).then(function (i) { if (st === g) { g.img = i; g.t0 = performance.now(); } }).catch(function () { if (st === g) { g.n++; coverNext(); } });
  }
  function coverWorth() { return !st.t0 ? 5 : Math.max(1, 5 - Math.floor((performance.now() - st.t0) / 2200)); }
  function coverDraw() {
    var c = $('#cov'), g = st; if (!c || !live('cover')) return; raf = requestAnimationFrame(coverDraw); if (!g.img) return; var x = c.getContext('2d'), t = (performance.now() - g.t0) / 1000, n = g.pick !== null ? 360 : Math.min(60, Math.round(4 * Math.pow(1.3, t)));
    if (n === g.drawn) return; g.drawn = n; if (n >= 360) { x.imageSmoothingEnabled = true; x.drawImage(g.img, 0, 0, 360, 360); return; } var s = document.createElement('canvas'); s.width = s.height = n; s.getContext('2d').drawImage(g.img, 0, 0, n, n); x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, 360, 360);
  }
  P.cover = function () {
    A.leave = function () { cancelAnimationFrame(raf); };
    if (!live('cover')) return intro('cover', 'Eight covers start as big blocks and slowly sharpen. The faster you name one, the more it\'s worth.');
    A.theme(INFO.cover[2]); var g = st, done = g.pick !== null; g.drawn = 0; A.after = function () { cancelAnimationFrame(raf); coverDraw(); };
    return top('cover') + '<p class="pad sub" style="margin:0 0 12px">Cover ' + (g.n + 1) + ' of 8, ' + g.score + ' points</p><canvas id="cov" class="cov1" width="360" height="360" role="img" aria-label="A blurry album cover"></canvas><div class="opts">' + g.opts.map(function (r, i) { return '<button class="btn' + (done ? r === g.r ? ' yes' : i === g.pick ? ' no' : '' : '') + '" data-cpick="' + i + '"' + (done ? ' disabled style="opacity:' + (r === g.r ? 1 : .55) + '"' : '') + '>' + esc(A.noFeat(r.title)) + '</button>'; }).join('') + '</div>' + (done ? '<div class="acts pad">' + btn(g.n < 7 ? 'Next cover' : 'See your score', 'data-cnext', 1) + '</div>' : '');
  };

  // ================= Match =================
  P.match = function () {
    if (!live('match')) return intro('match', 'Eight pairs of covers, face down. Ten turns or fewer gets you the full 30 points.');
    A.theme(INFO.match[2]); var g = st;
    return top('match') + '<p class="pad sub" style="margin:0 0 14px" id="turns">' + g.turns + (g.turns === 1 ? ' turn' : ' turns') + '</p><div class="cards">' + g.cards.map(function (c, i) { var up = c.done || g.up.indexOf(i) >= 0; return '<button data-card="' + i + '" class="' + (up ? 'up' : '') + (c.done ? ' done' : '') + '" aria-label="' + (up ? esc(c.r.title) : 'Card ' + (i + 1)) + '">' + (up ? '<img src="' + esc(c.r.art) + '" alt="">' : '<span>2</span>') + '</button>'; }).join('') + '</div>';
  };
  function flip(i) {
    var g = st, c = g.cards[i]; if (g.wait || c.done || g.up.indexOf(i) >= 0) return; g.up.push(i); if (g.up.length === 2) {
      g.turns++; var a = g.cards[g.up[0]]; if (a.r === c.r) { a.done = c.done = true; g.up = []; if (g.cards.every(function (q) { return q.done; })) { g.wait = true; setTimeout(function () { if (st === g) { var s = Math.max(5, Math.min(30, Math.round(30 - (g.turns - 10) * 1.5))); over(s, g.turns + ' turns'); } }, 700); } }
      else { g.wait = true; setTimeout(function () { if (st === g) { g.up = []; g.wait = false; if (A.view().id === 'match') A.render(true); } }, 850); }
    } A.render(true);
  }

  // ================= Scramble =================
  function words() { var s = {}; return songs().map(function (x) { return x.t.replace(/[.!?]+$/, '').toUpperCase(); }).concat(uniqueCovers().map(function (r) { return A.noFeat(r.title).replace(/[.!?]+$/, '').toUpperCase(); })).filter(function (w) { if (!/^[A-Z' ]{4,15}$/.test(w) || s[w] || /FUCK|SHIT|PISS/.test(w)) return false; s[w] = 1; return true; }); }
  function scrNext() { var g = st; if (!g.list.length) g.list = shuffle(words()); g.word = g.list.pop(); g.got = []; var l = g.word.replace(/ /g, '').split(''), o; do { o = shuffle(l.slice()); } while (o.join('') === l.join('')); g.tiles = o; g.bad = false; }
  function scrTick() { var g = st; if (!live('scramble')) return; var left = Math.ceil((g.end - Date.now()) / 1000); if (left <= 0) { over(g.score, g.score === 1 ? '1 title' : g.score + ' titles'); return; } if ($('#left')) $('#left').textContent = left; setTimeout(scrTick, 200); }
  P.scramble = function () {
    if (!live('scramble')) return intro('scramble', 'Tap the letters in order to spell one of my titles. You can type them too. Get as many as you can in 60 seconds.');
    A.theme(INFO.scramble[2]); var g = st, k = 0;
    return top('scramble') + '<p class="pad sub" style="margin:0 0 20px"><b id="left">' + Math.max(0, Math.ceil((g.end - Date.now()) / 1000)) + '</b> seconds, ' + g.score + ' right</p><div class="word' + (g.bad ? ' bad' : '') + '">' + g.word.split(' ').map(function (w) { return '<span>' + w.split('').map(function () { var t = g.got[k++]; return '<i>' + (t == null ? '' : esc(g.tiles[t])) + '</i>'; }).join('') + '</span>'; }).join('') + '</div><div class="tiles">' + g.tiles.map(function (c, i) { return '<button data-tile="' + i + '"' + (g.got.indexOf(i) >= 0 ? ' disabled' : '') + '>' + esc(c) + '</button>'; }).join('') + '</div><div class="acts pad">' + btn('Undo', 'data-undo') + btn('Skip', 'data-skip') + '</div>';
  };
  function tile(i) {
    var g = st; if (!live('scramble') || g.got.indexOf(i) >= 0) return; g.bad = false; g.got.push(i); if (g.got.length === g.tiles.length) { if (g.got.map(function (t) { return g.tiles[t]; }).join('') === g.word.replace(/ /g, '')) { g.score++; scrNext(); } else { g.got = []; g.bad = true; } } A.render(true);
  }

  // ================= Which came first =================
  function firstNext() {
    var g = st, all = uniqueCovers(), a, b, n = 0; g.pick = null; g.long = Math.random() < .4;
    if (g.long) { var s = []; all.forEach(function (r) { r.tracks.forEach(function (t) { s.push({ r: r, name: A.noFeat(t.title), v: t.ms }); }); }); do { a = pick(s); b = pick(s); } while ((a.name === b.name || Math.abs(a.v - b.v) < 6000) && n++ < 200); }
    else do { a = pick(all); b = pick(all); a = { r: a, name: A.noFeat(a.title), v: -Date.parse(a.date) }; b = { r: b, name: A.noFeat(b.title), v: -Date.parse(b.date) }; } while (a.v === b.v && n++ < 200);
    g.two = [a, b]; A.render(true);
  }
  function len(ms) { var s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  P.first = function () {
    if (!live('first')) return intro('first', 'Two covers. Pick the one that came out first, or the longer song. One wrong answer ends it.');
    A.theme(INFO.first[2]); var g = st;
    return top('first') + '<p class="pad sub" style="margin:0">Streak: ' + g.score + '</p><h1 class="big mid pad" style="padding-top:10px;padding-bottom:18px">' + (g.long ? 'Which is longer?' : 'Which came first?') + '</h1><div class="grid two">' + g.two.map(function (x, i) { return '<button class="cov' + (g.pick === null ? '' : x.v === Math.max(g.two[0].v, g.two[1].v) ? ' win' : ' lose') + '" data-fpick="' + i + '"><img src="' + esc(x.r.art) + '" alt=""><b>' + esc(x.name) + '</b><i>' + (g.pick === null ? '&nbsp;' : g.long ? len(x.v) : new Date(-x.v).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })) + '</i></button>'; }).join('') + '</div>';
  };

  // ================= Track order =================
  P.order = function () {
    if (!live('order')) return intro('order', 'You get one of my releases with its songs mixed up. Tap them in the right order.');
    A.theme(INFO.order[2]); var g = st, d = g.done;
    return top('order') + '<div class="ordh"><img src="' + esc(g.r.art) + '" alt=""><div><h1 class="big small">' + esc(A.noFeat(g.r.title)) + '</h1><p class="sub">' + (d ? g.right + ' of ' + g.r.tracks.length + ' in the right spot' : 'Tap track ' + (g.got.length + 1)) + '</p></div></div><div class="list">' + g.mix.map(function (t, i) { var at = g.got.indexOf(i), ok = d && g.r.tracks[at] === t; return '<button class="row' + (at >= 0 && (!d || ok) ? ' on' : '') + '" data-ord="' + i + '"' + (d ? ' disabled' : '') + '><span class="n">' + (at >= 0 ? at + 1 : '') + '</span><span class="t"><b>' + esc(A.noFeat(t.title)) + '</b>' + (d && !ok ? '<i>Really track ' + (g.r.tracks.indexOf(t) + 1) + '</i>' : '') + '</span></button>'; }).join('') + '</div><div class="acts pad">' + (d ? btn('See your score', 'data-ordend', 1) : g.got.length ? btn('Undo', 'data-ordundo') : '') + '</div>';
  };

  // ================= Beat maker =================
  var DR = ['Kick', '808', 'Snare', 'Hat', 'Crash'], PRE = { 'Trap metal': '160-1-9012-9042-0808-ffff-8000', 'Two step': '150-1-8820-8000-0808-aaaa-0000', 'Punk': '175-1-8a8a-0000-2222-aaaa-8000' }, beat = null, step = -1, clock = 0, nextT = 0, bus = {};
  function parse(c) { var m = /^(\d{2,3})-([01])-((?:[0-9a-f]{4}-){4}[0-9a-f]{4})$/.exec(c || ''); return m && +m[1] >= 80 && +m[1] <= 200 ? { bpm: +m[1], dirt: m[2] === '1', rows: m[3].split('-').map(function (h) { return parseInt(h, 16); }) } : null; }
  function code(b) { return b.bpm + '-' + (b.dirt ? 1 : 0) + '-' + b.rows.map(function (r) { return ('000' + r.toString(16)).slice(-4); }).join('-'); }
  function out(dirty) {
    var a = ctx(), k = dirty ? 'd' : 'c'; if (bus[k]) return bus[k]; var g = a.createGain(), c = a.createDynamicsCompressor(); g.gain.value = dirty ? .5 : .7;
    if (dirty) { var w = a.createWaveShaper(), v = new Float32Array(512); for (var i = 0; i < 512; i++) { var x = i / 256 - 1; v[i] = Math.tanh(x * 7); } w.curve = v; g.connect(w); w.connect(c); } else g.connect(c); c.connect(a.destination); return bus[k] = g;
  }
  var nz = null; function noise() { if (nz) return nz; var a = ctx(); nz = a.createBuffer(1, a.sampleRate, a.sampleRate); var d = nz.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return nz; }
  function drum(k, t, o) {
    var a = ctx(), g = a.createGain(), s; g.connect(o);
    if (k < 2) { s = a.createOscillator(); var l = k ? .75 : .22; s.frequency.setValueAtTime(k ? 120 : 170, t); s.frequency.exponentialRampToValueAtTime(k ? 41 : 45, t + (k ? .07 : .09)); g.gain.setValueAtTime(k ? .8 : 1, t); g.gain.exponentialRampToValueAtTime(.001, t + l); s.connect(g); s.start(t); s.stop(t + l); return; }
    s = a.createBufferSource(); s.buffer = noise(); var f = a.createBiquadFilter(); f.type = k === 2 ? 'bandpass' : 'highpass'; f.frequency.value = k === 2 ? 1900 : k === 3 ? 8000 : 4500; var n = k === 2 ? .17 : k === 3 ? .045 : .9; g.gain.setValueAtTime(k === 2 ? 1 : k === 3 ? .35 : .5, t); g.gain.exponentialRampToValueAtTime(.001, t + n); s.connect(f); f.connect(g); s.start(t, Math.random() * .05); s.stop(t + n);
  }
  function run(b, limit) {
    halt(); A.stopMusic(); var a = ctx(), me = clock = setInterval(tick, 40), n = 0; nextT = a.currentTime + .06; var o = out(b.dirt);
    function tick() { while (nextT < a.currentTime + .16) { var k = n % 16; if (limit && n >= limit) { halt(); if (A.beatDone) A.beatDone(); return; } b.rows.forEach(function (r, i) { if (r >> (15 - k) & 1) drum(i, nextT, out(b.dirt)); }); (function (k, w) { setTimeout(function () { if (clock === me) { step = k; mark(); } }, w); })(k, Math.max(0, (nextT - a.currentTime) * 1000)); nextT += 60 / b.bpm / 4; n++; } } tick();
  }
  function halt() { clearInterval(clock); clock = 0; step = -1; mark(); }
  function mark() { [].forEach.call(document.querySelectorAll('.seq [data-cell]'), function (e) { e.classList.toggle('now', +e.dataset.cell.split(':')[1] === step); }); }
  P.maker = function (id) {
    beat = beat || A.store('beat') && parse(A.store('beat')) || parse(PRE['Trap metal']); A.theme('#c4000c'); A.leave = halt;
    return A.topBack('Beat maker') + '<p class="note" style="padding-bottom:18px">Tap squares to add hits. Each row is one bar of 16 steps.</p><div class="seq">' + DR.map(function (n, r) { return '<div><b>' + n + '</b><span>' + Array.apply(null, Array(16)).map(function (_, c) { var on = beat.rows[r] >> (15 - c) & 1; return '<button data-cell="' + r + ':' + c + '" class="' + (on ? 'hit' : '') + (c % 4 === 0 ? ' q' : '') + '" aria-pressed="' + !!on + '" aria-label="' + n + ' step ' + (c + 1) + '"></button>'; }).join('') + '</span></div>'; }).join('') + '</div>' +
      '<div class="acts pad">' + btn(svg('play') + 'Play', 'data-bplay', 1) + btn('Clear', 'data-bclear') + (A.online ? btn('Post it', 'data-bpost') : '') + '</div><form style="padding-top:12px"><label>Speed: <span id="bpm">' + beat.bpm + '</span> BPM<input type="range" min="80" max="200" value="' + beat.bpm + '" data-bpm></label><label class="check"><input type="checkbox" data-dirt' + (beat.dirt ? ' checked' : '') + '>Distortion</label></form><h2>Start from</h2>' + Object.keys(PRE).map(function (k) { return A.row(k, parse(PRE[k]).bpm + ' BPM', 'data-bpre="' + esc(k) + '"'); }).join('');
  };
  document.addEventListener('input', function (e) { if ('bpm' in e.target.dataset) { beat.bpm = +e.target.value; $('#bpm').textContent = beat.bpm; A.store('beat', code(beat)); } if ('dirt' in e.target.dataset) { beat.dirt = e.target.checked; A.store('beat', code(beat)); if (clock) run(beat); } });
  A.beat = { find: function (t) { var m = /\[beat:([0-9a-f-]+)\]/.exec(t || ''); return m && parse(m[1]) ? m[1] : null; }, strip: function (t) { return String(t || '').replace(/\s*\[beat:[0-9a-f-]+\]/, ''); }, play: function (c) { if (clock) { halt(); return false; } run(parse(c), 64); return true; } };

  // ---- starting, tapping, keys ----
  function start(k) {
    if (k === 'quiz') { A.fanClick({}, { qstart: '' }); return; } if (k === 'rat') { ratStart(); return; }
    if (k === 'scramble' && songs().length < 8) { needSongs(function () { start(k); }); return; }
    var g;
    if (k === 'cover') { g = begin(k); g.all = uniqueCovers(); g.list = shuffle(g.all.slice()).slice(0, 8); g.n = 0; g.score = 0; coverNext(); }
    if (k === 'match') { g = begin(k); var r = shuffle(uniqueCovers()).slice(0, 8); g.cards = shuffle(r.concat(r).map(function (q) { return { r: q }; })); g.up = []; g.turns = 0; A.render(); }
    if (k === 'scramble') { g = begin(k); g.list = shuffle(words()); g.score = 0; g.end = Date.now() + 60000; scrNext(); A.render(); scrTick(); }
    if (k === 'first') { g = begin(k); g.score = 0; firstNext(); }
    if (k === 'order') { g = begin(k); g.r = pick(A.releases().filter(function (q) { return q.own && q.tracks.length > 3; })); do { g.mix = shuffle(g.r.tracks.slice()); } while (g.mix[0] === g.r.tracks[0]); g.got = []; A.render(); }
    window.scrollTo(0, 0);
  }
  A.gameClick = function (b, a) {
    var g = st, i;
    if (a.gstart) start(a.gstart);
    else if (a.hits) hitsStart(+a.hits);
    else if (a.hard) { hard = a.hard === '1'; A.render(true); }
    else if (a.cpick) { if (g.pick !== null || !g.img) return true; i = +a.cpick; var w = coverWorth(); g.pick = i; if (g.opts[i] === g.r) g.score += w; A.render(true); }
    else if ('cnext' in a) { g.n++; coverNext(); }
    else if (a.card) flip(+a.card);
    else if (a.tile) tile(+a.tile);
    else if ('undo' in a) { g.got.pop(); A.render(true); }
    else if ('skip' in a) { scrNext(); A.render(true); }
    else if (a.fpick) { if (g.pick !== null) return true; g.pick = +a.fpick; var right = g.two[g.pick].v === Math.max(g.two[0].v, g.two[1].v); if (right) g.score++; A.render(true); setTimeout(function () { if (st !== g) return; if (right) firstNext(); else over(g.score, g.score + ' in a row'); }, right ? 750 : 1700); }
    else if (a.ord) { i = +a.ord; if (g.done || g.got.indexOf(i) >= 0) return true; g.got.push(i); if (g.got.length === g.mix.length) { g.done = true; g.right = g.got.filter(function (m, n) { return g.mix[m] === g.r.tracks[n]; }).length; } A.render(true); }
    else if ('ordundo' in a) { g.got.pop(); A.render(true); }
    else if ('ordend' in a) over(Math.round(10 * g.right / g.mix.length), g.right + ' of ' + g.mix.length);
    else if (a.cell) { var c = a.cell.split(':'), bit = 1 << (15 - c[1]); beat.rows[c[0]] ^= bit; b.classList.toggle('hit'); b.setAttribute('aria-pressed', !!(beat.rows[c[0]] & bit)); A.store('beat', code(beat)); if (!clock && beat.rows[c[0]] & bit) drum(+c[0], ctx().currentTime + .01, out(beat.dirt)); }
    else if ('bplay' in a) { if (clock) { halt(); b.innerHTML = svg('play') + 'Play'; } else { run(beat); b.innerHTML = svg('pause') + 'Stop'; } }
    else if ('bclear' in a) { halt(); beat.rows = [0, 0, 0, 0, 0]; A.store('beat', code(beat)); A.render(true); }
    else if (a.bpre) { beat = parse(PRE[a.bpre]); A.store('beat', code(beat)); A.render(true); }
    else if ('bpost' in a) { if (!beat.rows.some(Boolean)) { A.toast('Add some hits first.'); return true; } A.draft = { cat: 'beats', title: 'My beat', body: '', tail: '[beat:' + code(beat) + ']' }; A.newThread(); }
    else return false;
    return true;
  };
  function laneAt(e) { var c = e.target.closest('[data-lanes]'); if (!c) return -1; var r = c.getBoundingClientRect(); return Math.max(0, Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4))); }
  document.addEventListener('pointerdown', function (e) { var l = laneAt(e); if (l >= 0) { e.preventDefault(); hitLane(l); } else if (e.target.closest && e.target.closest('[data-jump]')) { e.preventDefault(); jump(); } });
  document.addEventListener('keydown', function (e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return; var k = e.key.toLowerCase(), v = A.view(); if (v.tab !== 'play') return; var used = true;
    if (live('hits') && KEYS.indexOf(k) >= 0) hitLane(KEYS.indexOf(k)); else if (live('rat') && (k === ' ' || k === 'arrowup')) jump();
    else if (live('scramble') && v.id === 'scramble' && /^[a-z']$/.test(k)) { for (var i = 0; i < st.tiles.length; i++) if (st.tiles[i] === k.toUpperCase() && st.got.indexOf(i) < 0) { tile(i); break; } } else if (live('scramble') && k === 'backspace') { st.got.pop(); A.render(true); } else used = false;
    if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  // Leaving a game, or the app, ends it without a score.
  A.quitGame = function (id) { if (st && !st.over && st.k !== id) { st = null; stopSrc(); tune.pause(); } else if (st && st.over && st.k !== id) st = null; };
  var q0 = A.quiet; A.quiet = function () { if (q0) q0(); tune.pause(); if (clock) halt(); };
  A.stopGames = function () { if (st && !st.over && (st.k === 'hits' || st.k === 'rat')) { st = null; stopSrc(); tune.pause(); cancelAnimationFrame(raf); if (A.view().tab === 'play') A.render(); } if (clock) halt(); };
  document.addEventListener('visibilitychange', function () { if (document.hidden) A.stopGames(); });
  A.songOfDay = function () { var l = songs(); return l.length ? l[Math.floor(Date.now() / 864e5) % l.length] : null; };
  P.state = function () { return st; };
})();
