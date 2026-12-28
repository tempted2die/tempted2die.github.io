// The Studio's sound: drums, synths, effects, vocals. The same code plays live and renders the finished song.
(function () {
  'use strict';
  var E = window.T2DEngine = {}, AC = window.AudioContext || window.webkitAudioContext, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function db(v) { return Math.pow(10, v / 20); }
  E.hz = hz; E.NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  E.SCALES = { minor: ['Minor', [0, 2, 3, 5, 7, 8, 10]], harm: ['Harmonic minor', [0, 2, 3, 5, 7, 8, 11]], phryg: ['Phrygian', [0, 1, 3, 5, 7, 8, 10]], major: ['Major', [0, 2, 4, 5, 7, 9, 11]], dorian: ['Dorian', [0, 2, 3, 5, 7, 9, 10]], pent: ['Minor pentatonic', [0, 3, 5, 7, 10]], blues: ['Blues', [0, 3, 5, 6, 7, 10]], chrom: ['Every note', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]] };
  E.VOX = ['Main 1', 'Main 2', 'Main 3', 'Adlib 1', 'Adlib 2']; E.TRACKS = 6;
  E.DIV = [[1, '1/16'], [2, '1/8'], [3, '1/8 dotted'], [4, '1/4'], [6, '1/4 dotted'], [8, '1/2'], [16, '1 bar'], [32, '2 bars']];

  // ================= starting points =================
  function ex(a, b) { var z = {}, k; for (k in a) z[k] = a[k]; for (k in b) z[k] = b[k]; return z; }
  E.copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  function fx(o) { return ex({ hp: 20, lo: 0, mid: 0, hi: 0, comp: 0, drive: 0, dt: 'soft', crush: 0, cho: 0, dbl: 0, del: 0, dT: 3, dF: .35, rev: 0 }, o); }
  function osc(w, oct, vol, o) { return ex({ w: w, oct: oct, semi: 0, cent: 0, vol: vol, uni: 1 }, o); }
  var OFF = function () { return osc('sine', 0, 0); };
  function syn(n, o, p, f) { return ex({ n: n, o: [o[0], o[1] || OFF(), o[2] || OFF()], spread: 14, fm: 0, noise: 0, mono: 0, glide: 0, a: .005, d: .2, s: .7, r: .15, ft: 'lowpass', fc: 18000, fq: .7, fe: 0, fd: .3, fs: 0, lw: 'sine', lr: 2, lp: 0, lf: 0, lv: 0, vol: .7, pan: 0, fx: fx(f) }, p); }
  E.SYNTHS = {
    '808': function () { return syn('808', [osc('sine', -2, 1)], { mono: 1, glide: .07, d: .9, s: .55, r: .12, vol: .72 }, { drive: .35, lo: 2 }); },
    'Reese bass': function () { return syn('Reese bass', [osc('sawtooth', -2, .7, { uni: 3 }), osc('sawtooth', -3, .5), osc('sine', -3, .6)], { spread: 22, mono: 1, glide: .05, fc: 620, fq: 2, lf: .12, lr: 5, vol: .42 }, { drive: .3 }); },
    'Dirt bass': function () { return syn('Dirt bass', [osc('square', -2, .7), osc('sawtooth', -2, .4, { cent: 9 }), osc('sine', -3, .7)], { mono: 1, fc: 900, fe: .35, fd: .18, d: .3, s: .5, vol: .5 }, { drive: .75, dt: 'fold' }); },
    'Scream lead': function () { return syn('Scream lead', [osc('sawtooth', 0, .8, { uni: 3 }), osc('square', 1, .25)], { fc: 5200, fq: 3, fe: .15, lp: 14, lr: 1, vol: .26 }, { drive: .6, dt: 'hard', del: .22, rev: .15 }); },
    'Ghost bell': function () { return syn('Ghost bell', [osc('sine', 1, .8), osc('sine', 2, .12, { semi: 7 })], { fm: .28, a: .002, d: 1.1, s: 0, r: .8, vol: .7 }, { del: .25, rev: .45 }); },
    'Music box': function () { return syn('Music box', [osc('triangle', 1, .8), osc('sine', 2, .4)], { a: .001, d: .5, s: 0, r: .4, vol: .9 }, { rev: .35, del: .15 }); },
    'Dead choir': function () { return syn('Dead choir', [osc('sawtooth', 0, .5, { uni: 5 }), osc('triangle', 0, .5), osc('sawtooth', 1, .12, { cent: 8 })], { spread: 26, a: .35, d: .5, s: .85, r: .9, fc: 1300, fq: 1, lp: 7, lr: 3, noise: .04, vol: .36 }, { rev: .6, cho: .5 }); },
    'Fog pad': function () { return syn('Fog pad', [osc('triangle', 0, .8, { uni: 3 }), osc('sine', -1, .4)], { a: .7, d: .6, s: .9, r: 1.4, fc: 900, lf: .2, lr: 6, vol: .36 }, { rev: .7, cho: .6 }); },
    'Pluck': function () { return syn('Pluck', [osc('sawtooth', 0, .7), osc('square', 0, .3, { cent: 6 })], { a: .002, d: .25, s: 0, r: .2, fc: 700, fe: .6, fd: .16, fq: 3, vol: .9 }, { del: .3, rev: .2 }); },
    'Punk organ': function () { return syn('Punk organ', [osc('square', 0, .5), osc('square', 1, .3), osc('sine', -1, .5)], { fc: 3800, lp: 10, lr: 1, vol: .3 }, { drive: .4, rev: .15 }); },
    'Power guitar': function () { return syn('Power guitar', [osc('sawtooth', 0, .8), osc('sawtooth', 0, .5, { semi: 7 }), osc('square', -1, .35)], { fc: 3400, a: .003, d: .6, s: .6, r: .08, noise: .02, vol: .42 }, { drive: .95, dt: 'hard', lo: 3, mid: 3, hi: -5 }); },
    'Chip lead': function () { return syn('Chip lead', [osc('square', 0, .8)], { d: .1, s: .6, r: .05, vol: .7 }, { crush: .55 }); },
    'Broken keys': function () { return syn('Broken keys', [osc('triangle', 0, .9), osc('sine', 1, .3)], { a: .004, d: .9, s: .2, r: .3, fc: 2600, lp: 18, lr: 4, vol: .6 }, { crush: .3, cho: .35, rev: .2 }); },
    'Siren': function () { return syn('Siren', [osc('sawtooth', 0, .7)], { lp: 380, lr: 6, fc: 4200, r: .3, vol: .22 }, { drive: .3, del: .3, rev: .3 }); },
    'My own wave': function () { var w = []; for (var i = 0; i < 64; i++) w.push(+(Math.sin(i / 64 * 6.2832) * .7 + (i % 16 < 8 ? .25 : -.25)).toFixed(2)); return syn('My own wave', [osc('custom', 0, .8, { cw: w })], { vol: .7 }, {}); }
  };
  // kind: name, tune, decay, tone, snap
  E.KINDS = { kick: 'Kick', sub: '808', snare: 'Snare', clap: 'Clap', rim: 'Rim', hat: 'Closed hat', ohat: 'Open hat', crash: 'Crash', tom: 'Tom', bell: 'Cowbell', zap: 'Zap', noise: 'Noise hit', sample: 'Your sound' };
  function pad(k, n, o) { return ex({ k: k, n: n || E.KINDS[k], tune: 0, dec: .5, tone: .5, snap: .5, drive: 0, rev: 0, vol: .8, pan: 0 }, o); }
  E.pad = pad;
  E.KITS = {
    'Ghosttown': function () { return [pad('kick', 0, { dec: .45, drive: .25, vol: .95 }), pad('sub', 0, { dec: .6, drive: .3 }), pad('snare', 0, { tone: .55, snap: .7, drive: .2 }), pad('clap', 0, { rev: .15, vol: .7 }), pad('hat', 0, { dec: .3, vol: .5 }), pad('ohat', 0, { vol: .45 }), pad('bell', 0, { vol: .45, pan: .25 }), pad('crash', 0, { vol: .5, rev: .2 })]; },
    'Metal room': function () { return [pad('kick', 0, { dec: .3, snap: 1, drive: .55, tune: 3 }), pad('tom', 'Low tom', { tune: -5, drive: .3, rev: .15 }), pad('snare', 0, { tune: 2, snap: .95, drive: .45, rev: .2, vol: .9 }), pad('tom', 'High tom', { tune: 4, drive: .3, rev: .15 }), pad('hat', 0, { dec: .35, tone: .7, vol: .5 }), pad('ohat', 0, { dec: .7, vol: .5 }), pad('rim', 0, { rev: .1 }), pad('crash', 0, { dec: .8, vol: .6, rev: .25 })]; },
    'Factory': function () { return [pad('kick', 0, { drive: .95, dec: .5, tune: -1 }), pad('sub', 0, { drive: .85, dec: .5 }), pad('noise', 'Steam', { dec: .3, tone: .3, drive: .5 }), pad('zap', 0, { drive: .4 }), pad('hat', 0, { tone: .2, drive: .6, vol: .4 }), pad('ohat', 0, { tone: .2, vol: .4 }), pad('bell', 'Pipe', { tune: -9, dec: .7, rev: .3, drive: .5 }), pad('crash', 'Sheet metal', { tune: -6, rev: .35, vol: .5 })]; },
    'Tape': function () { return [pad('kick', 0, { dec: .35, snap: .15, tune: -2 }), pad('sub', 0, { dec: .4 }), pad('snare', 0, { tone: .3, snap: .35, vol: .7 }), pad('rim', 0, { rev: .2 }), pad('hat', 0, { tone: .15, dec: .25, vol: .4 }), pad('ohat', 0, { tone: .2, dec: .35, vol: .35 }), pad('tom', 0, { rev: .25 }), pad('noise', 'Dust', { dec: .15, tone: .7, vol: .3 })]; }
  };
  function vox(n, f, o) { return ex({ n: n, clips: [], vol: .85, pan: 0, tune: 0, speed: .7, shift: 0, size: 0, gate: .2, ess: .25, fx: fx(ex({ hp: 90, comp: .5, hi: 2 }, f)) }, o); }
  // name: chain settings, effects
  E.CHAINS = {
    'Clean': [{ tune: 0, gate: .2, ess: .25, shift: 0, size: 0 }, { hp: 90, comp: .5, hi: 2 }],
    'Hard tune': [{ tune: 1, speed: 1, gate: .3, ess: .35, shift: 0, size: 0 }, { hp: 110, comp: .65, hi: 3, mid: 1, del: .16, rev: .18 }],
    'Screamed': [{ tune: 0, gate: .35, ess: .5, shift: 0, size: 0 }, { hp: 130, comp: .9, drive: .45, dt: 'hard', mid: 3, hi: 1, rev: .12 }],
    'Whisper': [{ tune: 0, gate: .1, ess: .6, shift: 0, size: 0 }, { hp: 150, comp: 1, hi: 5, dbl: .5, rev: .2 }],
    'Phone': [{ tune: 0, gate: .3, ess: 0, shift: 0, size: 0 }, { hp: 480, comp: .8, lo: -12, mid: 9, hi: -14, drive: .4, dt: 'hard' }],
    'Cave': [{ tune: 0, gate: .2, ess: .3, shift: 0, size: 0 }, { hp: 120, comp: .5, del: .35, dF: .5, rev: .7 }],
    'Demon': [{ tune: 0, gate: .3, ess: .2, shift: -5, size: -4 }, { hp: 60, comp: .8, drive: .4, dbl: .5, rev: .2 }],
    'Wide adlib': [{ tune: 0, gate: .3, ess: .3, shift: 0, size: 0 }, { hp: 220, comp: .7, dbl: 1, del: .3, rev: .3, hi: 3 }]
  };
  E.chain = function (v, name) { var c = E.CHAINS[name]; ['tune', 'speed', 'shift', 'size', 'gate', 'ess'].forEach(function (k) { if (c[0][k] !== undefined) v[k] = c[0][k]; }); v.fx = fx(c[1]); };
  E.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  function zero(n) { var s = ''; while (s.length < n) s += '0'; return s; }
  E.pattern = function (n, bars, syns) { var d = [], i, t = []; for (i = 0; i < 8; i++) d.push(zero(bars * 16)); for (i = 0; i < syns; i++) t.push([]); return { n: n, bars: bars, d: d, t: t }; };
  E.blank = function () {
    return { v: 1, id: E.uid(), name: 'New song', bpm: 140, swing: 0, key: 5, scale: 'minor', master: { vol: .85, lo: 0, hi: 0, glue: .3, loud: .3, room: 1.8 }, kit: E.KITS.Ghosttown(), drum: { vol: .85, pan: 0, fx: fx({}) }, synths: [E.SYNTHS['808'](), E.SYNTHS['Ghost bell']()], pats: [E.pattern('Pattern 1', 1, 2)], arr: [],
      vox: [vox('Main 1'), vox('Main 2', {}, { pan: -.35, vol: .6 }), vox('Main 3', {}, { pan: .35, vol: .6 }), vox('Adlib 1', { hp: 200, dbl: .6, del: .25, rev: .25 }, { pan: -.5, vol: .5 }), vox('Adlib 2', { hp: 200, dbl: .6, del: .25, rev: .25 }, { pan: .5, vol: .5 })] };
  };
  // ================= checking files people open =================
  function num(v, a, b, d) { v = +v; return isFinite(v) ? cl(v, a, b) : d; }
  function str(v, n, d) { return typeof v === 'string' ? v.slice(0, n) : d; }
  function pickOf(v, l, d) { return l.indexOf(v) >= 0 ? v : d; }
  function cFx(f) { f = f || {}; return { hp: num(f.hp, 20, 1000, 20), lo: num(f.lo, -18, 18, 0), mid: num(f.mid, -18, 18, 0), hi: num(f.hi, -18, 18, 0), comp: num(f.comp, 0, 1, 0), drive: num(f.drive, 0, 1, 0), dt: pickOf(f.dt, ['soft', 'hard', 'fold'], 'soft'), crush: num(f.crush, 0, 1, 0), cho: num(f.cho, 0, 1, 0), dbl: num(f.dbl, 0, 1, 0), del: num(f.del, 0, 1, 0), dT: num(f.dT, 1, 16, 3), dF: num(f.dF, 0, .9, .35), rev: num(f.rev, 0, 1, 0) }; }
  // Rebuilds a project from only the parts we know, so a broken or tampered file can't break the Studio.
  E.clean1 = function (p) {
    if (!p || typeof p !== 'object' || !Array.isArray(p.pats)) throw new Error('That isn\'t a Studio project.');
    var b = E.blank(), arr = function (a, n) { return (Array.isArray(a) ? a : []).slice(0, n); }, ids = function (v) { return /^[a-z0-9]{6,24}$/.test(v) ? v : null; };
    var z = { v: 1, id: ids(p.id) || E.uid(), name: str(p.name, 60, 'Song'), bpm: Math.round(num(p.bpm, 60, 220, 150)), swing: num(p.swing, 0, .6, 0), key: Math.round(num(p.key, 0, 11, 0)), scale: E.SCALES[p.scale] ? p.scale : 'minor' }, m = p.master || {}, d = p.drum || {};
    z.master = { vol: num(m.vol, 0, 1.2, .85), lo: num(m.lo, -12, 12, 0), hi: num(m.hi, -12, 12, 0), glue: num(m.glue, 0, 1, .3), loud: num(m.loud, 0, 1, .3), room: num(m.room, .3, 6, 1.8) };
    z.drum = { vol: num(d.vol, 0, 1.2, .85), pan: num(d.pan, -1, 1, 0), mu: d.mu ? 1 : 0, so: d.so ? 1 : 0, fx: cFx(d.fx) };
    z.kit = E.cleanKit(p.kit || b.kit);
    z.synths = arr(p.synths, 6).map(E.cleanSynth); if (!z.synths.length) z.synths = b.synths;
    z.pats = arr(p.pats, 12).map(function (q, i) {
      var bars = pickOf(+q.bars, [1, 2, 4], 1), n = bars * 16, dd = arr(q.d, 8), tt = arr(q.t, 6), o = E.pattern(str(q.n, 20, 'Pattern ' + (i + 1)), bars, z.synths.length);
      o.d = o.d.map(function (e, k) { var s = String(dd[k] || '').replace(/[^0-5]/g, '0').slice(0, n); return s + zero(n - s.length); });
      o.t = o.t.map(function (e, k) { return arr(tt[k], 600).filter(Array.isArray).map(function (v) { return [num(v[0], 0, n - .25, 0), num(v[1], .25, 64, 1), Math.round(num(v[2], 12, 108, 60)), num(v[3], .05, 1, .9)]; }); }); return o;
    }); if (!z.pats.length) z.pats = b.pats;
    // Songs from before the free playlist were one row of sections. Lay them out on the first track.
    var list = p.arr, pos = 0; if (!Array.isArray(list)) list = arr(p.song, 200).filter(function (q) { return q && z.pats[q.p]; }).map(function (q) { var l = z.pats[q.p].bars * 16, o = { p: q.p, m: q.m, at: pos, len: l, tr: 0 }; pos += l; return o; });
    z.arr = arr(list, 600).filter(function (q) { return q && z.pats[q.p]; }).map(function (q) { return { p: +q.p, at: Math.round(num(q.at, 0, 20000, 0)), len: Math.round(num(q.len, 1, 4096, 16)), tr: Math.round(num(q.tr, 0, E.TRACKS - 1, 0)), m: arr(q.m, 8).filter(function (t) { return /^(d|s[0-5])$/.test(t); }) }; });
    z.vox = b.vox.map(function (e, i) {
      var v = arr(p.vox, 5)[i] || e; return { n: E.VOX[i], vol: num(v.vol, 0, 1.2, .8), pan: num(v.pan, -1, 1, 0), mu: v.mu ? 1 : 0, so: v.so ? 1 : 0, tune: num(v.tune, 0, 1, 0), speed: num(v.speed, 0, 1, .7), shift: Math.round(num(v.shift, -12, 12, 0)), size: num(v.size, -6, 6, 0), gate: num(v.gate, 0, 1, .2), ess: num(v.ess, 0, 1, .25), fx: cFx(v.fx),
        clips: arr(v.clips, 80).filter(function (c) { return c && ids(c.a); }).map(function (c) { return { i: E.uid(), a: c.a, at: num(c.at, 0, 20000, 0), off: num(c.off, 0, 600, 0), len: num(c.len, .02, 600, 1), g: num(c.g, 0, 2, 1), fi: num(c.fi, 0, 5, .01), fo: num(c.fo, 0, 5, .03) }; }) };
    }); return z;
  };
  E.cleanKit = function (k) { var b = E.KITS.Ghosttown(); return b.map(function (e, i) { var q = (Array.isArray(k) && k[i]) || e, o = { k: E.KINDS[q.k] ? q.k : e.k, n: str(q.n, 20, e.n), tune: num(q.tune, -24, 24, 0), dec: num(q.dec, 0, 1, .5), tone: num(q.tone, 0, 1, .5), snap: num(q.snap, 0, 1, .5), drive: num(q.drive, 0, 1, 0), rev: num(q.rev, 0, 1, 0), vol: num(q.vol, 0, 1.2, .8), pan: num(q.pan, -1, 1, 0) }; if (q.mu) o.mu = 1; if (/^[a-z0-9]{6,24}$/.test(q.a)) { o.a = q.a; o.st = num(q.st, 0, .99, 0); o.en = num(q.en, .01, 1, 1); o.rv = q.rv ? 1 : 0; } else if (o.k === 'sample') o.k = 'noise'; return o; }); };
  E.cleanSynth = function (s) {
    s = s || {}; var W = ['sine', 'triangle', 'sawtooth', 'square', 'custom'];
    return { n: str(s.n, 24, 'Synth'), o: [0, 1, 2].map(function (i) { var o = (s.o || [])[i] || {}, z = { w: pickOf(o.w, W, 'sine'), oct: Math.round(num(o.oct, -3, 3, 0)), semi: Math.round(num(o.semi, -12, 12, 0)), cent: num(o.cent, -50, 50, 0), vol: num(o.vol, 0, 1, i ? 0 : .8), uni: pickOf(+o.uni, [1, 2, 3, 4, 5], 1) }; if (z.w === 'custom' || o.cw) z.cw = (Array.isArray(o.cw) ? o.cw : []).concat(Array.apply(null, Array(64)).map(function () { return 0; })).slice(0, 64).map(function (v) { return num(v, -1, 1, 0); }); return z; }),
      spread: num(s.spread, 0, 60, 14), fm: num(s.fm, 0, 1, 0), noise: num(s.noise, 0, 1, 0), mono: s.mono ? 1 : 0, glide: num(s.glide, 0, .6, 0), a: num(s.a, .001, 3, .005), d: num(s.d, .01, 4, .2), s: num(s.s, 0, 1, .7), r: num(s.r, .01, 5, .15), ft: pickOf(s.ft, ['lowpass', 'highpass', 'bandpass'], 'lowpass'), fc: num(s.fc, 40, 18000, 18000), fq: num(s.fq, .1, 18, .7), fe: num(s.fe, -1, 1, 0), fd: num(s.fd, .01, 3, .3), fs: num(s.fs, 0, 1, 0), lw: pickOf(s.lw, W.slice(0, 4), 'sine'), lr: Math.round(num(s.lr, 0, 7, 2)), lp: num(s.lp, 0, 1200, 0), lf: num(s.lf, 0, 1, 0), lv: num(s.lv, 0, 1, 0), vol: num(s.vol, 0, 1.2, .7), pan: num(s.pan, -1, 1, 0), mu: s.mu ? 1 : 0, so: s.so ? 1 : 0, fx: cFx(s.fx) };
  };

  // ================= the project, laid out like a studio: channels, inserts, patterns, clips =================
  // name, settings with their starting values. "pre" effects work on the recording itself, before the mixer.
  E.FX = {
    eq: { n: 'Parametric EQ', p: { hp: 20, lo: 0, mid: 0, mf: 1600, hi: 0, lp: 20000 } }, comp: { n: 'Compressor', p: { amt: .5 } }, limit: { n: 'Limiter', p: { gain: 0 } }, dist: { n: 'Distortion', p: { amt: .4, t: 'soft' } }, crush: { n: 'Bitcrusher', p: { amt: .4 } }, filt: { n: 'Filter', p: { t: 'lowpass', fc: 2000, fq: 1 } },
    chor: { n: 'Chorus', p: { amt: .5, rate: .7 } }, dbl: { n: 'Doubler', p: { amt: .6 } }, delay: { n: 'Delay', p: { amt: .3, dT: 3, dF: .35 } }, verb: { n: 'Reverb', p: { amt: .3, room: 1.8 } }, wide: { n: 'Stereo width', p: { w: 1.4 } },
    tune: { n: 'Auto-tune', pre: 1, p: { tune: 1, speed: .8, shift: 0, size: 0 } }, gate: { n: 'Noise gate', pre: 1, p: { gate: .3 } }, ess: { n: 'De-esser', pre: 1, p: { ess: .4 } }
  };
  var LIM = { hp: [20, 2000], lp: [200, 20000], lo: [-18, 18], mid: [-18, 18], hi: [-18, 18], mf: [150, 9000], amt: [0, 1], gain: [0, 18], fc: [40, 18000], fq: [.1, 18], rate: [.1, 8], dT: [1, 16], dF: [0, .95], room: [.3, 6], w: [0, 2], tune: [0, 1], speed: [0, 1], shift: [-12, 12], size: [-6, 6], gate: [0, 1], ess: [0, 1] };
  E.INS = 16; E.VOC = 12; E.TRK = 64; E.CHS = 64; E.PATS = 250; E.NOTES = 4000;
  E.slot = function (k, o) { var z = { k: k, on: 1, mix: 1 }, d = E.FX[k].p, q; for (q in d) z[q] = o && o[q] !== undefined ? o[q] : d[q]; return z; };
  E.ins = function (i) { return { n: i === 0 ? 'Master' : i >= E.VOC && i < E.VOC + 5 ? ['Main 1', 'Main 2', 'Main 3', 'Adlib 1', 'Adlib 2'][i - E.VOC] : 'Insert ' + i, vol: .8, pan: 0, mu: 0, so: 0, fx: [] }; };
  E.drumCh = function (q, ins) { var d = E.cleanKit([q])[0], c = { k: 'drum', n: d.n, vol: d.vol, pan: d.pan, mu: 0, ins: ins || 0, d: d }; return c; };
  E.synCh = function (y, ins) { var z = E.cleanSynth(y), c = { k: 'synth', n: z.n, vol: z.vol, pan: z.pan, mu: 0, ins: ins || 0, y: z }; return c; };
  E.pat = function (n, chs) { var t = []; while (t.length < chs) t.push([]); return { n: n, len: 16, t: t }; };
  E.fresh = function () {
    var k = E.KITS.Ghosttown(), p = { v: 2, id: E.uid(), name: 'New song', bpm: 140, swing: 0, key: 0, scale: 'minor', ch: [k[0], k[3], k[4], k[2]].map(function (q, i) { return E.drumCh(q, i + 1); }), ins: [], pats: [E.pat('Pattern 1', 4)], clips: [], trk: [] }, i; p.ch[2].n = 'Hat';
    for (i = 0; i <= E.INS; i++) p.ins.push(E.ins(i)); p.ins[0].fx.push(E.slot('limit', { gain: 3 })); p.ch.forEach(function (c) { p.ins[c.ins].n = c.n; }); for (i = E.VOC; i < E.VOC + 5; i++) { p.ins[i].fx = [E.slot('gate', { gate: .2 }), E.slot('eq', { hp: i < E.VOC + 3 ? 90 : 200, hi: 2 }), E.slot('comp')]; if (i > E.VOC) p.ins[i].pan = [0, -.35, .35, -.5, .5][i - E.VOC]; }
    for (i = 0; i < E.TRK; i++) p.trk.push({ n: '', mu: 0 }); return p;
  };
  // Every pattern is as long as its notes need, rounded up to a bar.
  E.plen = function (q) { var m = q.len || 16; q.t.forEach(function (l) { l.forEach(function (n) { if (n[0] + Math.min(n[1], 1) > m) m = n[0] + Math.min(n[1], 1); }); }); return Math.ceil(m / 16 - 1e-6) * 16; };
  // Turns a project from version 1.6 or 1.7 into the new layout. It should sound the same.
  E.fxOf = function (f, room) { var l = []; if (f.hp > 25 || f.lo || f.mid || f.hi) l.push(E.slot('eq', { hp: f.hp, lo: f.lo, mid: f.mid, hi: f.hi })); if (f.comp) l.push(E.slot('comp', { amt: f.comp })); if (f.drive) l.push(E.slot('dist', { amt: f.drive, t: f.dt })); if (f.crush) l.push(E.slot('crush', { amt: f.crush })); if (f.cho) l.push(E.slot('chor', { amt: f.cho })); if (f.dbl) l.push(E.slot('dbl', { amt: f.dbl })); if (f.del) l.push(E.slot('delay', { amt: f.del, dT: f.dT, dF: f.dF })); if (f.rev) l.push(E.slot('verb', { amt: f.rev, room: room })); return l; };
  E.vchain = function (n) { var c = E.CHAINS[n], v = c[0], l = []; if (v.gate) l.push(E.slot('gate', { gate: v.gate })); if (v.tune || v.shift || v.size) l.push(E.slot('tune', { tune: v.tune, speed: v.speed, shift: v.shift, size: v.size })); if (v.ess) l.push(E.slot('ess', { ess: v.ess })); return l.concat(E.fxOf(fx(c[1]), 1.8)).slice(0, 8); };
  E.upgrade = function (o) {
    var p = E.fresh(), f2 = E.fxOf, room = o.master.room;
    p.id = o.id; p.name = o.name; p.bpm = o.bpm; p.swing = o.swing; p.key = o.key; p.scale = o.scale; p.ch = []; for (var i = 1; i < E.VOC; i++) p.ins[i] = E.ins(i);
    p.ins[0].vol = Math.min(1.2, o.master.vol); p.ins[0].fx = []; if (o.master.lo || o.master.hi) p.ins[0].fx.push(E.slot('eq', { lo: o.master.lo, hi: o.master.hi })); if (o.master.glue) p.ins[0].fx.push(E.slot('comp', { amt: o.master.glue * .6 })); p.ins[0].fx.push(E.slot('limit', { gain: +(20 * Math.log(1 + o.master.loud * 1.6) / Math.LN10).toFixed(1) }));
    o.kit.forEach(function (q) { var c = E.drumCh(q, 1); c.mu = q.mu ? 1 : 0; p.ch.push(c); }); p.ins[1] = { n: 'Drums', vol: o.drum.vol, pan: o.drum.pan, mu: o.drum.mu ? 1 : 0, so: o.drum.so ? 1 : 0, fx: f2(o.drum.fx, room) };
    o.synths.forEach(function (y, i) { var c = E.synCh(y, i + 2); c.vol = 1; c.pan = 0; p.ch.push(c); p.ins[i + 2] = { n: y.n, vol: y.vol, pan: y.pan, mu: y.mu ? 1 : 0, so: y.so ? 1 : 0, fx: f2(y.fx, room) }; });
    o.vox.forEach(function (v, i) { var l = []; if (v.gate) l.push(E.slot('gate', { gate: v.gate })); if (v.tune || v.shift || v.size) l.push(E.slot('tune', { tune: v.tune, speed: v.speed, shift: v.shift, size: v.size })); if (v.ess) l.push(E.slot('ess', { ess: v.ess })); p.ins[E.VOC + i] = { n: E.VOX[i], vol: v.vol, pan: v.pan, mu: v.mu ? 1 : 0, so: v.so ? 1 : 0, fx: l.concat(f2(v.fx, room)).slice(0, 8) }; });
    p.pats = o.pats.map(function (q) { var t = q.d.map(function (row) { var l = []; for (var s = 0; s < row.length; s++) { var v = +row[s]; if (!v) continue; if (v < 3) l.push([s, 1, 60, v === 2 ? .45 : 1]); else for (var r = 0; r < v - 1; r++) l.push([s + r / (v - 1), 1 / (v - 1), 60, +(.7 + .3 * r / (v - 1)).toFixed(3)]); } return l; }); return { n: q.n, len: q.bars * 16, t: t.concat(q.t) }; });
    p.clips = []; o.arr.forEach(function (b) { p.clips.push({ i: E.uid(), tr: b.tr, at: b.at, len: b.len, p: b.p, o: 0, mu: 0 }); if (b.m.length) { var q = E.copy(p.pats[b.p]), k = b.m.slice().sort().join(), nm = p.pats[b.p].n + ' (' + b.m.length + ' off)', at = -1; p.pats.forEach(function (z, i) { if (z._k === b.p + k) at = i; }); if (at < 0) { b.m.forEach(function (m) { if (m === 'd') for (var i = 0; i < 8; i++) q.t[i] = []; else q.t[8 + +m[1]] = []; }); q.n = nm.slice(0, 40); q._k = b.p + k; p.pats.push(q); at = p.pats.length - 1; } p.clips[p.clips.length - 1].p = at; } }); p.pats.forEach(function (z) { delete z._k; });
    o.vox.forEach(function (v, i) { v.clips.forEach(function (c) { p.clips.push({ i: E.uid(), tr: E.TRACKS + i, at: c.at, len: c.len, a: c.a, off: c.off, ins: E.VOC + i, g: c.g, fi: c.fi, fo: c.fo, mu: 0, n: E.VOX[i] }); }); }); E.VOX.forEach(function (n, i) { p.trk[E.TRACKS + i].n = n; }); return p;
  };
  E.clean = function (p) {
    if (!p || typeof p !== 'object' || !Array.isArray(p.pats)) throw new Error('That isn\'t a Studio project.'); if (p.v !== 2) return E.upgrade(E.clean1(p));
    var arr = function (a, n) { return (Array.isArray(a) ? a : []).slice(0, n); }, id = function (v) { return /^[a-z0-9]{6,24}$/.test(v) ? v : null; }, z = { v: 2, id: id(p.id) || E.uid(), name: str(p.name, 60, 'Song'), bpm: +num(p.bpm, 40, 300, 140).toFixed(3), swing: num(p.swing, 0, .6, 0), key: Math.round(num(p.key, 0, 11, 0)), scale: E.SCALES[p.scale] ? p.scale : 'minor' };
    z.ch = arr(p.ch, E.CHS).filter(Boolean).map(function (c) { var o = { k: c.k === 'synth' ? 'synth' : 'drum', n: str(c.n, 24, 'Channel'), vol: num(c.vol, 0, 1.2, .8), pan: num(c.pan, -1, 1, 0), mu: c.mu ? 1 : 0, ins: Math.round(num(c.ins, 0, E.INS, 0)) }; if (o.k === 'synth') o.y = E.cleanSynth(c.y); else o.d = E.cleanKit([c.d])[0]; return o; }); if (!z.ch.length) z.ch = E.fresh().ch;
    z.ins = []; for (var i = 0; i <= E.INS; i++) { var q = arr(p.ins, 17)[i] || E.ins(i); z.ins.push({ n: str(q.n, 24, 'Insert ' + i), vol: num(q.vol, 0, 1.2, .8), pan: num(q.pan, -1, 1, 0), mu: q.mu ? 1 : 0, so: q.so ? 1 : 0, fx: arr(q.fx, 8).filter(function (f) { return f && Object.prototype.hasOwnProperty.call(E.FX, f.k); }).map(function (f) { var o = E.slot(f.k); o.on = f.on ? 1 : 0; o.mix = num(f.mix, 0, 1, 1); Object.keys(E.FX[f.k].p).forEach(function (n) { if (n === 't') o.t = pickOf(f.t, f.k === 'filt' ? ['lowpass', 'highpass', 'bandpass'] : ['soft', 'hard', 'fold'], o.t); else o[n] = num(f[n], LIM[n][0], LIM[n][1], o[n]); }); return o; }) }); }
    z.pats = arr(p.pats, E.PATS).filter(Boolean).map(function (q, i) { var t = arr(q.t, E.CHS); return { n: str(q.n, 40, 'Pattern ' + (i + 1)), len: Math.round(num(q.len, 16, 1024, 16) / 16) * 16, t: z.ch.map(function (_, k) { return arr(t[k], E.NOTES).filter(Array.isArray).map(function (v) { var n = [num(v[0], 0, 1023, 0), num(v[1], .05, 1024, 1), Math.round(num(v[2], 0, 131, 60)), num(v[3], .01, 1, .8)]; if (v[4]) n.push(1); return n; }); }) }; }); if (!z.pats.length) z.pats = [E.pat('Pattern 1', z.ch.length)];
    z.clips = arr(p.clips, 3000).filter(function (c) { return c && (c.a ? id(c.a) : z.pats[c.p]); }).map(function (c) { var o = { i: E.uid(), tr: Math.round(num(c.tr, 0, E.TRK - 1, 0)), at: num(c.at, 0, 20000, 0), mu: c.mu ? 1 : 0 }; if (c.a) { o.a = c.a; o.len = num(c.len, .02, 900, 1); o.off = num(c.off, 0, 900, 0); o.ins = Math.round(num(c.ins, 0, E.INS, 0)); o.g = num(c.g, 0, 2, 1); o.fi = num(c.fi, 0, 5, .01); o.fo = num(c.fo, 0, 5, .03); o.n = str(c.n, 40, 'Audio'); } else { o.p = +c.p; o.len = num(c.len, .25, 8192, 16); o.o = num(c.o, 0, 8192, 0); } return o; });
    z.trk = []; for (i = 0; i < E.TRK; i++) { q = arr(p.trk, E.TRK)[i] || {}; z.trk.push({ n: str(q.n, 24, ''), mu: q.mu ? 1 : 0 }); } return z;
  };

  // ================= shared sound material =================
  function rnd(seed) { return function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; }; }
  var bufs = {};
  function noise(c) { var k = 'n' + c.sampleRate; if (bufs[k]) return bufs[k]; var b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0), r = rnd(7); for (var i = 0; i < d.length; i++) d[i] = r(); return bufs[k] = b; }
  function metal(c) { var k = 'm' + c.sampleRate; if (bufs[k]) return bufs[k]; var b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0), f = [205.3, 304.4, 369.6, 522.7, 540, 800], r = rnd(3); for (var i = 0; i < d.length; i++) { var v = 0; for (var j = 0; j < 6; j++) v += (i * f[j] * 1.9 / c.sampleRate) % 1 < .5 ? 1 : -1; d[i] = v / 9 + r() * .3; } return bufs[k] = b; }
  function room(c, sec) { var k = 'r' + sec.toFixed(1) + c.sampleRate; if (bufs[k]) return bufs[k]; var n = Math.floor(sec * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate); for (var ch = 0; ch < 2; ch++) { var d = b.getChannelData(ch), r = rnd(11 + ch * 97), lp = 0, pre = Math.floor(.012 * c.sampleRate); for (var i = pre; i < n; i++) { var x = i / n; lp += (r() - lp) * (.75 - .6 * x); d[i] = lp * Math.pow(1 - x, 2.4); } } return bufs[k] = b; }
  var curves = {};
  function curve(t, a) { var k = t + a.toFixed(2); if (curves[k]) return curves[k]; var n = 2048, v = new Float32Array(n), g = 1 + a * a * 30, i, x; for (i = 0; i < n; i++) { x = (i / (n - 1) * 2 - 1); v[i] = t === 'fold' ? Math.sin(x * (1 + a * 7) * 1.5708) * .85 : t === 'hard' ? cl(x * g, -1, 1) * .8 + Math.tanh(x * g) * .1 : t === 'crush' ? Math.round(x * Math.pow(2, 7 - a * 5.6)) / Math.pow(2, 7 - a * 5.6) : t === 'clip' ? (Math.abs(x) < .6 ? x : (x < 0 ? -1 : 1) * (.6 + .38 * Math.tanh((Math.abs(x) - .6) / .38))) : Math.tanh(x * g) / Math.tanh(g) * (1 - a * .35); } return curves[k] = v; }
  function shaper(c, t, a) { var w = c.createWaveShaper(); w.curve = curve(t, a); if (t !== 'crush') w.oversample = '2x'; return w; }
  function gain(c, v) { var g = c.createGain(); g.gain.value = v; return g; }
  function panner(c, v) { if (!c.createStereoPanner) return gain(c, 1); var p = c.createStereoPanner(); p.pan.value = v; return p; }
  function eq(c, t, f, g, q) { var b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; if (g !== null) b.gain.value = g; if (q) b.Q.value = q; return b; }
  var waves = typeof WeakMap === 'function' ? new WeakMap() : null;
  function drawn(c, cw) {
    var m = waves && waves.get(c), k = cw.join(); if (!m) { m = {}; if (waves) waves.set(c, m); } if (m[k]) return m[k];
    var H = 32, re = new Float32Array(H), im = new Float32Array(H), n = cw.length; for (var h = 1; h < H; h++) for (var i = 0; i < n; i++) { re[h] += cw[i] * Math.cos(6.28318 * h * i / n) * 2 / n; im[h] += cw[i] * Math.sin(6.28318 * h * i / n) * 2 / n; }
    return m[k] = c.createPeriodicWave(re, im);
  }

  // ================= effects =================
  // Each one gets (context, settings, step length, add) and returns its first and last node.
  var LAT = .006; // how far ahead the browser's compressor looks
  function wob(c, add, hzv, amt, param, type) { var o = add(c.createOscillator(), 1), g = add(gain(c, amt)); if (type) o.type = type; o.frequency.value = hzv; o.connect(g); if (param) g.connect(param); o.start(); return g; }
  function row(l) { for (var i = 1; i < l.length; i++) l[i - 1].connect(l[i]); return [l[0], l[l.length - 1]]; }
  var MAKE = {
    eq: function (c, f, sd, add) { var l = [add(gain(c, 1))]; if (f.hp > 25) l.push(add(eq(c, 'highpass', f.hp, null, .7))); if (f.lo) l.push(add(eq(c, 'lowshelf', 180, f.lo))); if (f.mid) l.push(add(eq(c, 'peaking', f.mf, f.mid, .8))); if (f.hi) l.push(add(eq(c, 'highshelf', 5500, f.hi))); if (f.lp < 19000) l.push(add(eq(c, 'lowpass', f.lp, null, .7))); return row(l); },
    comp: function (c, f, sd, add) { var k = add(c.createDynamicsCompressor()); k.threshold.value = -8 - 26 * f.amt; k.ratio.value = 2 + 6 * f.amt; k.knee.value = 8; k.attack.value = .004; k.release.value = .14; return [k, k]; },
    limit: function (c, f, sd, add) { var g = add(gain(c, db(f.gain))), l = add(c.createDynamicsCompressor()); l.threshold.value = -4; l.knee.value = 2; l.ratio.value = 20; l.attack.value = .001; l.release.value = .09; return row([g, l, add(gain(c, .82))]); },
    dist: function (c, f, sd, add) { return row([add(gain(c, 1 + f.amt * 1.5)), add(shaper(c, f.t, f.amt)), add(gain(c, .8 - f.amt * .25))]); },
    crush: function (c, f, sd, add) { var w = add(shaper(c, 'crush', f.amt)); return [w, w]; },
    filt: function (c, f, sd, add) { var w = add(eq(c, f.t, f.fc, null, f.fq)); return [w, w]; },
    chor: function (c, f, sd, add) { var i = add(gain(c, 1)), o = add(gain(c, 1)), d = add(c.createDelay(.1)), w = add(gain(c, f.amt * .8)); d.delayTime.value = .018; wob(c, add, f.rate, .0045, d.delayTime); i.connect(o); i.connect(d); d.connect(w); w.connect(o); return [i, o]; },
    dbl: function (c, f, sd, add) { var i = add(gain(c, 1)), o = add(gain(c, 1)); i.connect(o); [[.017, -.85, .23], [.029, .85, .31]].forEach(function (q) { var d = add(c.createDelay(.1)), g = add(gain(c, f.amt * .7)), p = add(panner(c, q[1])); d.delayTime.value = q[0]; wob(c, add, q[2], .0018, d.delayTime); i.connect(d); d.connect(g); g.connect(p); p.connect(o); }); return [i, o]; },
    delay: function (c, f, sd, add) { var i = add(gain(c, 1)), o = add(gain(c, 1)), d = add(c.createDelay(4)), fb = add(gain(c, f.dF)), t = add(eq(c, 'bandpass', 1400, null, .35)), w = add(gain(c, f.amt)); d.delayTime.value = Math.min(3.9, f.dT * sd); i.connect(o); i.connect(d); d.connect(t); t.connect(fb); fb.connect(d); t.connect(w); w.connect(o); return [i, o]; },
    verb: function (c, f, sd, add) { var i = add(gain(c, 1)), o = add(gain(c, 1)), r = add(c.createConvolver()), w = add(gain(c, f.amt)); r.buffer = room(c, f.room); i.connect(o); i.connect(r); r.connect(w); w.connect(o); return [i, o]; },
    wide: function (c, f, sd, add) { var s = add(c.createChannelSplitter(2)), m = add(c.createChannelMerger(2)), i = add(gain(c, 1)), a = (1 + f.w) / 2, b = (1 - f.w) / 2; i.channelCount = 2; i.channelCountMode = 'explicit'; i.connect(s); [[0, 0, a], [1, 1, a], [0, 1, b], [1, 0, b]].forEach(function (q) { var g = add(gain(c, q[2])); s.connect(g, q[0]); g.connect(m, 0, q[1]); }); return [i, m]; }
  };
  function late(t) { return t.fx.reduce(function (a, f) { return a + (f.on && (f.k === 'comp' || f.k === 'limit') ? LAT : 0); }, 0); }
  // One mixer insert: its effect slots in order, then fader and pan. wait: extra delay so every insert lines up.
  function Insert(c, t, out, sd, live, wait) {
    var all = this.all = [], runs = this.runs = [], at; function add(n, run) { all.push(n); if (run) runs.push(n); return n; }
    at = this.input = add(gain(c, 1)); this.wait = wait;
    t.fx.forEach(function (f) { if (!f.on || !MAKE[f.k]) return; var u = MAKE[f.k](c, f, sd, add), end; if (f.mix < .995) { end = add(gain(c, 1)); var dry = add(gain(c, 1 - f.mix)), wet = add(gain(c, f.mix)), from = at; if (f.k === 'comp' || f.k === 'limit') { var d = add(c.createDelay(.1)); d.delayTime.value = LAT; at.connect(d); from = d; } from.connect(dry); dry.connect(end); u[1].connect(wet); wet.connect(end); } else end = u[1]; at.connect(u[0]); at = end; });
    if (wait > .0005) { var w = add(c.createDelay(.2)); w.delayTime.value = wait; at.connect(w); at = w; }
    this.vol = add(gain(c, t.vol * 1.0625)); at.connect(this.vol); this.pan = add(panner(c, t.pan)); this.vol.connect(this.pan); this.pan.connect(out); if (live) { this.meter = add(c.createAnalyser()); this.meter.fftSize = 512; this.pan.connect(this.meter); }
  }
  Insert.prototype.kill = function () { this.runs.forEach(function (o) { try { o.stop(); } catch (e) { } }); this.all.forEach(function (n) { try { n.disconnect(); } catch (e) { } }); };

  // ================= the whole studio =================
  // p: project, src(id): AudioBuffer for a recorded or loaded sound, clip(clip, insert): buffer for an audio clip
  function Rig(c, p, src, clip, live) { this.c = c; this.src = src; this.clip = clip; this.live = live; this.on = []; this.vx = []; this.ins = []; this.cs = []; this.chok = {}; this.load(p); }
  Rig.prototype.load = function (p) {
    var c = this.c, i; this.p = p; this.sd = 60 / p.bpm / 4; if (this.head) this.close(); this.bus = gain(c, 1); this.head = shaper(c, 'clip', 0); this.bus.connect(this.head); this.head.connect(c.destination); this.rev = c.createConvolver(); this.rev.buffer = room(c, 1.8); this.ins = []; this.cs = [];
    if (this.live) { this.meter = c.createAnalyser(); this.meter.fftSize = 1024; this.head.connect(this.meter); }
    for (i = 0; i < p.ins.length; i++) this.insert(i); this.revG = gain(c, 1); this.rev.connect(this.revG); this.revG.connect(this.ins[0].input); for (i = 0; i < p.ch.length; i++) this.chan(i); this.mutes();
  };
  Rig.prototype.close = function () { this.ins.concat(this.cs).forEach(function (q) { q.kill(); }); try { this.head.disconnect(); this.bus.disconnect(); this.rev.disconnect(); this.revG.disconnect(); } catch (e) { } this.head = null; };
  Rig.prototype.longest = function () { return this.p.ins.reduce(function (a, t, i) { return i ? Math.max(a, late(t)) : a; }, 0); };
  Rig.prototype.insert = function (k) { var old = this.ins[k], t = this.p.ins[k], me = this, L = this.longest(); if (!this.live && k && !this.p.ch.some(function (q) { return q.ins === k; }) && !this.p.clips.some(function (q) { return q.a && q.ins === k; })) t = { vol: 0, pan: 0, fx: [] }; this.ins[k] = new Insert(this.c, t, k ? this.ins[0].input : this.bus, this.sd, this.live, k ? L - late(t) : 0); if (old) { this.ins.forEach(function (q, j) { if (j && j !== k && Math.abs(q.wait - (L - late(me.p.ins[j]))) > .001) me.redo = 1; }); if (this.redo) { this.redo = 0; var o2 = this.ins.slice(1); for (var j = 1; j < this.ins.length; j++) if (j !== k) { this.ins[j] = new Insert(this.c, this.p.ins[j], this.ins[0].input, this.sd, this.live, L - late(this.p.ins[j])); } o2.forEach(function (q, j) { if (j + 1 !== k) setTimeout(function () { q.kill(); }, 60); }); } if (!k) { this.ins.slice(1).forEach(function (q) { q.pan.disconnect(); q.pan.connect(me.ins[0].input); if (q.meter) q.pan.connect(q.meter); }); this.revG.disconnect(); this.revG.connect(this.ins[0].input); } this.cs.forEach(function (q, i) { q.route(me.ins[me.p.ch[i].ins].input); }); this.mutes(); if (this.vz !== undefined) this.vocals(); setTimeout(function () { old.kill(); }, 60); } };
  // One channel: its own level and pan on the way to its insert.
  Rig.prototype.chan = function (i) {
    var c = this.c, t = this.p.ch[i], old = this.cs[i], me = this, l = [], runs = [], a = gain(c, 1), at = a, v = gain(c, t.vol), pn = panner(c, t.pan), o = { input: a, vol: v, pan: pn }; l.push(a, v, pn); function add(n, r) { l.push(n); if (r) runs.push(n); return n; }
    if (t.k === 'synth') { var y = t.y, rate = 1 / (E.DIV[y.lr][0] * this.sd); if (y.lp) o.lfoP = wob(c, add, rate, y.lp, null, y.lw); if (y.lf) o.lfoF = wob(c, add, rate, y.lf * 3600, null, y.lw); if (y.lv) { var tr = add(gain(c, 1 - y.lv / 2)); at.connect(tr); at = tr; wob(c, add, rate, y.lv / 2, tr.gain, y.lw); } }
    else if (t.d.drive) { var g = add(gain(c, 1 + t.d.drive * 2)), w = add(shaper(c, 'soft', t.d.drive)); at.connect(g); g.connect(w); at = w; }
    at.connect(v); v.connect(pn); if (t.k === 'drum' && t.d.rev) { var s = add(gain(c, t.d.rev)); pn.connect(s); s.connect(this.rev); }
    o.route = function (to) { if (o.to) try { pn.disconnect(o.to); } catch (e) { } o.to = to; pn.connect(to); }; o.route(this.ins[t.ins].input); o.kill = function () { runs.forEach(function (q) { try { q.stop(); } catch (e) { } }); l.forEach(function (n) { n.disconnect(); }); }; this.cs[i] = o; if (old) { this.mutes(); setTimeout(function () { old.kill(); }, 1500); }
  };
  Rig.prototype.mutes = function () { var p = this.p, me = this, so = p.ins.some(function (t, i) { return i && t.so; }); p.ins.forEach(function (t, i) { var q = me.ins[i]; if (!q) return; q.vol.gain.value = t.mu || (i && so && !t.so) ? 0 : t.vol * 1.0625; if (q.pan.pan) q.pan.pan.value = t.pan; }); p.ch.forEach(function (t, i) { var q = me.cs[i]; if (!q) return; q.vol.gain.value = t.mu ? 0 : t.vol; if (q.pan.pan) q.pan.pan.value = t.pan; }); };
  Rig.prototype.keep = function (g, end) { if (this.live) { this.on.push({ g: g, end: end }); if (this.on.length > 80) { var n = this.c.currentTime; this.on = this.on.filter(function (q) { return q.end > n; }); } } };
  Rig.prototype.hit = function (i, n, t, dur, vel, from, held) { var c = this.p.ch[i]; if (!c || !this.cs[i]) return null; if (c.k === 'drum') { this.drum(i, t, vel, n - 60); return null; } return this.note(i, n, t, dur, vel, from, held); };

  Rig.prototype.drum = function (i, t, vel, up) {
    var c = this.c, q = this.p.ch[i].d, g = c.createGain(), end, f = Math.pow(2, (q.tune + (up || 0)) / 12), src = [], me = this; g.connect(this.cs[i].input); if (t < c.currentTime) t = c.currentTime;
    function env(n, v, len) { n.gain.setValueAtTime(Math.max(.0001, v), t); n.gain.exponentialRampToValueAtTime(.0005, t + len); }
    function tone(type, f0, f1, sweep, v, len, to) { var o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + sweep); env(e, v, len); o.connect(e); e.connect(to || g); o.start(t); o.stop(t + len + .02); src.push(o); end = Math.max(end || 0, t + len); }
    function hiss(b, type, fr, qv, v, len, at) { var s = c.createBufferSource(), e = c.createGain(), w = c.createBiquadFilter(), t0 = t + (at || 0); s.buffer = b; s.loop = true; w.type = type; w.frequency.value = Math.min(fr, c.sampleRate * .45); w.Q.value = qv; e.gain.setValueAtTime(.0001, t); e.gain.setValueAtTime(v, t0); e.gain.exponentialRampToValueAtTime(.0005, t0 + len); s.connect(w); w.connect(e); e.connect(g); s.start(t0, (i * .13) % 1); s.stop(t0 + len + .02); src.push(s); end = Math.max(end || 0, t0 + len); }
    var D = q.dec, T = q.tone, S = q.snap, k = q.k; g.gain.value = vel;
    if (k === 'kick') { tone('sine', (140 + 260 * S) * f, (42 + 14 * T) * f, .05 + .05 * (1 - S), 1, .1 + D * .7); hiss(noise(c), 'highpass', 2500, .5, S * .35, .012); }
    else if (k === 'sub') { tone('sine', (90 + 90 * S) * f, (36 + 12 * T) * f, .06, 1, .3 + D * 2.2); }
    else if (k === 'snare') { tone('triangle', 330 * f, 185 * f, .03, .7, .07 + D * .2); hiss(noise(c), 'bandpass', (1400 + 3200 * T) * f, .6, .9 + S * 1.3, .06 + D * .35); }
    else if (k === 'clap') { [0, .011, .023].forEach(function (a) { hiss(noise(c), 'bandpass', (900 + 1300 * T) * f, 1.4, 2.2, .022, a); }); hiss(noise(c), 'bandpass', (900 + 1300 * T) * f, 1, 2, .06 + D * .35, .032); }
    else if (k === 'rim') { tone('square', 1700 * f, 1700 * f, .01, .35, .02 + D * .04); tone('triangle', 480 * f, 440 * f, .02, .7, .02 + D * .08); }
    else if (k === 'hat') { hiss(metal(c), 'highpass', (5200 + 4500 * T) * f, .8, 3, .025 + D * .12); }
    else if (k === 'ohat') { hiss(metal(c), 'highpass', (4600 + 4500 * T) * f, .8, 2.2, .12 + D * .8); }
    else if (k === 'crash') { hiss(metal(c), 'highpass', (2200 + 4000 * T) * f, .5, 1.3, .5 + D * 2.4); hiss(noise(c), 'highpass', (4000 + 3000 * T) * f, .5, .7, .3 + D * 1.6); }
    else if (k === 'tom') { tone('sine', 190 * f, 88 * f, .12, 1, .12 + D * .6); hiss(noise(c), 'bandpass', 700 * f, .8, S * .3, .04); }
    else if (k === 'bell') { var bp = eq(c, 'bandpass', 900 * f, null, 1 + T * 3); bp.connect(g); tone('square', 540 * f, 540 * f, .1, 1.4, .05 + D * .6, bp); tone('square', 800 * f, 800 * f, .1, 1.2, .05 + D * .6, bp); }
    else if (k === 'zap') { tone('sawtooth', (1800 + 4000 * T) * f, 60 * f, .05 + D * .25, .7, .06 + D * .4); }
    else if (k === 'noise') { hiss(noise(c), T > .5 ? 'highpass' : 'lowpass', T > .5 ? 400 + (T - .5) * 9000 : 700 + T * 9000, .8 + S * 4, .8, .03 + D * 1.2); }
    else { var b = q.a && this.src(q.a, q.rv); if (!b) return; var s = c.createBufferSource(), a0 = (q.rv ? 1 - q.en : q.st) * b.duration, len = Math.max(.01, (q.en - q.st) * b.duration), real = len / f * (.05 + Math.min(1, D * 1.9)); real = D >= .5 ? len / f : Math.max(.02, real); s.buffer = b; s.playbackRate.value = f; g.gain.setValueAtTime(vel, t); g.gain.setValueAtTime(vel, t + Math.max(0, real - .012)); g.gain.linearRampToValueAtTime(0, t + real); var lpq = eq(c, 'lowpass', 600 * Math.pow(30, Math.min(1, T * 2)), null, .5); s.connect(T < .5 ? lpq : g); lpq.connect(g); s.start(t, a0, len); src.push(s); end = t + real; }
    if (/hat/.test(k)) { if (this.chok[0]) try { this.chok[0].gain.setTargetAtTime(0, t, .006); } catch (e) { } this.chok[0] = k === 'ohat' ? g : null; }
    var last = src[src.length - 1]; if (last) last.onended = function () { setTimeout(function () { try { g.disconnect(); } catch (e) { } }, me.live ? 400 : 0); }; this.keep(g, end);
  };

  Rig.prototype.note = function (i, n, t, dur, vel, from, held) {
    var s = this.p.ch[i].y, st = this.cs[i], c = this.c, f = hz(n), g = c.createGain(), oscs = [], fl = c.createBiquadFilter(), me = this; if (!s || !st) return null; if (t < c.currentTime) t = c.currentTime;
    fl.type = s.ft; fl.Q.value = s.fq; fl.connect(g); g.connect(st.input); if (st.lfoF) st.lfoF.connect(fl.detune);
    var base = cl(s.fc, 30, c.sampleRate * .45), pk = cl(base * Math.pow(2, s.fe * 6), 30, c.sampleRate * .45), su = cl(base * Math.pow(2, s.fe * 6 * s.fs), 30, c.sampleRate * .45);
    if (s.fe) { fl.frequency.setValueAtTime(pk, t); fl.frequency.setTargetAtTime(su, t + .004, s.fd / 3); } else fl.frequency.value = base;
    var off = t + dur, stop = off + s.r * 1.4 + .03;
    s.o.forEach(function (o, k) {
      if (!o.vol && !(k === 1 && s.fm)) return; var nU = o.uni;
      for (var u = 0; u < nU; u++) {
        var x = c.createOscillator(), a = gain(c, o.vol * 1.1 / Math.sqrt(nU)), r = Math.pow(2, o.oct + o.semi / 12), sp = nU > 1 ? (u / (nU - 1) * 2 - 1) : 0;
        if (o.w === 'custom') x.setPeriodicWave(drawn(c, o.cw)); else x.type = o.w;
        if (from && s.glide) { x.frequency.setValueAtTime(hz(from) * r, t); x.frequency.exponentialRampToValueAtTime(f * r, t + s.glide); } else x.frequency.setValueAtTime(f * r, t);
        x.detune.value = o.cent + sp * s.spread; if (st.lfoP) st.lfoP.connect(x.detune); x.connect(a);
        if (nU > 1) { var pn = panner(c, sp * .6); a.connect(pn); pn.connect(fl); } else a.connect(fl); if (k === 1) oscs.mod = oscs.mod || x; if (k === 0) (oscs.car = oscs.car || []).push(x); oscs.push(x); x.start(t);
      }
    });
    if (s.fm && oscs.mod && oscs.car) { var mg = c.createGain(); mg.gain.setValueAtTime(s.fm * f * 6, t); mg.gain.setTargetAtTime(s.fm * f * 6 * Math.max(.15, s.s), t, s.d / 2); oscs.mod.connect(mg); oscs.car.forEach(function (x) { mg.connect(x.frequency); }); }
    if (s.noise) { var ns = c.createBufferSource(), ng = gain(c, s.noise * .4); ns.buffer = noise(c); ns.loop = true; ns.connect(ng); ng.connect(fl); ns.start(t); oscs.push(ns); }
    if (!oscs.length) return null;
    var pkv = vel * .8, A = Math.max(.001, s.a);
    g.gain.setValueAtTime(0, t);
    function rel(at) { var e = at - t, v = e < A ? pkv * e / A : pkv * (s.s + (1 - s.s) * Math.exp(-(e - A) / (s.d / 3))); g.gain.setValueAtTime(Math.max(0, v), at); g.gain.setTargetAtTime(0, at, s.r / 4); }
    if (!held && dur < A) g.gain.linearRampToValueAtTime(pkv * dur / A, off); else { g.gain.linearRampToValueAtTime(pkv, t + A); g.gain.setTargetAtTime(pkv * s.s, t + A, s.d / 3); }
    var v = { g: g, up: function () { var now = c.currentTime; if (g.gain.cancelScheduledValues) g.gain.cancelScheduledValues(now); if (now - t < A) g.gain.setTargetAtTime(0, now, s.r / 4); else rel(now); oscs.forEach(function (x) { x.stop(now + s.r * 1.4 + .03); }); } };
    if (!held) { rel(off); oscs.forEach(function (x) { x.stop(stop); }); }
    oscs[0].onended = function () { try { g.disconnect(); fl.disconnect(); if (st.lfoP) oscs.forEach(function (x) { if (x.detune) try { st.lfoP.disconnect(x.detune); } catch (e) { } }); if (st.lfoF) st.lfoF.disconnect(fl.detune); } catch (e) { } };
    this.keep(g, held ? 1e9 : stop); return v;
  };
  Rig.prototype.click = function (t, hi) { var c = this.c, o = c.createOscillator(), g = c.createGain(); o.frequency.value = hi ? 1600 : 1100; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + .06); this.keep(g, t + .06); };
  // Starts every audio clip that sounds from "step" on. zero: the clock time of step 0. until: where a loop ends. more: add to what's playing.
  Rig.prototype.vocals = function (zero, step, until, more) {
    var me = this, c = this.c; if (zero !== undefined) { this.vz = zero; this.vs = step; this.vu = until; } if (!more) { this.vx.forEach(function (s) { try { s.onended = null; s.stop(); } catch (e) { } }); this.vx = []; } if (this.vz === undefined) return;
    var from = Math.max(c.currentTime + (this.live ? .01 : 0), this.vz + this.vs * this.sd), stop = this.vu ? this.vz + this.vu * this.sd : Infinity;
    this.p.clips.forEach(function (q) {
      if (!q.a || q.mu || me.p.trk[q.tr].mu) return; var b = me.clip(q, me.p.ins[q.ins]); if (!b) return; var t0 = me.vz + q.at * me.sd, len = Math.min(q.len, b.duration - q.off), skip = Math.max(0, from - t0), e = Math.min(t0 + len, stop); if (t0 + skip >= e - .005) return;
      var s = c.createBufferSource(), g = c.createGain(), a = t0 + skip; s.buffer = b; var fi = Math.min(q.fi, len / 2), fo = Math.min(q.fo, len / 2);
      if (skip < fi) { g.gain.setValueAtTime(q.g * skip / fi, a); g.gain.linearRampToValueAtTime(q.g, t0 + fi); } else g.gain.setValueAtTime(q.g, a); if (fo > .001 && t0 + len - fo > a) { g.gain.setValueAtTime(q.g, t0 + len - fo); g.gain.linearRampToValueAtTime(0, t0 + len); }
      s.connect(g); g.connect(me.ins[q.ins].input); s.start(a, q.off + skip, e - a); me.vx.push(s);
    });
  };
  Rig.prototype.hush = function () { var n = this.c.currentTime; this.on.forEach(function (q) { if (q.end > n) try { q.g.gain.cancelScheduledValues(n); q.g.gain.setTargetAtTime(0, n, .012); } catch (e) { } }); this.on = []; this.vx.forEach(function (s) { try { s.stop(); } catch (e) { } }); this.vx = []; this.vz = undefined; };
  E.Rig = Rig;

  // ================= turning clips into a list of things to play =================
  E.end = function (p) { var sd = 60 / p.bpm / 4; return p.clips.reduce(function (a, c) { return Math.max(a, c.at + (c.a ? c.len / sd : c.len)); }, 0); };
  E.compile = function (p, clips) {
    var ev = [], sw = p.swing; function sg(s) { return Math.floor(s) % 2 ? s + sw * .66 : s; }
    clips.forEach(function (b) { if (b.a || b.mu || (p.trk[b.tr] && p.trk[b.tr].mu)) return; var q = p.pats[b.p], L = E.plen(q), o = (b.o || 0) % L, at = b.at - o; for (; at < b.at + b.len; at += L) lay(q, at, b.at, b.at + b.len); });
    function lay(q, at, a, z) {
      q.t.forEach(function (l, i) {
        var c = p.ch[i]; if (!c || c.mu) return; var mono = c.k === 'synth' && c.y.mono, prev = null, s = l.filter(function (n) { return !n[4] && at + n[0] >= a - 1e-6 && at + n[0] < z - 1e-6; }); if (mono) s.sort(function (x, y) { return x[0] - y[0] || x[2] - y[2]; });
        s.forEach(function (n, j) { var ln = Math.min(n[1], z - at - n[0]), from = 0; if (mono) { for (var k = j + 1; k < s.length; k++) if (s[k][0] > n[0]) { ln = Math.min(ln, s[k][0] - n[0]); break; } if (prev && prev[0] + prev[1] >= n[0] - .01) from = prev[2]; prev = n; } ev.push({ s: at + sg(n[0]), c: i, n: n[2], l: ln, v: n[3], f: from }); });
      });
    }
    return ev.sort(function (a, b) { return a.s - b.s; });
  };
  Rig.prototype.fire = function (ev, a, b, zero, shift) { for (var i = 0; i < ev.length; i++) { var e = ev[i]; if (e.s < a) continue; if (e.s >= b) break; this.hit(e.c, e.n, zero + (e.s + (shift || 0)) * this.sd, e.l * this.sd, e.v, e.f); } };

  // ================= rendering =================
  E.render = function (p, src, clip, o, say) {
    o = o || {}; var sd = 60 / p.bpm / 4, secs = E.end(p) * sd, tail = 2.5, sr = 44100, c, len = Math.ceil((secs + tail) * sr);
    if (secs < .5) return Promise.reject(new Error('There\'s nothing in the playlist yet. Put some patterns in it first.')); if (secs > E.MAX) return Promise.reject(new Error('Songs can be up to 5 minutes long.'));
    try { c = new OC(2, len, sr); } catch (e) { return Promise.reject(new Error('This device can\'t render a song that long. Try a shorter one.')); }
    var rig = new Rig(c, p, src, clip, false), ev = E.compile(p, p.clips), W = 1, tot = secs + tail, k; rig.vocals(0, 0);
    function win(n) { rig.fire(ev, n * W / sd, (n + 1) * W / sd, 0); }
    if (c.suspend && !/Firefox/.test(navigator.userAgent)) { win(0); win(1); for (k = 1; k * W < tot - .1; k++) (function (n) { c.suspend(n * W).then(function () { win(n + 1); if (say) say(Math.min(1, n * W / tot)); c.resume(); }); })(k); }
    else rig.fire(ev, 0, 1e9, 0);
    return new Promise(function (ok, no) { c.oncomplete = function (e) { ok(e.renderedBuffer); }; var r = c.startRendering(); if (r && r.catch) r.catch(no); });
  };
  E.MAX = 300;
  function rest() { return new Promise(function (ok) { setTimeout(ok, 0); }); }
  E.wav = function (b) {
    var n = b.length, ch = b.numberOfChannels, a = new ArrayBuffer(44 + n * ch * 2), v = new DataView(a), i, c, o = 44, d = []; function w(p, s) { for (var q = 0; q < s.length; q++) v.setUint8(p + q, s.charCodeAt(q)); }
    w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true);
    for (c = 0; c < ch; c++) d.push(b.getChannelData(c)); for (i = 0; i < n; i++) for (c = 0; c < ch; c++) { v.setInt16(o, cl(d[c][i], -1, 1) * 32767, true); o += 2; } return new Blob([a], { type: 'audio/wav' });
  };
  function lame() { if (window.lamejs) return Promise.resolve(); return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'lame.js'; s.onload = ok; s.onerror = function () { no(new Error('The MP3 maker didn\'t load. Check your connection.')); }; document.head.appendChild(s); }); }
  E.mp3 = function (b, kbps, say) {
    return lame().then(function () {
      var enc = new window.lamejs.Mp3Encoder(2, b.sampleRate, kbps), L = b.getChannelData(0), R = b.getChannelData(1), out = [], i = 0, S = 1152, l = new Int16Array(S), r = new Int16Array(S);
      function go() { var t = Date.now(); while (i < L.length && Date.now() - t < 45) { var n = Math.min(S, L.length - i); if (n < S) { l = new Int16Array(n); r = new Int16Array(n); } for (var j = 0; j < n; j++) { l[j] = cl(L[i + j], -1, 1) * 32767; r[j] = cl(R[i + j], -1, 1) * 32767; } var m = enc.encodeBuffer(l, r); if (m.length) out.push(new Uint8Array(m)); i += n; } if (say) say(i / L.length); if (i < L.length) return rest().then(go); var f = enc.flush(); if (f.length) out.push(new Uint8Array(f)); return new Blob(out, { type: 'audio/mpeg' }); }
      return go();
    });
  };

  // ================= cleaning up and tuning vocals =================
  function gateIt(x, sr, amt) { var H = Math.round(sr * .005), th = db(-62 + 34 * amt), hold = 0, g = 0, y = new Float32Array(x.length), e = 0; for (var i = 0; i < x.length; i += H) { var m = 0, n = Math.min(x.length, i + H), j; for (j = i; j < n; j++) m += x[j] * x[j]; m = Math.sqrt(m / (n - i)); e = Math.max(m, e * .8); if (e > th) hold = 26; else hold--; var want = hold > 0 ? 1 : 0, st = want > g ? .5 : .08, g1 = g + (want - g) * st; for (j = i; j < n; j++) y[j] = x[j] * (g + (g1 - g) * (j - i) / (n - i)); g = g1; } return y; }
  function essIt(x, sr, amt) { var w = Math.tan(Math.PI * 5600 / sr), k = 1 / (1 + 1.414 * w + w * w), b1 = 2 * (w * w - 1) * k, b2 = (1 - 1.414 * w + w * w) * k, x1 = 0, x2 = 0, y1 = 0, y2 = 0, y = new Float32Array(x.length), eH = 0, eA = 0, r = Math.exp(-1 / (sr * .02)); for (var i = 0; i < x.length; i++) { var h = k * (x[i] - 2 * x1 + x2) - b1 * y1 - b2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = h; eH = Math.max(Math.abs(h), eH * r); eA = Math.max(Math.abs(x[i]), eA * r); var ratio = eA > .002 ? eH / eA : 0, over = Math.max(0, ratio - .28) * 2.2; y[i] = x[i] - h * Math.min(.9, over * amt * 1.6); } return y; }
  // How high the voice is, every 10 ms. 0 means no clear note.
  E.pitch = function (x, sr) {
    var q = Math.max(1, Math.round(sr / 11025)), n = Math.floor(x.length / q), d = new Float32Array(n), i, j, r = sr / q; for (i = 0; i < n; i++) { var s = 0; for (j = 0; j < q; j++) s += x[i * q + j]; d[i] = s / q; }
    var hop = Math.round(r * .01), lo = Math.floor(r / 800), hi = Math.ceil(r / 70), win = hi, out = [], frames = Math.floor(n / hop), k = 0;
    function one(f) { var a = f * hop - win; if (a < 0 || a + win + hi >= n) return 0; var e = 0; for (var z = a; z < a + win; z += 2) e += d[z] * d[z]; if (e / win < 2e-6) return 0; var sum = 0, c = new Float32Array(hi + 1), best = 0; for (var L = 1; L <= hi; L++) { var df = 0; for (z = a; z < a + win; z++) { var v = d[z] - d[z + L]; df += v * v; } sum += df; c[L] = df * L / (sum || 1); } for (L = lo; L < hi; L++) if (c[L] < .16) { while (L + 1 < hi && c[L + 1] < c[L]) L++; best = L; break; } if (!best) return 0; var p = c[best - 1], m = c[best], u = c[best + 1], den = p - 2 * m + u; return r / (best + (den ? cl((p - u) / (2 * den), -1, 1) : 0)); }
    function go() { var t = Date.now(); while (k < frames && Date.now() - t < 40) out.push(one(k++)); if (k < frames) return rest().then(go); return out.map(function (v, i2) { var w = [out[i2 - 2], out[i2 - 1], v, out[i2 + 1], out[i2 + 2]].filter(Boolean).sort(function (a, b) { return a - b; }); return w.length < 3 ? 0 : w[Math.floor(w.length / 2)]; }); }
    return Promise.resolve().then(go);
  };
  E.near = function (f, key, scale) { var m = 69 + 12 * Math.log(f / 440) / Math.LN2, set = E.SCALES[scale][1], b = Math.round(m), i; for (i = 0; i < 12; i++) { var up = b + i, dn = b - i, a = set.indexOf(((up - key) % 12 + 12) % 12) >= 0, c = set.indexOf(((dn - key) % 12 + 12) % 12) >= 0; if (a && c) return Math.abs(up - m) < Math.abs(dn - m) ? up : dn; if (a) return up; if (c) return dn; } return b; };
  function repitch(x, sr, f0, v, key, scale) {
    var n = x.length, y = new Float32Array(n + 4096), w = new Float32Array(n + 4096), hop = sr * .01, un = sr * .006, sh = Math.pow(2, v.shift / 12), vs = Math.pow(2, v.size / 12), cur = 0, sp = 1 - Math.pow(1 - v.speed, .5) * .97, marks = [], t = 0, m = 0;
    // One mark on each cycle of the voice.
    while (t < n) { var f = f0[Math.min(f0.length - 1, Math.floor(t / hop))] || 0, T = f ? sr / f : un, c = Math.round(t); if (f) { var R = Math.floor(T * .22), bv = -9, bi = c; for (var j = Math.max(0, c - R); j < Math.min(n, c + R); j++) if (x[j] > bv) { bv = x[j]; bi = j; } c = bi; } marks.push([c, T, f]); t = c + T; }
    t = marks.length ? marks[0][0] : n;
    while (t < n) {
      while (m + 1 < marks.length && Math.abs(marks[m + 1][0] - t) <= Math.abs(marks[m][0] - t)) m++; var q = marks[m], per = q[1], step = per, ratio = 1;
      if (q[2]) { var c2 = 12 * Math.log(hz(E.near(q[2], key, scale)) / q[2]) / Math.LN2 * v.tune; cur += (c2 - cur) * sp; ratio = Math.pow(2, cur / 12) * sh; step = per / ratio; } else cur *= .9;
      var H = Math.round(per), tt = Math.round(t); for (var k = -H; k < H; k++) { var o = tt + k; if (o < 0 || o >= y.length) continue; var pos = q[0] + k * (q[2] ? vs : 1), i0 = Math.floor(pos); if (i0 < 0 || i0 + 1 >= n) continue; var win = .5 + .5 * Math.cos(Math.PI * k / H); y[o] += (x[i0] + (x[i0 + 1] - x[i0]) * (pos - i0)) * win; w[o] += win; } t += Math.max(12, step);
    }
    var z = new Float32Array(n); for (var i = 0; i < n; i++) z[i] = y[i] / Math.max(.6, w[i]); return z;
  }
  // What the recording effects on an insert add up to.
  E.voxOf = function (t) { var v = { gate: 0, ess: 0, tune: 0, speed: .7, shift: 0, size: 0 }; t.fx.forEach(function (f) { if (f.on && E.FX[f.k].pre) Object.keys(E.FX[f.k].p).forEach(function (n) { v[n] = f[n]; }); }); return v; };
  E.needs = function (v) { return v.gate > 0 || v.ess > 0 || v.tune > 0 || v.shift || v.size; };
  E.voxKey = function (v, p) { return [v.gate, v.ess, v.tune, v.tune ? v.speed : 0, v.shift, v.size, v.tune ? p.key + p.scale : ''].join('_'); };
  E.voxDo = function (x, sr, v, p, f0) { var y = x; if (v.gate) y = gateIt(y, sr, v.gate); return ((v.tune || v.shift || v.size) ? (f0 ? Promise.resolve(f0) : E.pitch(x, sr)).then(function (f) { y = repitch(y, sr, f, v, p.key, p.scale); return f; }) : Promise.resolve(f0)).then(function (f) { if (v.ess) y = essIt(y, sr, v.ess); return { d: y, f0: f }; }); };

  // ================= microphone =================
  E.mic = function (c, onData) {
    var md = navigator.mediaDevices; if (!md || !md.getUserMedia) return Promise.reject(new Error('Recording doesn\'t work in this browser. Open the app in Safari or Chrome.'));
    if (navigator.audioSession) try { navigator.audioSession.type = 'play-and-record'; } catch (e) { }
    return md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }).catch(function (e) { throw new Error(e && e.name === 'NotFoundError' ? 'No microphone found.' : 'The app isn\'t allowed to use your microphone. Turn it on in your settings and try again.'); }).then(function (st) {
      var s = c.createMediaStreamSource(st), z = gain(c, 0), node; z.connect(c.destination); function wire(n) { node = n; s.connect(n); n.connect(z); }
      function old() { var n = c.createScriptProcessor(4096, 1, 1); n.onaudioprocess = function (e) { onData(Math.round((e.playbackTime !== undefined ? e.playbackTime : c.currentTime) * c.sampleRate) - 4096, new Float32Array(e.inputBuffer.getChannelData(0))); }; wire(n); }
      var up = c.audioWorklet && window.AudioWorkletNode ? (c.t2dRec = c.t2dRec || c.audioWorklet.addModule('rec.js')).then(function () { var n = new AudioWorkletNode(c, 't2d-rec', { numberOfInputs: 1, numberOfOutputs: 1 }); n.port.onmessage = function (e) { onData(e.data.f, e.data.d); }; wire(n); }).catch(old) : Promise.resolve(old());
      return up.then(function () { return { close: function () { try { s.disconnect(); node.disconnect(); z.disconnect(); } catch (e) { } if (node.port) node.port.onmessage = null; st.getTracks().forEach(function (t) { t.stop(); }); if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) { } } }; });
    });
  };
  // Joins recorded pieces into one stretch, from frame a to frame b.
  E.join = function (l, a, b) { var o = new Float32Array(Math.max(0, b - a)); l.forEach(function (q) { var s = q.f - a, i0 = Math.max(0, -s), i1 = Math.min(q.d.length, o.length - s); if (i1 > i0) o.set(q.d.subarray(i0, i1), s + i0); }); return o; };
  // Finds how long after each click the microphone heard it.
  E.lag = function (x, sr, at) { var l = []; at.forEach(function (t) { var a = Math.round(t * sr), n = Math.round(.42 * sr), pk = 0, i, nf = 0; for (i = Math.max(0, a - Math.round(.05 * sr)); i < a; i++) nf = Math.max(nf, Math.abs(x[i] || 0)); for (i = a; i < a + n && i < x.length; i++) pk = Math.max(pk, Math.abs(x[i])); if (pk < .004 || pk < nf * 2.5) return; for (i = a; i < a + n; i++) if (Math.abs(x[i]) > pk * .4) { l.push((i - a) / sr); break; } }); if (l.length < 3) return null; l.sort(function (p, q) { return p - q; }); var m = l[Math.floor(l.length / 2)]; return l.filter(function (v) { return Math.abs(v - m) < .015; }).length >= 3 ? m : null; };

  // ================= project files =================
  E.i16 = function (f) { var o = new Int16Array(f.length); for (var i = 0; i < f.length; i++) o[i] = cl(f[i], -1, 1) * 32767; return o; };
  E.f32 = function (s) { var o = new Float32Array(s.length); for (var i = 0; i < s.length; i++) o[i] = s[i] / 32767; return o; };
  E.used = function (p) { var o = {}; if (p.v === 2) { p.clips.forEach(function (c) { if (c.a) o[c.a] = 1; }); p.ch.forEach(function (c) { if (c.d && c.d.a) o[c.d.a] = 1; }); } else { p.vox.forEach(function (v) { v.clips.forEach(function (c) { o[c.a] = 1; }); }); p.kit.forEach(function (k) { if (k.a) o[k.a] = 1; }); } return Object.keys(o); };
  E.pack = function (p, get) { var ids = E.used(p).filter(get), h = new TextEncoder().encode(JSON.stringify({ project: p, audio: ids.map(function (i) { return { id: i, sr: get(i).sr, n: get(i).d.length }; }) })), n = new Uint8Array(8 + h.length + h.length % 2); n.set([84, 50, 68, 80]); new DataView(n.buffer).setUint32(4, h.length, true); n.set(h, 8); return new Blob([n].concat(ids.map(function (i) { return get(i).d; })), { type: 'application/octet-stream' }); };
  E.unpack = function (buf) {
    var u = new Uint8Array(buf), bad = new Error('That isn\'t a Studio project file.'); if (u.length < 12 || u[0] !== 84 || u[1] !== 50 || u[2] !== 68 || u[3] !== 80) throw bad; var n = new DataView(buf).getUint32(4, true), j, at = 8 + n + n % 2; if (n > 5e6 || at > u.length) throw bad;
    try { j = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + n))); } catch (e) { throw bad; } var a = {}, map = {}; (Array.isArray(j.audio) ? j.audio : []).slice(0, 500).forEach(function (q) { var c = Math.floor(+q.n), sr = +q.sr; if (!(c >= 0) || at + c * 2 > u.length || !(sr >= 8000 && sr <= 192000) || !/^[a-z0-9]{6,24}$/.test(q.id)) throw new Error('That project file is damaged.'); var id = map[q.id] = E.uid(); a[id] = { sr: sr, d: new Int16Array(buf.slice(at, at + c * 2)) }; at += c * 2; });
    var p = E.clean(j.project); p.id = E.uid(); p.clips = p.clips.filter(function (c) { if (!c.a) return true; c.a = map[c.a]; return c.a; }); p.ch.forEach(function (c) { var k = c.d; if (k && k.a) { k.a = map[k.a]; if (!k.a) { delete k.a; if (k.k === 'sample') k.k = 'noise'; } } }); return { p: p, a: a };
  };
  E.AC = AC;
})();
