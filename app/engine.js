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
  // name: a list of effects, each with a preset name and any changes to it
  E.CHAINS = {
    'Vocal, clean': [['ngate', 0, { gate: .2 }], ['ess', 0, { ess: .3 }], ['eq', 'Vocal, clear'], ['comp', 'Vocal, steady'], ['verb', 'Vocal plate', { wet: .1 }], ['limit', 'Safety']],
    'Vocal, hard tune': [['ngate', 0, { gate: .3 }], ['tune', 'Hard'], ['ess', 0, { ess: .35 }], ['eq', 'Vocal, clear'], ['comp', 'Vocal, slammed'], ['delay', 'Vocal throw', { wet: .22 }], ['verb', 'Vocal plate', { wet: .16 }], ['limit', 'Safety']],
    'Vocal, screamed': [['ngate', 0, { gate: .35 }], ['ess', 0, { ess: .5 }], ['eq', 0, { b1: 1, f1: 130 }], ['comp', 'Vocal, slammed'], ['dist', 'Screamed vocal', { drive: 14 }], ['dess', 'Harsh vocal'], ['verb', 'Small room', { wet: .12 }], ['limit', 'Safety']],
    'Vocal, whisper': [['ngate', 0, { gate: .1 }], ['ess', 0, { ess: .6 }], ['eq', 'Vocal, clear', { g6: 5, f1: 150 }], ['comp', 'Vocal, slammed'], ['chor', 'Vocal doubler'], ['verb', 'Vocal plate', { wet: .2 }]],
    'Vocal, phone': [['ngate', 0, { gate: .3 }], ['comp', 'Vocal, slammed'], ['eq', 'Phone'], ['dist', 'Radio', { drive: 14 }]],
    'Vocal, cave': [['ngate', 0, { gate: .2 }], ['ess', 0, { ess: .3 }], ['eq', 'Vocal, clear'], ['comp', 'Vocal, steady'], ['delay', 'Quarter, dark', { wet: .3 }], ['verb', 'Dark cave']],
    'Vocal, demon': [['ngate', 0, { gate: .3 }], ['tune', 0, { tune: 0, shift: -5, size: -4 }], ['comp', 'Vocal, slammed'], ['dist', 'Warm it up', { drive: 12 }], ['chor', 'Vocal doubler'], ['verb', 'Small room']],
    'Vocal, robot': [['ngate', 0, { gate: .3 }], ['comp', 'Vocal, slammed'], ['voc', 'Minor choir'], ['verb', 'Vocal plate']],
    'Adlib, wide': [['ngate', 0, { gate: .3 }], ['ess', 0, { ess: .3 }], ['eq', 'Vocal, clear', { f1: 220 }], ['comp', 'Vocal, slammed'], ['chor', 'Wide', { cross: 300 }], ['delay', 'Ping pong', { wet: .3 }], ['verb', 'Vocal plate', { wet: .25 }]],
    'Vocal bus': [['eq', 0, { b3: 1, f3: 300, g3: -1.5 }], ['comp', 'Drum bus glue', { thr: -18, att: 12 }], ['exc', 'Bright vocal', { ha: .15 }], ['limit', 'Safety']],
    '808, loud': [['eq', '808 weight'], ['dist', '808 grit'], ['comp', '808 tight'], ['ster', 'Mono bass']],
    '808, destroyed': [['dist', '808 destroyed'], ['eq', 0, { b1: 1, f1: 28 }], ['clip', '808'], ['ster', 'Mono bass']],
    'Kick, punchy': [['eq', 'Kick punch'], ['tran', 'More punch'], ['clip', 'Clean', { pre: 3 }]],
    'Snare, cracking': [['eq', 'Snare snap'], ['tran', 'More punch'], ['comp', 'Drum smash', { mix: .4 }], ['verb', 'Snare gate room', { wet: .15 }]],
    'Hats, clean': [['eq', 'Hats, clean'], ['tran', 0, { att: .15, rel: -.3 }], ['ster', 0, { side: 1.2 }]],
    'Drum bus, glue': [['comp', 'Drum bus glue'], ['clip', 'Drum bus', { pre: 3 }], ['eq', 0, { b2: 1, t2: 4, f2: 80, g2: 1.5, b6: 1, f6: 9000, g6: 1.5 }]],
    'Drum bus, smashed': [['comp', 'Drum smash', { mix: .5 }], ['tape', 'Clean tape'], ['clip', 'Drum bus']],
    'Guitar, amp': [['gate', 0, { thr: -50 }], ['dist', 'Guitar amp'], ['eq', 'Guitar room'], ['verb', 'Small room']],
    'Guitar, metal': [['gate', 0, { thr: -46 }], ['dist', 'Metal stack'], ['eq', 0, { b1: 1, f1: 90, b3: 1, f3: 380, g3: -4, b5: 1, f5: 3200, g5: 2 }], ['chor', 'Wide', { wet: .25 }]],
    'Lo-fi': [['tape', 'Old cassette'], ['crush', '12-bit sampler'], ['eq', 0, { b1: 1, f1: 120, b7: 1, f7: 7000 }]],
    'Dreamy': [['chor', 'Wide'], ['delay', 'Smear', { wet: .3 }], ['verb', 'Big hall']],
    'Master, clean': [['eq', 'Master, smile'], ['comp', 'Master, gentle'], ['multi', 'Clear master'], ['limit', 'Master, clean']],
    'Master, loud': [['comp', 'Master, gentle'], ['multi', 'Loud master'], ['clip', 'Clean', { pre: 1.5 }], ['limit', 'Master, loud']],
    'Master, blown out': [['multi', 'Demolish', { mix: .5 }], ['clip', 'Hard'], ['limit', 'Master, blown out']]
  };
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
  E.cleanKit = function (k) { var b = E.KITS.Ghosttown(), n = Array.isArray(k) && k.length > 8 ? k.slice(0, 200) : b; return n.map(function (_, i) { var e = b[i % 8], q = (Array.isArray(k) && k[i]) || e, o = { k: E.KINDS[q.k] ? q.k : e.k, n: str(q.n, 40, e.n), tune: num(q.tune, -24, 24, 0), dec: num(q.dec, 0, 1, .5), tone: num(q.tone, 0, 1, .5), snap: num(q.snap, 0, 1, .5), drive: num(q.drive, 0, 1, 0), rev: num(q.rev, 0, 1, 0), vol: num(q.vol, 0, 1.2, .8), pan: num(q.pan, -1, 1, 0) }; if (q.mu) o.mu = 1; if (q.ck >= 1 && q.ck <= 5) o.ck = Math.round(q.ck); if (q.e && typeof q.e === 'object') o.e = E.cleanEv(q.e); if (q.ft) o.ft = Math.round(num(q.ft, 0, 5, 0)); if (q.fx !== undefined) o.fx = num(q.fx, 0, 1, 1); if (q.fy !== undefined) o.fy = num(q.fy, 0, 1, 0); if (q.root !== undefined) o.root = Math.round(num(q.root, 0, 131, 60)); if (q.fine) o.fine = num(q.fine, -100, 100, 0); if (q.gate) o.gate = 1; if (/^[a-z0-9]{6,24}$/.test(q.a)) { o.a = q.a; o.st = num(q.st, 0, .99, 0); o.en = num(q.en, .01, 1, 1); o.rv = q.rv ? 1 : 0; } else if (o.k === 'sample') o.k = 'noise'; return o; }); };
  E.cleanSynth = function (s) {
    s = s || {}; var W = ['sine', 'triangle', 'sawtooth', 'square', 'custom'], W2 = W.concat(Object.keys(E.WAVES || {}));
    var z = { n: str(s.n, 24, 'Synth'), o: [0, 1, 2].map(function (i) { var o = (s.o || [])[i] || {}, z = { w: pickOf(o.w, W2, 'sine'), oct: Math.round(num(o.oct, -3, 3, 0)), semi: Math.round(num(o.semi, -12, 12, 0)), cent: num(o.cent, -50, 50, 0), vol: num(o.vol, 0, 1, i || (s.eng && s.eng !== 'va') ? 0 : .8), uni: Math.round(num(o.uni, 1, 9, 1)) }; if (o.w2 && W2.indexOf(o.w2) >= 0) z.w2 = o.w2; if (z.w === 'custom' || o.cw) z.cw = (Array.isArray(o.cw) ? o.cw : []).concat(Array.apply(null, Array(64)).map(function () { return 0; })).slice(0, 64).map(function (v) { return num(v, -1, 1, 0); }); return z; }),
      spread: num(s.spread, 0, 100, 14), fm: num(s.fm, 0, 1, 0), noise: num(s.noise, 0, 1, 0), mono: s.mono ? 1 : 0, glide: num(s.glide, 0, .6, 0), a: num(s.a, .001, 3, .005), d: num(s.d, .01, 6, .2), s: num(s.s, 0, 1, .7), r: num(s.r, .01, 6, .15), ft: pickOf(s.ft, ['lowpass', 'highpass', 'bandpass', 'notch', 'peaking'], 'lowpass'), fc: num(s.fc, 40, 18000, 18000), fq: num(s.fq, .1, 18, .7), fe: num(s.fe, -1, 1, 0), fd: num(s.fd, .01, 3, .3), fs: num(s.fs, 0, 1, 0), lw: pickOf(s.lw, W.slice(0, 4), 'sine'), lr: Math.round(num(s.lr, 0, 7, 2)), lp: num(s.lp, 0, 1200, 0), lf: num(s.lf, 0, 1, 0), lv: num(s.lv, 0, 1, 0), vol: num(s.vol, 0, 1.2, .7), pan: num(s.pan, -1, 1, 0), mu: s.mu ? 1 : 0, so: s.so ? 1 : 0, fx: cFx(s.fx) };
    z.eng = has(E.ENGS || {}, s.eng) ? s.eng : 'va'; Object.keys(E.YX || {}).forEach(function (k) { var q = E.YX[k], v = num(s[k], q[1], q[2], q[3]); z[k] = /^e|^n$|^sw$/.test(q[4]) ? Math.round(v) : v; }); if (E.OPX) z.op = [0, 1, 2, 3].map(function (i) { var o = (s.op || [])[i] || {}, r = {}; Object.keys(E.OPX).forEach(function (k) { var q = E.OPX[k]; r[k] = num(o[k], q[1], q[2], k === 'l' && !i ? 1 : q[3]); }); return r; });
    z.mat = E.MODAL && has(E.MODAL, s.mat) ? s.mat : 'bell'; z.tr = Math.round(num(s.tr, -36, 36, 0)); z.st = (Array.isArray(s.st) ? s.st : [0]).slice(0, 4).map(function (v) { return num(v, -24, 24, 0); }); if (!z.st.length) z.st = [0]; return z;
  };

  // ================= the project, laid out like a studio: channels, inserts, patterns, clips =================
  E.INS = 50; E.VOC = 12; E.TRK = 64; E.CHS = 128; E.PATS = 250; E.NOTES = 4000; E.SLOTS = 10; E.BUS = 46;
  E.BUSN = ['Drum bus', 'Vocal bus', 'Music bus', 'Reverb send', 'Delay send'];
  // An effect in a mixer slot. o: settings to change. u is its own id, so automation still finds it after it moves.
  E.named = {};
  E.slot = function (k, o, preset) { var d = E.FX[k], z = { k: k, u: E.uid(), on: 1, mix: 1 }; d.p.forEach(function (q) { z[q[0]] = q[4]; }); if (d.cv) z.cv = Object.values(E.CV[k])[0].slice(); [preset && E.PRE[k] && E.PRE[k][preset], o].forEach(function (s) { if (s) Object.keys(s).forEach(function (n) { z[n] = n === 'cv' && typeof s.cv === 'string' ? E.CV[k][s.cv].slice() : n === 'cv' ? s.cv.slice() : s[n]; }); }); if (preset) E.named[z.u] = preset; return z; };
  E.make = function (l) { return l.map(function (q) { return E.slot(q[0], q[2], q[1]); }); };
  E.usePreset = function (f, n) { var z = E.slot(f.k, null, n); z.u = f.u; z.on = f.on; if (!E.PRE[f.k][n].mix) z.mix = f.mix; return z; };
  // A slot from before version 2.0, by its old name and old settings.
  var OD = { eq: { hp: 20, lo: 0, mid: 0, mf: 1600, hi: 0, lp: 20000 }, comp: { amt: .5 }, limit: { gain: 0 }, dist: { amt: .4, t: 'soft' }, crush: { amt: .4 }, filt: { t: 'lowpass', fc: 2000, fq: 1 }, chor: { amt: .5, rate: .7 }, dbl: { amt: .6 }, delay: { amt: .3, dT: 3, dF: .35 }, verb: { amt: .3, room: 1.8 }, wide: { w: 1.4 }, gate: { gate: .3 } };
  E.old = function (k, o) { var v = ex(OD[k] || {}, o), n = E.OLDK[k] || k, z = E.slot(n, E.OLDFX[k] ? E.OLDFX[k](v) : null); if (!E.OLDFX[k]) E.FX[n].p.forEach(function (q) { if (v[q[0]] !== undefined) z[q[0]] = v[q[0]]; }); return E.cleanSlot(z); };
  E.strip = function () { return { lg: 0, lf: 110, mg: 0, mf: 1200, mq: .8, hg: 0, hf: 8000, sep: 0, inv: 0, swap: 0 }; };
  E.ins = function (i) { return { n: i ? 'Insert ' + i : 'Master', vol: .8, pan: 0, mu: 0, so: 0, fx: [], to: i ? [[0, 1, 0]] : [], st: E.strip(), dl: 0, col: 0 }; };
  // Would sending "from" into "to" make a loop?
  E.loops = function (p, from, to) { if (from === to || !from) return true; var seen = {}, l = [to]; while (l.length) { var k = l.pop(); if (k === from) return true; if (seen[k]) continue; seen[k] = 1; (p.ins[k].to || []).forEach(function (e) { l.push(e[0]); }); } return false; };
  // Which sounds stop each other. 1: closed hat, 2: open hat, 3: an 808, stops every other 808, 4: only stops itself, 5: switched off, 0: nothing.
  E.is808 = function (d) { return d.k === 'sub' || /^stocklow/.test(d.a || '') || d.k === 'sample' && /808/.test(d.n + ' ' + (d.g || '')); };
  E.cutOf = function (d) { return d.ck === 5 ? 0 : d.ck || (d.k === 'ohat' ? 2 : d.k === 'hat' ? 1 : d.k === 'sample' && E.is808(d) ? 3 : 0); };
  E.drumCh = function (q, ins) { var d = E.cleanKit([q])[0]; if (!d.ck && d.k === 'sample' && E.is808(q)) d.ck = 3; var c = { k: 'drum', n: d.n, vol: d.vol, pan: d.pan, mu: 0, ins: ins || 0, d: d }; return c; };
  E.synCh = function (y, ins) { var z = E.cleanSynth(y), c = { k: 'synth', n: z.n, vol: z.vol, pan: z.pan, mu: 0, ins: ins || 0, y: z }; return c; };
  E.pat = function (n, chs) { var t = []; while (t.length < chs) t.push([]); return { n: n, len: 16, t: t }; };
  E.fresh = function () {
    var p = { v: 2, fxv: 2, id: E.uid(), name: 'New song', bpm: 140, swing: 0, key: 0, scale: 'minor', ch: ['Kick', 'Clap', 'Hat', 'Snare'].map(function (g) { return E.stockOf(g); }).map(function (q, i) { return E.drumCh(q, i + 1); }), ins: [], pats: [E.pat('Pattern 1', 4)], clips: [], trk: [] }, i; p.ch[2].n = 'Hat';
    for (i = 0; i <= E.INS; i++) p.ins.push(E.ins(i)); p.ch.forEach(function (c) { p.ins[c.ins].n = c.n; }); // the mixer starts empty: no effects, everything straight to the master
    for (i = 0; i < E.TRK; i++) p.trk.push({ n: '', mu: 0 }); return p;
  };
  // Every pattern is as long as its notes need, rounded up to a bar.
  E.plen = function (q) { var m = q.len || 16; q.t.forEach(function (l) { l.forEach(function (n) { if (n[0] + Math.min(n[1], 1) > m) m = n[0] + Math.min(n[1], 1); }); }); return Math.ceil(m / 16 - 1e-6) * 16; };
  // Turns a project from version 1.6 or 1.7 into the new layout. It should sound the same.
  E.fxOf = function (f, room) { var l = [], S = E.old; if (f.hp > 25 || f.lo || f.mid || f.hi) l.push(S('eq', { hp: f.hp, lo: f.lo, mid: f.mid, hi: f.hi })); if (f.comp) l.push(S('comp', { amt: f.comp })); if (f.drive) l.push(S('dist', { amt: f.drive, t: f.dt })); if (f.crush) l.push(S('crush', { amt: f.crush })); if (f.cho) l.push(S('chor', { amt: f.cho })); if (f.dbl) l.push(S('dbl', { amt: f.dbl })); if (f.del) l.push(S('delay', { amt: f.del, dT: f.dT, dF: f.dF })); if (f.rev) l.push(S('verb', { amt: f.rev, room: room })); return l; };
  E.vchain = function (n) { return E.make(E.CHAINS[n]); };
  // The output stage songs had before 2.0. New songs leave the master alone.
  function oldOut(p) { if (p.ins[0].fx.length < E.SLOTS) p.ins[0].fx.push(E.slot('clip', { thr: -.2, soft: .41 })); }
  E.upgrade = function (o) {
    var p = E.fresh(), f2 = E.fxOf, room = o.master.room;
    p.id = o.id; p.name = o.name; p.bpm = o.bpm; p.swing = o.swing; p.key = o.key; p.scale = o.scale; p.ch = []; for (var i = 1; i < E.VOC; i++) p.ins[i] = E.ins(i); for (i = 1; i <= E.INS; i++) p.ins[i].to = [[0, 1, 0]];
    p.ins[0].vol = Math.min(1.2, o.master.vol); p.ins[0].fx = []; if (o.master.lo || o.master.hi) p.ins[0].fx.push(E.old('eq', { lo: o.master.lo, hi: o.master.hi })); if (o.master.glue) p.ins[0].fx.push(E.old('comp', { amt: o.master.glue * .6 })); p.ins[0].fx.push(E.old('limit', { gain: +(20 * Math.log(1 + o.master.loud * 1.6) / Math.LN10).toFixed(1) }));
    o.kit.forEach(function (q) { var c = E.drumCh(q, 1); c.mu = q.mu ? 1 : 0; p.ch.push(c); }); p.ins[1] = ex(E.ins(1), { n: 'Drums', vol: o.drum.vol, pan: o.drum.pan, mu: o.drum.mu ? 1 : 0, so: o.drum.so ? 1 : 0, fx: f2(o.drum.fx, room) });
    o.synths.forEach(function (y, i) { var c = E.synCh(y, i + 2); c.vol = 1; c.pan = 0; p.ch.push(c); p.ins[i + 2] = ex(E.ins(i + 2), { n: y.n, vol: y.vol, pan: y.pan, mu: y.mu ? 1 : 0, so: y.so ? 1 : 0, fx: f2(y.fx, room) }); });
    o.vox.forEach(function (v, i) { var l = []; if (v.gate) l.push(E.old('gate', { gate: v.gate })); if (v.tune || v.shift || v.size) l.push(E.old('tune', { tune: v.tune, speed: v.speed, shift: v.shift, size: v.size })); if (v.ess) l.push(E.old('ess', { ess: v.ess })); p.ins[E.VOC + i] = ex(E.ins(E.VOC + i), { n: E.VOX[i], vol: v.vol, pan: v.pan, mu: v.mu ? 1 : 0, so: v.so ? 1 : 0, fx: l.concat(f2(v.fx, room)).slice(0, E.SLOTS) }); });
    p.pats = o.pats.map(function (q) { var t = q.d.map(function (row) { var l = []; for (var s = 0; s < row.length; s++) { var v = +row[s]; if (!v) continue; if (v < 3) l.push([s, 1, 60, v === 2 ? .45 : 1]); else for (var r = 0; r < v - 1; r++) l.push([s + r / (v - 1), 1 / (v - 1), 60, +(.7 + .3 * r / (v - 1)).toFixed(3)]); } return l; }); return { n: q.n, len: q.bars * 16, t: t.concat(q.t) }; });
    p.clips = []; o.arr.forEach(function (b) { p.clips.push({ i: E.uid(), tr: b.tr, at: b.at, len: b.len, p: b.p, o: 0, mu: 0 }); if (b.m.length) { var q = E.copy(p.pats[b.p]), k = b.m.slice().sort().join(), nm = p.pats[b.p].n + ' (' + b.m.length + ' off)', at = -1; p.pats.forEach(function (z, i) { if (z._k === b.p + k) at = i; }); if (at < 0) { b.m.forEach(function (m) { if (m === 'd') for (var i = 0; i < 8; i++) q.t[i] = []; else q.t[8 + +m[1]] = []; }); q.n = nm.slice(0, 40); q._k = b.p + k; p.pats.push(q); at = p.pats.length - 1; } p.clips[p.clips.length - 1].p = at; } }); p.pats.forEach(function (z) { delete z._k; });
    o.vox.forEach(function (v, i) { v.clips.forEach(function (c) { p.clips.push({ i: E.uid(), tr: E.TRACKS + i, at: c.at, len: c.len, a: c.a, off: c.off, ins: E.VOC + i, g: c.g, fi: c.fi, fo: c.fo, mu: 0, n: E.VOX[i] }); }); }); E.VOX.forEach(function (n, i) { p.trk[E.TRACKS + i].n = n; }); oldOut(p); return p;
  };
  function curveOf(a, k) { a = (Array.isArray(a) ? a : []).slice(0, 64).map(function (v) { return num(v, 0, 1, 0); }); return a.length > 1 ? a : Object.values(E.CV[k])[0].slice(); }
  E.cleanSlot = function (f) { var d = E.FX[f.k], o = { k: f.k, u: /^[a-z0-9]{6,24}$/.test(f.u) ? f.u : E.uid(), on: f.on === 0 || f.on === false ? 0 : 1, mix: num(f.mix, 0, 1, 1) }; d.p.forEach(function (q) { var v = num(f[q[0]], q[2], q[3], q[4]); o[q[0]] = q[5][0] === 'e' || q[5] === 'sw' || q[5] === 'n' ? Math.round(v) : v; }); if (d.cv) o.cv = curveOf(f.cv, f.k); if (f.k === 'conv' && /^[a-z0-9]{6,24}$/.test(f.a)) o.a = f.a; if (f.ed) o.ed = E.cleanEd(f.ed); return o; };
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  // What an automation clip moves: an effect setting, a mixer track, a send, or a channel.
  E.target = function (p, m) {
    if (!m) return null; var i, k, f, q, c = +m.c; if (m.k === 'fx') { for (i = 0; i < p.ins.length; i++) for (k = 0; k < p.ins[i].fx.length; k++) { f = p.ins[i].fx[k]; if (f.u === m.u && !E.FX[f.k].pre) { if (m.p === 'mix') return { d: ['mix', 'Mix', 0, 1, 1, 'pct'], o: f, i: i, s: k, n: p.ins[i].n + ', ' + E.FX[f.k].n + ', mix' }; q = E.FX[f.k].i[m.p]; if (q === undefined) return null; q = E.FX[f.k].p[q]; return { d: q, o: f, i: i, s: k, n: p.ins[i].n + ', ' + E.FX[f.k].n + ', ' + (f.k === 'eq' && /\d$/.test(m.p) ? 'band ' + m.p.slice(-1) + ' ' : f.k === 'multi' && /^[lmh](pre|thr|rat|att|rel|post|sat|sep|on|so)$/.test(m.p) ? { l: 'low ', m: 'mid ', h: 'high ' }[m.p[0]] : '') + q[1].toLowerCase() }; } } return null; }
    if (m.k === 'ins' && p.ins[c]) { if (m.p === 'vol') return { d: ['vol', 'Level', 0, 1.2, .8, 'vol'], o: p.ins[c], i: c, n: p.ins[c].n + ', level' }; if (m.p === 'pan') return { d: ['pan', 'Pan', -1, 1, 0, 'pan'], o: p.ins[c], i: c, n: p.ins[c].n + ', pan' }; return null; }
    if (m.k === 'to' && p.ins[c]) { q = p.ins[c].to.filter(function (t) { return t[0] === +m.p; })[0]; return q && p.ins[+m.p] ? { d: [1, 'Send', 0, 1.2, 1, 'pct'], o: q, i: c, n: p.ins[c].n + ' to ' + p.ins[+m.p].n } : null; }
    if (m.k === 'ch' && p.ch[c]) { q = m.p === 'vol' ? ['vol', 'Level', 0, 1.2, .8, 'vol'] : m.p === 'pan' ? ['pan', 'Pan', -1, 1, 0, 'pan'] : null; if (q) return { d: q, o: p.ch[c], c: c, n: p.ch[c].n + ', ' + q[1].toLowerCase() }; if (p.ch[c].y && E.YA && has(E.YA, m.p)) return { d: [m.p].concat(E.YA[m.p]), o: p.ch[c].y, c: c, y: 1, n: p.ch[c].n + ', ' + E.YA[m.p][0].toLowerCase() }; } return null;
  };
  // Between 0..1 on a curve and the real setting.
  E.real = function (d, x) { return d[6] ? d[2] * Math.pow(d[3] / d[2], x) : d[2] + (d[3] - d[2]) * x; }; E.unit = function (d, v) { return cl(d[6] ? Math.log(v / d[2]) / Math.log(d[3] / d[2]) : (v - d[2]) / (d[3] - d[2]), 0, 1); };
  function hex(v) { return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v); }
  E.clean = function (p) {
    if (!p || typeof p !== 'object' || !Array.isArray(p.pats)) throw new Error('That isn\'t a Studio project.'); if (p.v !== 2) return E.upgrade(E.clean1(p));
    var arr = function (a, n) { return (Array.isArray(a) ? a : []).slice(0, n); }, id = function (v) { return /^[a-z0-9]{6,24}$/.test(v) ? v : null; }, z = { v: 2, id: id(p.id) || E.uid(), name: str(p.name, 60, 'Song'), bpm: +num(p.bpm, 40, 300, 140).toFixed(3), swing: num(p.swing, 0, .6, 0), key: Math.round(num(p.key, 0, 11, 0)), scale: E.SCALES[p.scale] ? p.scale : 'minor' };
    z.ch = arr(p.ch, E.CHS).filter(Boolean).map(function (c) { var o = { k: c.k === 'synth' ? 'synth' : 'drum', n: str(c.n, 40, 'Channel'), vol: num(c.vol, 0, 1.2, .8), pan: num(c.pan, -1, 1, 0), mu: c.mu ? 1 : 0, ins: Math.round(num(c.ins, 0, E.INS, 0)) }; if (hex(c.col)) o.col = c.col; if (o.k === 'synth') o.y = E.cleanSynth(c.y); else o.d = E.cleanKit([c.d])[0]; if (id(c.u)) o.u = c.u; return o; }); if (!z.ch.length) z.ch = E.fresh().ch;
    var was = p.fxv !== 2; z.fxv = 2; z.ins = []; for (var i = 0; i <= E.INS; i++) { var d0 = E.ins(i), q = arr(p.ins, E.INS + 1)[i] || d0, st = q.st || {}, z0 = { n: str(q.n, 24, d0.n), vol: num(q.vol, 0, 1.2, .8), pan: num(q.pan, -1, 1, 0), mu: q.mu ? 1 : 0, so: q.so ? 1 : 0, st: { lg: num(st.lg, -18, 18, 0), lf: num(st.lf, 20, 2000, 110), mg: num(st.mg, -18, 18, 0), mf: num(st.mf, 80, 12000, 1200), mq: num(st.mq, .2, 10, .8), hg: num(st.hg, -18, 18, 0), hf: num(st.hf, 1000, 18000, 8000), sep: num(st.sep, -1, 1, 0), inv: st.inv ? 1 : 0, swap: st.swap ? 1 : 0 }, dl: num(q.dl, 0, 200, 0), col: Math.round(num(q.col, 0, 11, 0)) };
      z0.fx = arr(q.fx, E.SLOTS).filter(function (f) { return f && (has(E.FX, f.k) || has(E.OLDK, f.k)); }).map(function (f) { if (f.u) return has(E.FX, f.k) ? E.cleanSlot(f) : null; var s = E.old(f.k, f); s.on = f.on ? 1 : 0; s.mix = num(f.mix, 0, 1, 1); return s; }).filter(Boolean); if (i === 0) z0.to = []; else z0.to = Array.isArray(q.to) ? arr(q.to, 12).filter(function (t) { return Array.isArray(t) && t[0] >= 0 && t[0] <= E.INS && t[0] !== i && t[0] === Math.floor(t[0]); }).map(function (t) { return [t[0], num(t[1], 0, 1.2, 1), t[2] ? 1 : 0]; }) : [[0, 1, 0]]; z.ins.push(z0); }
    z.ins.forEach(function (t, i) { var l = t.to; t.to = []; l.forEach(function (e) { if (!t.to.some(function (x) { return x[0] === e[0]; }) && !E.loops(z, i, e[0])) t.to.push(e); }); }); if (was) oldOut(z);
    z.pats = arr(p.pats, E.PATS).filter(Boolean).map(function (q, i) { var t = arr(q.t, E.CHS), o = {}; if (hex(q.col)) o.col = q.col; if (id(q.u)) o.u = q.u; return Object.assign(o, { n: str(q.n, 40, 'Pattern ' + (i + 1)), len: Math.round(num(q.len, 16, 1024, 16) / 16) * 16, t: z.ch.map(function (_, k) { return arr(t[k], E.NOTES).filter(Array.isArray).map(function (v) { var n = [num(v[0], 0, 1023, 0), num(v[1], .05, 1024, 1), Math.round(num(v[2], 0, 131, 60)), num(v[3], .01, 1, .8)]; if (v[4]) n.push(1); return n; }); }) }); }); if (!z.pats.length) z.pats = [E.pat('Pattern 1', z.ch.length)];
    var seen_ = {}; z.clips = arr(p.clips, 3000).filter(function (c) { return c && (c.m ? Array.isArray(c.pts) && E.target(z, c.m) : c.a ? id(c.a) : z.pats[c.p]); }).map(function (c) { var o = { i: id(c.i) && !seen_[c.i] ? c.i : E.uid(), tr: Math.round(num(c.tr, 0, E.TRK - 1, 0)), at: num(c.at, 0, 20000, 0), mu: c.mu ? 1 : 0 }; seen_[o.i] = 1; if (hex(c.col)) o.col = c.col; if (c.m) { o.m = { k: String(c.m.k), p: typeof c.m.p === 'number' ? c.m.p : String(c.m.p).slice(0, 12) }; if (c.m.k === 'fx') o.m.u = c.m.u; else o.m.c = Math.round(+c.m.c); o.len = num(c.len, .25, 8192, 16); o.n = str(c.n, 60, ''); o.pts = arr(c.pts, 500).filter(Array.isArray).map(function (v) { return [num(v[0], 0, 8192, 0), num(v[1], 0, 1, .5), num(v[2], -1, 1, 0)]; }).sort(function (a, b) { return a[0] - b[0]; }); if (!o.pts.length) o.pts = [[0, .5, 0]]; } else if (c.a) { o.a = c.a; o.len = num(c.len, .02, 900, 1); o.off = num(c.off, 0, 900, 0); o.ins = Math.round(num(c.ins, 0, E.INS, 0)); o.g = num(c.g, 0, 2, 1); o.fi = num(c.fi, 0, 5, .01); o.fo = num(c.fo, 0, 5, .03); o.n = str(c.n, 40, 'Audio'); if (Array.isArray(c.tk) && c.tk.length > 1) { o.tk = arr(c.tk, 40).filter(function (k) { return Array.isArray(k) && id(k[0]); }).map(function (k) { return [k[0], num(k[1], 0, 900, 0)]; }); o.cm = arr(c.cm, 400).filter(function (s) { return Array.isArray(s) && o.tk[s[1]]; }).map(function (s) { return [num(s[0], 0, 900, 0), +s[1]]; }).sort(function (a, b) { return a[0] - b[0]; }); if (!o.cm.length) o.cm = [[0, 0]]; o.cm[0][0] = 0; } } else { o.p = +c.p; o.len = num(c.len, .25, 8192, 16); o.o = num(c.o, 0, 8192, 0); } return o; });
    if (Array.isArray(p.sec)) { z.sec = arr(p.sec, 100).filter(Boolean).map(function (q) { var o = { at: Math.round(num(q.at, 0, 20000, 0)), len: Math.round(num(q.len, 4, 4096, 128)), n: str(q.n, 24, 'Section') }; if (hex(q.col)) o.col = q.col; return o; }).sort(function (a, b) { return a.at - b.at; }); }
    z.trk = []; for (i = 0; i < E.TRK; i++) { q = arr(p.trk, E.TRK)[i] || {}; z.trk.push({ n: str(q.n, 24, ''), mu: q.mu ? 1 : 0, col: Math.round(num(q.col, 0, 11, 0)) }); if (hex(q.hex)) z.trk[i].hex = q.hex; } return z;
  };

  // ================= envelopes, LFOs and a filter for samples and drums =================
  // One set for each of: pan, vol, mx (filter cutoff), my (filter resonance), pit. key: name, low, high, start, format, log scale
  E.EV = { del: ['Delay', 0, 4, 0, 's'], att: ['Attack', .001, 6, .01, 's', 1], hold: ['Hold', 0, 6, .1, 's'], dec: ['Decay', .005, 8, .35, 's', 1], sus: ['Sustain', 0, 1, .5, 'pct'], rel: ['Release', .005, 8, .2, 's', 1], amt: ['Amount', -1, 1, 1, 'pct'], ta: ['Attack tension', -1, 1, 0, 'pct'], td: ['Decay tension', -1, 1, 0, 'pct'], tr: ['Release tension', -1, 1, 0, 'pct'], ld: ['Delay', 0, 4, 0, 's'], la: ['Attack', 0, 6, 0, 's'], lm: ['Amount', -1, 1, 0, 'pct'], ls: ['Speed', .05, 30, 4, 'hz', 1], lv: ['Speed', 0, 13, 7, 'e'] };
  E.EVS = [['pan', 'Panning'], ['vol', 'Volume'], ['mx', 'Mod X'], ['my', 'Mod Y'], ['pit', 'Pitch']];
  E.FTY = ['Off', 'Low pass', 'Low pass, steep', 'Band pass', 'High pass', 'Notch'];
  E.ev0 = function (k) { var o = { on: 0, tp: 0, lw: 0, lt: 0, lg: 0 }; Object.keys(E.EV).forEach(function (n) { o[n] = E.EV[n][3]; }); if (k !== 'vol') { o.sus = 0; o.amt = k === 'pit' ? .5 : .6; } return o; };
  E.evAll = function () { var e = {}; E.EVS.forEach(function (q) { e[q[0]] = E.ev0(q[0]); }); return e; };
  E.cleanEv = function (e) { var z = {}; E.EVS.forEach(function (q) { var a = E.ev0(q[0]), s = (e && e[q[0]]) || {}; Object.keys(E.EV).forEach(function (n) { a[n] = num(s[n], E.EV[n][1], E.EV[n][2], a[n]); }); a.lv = Math.round(a.lv); ['on', 'tp', 'lt', 'lg'].forEach(function (n) { a[n] = s[n] ? 1 : 0; }); a.lw = Math.round(num(s.lw, 0, 3, 0)); z[q[0]] = a; }); return z; };
  function bendT(x, t) { return !t ? x : t > 0 ? Math.pow(x, 1 + t * 5) : 1 - Math.pow(1 - x, 1 - t * 5); }
  // How far open an envelope is, t seconds after the note started. off: when the note is let go.
  E.evAt = function (e, t, off, k) {
    function held(s) { s -= e.del * k; if (s < 0) return 0; if (s < e.att * k) return bendT(s / (e.att * k), e.ta); s -= e.att * k; if (s < e.hold * k) return 1; s -= e.hold * k; return s < e.dec * k ? 1 - (1 - e.sus) * (1 - bendT(1 - s / (e.dec * k), e.td)) : e.sus; }
    if (t < off) return held(t); var r = (t - off) / (e.rel * k); return r >= 1 ? 0 : held(off) * bendT(1 - r, e.tr);
  };
  E.lfoAt = function (e, t, bpm, abs) { var k = e.lt ? 1 / (E.DIVS[e.lv] * 60 / bpm / 4) : e.ls, s = t - e.ld; if (s < 0) return 0; var x = (e.lg ? abs : s) * k; x -= Math.floor(x); var v = e.lw === 1 ? (x < .25 ? 4 * x : x < .75 ? 2 - 4 * x : 4 * x - 4) : e.lw === 2 ? (x < .5 ? 1 : -1) : e.lw === 3 ? 1 - 2 * x : Math.sin(6.283185 * x); return v * (e.la > 0 && s < e.la ? s / e.la : 1); };
  E.evOn = function (e) { return e && (e.on || Math.abs(e.lm) > .004); };
  var EVF = { pan: function (e, v, l) { return cl((e.on ? v * e.amt : 0) + l * e.lm, -1, 1); }, vol: function (e, v, l) { return (e.on ? (e.amt >= 0 ? 1 - e.amt * (1 - v) : 1 + e.amt * v) : 1) * (1 - Math.abs(e.lm) * (.5 - .5 * l * (e.lm < 0 ? -1 : 1))); }, pit: function (e, v, l) { return (e.on ? v * e.amt * 48 : 0) + l * e.lm * Math.abs(e.lm) * 24; }, mx: function (e, v, l) { return (e.on ? v * e.amt : 0) + l * e.lm; } }; EVF.my = EVF.mx;
  // The whole movement of one of them, as numbers the browser can follow. n seconds long.
  E.evLine = function (e, w, n, off, bpm, abs, map) { var k = e.tp ? 120 / bpm : 1, r = cl(Math.ceil(n * 400), 8, 6000), a = new Float32Array(r + 1), f = EVF[w]; for (var i = 0; i <= r; i++) { var t = n * i / r; a[i] = map(f(e, e.on ? E.evAt(e, t, off, k) : 0, E.evOn(e) && e.lm ? E.lfoAt(e, t, bpm, abs + t) : 0)); } return a; };
  E.cutHz = function (x) { return 30 * Math.pow(600, cl(x, 0, 1)); }; E.cutQ = function (y) { return .5 * Math.pow(36, cl(y, 0, 1)); };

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

  function table(c, w) { var m = waves && waves.get(c); if (!m) { m = {}; if (waves) waves.set(c, m); } if (m['t' + w]) return m['t' + w]; var h = E.WAVES[w][1], re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1); h.forEach(function (v, i) { im[i + 1] = v; }); return m['t' + w] = c.createPeriodicWave(re, im, { disableNormalization: false }); }
  // ================= effects =================
  // They live in dsp.js, on the audio thread. A context has to load that file once before it can use them.
  E.DSP = 'dsp.js?v=25';
  E.ready = function (c) { if (c._fx) return c._fx; if (!c.audioWorklet || !window.AudioWorkletNode) return c._fx = Promise.resolve(false); var ok = function () { return c._ok = true; }; return c._fx = c.audioWorklet.addModule(E.DSP).then(ok).catch(function () { // inside the Android app the audio thread can't fetch files itself, so hand it the code
    return fetch(E.DSP).then(function (r) { return r.text(); }).then(function (t) { return c.audioWorklet.addModule(E.DSPB = E.DSPB || URL.createObjectURL(new Blob([t], { type: 'application/javascript' }))); }).then(ok); }).catch(function () { return false; }); };
  function wob(c, add, hzv, amt, param, type) { var o = add(c.createOscillator(), 1), g = add(gain(c, amt)); if (type) o.type = type; o.frequency.value = hzv; o.connect(g); if (param) g.connect(param); o.start(); return g; }
  var IR = [[2.2, .7, 9000, 0], [3, .6, 6500, .02], [.7, .8, 8000, .004], [6, .5, 4200, .04], [2, .5, 3800, .001], [3.4, .35, 2200, .01], [.12, 1, 5000, 0], [1.6, .7, 8000, 0]];
  function space(c, i, len) { // makes a room's echo from scratch
    var q = IR[i], k = 'ir' + i + '_' + len.toFixed(2) + c.sampleRate; if (bufs[k]) return bufs[k]; var sr = c.sampleRate, n = Math.max(64, Math.floor(q[0] * len * sr)), b = c.createBuffer(2, n, sr);
    for (var ch = 0; ch < 2; ch++) { var d = b.getChannelData(ch), r = rnd(31 + i * 7 + ch * 53), lp = 0, l2 = 0, pre = Math.floor(q[3] * sr); for (var j = pre; j < n; j++) { var x = j / n, a = 1 - Math.exp(-6.2832 * q[2] * Math.pow(.18, x) / sr); lp += (r() - lp) * a; var v = lp * Math.pow(10, -3 * x) * (1 - x); if (i === 4) { l2 = Math.sin(j * j / sr * .06 / (1 + x * 3)); v = v * .5 + l2 * .22 * Math.pow(10, -2.4 * x) * (j % Math.floor(sr * .043) < sr * .012 ? 1 : .15); } if (i === 5) v *= .5 + .5 * Math.sin(j / sr * 6.2832 * 74); d[j] = v; } if (i !== 3) [[.0043, .5], [.0111, -.4], [.0197, .3], [.0313, .22]].forEach(function (t, z) { var at = pre + Math.floor(t[0] * (1 + ch * .11) * q[1] * 2 * sr); if (at < n) d[at] += t[1] * .3; }); if (i === 7) d.reverse(); } return bufs[k] = b;
  }
  function row(l) { for (var i = 1; i < l.length; i++) l[i - 1].connect(l[i]); return [l[0], l[l.length - 1]]; }
  // One slot. Gives back its way in and out, a sidechain input, and the audio parameter behind each setting.
  function Slot(rig, f) {
    var c = rig.c, d = E.FX[f.k], me = this; this.f = f; this.par = {}; this.all = []; function add(n) { me.all.push(n); return n; }
    if (d.nat) { var i = add(gain(c, 1)), o = add(gain(c, 1)), dry = add(gain(c, f.dry)), wet = add(gain(c, f.wet)), pd = add(c.createDelay(.3)), hp = add(eq(c, 'highpass', f.lcut, null, .7)), lp = add(eq(c, 'lowpass', f.hcut, null, .7)), cv = add(c.createConvolver()), b = f.ir === 8 ? f.a && rig.src(f.a, 0) : null; if (b && b.duration > 8) b = null; cv.buffer = b || space(c, f.ir === 8 ? 0 : f.ir, f.len); pd.delayTime.value = f.pre / 1000; i.connect(dry); dry.connect(o); row([i, hp, lp, pd, cv, wet, o]); this.i = i; this.o = o; this.par = { dry: dry.gain, wet: wet.gain, lcut: hp.frequency, hcut: lp.frequency }; if (f.mix < .995) { var e = add(gain(c, 1)), g0 = add(gain(c, 1)), g1 = add(gain(c, 1 - f.mix)), g2 = add(gain(c, f.mix)); e.connect(i); e.connect(g1); g1.connect(g0); o.connect(g2); g2.connect(g0); this.i = e; this.o = g0; } return; }
    var keys = d.p.map(function (q) { return q[0]; }).concat(['mix', 'bpm', 'org']), vals = keys.map(function (k) { return k === 'bpm' ? rig.p.bpm : k === 'org' ? (rig.live ? rig.org : rig.zero0) : E.isDiv(f.k, k) ? E.DIVS[f[k]] : f[k]; }), pd0 = {}; vals.forEach(function (v, i) { pd0['p' + i] = v; });
    var n = add(new AudioWorkletNode(c, 't2d-fx', { numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit', parameterData: pd0, processorOptions: { k: f.k, keys: keys, vals: vals, cv: f.cv, ex: d.ex ? d.ex(f) : undefined, tail: d.tail } })); this.n = this.i = this.o = n; keys.forEach(function (k, i) { me.par[k] = n.parameters.get('p' + i); }); n.port.onmessage = function (e) { me.info = e.data; };
  }
  Slot.prototype.set = function (k, v) { if (k === 'ex') { if (this.n) this.n.port.postMessage({ ex: E.FX[this.f.k].ex(this.f) }); return true; } if (k === 'cv') { if (this.n) this.n.port.postMessage({ cv: v }); return true; } var q = this.par[k]; if (!q) return false; q.value = E.isDiv(this.f.k, k) ? E.DIVS[Math.round(v)] : v; return true; };
  Slot.prototype.look = function (on) { if (this.n) this.n.port.postMessage({ look: on }); };
  Slot.prototype.kill = function () { if (this.n) { this.n.port.onmessage = null; this.n.port.postMessage({ end: 1 }); } this.all.forEach(function (n) { try { n.disconnect(); } catch (e) { } }); };
  function late(t) { return t.fx.reduce(function (a, f) { return a + (f.on && E.FX[f.k].lat ? E.FX[f.k].lat(f) : 0); }, 0); }
  E.late = late;
  // One mixer track: its strip, its slots in order, then fader, pan and mute. What leaves "out" follows the routing.
  function Insert(rig, k) {
    var c = rig.c, t = rig.p.ins[k], all = this.all = [], me = this, at, st = t.st; function add(n) { all.push(n); return n; } this.sl = []; this.edges = []; this.k = k; this.keyed = 0;
    at = this.join = add(gain(c, 1)); this.key = add(gain(c, 1)); if (c._ok) {
      if (st.lg || st.mg || st.hg || st.sep || st.inv || st.swap) { var keys = ['lg', 'lf', 'mg', 'mf', 'mq', 'hg', 'hf', 'sep', 'inv', 'swap', 'mix'], vals = keys.map(function (q) { return q === 'mix' ? 1 : st[q]; }), n = add(new AudioWorkletNode(c, 't2d-fx', { numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit', parameterData: vals.reduce(function (a, v, i) { a['p' + i] = v; return a; }, {}), processorOptions: { k: 'strip', keys: keys, vals: vals } })); this.st = {}; keys.forEach(function (q, i) { me.st[q] = n.parameters.get('p' + i); }); this.sn = n; at.connect(n); at = n; }
      t.fx.forEach(function (f, i) { if (!f.on || E.FX[f.k].pre) return; var u = new Slot(rig, f); me.sl[i] = u; u.from = at; at.connect(u.i); at = u.o; });
    }
    if (t.dl > .05) { var w = add(c.createDelay(.25)); w.delayTime.value = t.dl / 1000; at.connect(w); at = w; }
    this.vol = add(gain(c, t.vol * 1.0625)); at.connect(this.vol); this.pan = add(panner(c, t.pan)); this.vol.connect(this.pan); this.out = add(gain(c, 1)); this.pan.connect(this.out); if (rig.live) { var s = add(c.createChannelSplitter(2)); this.meter = [0, 1].map(function (q) { var a = add(c.createAnalyser()); a.fftSize = 512; s.connect(a, q); return a; }); var up = add(gain(c, 1)); up.channelCount = 2; up.channelCountMode = 'explicit'; this.out.connect(up); up.connect(s); }
  }
  Insert.prototype.kill = function () { this.sl.forEach(function (s) { if (s) s.kill(); }); if (this.sn) this.sn.port.postMessage({ end: 1 }); this.edges.forEach(function (e) { e.forEach(function (n) { n.disconnect(); }); }); this.all.forEach(function (n) { try { n.disconnect(); } catch (e) { } }); };

  // ================= the whole studio =================
  // p: project, src(id): AudioBuffer for a recorded or loaded sound, clip(clip, insert): buffer for an audio clip
  function Rig(c, p, src, clip, live, zero) { this.zero0 = zero && Math.abs(zero + 1) > 1e-9 ? zero : zero ? zero - 1e-6 : 0; this.c = c; this.src = src; this.clip = clip; this.live = live; this.on = []; this.vx = []; this.ins = []; this.ent = []; this.cs = []; this.chok = {}; this.am = []; this.org = -1; this.load(p); }
  Rig.prototype.load = function (p) {
    var c = this.c, i, me = this; this.p = p; this.sd = 60 / p.bpm / 4; if (this.head) this.close(); this.head = gain(c, 1); this.head.connect(c.destination); this.rev = c.createConvolver(); this.rev.buffer = room(c, 1.8); this.ins = []; this.cs = []; this.am = [];
    if (this.live) { this.meter = c.createAnalyser(); this.meter.fftSize = 2048; this.head.connect(this.meter); if (!c._ok) E.ready(c).then(function (ok) { if (ok && me.head) { me.load(me.p); if (me.onload) me.onload(); } }); }
    this.ent = p.ins.map(function () { return gain(c, 1); }); var use = this.uses(); for (i = 0; i < p.ins.length; i++) if (use[i]) this.ins[i] = new Insert(this, i); this.revG = gain(c, 1); this.rev.connect(this.revG); this.revG.connect(this.ent[0]); this.wire(); for (i = 0; i < p.ch.length; i++) this.chan(i); this.mutes(); if (this.onwire) this.onwire();
  };
  // Which mixer tracks have anything to do. The rest cost nothing.
  Rig.prototype.uses = function () { var me = this, p = this.p, u = p.ins.map(function (t, i) { return !i || i === me.mon || p.ch.some(function (q) { return q.ins === i; }) || p.clips.some(function (q) { return q.a && q.ins === i; }); }), more = true; while (more) { more = false; p.ins.forEach(function (t, i) { if (u[i]) t.to.forEach(function (e) { if (!u[e[0]]) u[e[0]] = more = true; }); }); } return u; };
  Rig.prototype.close = function () { this.ins.concat(this.cs).forEach(function (q) { if (q) q.kill(); }); try { this.head.disconnect(); this.rev.disconnect(); this.revG.disconnect(); this.ent.forEach(function (n) { n.disconnect(); }); } catch (e) { } this.head = null; };
  // Joins the mixer tracks up. Every path is padded so sounds that went through slower effects still land together.
  Rig.prototype.wire = function () {
    var me = this, c = this.c, p = this.p, I = this.ins, came = [], done = [], src = p.ins.map(function () { return []; }); p.ins.forEach(function (t, i) { if (I[i]) t.to.forEach(function (e) { src[e[0]].push([i, e]); }); });
    function into(k) { if (done[k]) return came[k]; done[k] = 1; came[k] = 0; src[k].forEach(function (s) { came[k] = Math.max(came[k], into(s[0]) + late(p.ins[s[0]])); }); return came[k]; }
    I.forEach(function (q, k) { if (!q) return; q.edges.forEach(function (e) { e.forEach(function (n) { n.disconnect(); }); }); q.edges = []; if (q.tap) { q.out.disconnect(q.tap); } });
    I.forEach(function (q, k) { if (!q) return; into(k); var ky = src[k].some(function (s) { return s[1][2]; }); if (ky !== !!q.keyed) { q.keyed = ky; q.sl.forEach(function (s) { if (s && s.n && E.FX[s.f.k].sc) { if (ky) q.key.connect(s.n, 0, 1); else try { q.key.disconnect(s.n, 0, 1); } catch (e) { } } }); } me.ent[k].disconnect(); if (q.w0) { q.w0.disconnect(); q.w0 = null; } if (came[k] > .0002) { q.w0 = c.createDelay(.5); q.w0.delayTime.value = came[k]; q.all.push(q.w0); me.ent[k].connect(q.w0); q.w0.connect(q.join); } else me.ent[k].connect(q.join); });
    I.forEach(function (q, k) { if (!q) return; if (!q.tap) { q.tap = gain(c, 1); q.all.push(q.tap); } q.tap.disconnect(); q.out.connect(q.tap); q.to = {}; p.ins[k].to.forEach(function (e) { var z = I[e[0]]; if (!z) return; var g = gain(c, e[1]), w = came[e[0]] - came[k] - late(p.ins[k]), l = [g]; if (w > .0002) { var d = c.createDelay(.5); d.delayTime.value = w; q.tap.connect(d); d.connect(g); l.push(d); } else q.tap.connect(g); g.connect(e[2] ? z.key : z.join); q.to[e[0]] = g; q.edges.push(l); }); }); if (I[0].tap) I[0].tap.connect(this.head); this.delay = came[0];
  };
  // Rebuilds one mixer track after its slots changed.
  Rig.prototype.insert = function (k) { var old = this.ins[k], use = this.uses(), me = this; use.forEach(function (u, i) { if (u && (!me.ins[i] || i === k)) me.ins[i] = new Insert(me, i); }); if (old) { old.edges.forEach(function (e) { e.forEach(function (n) { n.disconnect(); }); }); old.edges = []; try { this.ent[k].disconnect(); } catch (e) { } if (this.ins[k] === old) this.ins[k] = undefined; } this.wire(); this.mutes(); if (this.az !== undefined) this.autos(); if (this.onload) this.onload(); if (old) old.kill(); };
  Rig.prototype.beat = function (t) { this.org = t; this.ins.forEach(function (q) { if (q) q.sl.forEach(function (s) { if (s && s.par.org) s.par.org.value = t; }); }); };
  // One channel: its own level and pan on the way to its insert.
  Rig.prototype.chan = function (i) {
    var c = this.c, t = this.p.ch[i], old = this.cs[i], me = this, l = [], runs = [], a = gain(c, 1), at = a, v = gain(c, t.vol), pn = panner(c, t.pan), o = { input: a, vol: v, pan: pn }; l.push(a, v, pn); function add(n, r) { l.push(n); if (r) runs.push(n); return n; }
    if (t.k === 'synth') { var y = t.y, rate = 1 / (E.DIV[y.lr][0] * this.sd); if (y.lp) o.lfoP = wob(c, add, rate, y.lp, null, y.lw); if (y.lf) o.lfoF = wob(c, add, rate, y.lf * 3600, null, y.lw); if (y.lv) { var tr = add(gain(c, 1 - y.lv / 2)); at.connect(tr); at = tr; wob(c, add, rate, y.lv / 2, tr.gain, y.lw); } }
    else if (t.d.drive) { var g = add(gain(c, 1 + t.d.drive * 2)), w = add(shaper(c, 'soft', t.d.drive)); at.connect(g); g.connect(w); at = w; }
    if (t.k === 'synth' && t.y.vw) { var F = [[800, 1150, 2900], [400, 1700, 2600], [350, 2100, 2950], [450, 800, 2830], [325, 700, 2530]][t.y.vw - 1], fo = add(gain(c, 1.6)); F.forEach(function (h, z) { var b = add(eq(c, 'bandpass', h, null, 7)), bg = add(gain(c, [1, .7, .4][z] * 1.6)); at.connect(b); b.connect(bg); bg.connect(fo); }); var dr = add(gain(c, 1 - t.y.vq)), wt = add(gain(c, t.y.vq)), en = add(gain(c, 1)); at.connect(dr); dr.connect(en); fo.connect(wt); wt.connect(en); at = en; }
    at.connect(v); v.connect(pn); if (t.k === 'drum' && t.d.rev) { var s = add(gain(c, t.d.rev)); pn.connect(s); s.connect(this.rev); }
    o.route = function (to) { if (o.to) try { pn.disconnect(o.to); } catch (e) { } o.to = to; pn.connect(to); }; o.route(this.ent[t.ins]); o.kill = function () { runs.forEach(function (q) { try { q.stop(); } catch (e) { } }); l.forEach(function (n) { n.disconnect(); }); }; this.cs[i] = o; if (old) { this.mutes(); setTimeout(function () { old.kill(); }, 1500); }
  };
  Rig.prototype.mutes = function () {
    var p = this.p, me = this, so = p.ins.some(function (t, i) { return i && t.so; }), ok = {}, ns = p.ch.some(function (t) { return t.so; }); if (so) { p.ins.forEach(function (t, i) { if (!i || !t.so) return; (function dn(k) { if (ok[k]) return; ok[k] = 1; p.ins[k].to.forEach(function (e) { dn(e[0]); }); })(i); var up = {}; (function find(k) { if (up[k]) return; up[k] = 1; p.ins.forEach(function (q, j) { if (j && q.to.some(function (e) { return e[0] === k && !e[2]; })) { ok[j] = 1; find(j); } }); })(i); }); }
    p.ins.forEach(function (t, i) { var q = me.ins[i]; if (!q) return; q.out.gain.value = t.mu || (i && so && !ok[i]) ? 0 : 1; if (!me.moved('ins', i, 'vol')) q.vol.gain.value = t.vol * 1.0625; if (q.pan.pan && !me.moved('ins', i, 'pan')) q.pan.pan.value = t.pan; }); p.ch.forEach(function (t, i) { var q = me.cs[i]; if (!q) return; q.input.gain.value = t.mu ? 0 : t.k === 'synth' ? t.y.g : 1; if (!me.moved('ch', i, 'vol')) q.vol.gain.value = t.vol; if (q.pan.pan && !me.moved('ch', i, 'pan')) q.pan.pan.value = t.pan; });
  };
  Rig.prototype.moved = function (k, c, n) { return this.az !== undefined && this.p.clips.some(function (q) { return q.m && !q.mu && q.m.k === k && q.m.c === c && q.m.p === n; }); };
  // Sets one effect setting right away. False means the track has to be rebuilt instead.
  Rig.prototype.set = function (i, k, n, v) { var q = this.ins[i], f = this.p.ins[i].fx[k]; if (!q) return true; if (!q.sl[k]) return !f.on; if (E.FX[f.k].lat && (n === 'look' || (n === 'att' && f.k === 'limit'))) return false; return q.sl[k].set(n, v); };
  Rig.prototype.send = function (i, to, v) { var q = this.ins[i]; if (q && q.to && q.to[to]) q.to[to].gain.value = v; };
  Rig.prototype.stripSet = function (i, n, v) { var q = this.ins[i]; if (!q) return true; if (!q.st) return false; q.st[n].value = v; return true; };
  // ---- automation ----
  E.autoV = function (c, s) { var l = c.pts, i; if (s <= l[0][0]) return l[0][1]; for (i = 1; i < l.length; i++) if (s < l[i][0]) { var a = l[i - 1], b = l[i], x = (s - a[0]) / (b[0] - a[0]), t = b[2] || 0; if (t) x = t > 0 ? Math.pow(x, 1 + t * 5) : 1 - Math.pow(1 - x, 1 - t * 5); return a[1] + (b[1] - a[1]) * x; } return l[l.length - 1][1]; };
  function keyOf(m) { return [m.k, m.u || m.c, m.p].join(':'); }
  // The value a target has at a step, from the last clip that started before it. null: nothing has moved it yet.
  function at_(l, s) { var v = null; l.forEach(function (c) { if (c.at <= s + 1e-6) v = E.autoV(c, Math.min(s - c.at, c.len)); }); return v; }
  Rig.prototype.lanes = function () { var p = this.p, o = {}; p.clips.forEach(function (c) { if (c.m && !c.mu && !p.trk[c.tr].mu) (o[keyOf(c.m)] = o[keyOf(c.m)] || []).push(c); }); return Object.keys(o).map(function (k) { return { l: o[k].sort(function (a, b) { return a.at - b.at; }), t: E.target(p, o[k][0].m), m: o[k][0].m }; }).filter(function (q) { return q.t; }); };
  Rig.prototype.where = function (t, m) { var q; if (m.k === 'fx') { q = this.ins[t.i] && this.ins[t.i].sl[t.s]; return q && q.par[m.p] ? [q.par[m.p], E.isDiv(t.o.k, m.p) ? function (v) { return E.DIVS[Math.round(v)]; } : null] : null; } if (m.k === 'ins') { q = this.ins[t.i]; return q ? m.p === 'vol' ? [q.vol.gain, function (v) { return v * 1.0625; }] : q.pan.pan && [q.pan.pan] : null; } if (m.k === 'to') { q = this.ins[t.i]; return q && q.to[m.p] ? [q.to[m.p].gain] : null; } if (t.y) return null; q = this.cs[t.c]; return q ? m.p === 'vol' ? [q.vol.gain] : q.pan.pan && [q.pan.pan] : null; };
  Rig.prototype.still = function () { var me = this, n = this.c.currentTime; (this.al || []).forEach(function (q) { try { q[0].cancelScheduledValues(n); q[0].setValueAtTime(q[1], n); } catch (e) { } }); this.al = []; this.am = []; };
  Rig.prototype.autos = function (zero, step, until, more) {
    var me = this, sd = this.sd, now = this.c.currentTime; if (zero !== undefined) { this.az = zero; this.as = step; this.au = until; } if (!more) this.still(); this.lanes().forEach(function (L) {
      if (L.t.y) { (me.am[L.t.c] = me.am[L.t.c] || {})[L.m.p] = L; return; } var w = me.where(L.t, L.m); if (!w) return; var P = w[0], d = L.t.d, f = w[1] || function (v) { return v; }, jump = /^e|^sw$|^n$/.test(d[5]), get = function (s) { var x = at_(L.l, s); return x === null ? null : f(jump ? Math.round(E.real(d, x)) : E.real(d, x)); }, base = f(L.t.o[d[0]]), a = Math.max(me.as, (now - me.az) / sd), z = me.au || E.end(me.p) + 64; if (!more) me.al.push([P, base]); var v0 = get(a), last = v0 === null ? base : v0; P.setValueAtTime(last, Math.max(now, me.az + a * sd));
      L.l.forEach(function (c, ci) { var nx = L.l[ci + 1], e = Math.min(c.at + c.len, nx ? nx.at : Infinity, z), s = Math.max(c.at, a), marks = c.pts.map(function (q) { return c.at + q[0]; }); if (s >= e) return; if (s === c.at) P.setValueAtTime(get(s), Math.max(now, me.az + s * sd)); for (var g = s; g < e - 1e-6;) { var n = Math.min(e, Math.floor(g * 2 + 1e-6) / 2 + .5); marks.forEach(function (m) { if (m > g + 1e-6 && m < n) n = m; }); var q0 = E.autoV(c, n - 1e-4 - c.at), v = f(jump ? Math.round(E.real(d, q0)) : E.real(d, q0)); if (jump) P.setValueAtTime(v, me.az + n * sd); else P.linearRampToValueAtTime(v, me.az + n * sd); g = n; } });
    });
  };
  Rig.prototype.keep = function (g, end) { if (this.live) { this.on.push({ g: g, end: end }); if (this.on.length > 80) { var n = this.c.currentTime; this.on = this.on.filter(function (q) { return q.end > n; }); } } };
  Rig.prototype.hit = function (i, n, t, dur, vel, from, held, at) { var c = this.p.ch[i]; if (!c || !this.cs[i]) return null; if (c.k === 'drum') { this.drum(i, t, vel, n - 60, dur); return null; } return this.note(i, n, t, dur, vel, from, held, at); };

  // Runs a hit through its channel's envelopes, LFOs and filter. Gives back when it ends.
  Rig.prototype.shape = function (q, g, src, t, end, dur, to) {
    var c = this.c, e = q.e, at = g, bpm = this.p.bpm, me = this, l = [], full = end - t, gate = q.gate && dur; if (!e && !q.ft && !gate) { g.connect(to); return end; }
    var V_ = e && e.vol, kv = V_ && V_.tp ? 120 / bpm : 1, rel = V_ && V_.on ? V_.rel * kv : .012, off = gate ? dur : V_ && V_.on ? Math.max(.005, full - Math.min(rel, full * .5)) : full, n = gate ? Math.min(full, off + rel) : full; n = Math.max(.01, n);
    function line(pr, k, map) { var a = E.evLine(e[k], k, n, off, bpm, t, map); try { pr.setValueCurveAtTime(a, t, n); } catch (x) { pr.setValueAtTime(a[0], t); for (var i = 1; i < a.length; i += 4) pr.linearRampToValueAtTime(a[i], t + n * i / (a.length - 1)); } }
    function on(k) { return e && E.evOn(e[k]); }
    if (on('pit')) src.forEach(function (s) { if (s.playbackRate) { var b = s.playbackRate.value; line(s.playbackRate, 'pit', function (v) { return b * Math.pow(2, v / 12); }); } else line(s.detune, 'pit', function (v) { return v * 100; }); });
    if (q.ft) { var x0 = q.fx === undefined ? 1 : q.fx, y0 = q.fy || 0; (q.ft === 2 ? [0, 1] : [0]).forEach(function () { var b = eq(c, [0, 'lowpass', 'lowpass', 'bandpass', 'highpass', 'notch'][q.ft], E.cutHz(x0), null, E.cutQ(y0)); if (on('mx')) line(b.frequency, 'mx', function (v) { return Math.min(E.cutHz(x0 + v), c.sampleRate * .47); }); if (on('my')) line(b.Q, 'my', function (v) { return E.cutQ(y0 + v); }); at.connect(b); at = b; l.push(b); }); }
    if (on('vol') || gate) { var a = c.createGain(); if (on('vol')) line(a.gain, 'vol', function (v) { return v; }); if (n < full - .001 || !on('vol') || !e.vol.on) { var z = c.createGain(); z.gain.setValueAtTime(1, t); z.gain.setValueAtTime(1, t + Math.max(0, n - Math.min(rel, .012))); z.gain.linearRampToValueAtTime(0, t + n); at.connect(z); at = z; l.push(z); } at.connect(a); at = a; l.push(a); }
    if (on('pan') && c.createStereoPanner) { var w = c.createStereoPanner(); line(w.pan, 'pan', function (v) { return v; }); at.connect(w); at = w; l.push(w); }
    at.connect(to); if (n < full) src.forEach(function (s) { try { s.stop(t + n + .02); } catch (x) { } }); src[src.length - 1].addEventListener('ended', function () { setTimeout(function () { l.forEach(function (x) { try { x.disconnect(); } catch (y) { } }); }, me.live ? 420 : 0); }); return t + n;
  };

  // Stops what's still ringing in a group when the next hit lands. Hits at the same moment are a layer, so they leave each other alone.
  Rig.prototype.choke = function (k, quiet, v) {
    var now = this.live ? this.c.currentTime : -1, l = (this.chok[k] || []).filter(function (o) { return o.end > now; });
    function cut(o, t) { if (t >= o.end - .015) return; o.end = t; try { o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, .003); o.src.forEach(function (s) { s.stop(t + .03); }); } catch (e) { } }
    l.forEach(function (o) { if (o.t < v.t - .004) { if (!o.quiet) cut(o, v.t); } else if (o.t > v.t + .004 && !quiet) cut(v, o.t); }); l.push(v); v.quiet = quiet; this.chok[k] = l;
  };

  Rig.prototype.drum = function (i, t, vel, up, dur) {
    var c = this.c, q = this.p.ch[i].d, g = c.createGain(), end, f = Math.pow(2, (q.tune + (up || 0) + 60 - (q.root === undefined ? 60 : q.root) + (q.fine || 0) / 100) / 12), src = [], me = this; if (t < c.currentTime) t = c.currentTime;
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
    if (!src.length) return; end = this.shape(q, g, src, t, end, dur, this.cs[i].input);
    var ck = E.cutOf(q); if (ck) this.choke(ck < 3 ? 'hat' : ck === 3 ? '808' : i, ck === 1, { g: g, t: t, end: end, src: src });
    var last = src[src.length - 1]; if (last) last.onended = function () { setTimeout(function () { try { g.disconnect(); } catch (e) { } }, me.live ? 400 : 0); }; this.keep(g, end);
  };

  Rig.prototype.note = function (i, n, t, dur, vel, from, held, step) {
    var s = this.p.ch[i].y, st = this.cs[i], c = this.c, g = c.createGain(), oscs = [], xs = [], me = this, mv = this.am[i]; if (!s || !st) return null; if (t < c.currentTime) t = c.currentTime;
    if (mv && step !== undefined) { var s2 = {}; for (var kk in s) s2[kk] = s[kk]; Object.keys(mv).forEach(function (q) { var x = at_(mv[q].l, step); if (x !== null) s2[q] = E.real(mv[q].t.d, x); }); s = s2; }
    var f = hz(n), max = c.sampleRate * .45, fl = c.createBiquadFilter(), f2 = s.sl ? c.createBiquadFilter() : null, end = f2 || fl, head = fl, cents = s.dr ? (Math.random() * 2 - 1) * s.dr * 18 : 0; [fl, f2].forEach(function (q, z) { if (!q) return; q.type = s.ft; q.Q.value = f2 && !z ? .7 : s.fq; if (s.ft === 'peaking') q.gain.value = f2 ? 7 : 14; if (st.lfoF) st.lfoF.connect(q.detune); }); if (f2) fl.connect(f2); end.connect(g); g.connect(st.input);
    if (s.fdr) { var dg = gain(c, 1 + s.fdr * 5), ds = shaper(c, 'soft', .32), dn = gain(c, 1.6 / (1 + s.fdr * 2.2)); dg.connect(ds); ds.connect(dn); dn.connect(fl); head = dg; }
    var base = cl(s.fc * Math.pow(2, (n - 60) / 12 * s.kt + (vel - .8) * s.vf * 5), 30, max), pk = cl(base * Math.pow(2, s.fe * 6), 30, max), su = cl(base * Math.pow(2, s.fe * 6 * s.fs), 30, max);
    [fl, f2].forEach(function (q) { if (!q) return; if (s.fe) { if (s.fa > .001) { q.frequency.setValueAtTime(base, t); q.frequency.exponentialRampToValueAtTime(pk, t + s.fa); } else q.frequency.setValueAtTime(pk, t); q.frequency.setTargetAtTime(su, t + s.fa + .004, s.fd / 3); } else q.frequency.value = base; });
    var off = t + dur, A = Math.max(.001, s.a), D0 = s.dl, T0 = t + D0, stop = off + s.r * 1.4 + .03, notes = [];
    function run(x) { oscs.push(x); x.start(t); return x; }
    function tuned(x, r, cent) { if (from && s.glide) { x.frequency.setValueAtTime(hz(from) * r, t); x.frequency.exponentialRampToValueAtTime(f * r, t + s.glide); } else x.frequency.setValueAtTime(f * r, t); bend(x, cent); }
    function bend(x, cent) { if (s.pe) { x.detune.setValueAtTime(cent + cents + s.pe * 100, t); x.detune.setTargetAtTime(cent + cents, t, s.pt / 3); } else x.detune.value = cent + cents; if (st.lfoP) { st.lfoP.connect(x.detune); xs.push(x); } }
    function wave(x, w, o) { if (w === 'custom') x.setPeriodicWave(drawn(c, o.cw)); else if (E.WAVES && E.WAVES[w]) x.setPeriodicWave(table(c, w)); else x.type = w; }
    s.o.forEach(function (o, k) {
      if (!o.vol && !(k === 1 && (s.fm || s.rm) && s.eng === 'va')) return; var nU = o.uni, r = Math.pow(2, o.oct + o.semi / 12);
      for (var u = 0; u < nU; u++) {
        var sp = nU > 1 ? (u / (nU - 1) * 2 - 1) : 0, a = gain(c, o.vol * 1.1 / Math.sqrt(nU)), x = run(c.createOscillator()); wave(x, o.w, o); tuned(x, r, o.cent + sp * s.spread);
        if (o.w2) { var y = run(c.createOscillator()), g1 = c.createGain(), g2 = c.createGain(), m0 = cl(s.ms, 0, 1), m1 = cl(s.ms + s.me, 0, 1); wave(y, o.w2, o); tuned(y, r, o.cent + sp * s.spread); g1.gain.setValueAtTime(1 - m0, t); g2.gain.setValueAtTime(m0, t); if (s.me) { g1.gain.linearRampToValueAtTime(1 - m1, t + s.mt); g2.gain.linearRampToValueAtTime(m1, t + s.mt); } x.connect(g1); y.connect(g2); g1.connect(a); g2.connect(a); } else x.connect(a);
        if (nU > 1) { var pn = panner(c, sp * .6); a.connect(pn); pn.connect(head); } else a.connect(k === 0 && s.rm ? ring() : head); if (k === 1) oscs.mod = oscs.mod || x; if (k === 0) (oscs.car = oscs.car || []).push(x);
      }
    });
    function ring() { var q = gain(c, 1 - s.rm); q.connect(head); oscs.ring = q; return q; } if (oscs.ring && oscs.mod) { var rg = gain(c, s.rm * 1.6); oscs.mod.connect(rg); rg.connect(oscs.ring.gain); }
    if (s.fm && oscs.mod && oscs.car) { var mg = c.createGain(); mg.gain.setValueAtTime(s.fm * f * 6, t); mg.gain.setTargetAtTime(s.fm * f * 6 * Math.max(.15, s.s), t, s.d / 2); oscs.mod.connect(mg); oscs.car.forEach(function (x) { mg.connect(x.frequency); }); }
    if (s.eng === 'fm') { var al = E.ALGS[s.alg], no = al[2].length; var ops = s.op.map(function (o, k) { var hear = al[2].indexOf(k) >= 0, use = o.l > 0 && (hear || al[1].some(function (q) { return q[0] === k; })); if (!use) return null; var x = run(c.createOscillator()), e = c.createGain(), v = hear ? o.l * .85 / Math.sqrt(no) : o.l * o.l * 7 * f * o.r * (.45 + vel * .65); tuned(x, o.r, 0); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + o.a); e.gain.setTargetAtTime(v * o.s, t + o.a, o.d / 3); x.connect(e); if (hear) e.connect(head); return { x: x, e: e }; }); al[1].forEach(function (q) { if (ops[q[0]] && ops[q[1]]) ops[q[0]].e.connect(ops[q[1]].x.frequency); }); }
    else if (s.eng === 'pluck' || s.eng === 'modal') s.st.forEach(function (add, k) { var nn = n + s.tr + Math.round(add), b = s.eng === 'pluck' ? E.pluckBuf(c, cl(nn, 12, 120), s.pbr, s.pdp, s.pps, s.phd) : E.modalBuf(c, cl(nn, 12, 120), s.mat, s.mdc, s.mst), x = c.createBufferSource(), a = gain(c, 1 / Math.sqrt(s.st.length)); x.buffer = b; if (x.detune) bend(x, (add - Math.round(add)) * 100); x.connect(a); if (s.st.length > 1) { var pn = panner(c, (k / (s.st.length - 1) - .5) * .5); a.connect(pn); pn.connect(head); } else a.connect(head); run(x); });
    if (s.noise) { var ns = c.createBufferSource(), ng = gain(c, s.noise * .4); ns.buffer = noise(c); ns.loop = true; ns.connect(ng); ng.connect(head); run(ns); }
    if (!oscs.length) { g.disconnect(); return null; }
    var pkv = vel * .8, HO = T0 + A + s.h; g.gain.setValueAtTime(0, t); if (D0) g.gain.setValueAtTime(0, T0);
    function lev(at) { var e = at - T0; return e <= 0 ? 0 : e < A ? pkv * e / A : at < HO ? pkv : pkv * (s.s + (1 - s.s) * Math.exp(-(at - HO) / (s.d / 3))); }
    function rel(at) { g.gain.setValueAtTime(Math.max(0, lev(at)), at); g.gain.setTargetAtTime(0, at, s.r / 4); }
    if (!held && dur < D0 + A) { if (dur > D0) g.gain.linearRampToValueAtTime(pkv * (dur - D0) / A, off); } else { g.gain.linearRampToValueAtTime(pkv, T0 + A); if (s.h) g.gain.setValueAtTime(pkv, HO); g.gain.setTargetAtTime(pkv * s.s, HO, s.d / 3); }
    var v = { g: g, up: function () { var now = c.currentTime; if (g.gain.cancelScheduledValues) g.gain.cancelScheduledValues(now); if (now - T0 < A) g.gain.setTargetAtTime(0, now, s.r / 4); else rel(now); oscs.forEach(function (x) { x.stop(now + s.r * 1.4 + .03); }); } };
    if (!held) { rel(off); oscs.forEach(function (x) { x.stop(stop); }); }
    var left = oscs.length; oscs.forEach(function (x) { x.onended = function () { if (--left) return; try { g.disconnect(); fl.disconnect(); if (st.lfoP) xs.forEach(function (x) { try { st.lfoP.disconnect(x.detune); } catch (e) { } }); if (st.lfoF) { st.lfoF.disconnect(fl.detune); if (f2) st.lfoF.disconnect(f2.detune); } } catch (e) { } }; });
    this.keep(g, held ? 1e9 : stop); return v;
  };
  Rig.prototype.click = function (t, hi) { var c = this.c, o = c.createOscillator(), g = c.createGain(); o.frequency.value = hi ? 1600 : 1100; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + .06); this.keep(g, t + .06); };
  // Starts every audio clip that sounds from "step" on. zero: the clock time of step 0. until: where a loop ends. more: add to what's playing.
  Rig.prototype.vocals = function (zero, step, until, more) {
    var me = this, c = this.c; if (zero !== undefined) { this.vz = zero; this.vs = step; this.vu = until; } if (this.vz !== undefined) this.autos(this.vz, this.vs, this.vu, more); if (!more) { this.vx.forEach(function (s) { try { s.onended = null; s.stop(); } catch (e) { } }); this.vx = []; } if (this.vz === undefined) return;
    var from = Math.max(c.currentTime + (this.live ? .01 : 0), this.vz + this.vs * this.sd), stop = this.vu ? this.vz + this.vu * this.sd : Infinity;
    E.flat(this.p.clips, this.sd).forEach(function (q) {
      if (!q.a || q.mu || me.p.trk[q.tr].mu) return; var b = me.clip(q, me.p.ins[q.ins]); if (!b) return; var t0 = me.vz + q.at * me.sd, len = Math.min(q.len, b.duration - q.off), skip = Math.max(0, from - t0), e = Math.min(t0 + len, stop); if (t0 + skip >= e - .005) return;
      var s = c.createBufferSource(), g = c.createGain(), a = t0 + skip; s.buffer = b; var fi = Math.min(q.fi, len / 2), fo = Math.min(q.fo, len / 2);
      if (skip < fi) { g.gain.setValueAtTime(q.g * skip / fi, a); g.gain.linearRampToValueAtTime(q.g, t0 + fi); } else g.gain.setValueAtTime(q.g, a); if (fo > .001 && t0 + len - fo > a) { g.gain.setValueAtTime(q.g, t0 + len - fo); g.gain.linearRampToValueAtTime(0, t0 + len); }
      s.connect(g); g.connect(me.ent[q.ins]); s.start(a, q.off + skip, e - a); me.vx.push(s);
    });
  };
  Rig.prototype.hush = function () { var n = this.c.currentTime; this.on.forEach(function (q) { if (q.end > n) try { q.g.gain.cancelScheduledValues(n); q.g.gain.setTargetAtTime(0, n, .012); } catch (e) { } }); this.on = []; this.vx.forEach(function (s) { try { s.stop(); } catch (e) { } }); this.vx = []; this.vz = undefined; this.still(); this.az = undefined; };
  E.Rig = Rig;

  // A clip can hold several takes and a list of which one plays from when. This lays it out as plain clips.
  E.flat = function (clips, sd) { var l = []; clips.forEach(function (c) { if (!c.tk) { l.push(c); return; } var m = c.cm && c.cm.length ? c.cm : [[0, 0]]; m.forEach(function (s, i) { var a = Math.max(0, s[0]), z = i + 1 < m.length ? Math.min(m[i + 1][0], c.len) : c.len, k = c.tk[s[1]]; if (!k || z - a < .003) return; var x = i + 1 < m.length ? .012 : 0; l.push({ i: c.i, tr: c.tr, at: c.at + a / sd, len: z - a + x, a: k[0], off: k[1] + a, ins: c.ins, g: c.g, fi: i ? .012 : c.fi, fo: x || c.fo, mu: c.mu, n: c.n }); }); }); return l; };

  // ================= turning clips into a list of things to play =================
  E.end = function (p) { var sd = 60 / p.bpm / 4; return p.clips.reduce(function (a, c) { return Math.max(a, c.at + (c.a ? c.len / sd : c.len)); }, 0); };
  // Turns held chords into a run of single notes.
  E.arp = function (l, y) { var g = {}, out = [], st = E.DIV[y.at][0]; l.forEach(function (n) { var k = Math.round(n[0] * 50); (g[k] = g[k] || []).push(n); }); Object.keys(g).forEach(function (k) { var q = g[k], ps = q.map(function (n) { return n[2]; }), up = y.ar === 5 ? ps : ps.slice().sort(function (a, b) { return a - b; }), seq = [], o, s0 = q[0][0], len = Math.max.apply(null, q.map(function (n) { return n[1]; })), v = q[0][3], seed = +k + 7; for (o = 0; o < y.ao; o++) up.forEach(function (n) { seq.push(Math.min(131, n + 12 * o)); }); if (y.ar === 2) seq.reverse(); if (y.ar === 3 && seq.length > 2) seq = seq.concat(seq.slice(1, -1).reverse()); for (var i = 0; i * st < len - 1e-6; i++) { if (y.ar === 6) up.forEach(function (n) { out.push([s0 + i * st, Math.min(st, len - i * st) * y.ag, n, v]); }); else { seed = (seed * 1103515245 + 12345) & 0x7fffffff; out.push([s0 + i * st, Math.min(st, len - i * st) * y.ag, seq[y.ar === 4 ? seed % seq.length : i % seq.length], v]); } } }); return out; };
  E.compile = function (p, clips) {
    var ev = [], sw = p.swing; function sg(s) { return Math.floor(s) % 2 ? s + sw * .66 : s; }
    clips.forEach(function (b) { if (b.a || b.m || b.mu || (p.trk[b.tr] && p.trk[b.tr].mu)) return; var q = p.pats[b.p], L = E.plen(q), o = (b.o || 0) % L, at = b.at - o; for (; at < b.at + b.len; at += L) lay(q, at, b.at, b.at + b.len); });
    function lay(q, at, a, z) {
      q.t.forEach(function (l, i) {
        var c = p.ch[i]; if (!c || c.mu) return; var mono = c.k === 'synth' && c.y.mono, prev = null, s = l.filter(function (n) { return !n[4] && at + n[0] >= a - 1e-6 && at + n[0] < z - 1e-6; }); if (c.k === 'synth' && c.y.ar) s = E.arp(s, c.y); if (mono) s.sort(function (x, y) { return x[0] - y[0] || x[2] - y[2]; });
        s.forEach(function (n, j) { var ln = Math.min(n[1], z - at - n[0]), from = 0; if (mono) { for (var k = j + 1; k < s.length; k++) if (s[k][0] > n[0]) { ln = Math.min(ln, s[k][0] - n[0]); break; } if (prev && prev[0] + prev[1] >= n[0] - .01) from = prev[2]; prev = n; } ev.push({ s: at + sg(n[0]), c: i, n: n[2], l: ln, v: n[3], f: from }); });
      });
    }
    return ev.sort(function (a, b) { return a.s - b.s; });
  };
  Rig.prototype.fire = function (ev, a, b, zero, shift) { for (var i = 0; i < ev.length; i++) { var e = ev[i]; if (e.s < a) continue; if (e.s >= b) break; this.hit(e.c, e.n, zero + (e.s + (shift || 0)) * this.sd, e.l * this.sd, e.v, e.f, false, e.s); } };

  // ================= rendering =================
  E.render = function (p, src, clip, o, say) {
    o = o || {}; var sd = 60 / p.bpm / 4, from = o.from || 0, to = o.to || E.end(p), secs = (to - from) * sd, tail = o.tail === undefined ? 3 : o.tail, zero = -from * sd, sr = 44100, c, len = Math.ceil((secs + tail) * sr);
    if (secs < .5) return Promise.reject(new Error('There\'s nothing in the playlist yet. Put some patterns in it first.')); if (secs > E.MAX) return Promise.reject(new Error('Songs can be up to 5 minutes long.'));
    try { c = new OC(2, len, sr); } catch (e) { return Promise.reject(new Error('This device can\'t render a song that long. Try a shorter one.')); }
    return E.ready(c).then(function (ok) { if (!ok) throw new Error('This browser is too old to run the mixer effects. Update it and try again.');
    var rig = new Rig(c, p, src, clip, false, zero), ev = E.compile(p, p.clips), W = 1, tot = secs + tail, k; rig.vocals(zero, from, o.to ? to : 0);
    function win(n) { rig.fire(ev, from + n * W / sd, Math.min(from + (n + 1) * W / sd, to + 1e-6), zero); }
    if (c.suspend && !/Firefox/.test(navigator.userAgent)) { win(0); win(1); for (k = 1; k * W < tot - .1; k++) (function (n) { c.suspend(n * W).then(function () { win(n + 1); if (say) say(Math.min(1, n * W / tot)); c.resume(); }); })(k); }
    else rig.fire(ev, from, to + 1e-6, zero);
    return new Promise(function (ok, no) { c.oncomplete = function (e) { var b = e.renderedBuffer, L = Math.round((rig.delay + late(p.ins[0])) * sr); if (L > 0) for (var q = 0; q < 2; q++) { var d = b.getChannelData(q); d.copyWithin(0, L); d.fill(0, d.length - L); } ok(b); }; var r = c.startRendering(); if (r && r.catch) r.catch(no); }); });
  };
  // ================= stretching =================
  // Longer or shorter at the same pitch. Finds pieces that line up, then overlaps them. k: how many times longer.
  E.stretch = function (L, R, k, sr) {
    var F = Math.round(sr * .06) & ~1, H = F / 2, S = Math.round(sr * .012), n = L.length, m = Math.max(F, Math.round(n * k)), a = new Float32Array(m + F * 2), b = R ? new Float32Array(m + F * 2) : null, w = new Float32Array(F), i, pos = 0, mono = new Float32Array(n); for (i = 0; i < F; i++) w[i] = .5 - .5 * Math.cos(6.283185 * i / F); for (i = 0; i < n; i++) mono[i] = R ? L[i] + R[i] : L[i];
    for (var o = 0; o < m + H; o += H) { var want = Math.round(o / k), best = want, bs = -1e9; if (o) { var nat = pos + H; for (var d = -S; d <= S; d += 4) { var s = 0, q = want + d; if (q < 0) continue; for (i = 0; i < H; i += 6) s += (mono[q + i] || 0) * (mono[nat + i] || 0); if (s > bs) { bs = s; best = q; } } var c = best; for (d = -3; d <= 3; d++) { s = 0; q = c + d; if (q < 0) continue; for (i = 0; i < H; i += 3) s += (mono[q + i] || 0) * (mono[nat + i] || 0); s *= .5; if (d === -3 || s > bs) { bs = s; best = q; } } } pos = best; for (i = 0; i < F; i++) { var g = !o && i < H ? 1 : w[i], v = pos + i; if (v >= n || v < 0) continue; a[o + i] += L[v] * g; if (b) b[o + i] += R[v] * g; } }
    return [a.slice(0, m), b && b.slice(0, m)];
  };
  // Longer or shorter with the pitch following, like a tape.
  E.resamp = function (x, k) { var m = Math.round(x.length * k), y = new Float32Array(m); for (var i = 0; i < m; i++) { var p = i / k, j = Math.floor(p), f = p - j, a = x[j - 1] || 0, b = x[j] || 0, c = x[j + 1] || 0, d = x[j + 2] || 0; y[i] = ((( .5 * (d - a) + 1.5 * (b - c)) * f + a - 2.5 * b + 2 * c - .5 * d) * f + .5 * (c - a)) * f + b; } return y; };

  // ================= measuring =================
  function bqd(x, b0, b1, b2, a1, a2) { var y = new Float32Array(x.length), p = 0, q = 0, i; for (i = 0; i < x.length; i++) { var v = x[i], o = b0 * v + p; p = b1 * v - a1 * o + q; q = b2 * v - a2 * o; y[i] = o; } return y; }
  function rbj(t, f, q, g, sr) { var w = 6.283185307 * f / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = Math.pow(10, g / 40), r = 2 * Math.sqrt(A) * al, a0, l; if (t === 'hs') { a0 = (A + 1) - (A - 1) * c + r; l = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r), 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]; } else if (t === 'hp') { a0 = 1 + al; l = [(1 + c) / 2, -(1 + c), (1 + c) / 2, -2 * c, 1 - al]; } else { a0 = 1 + al; l = [(1 - c) / 2, 1 - c, (1 - c) / 2, -2 * c, 1 - al]; } return l.map(function (v) { return v / a0; }); }
  // Loudness the way streaming sites measure it (BS.1770), the highest peak, and how wide it is.
  E.loud = function (b) {
    var sr = b.sampleRate, L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L, H = Math.round(sr * .1), z = [], pk = 0, i, k, over = 0, mm = 0, ss = 0; [L, R].forEach(function (x) { var s = rbj('hs', 1681.97, .7072, 4, sr), h = rbj('hp', 38.135, .5003, 0, sr), y = bqd(bqd(x, s[0], s[1], s[2], s[3], s[4]), h[0], h[1], h[2], h[3], h[4]); for (k = 0; (k + 1) * H <= y.length; k++) { var e = 0; for (i = k * H; i < (k + 1) * H; i++) e += y[i] * y[i]; z[k] = (z[k] || 0) + e / H; } });
    for (i = 0; i < L.length; i++) { var a = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (a > pk) pk = a; if (a > .985) over++; var m = (L[i] + R[i]) / 2, d = (L[i] - R[i]) / 2; mm += m * m; ss += d * d; } var w = []; for (k = 0; k + 4 <= z.length; k++) w.push((z[k] + z[k + 1] + z[k + 2] + z[k + 3]) / 4); var lu = function (v) { return -.691 + 10 * Math.log(Math.max(v, 1e-12)) / Math.LN10; }, mean = function (l) { return l.reduce(function (a, v) { return a + v; }, 0) / Math.max(1, l.length); }; w = w.filter(function (v) { return lu(v) > -70; }); var g = lu(mean(w)) - 10; w = w.filter(function (v) { return lu(v) > g; });
    return { lufs: w.length ? lu(mean(w)) : -70, peak: 20 * Math.log(Math.max(pk, 1e-6)) / Math.LN10, over: over / L.length, side: 10 * Math.log(Math.max(ss, 1e-12) / Math.max(mm, 1e-12)) / Math.LN10 };
  };
  E.BANDS = [['Sub', 20, 60], ['Bass', 60, 120], ['Low mids', 120, 400], ['Mids', 400, 2000], ['Presence', 2000, 6000], ['Air', 6000, 16000]];
  // How the energy is shared between lows and highs, in dB of the whole.
  E.bands = function (b) { var sr = b.sampleRate, L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L, x = new Float32Array(L.length), t = 0, i; for (i = 0; i < x.length; i++) { x[i] = (L[i] + R[i]) / 2; } var e = E.BANDS.map(function (q) { var y = x; [0, 1].forEach(function () { var h = rbj('hp', q[1], .7071, 0, sr), l = rbj('lp', q[2], .7071, 0, sr); y = bqd(y, h[0], h[1], h[2], h[3], h[4]); y = bqd(y, l[0], l[1], l[2], l[3], l[4]); }); var s = 0; for (var k = 0; k < y.length; k++) s += y[k] * y[k]; t += s; return s; }); return e.map(function (v) { return 10 * Math.log(Math.max(v, 1e-12) / Math.max(t, 1e-12)) / Math.LN10; }); };
  E.MAX = 300;
  function rest() { return new Promise(function (ok) { setTimeout(ok, 0); }); }
  E.wav = function (b, bits) {
    bits = bits || 16; var n = b.length, ch = b.numberOfChannels, by = bits / 8, a = new ArrayBuffer(44 + n * ch * by), v = new DataView(a), i, c, o = 44, d = [], q = rnd(77); function w(p, s) { for (var q = 0; q < s.length; q++) v.setUint8(p + q, s.charCodeAt(q)); }
    w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * by, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, bits === 32 ? 3 : 1, true); v.setUint16(22, ch, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * ch * by, true); v.setUint16(32, ch * by, true); v.setUint16(34, bits, true); w(36, 'data'); v.setUint32(40, n * ch * by, true);
    for (c = 0; c < ch; c++) d.push(b.getChannelData(c)); for (i = 0; i < n; i++) for (c = 0; c < ch; c++) { var x = d[c][i]; if (bits === 32) v.setFloat32(o, x, true); else if (bits === 24) { x = Math.round(cl(x, -1, 1) * 8388607); v.setInt16(o, x & 65535, true); v.setInt8(o + 2, x >> 16); } else v.setInt16(o, Math.round(cl(x * 32767 + (x ? (q() + q()) * .5 : 0), -32768, 32767)), true); o += by; } return new Blob([a], { type: 'audio/wav' });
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
  E.voxOf = function (t) { var v = { gate: 0, ess: 0, tune: 0, speed: .7, shift: 0, size: 0 }; t.fx.forEach(function (f) { if (f.on && E.FX[f.k].pre) E.FX[f.k].p.forEach(function (q) { v[q[0]] = f[q[0]]; }); }); return v; };
  E.needs = function (v) { return v.gate > 0 || v.ess > 0 || v.tune > 0 || v.shift || v.size; };
  E.voxKey = function (v, p) { return [v.gate, v.ess, v.tune, v.tune ? v.speed : 0, v.shift, v.size, v.tune ? p.key + p.scale : ''].join('_'); };
  E.voxDo = function (x, sr, v, p, f0) { var y = x; if (v.gate) y = gateIt(y, sr, v.gate); return ((v.tune || v.shift || v.size) ? (f0 ? Promise.resolve(f0) : E.pitch(x, sr)).then(function (f) { y = repitch(y, sr, f, v, p.key, p.scale); return f; }) : Promise.resolve(f0)).then(function (f) { if (v.ess) y = essIt(y, sr, v.ess); return { d: y, f0: f }; }); };

  // ================= microphone =================
  // want: which device, and which of its inputs: '1', '2', or a pair such as '12' for stereo.
  E.mic = function (c, onData, want) {
    want = want || {}; var ch = String(want.ch || '1').split('').map(Number), md = navigator.mediaDevices, top = Math.max.apply(0, ch); if (!md || !md.getUserMedia) return Promise.reject(new Error('Recording doesn\'t work in this browser. Open the app in Safari or Chrome.'));
    if (navigator.audioSession) try { navigator.audioSession.type = 'play-and-record'; } catch (e) { }
    var ask = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: Math.max(2, top) } }; if (want.dev) ask.deviceId = { exact: want.dev };
    return md.getUserMedia({ audio: ask }).catch(function (e) { var n = e && e.name; throw new Error(want.dev && (n === 'OverconstrainedError' || n === 'NotFoundError') ? 'That input isn\'t plugged in. Pick another one in Options, Audio settings.' : n === 'NotFoundError' ? 'No microphone found.' : n === 'NotReadableError' ? 'Another program is using that input. Close it and try again.' : 'The app isn\'t allowed to use your microphone. Turn it on in your settings and try again.'); }).then(function (st) {
      var tk = st.getAudioTracks()[0], has = (tk && tk.getSettings && tk.getSettings().channelCount) || 2; if (top > has && ch.length === 1) { st.getTracks().forEach(function (t) { t.stop(); }); throw new Error('That device only gives this browser ' + (has === 1 ? 'one input.' : has + ' inputs.')); }
      var s = c.createMediaStreamSource(st), z = gain(c, 0), sp = c.createChannelSplitter(Math.max(2, has)), out = c.createChannelMerger(ch.length), node; s.connect(sp); ch.forEach(function (k, i) { sp.connect(out, Math.min(k, has) - 1, i); }); z.connect(c.destination); function wire(n) { node = n; out.connect(n); n.connect(z); }
      function old() { var n = c.createScriptProcessor(4096, ch.length, 1); n.onaudioprocess = function (e) { var b = e.inputBuffer; onData(Math.round((e.playbackTime !== undefined ? e.playbackTime : c.currentTime) * c.sampleRate) - 4096, new Float32Array(b.getChannelData(0)), ch.length > 1 ? new Float32Array(b.getChannelData(1)) : null); }; wire(n); }
      var up = c.audioWorklet && window.AudioWorkletNode ? (c.t2dRec = c.t2dRec || c.audioWorklet.addModule('rec.js?v=2')).then(function () { var n = new AudioWorkletNode(c, 't2d-rec', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: ch.length, channelCountMode: 'explicit', channelInterpretation: 'discrete' }); n.port.onmessage = function (e) { onData(e.data.f, e.data.d, e.data.r); }; wire(n); }).catch(old) : Promise.resolve(old());
      return up.then(function () { return { node: out, has: has, label: tk ? tk.label : '', close: function () { try { s.disconnect(); sp.disconnect(); out.disconnect(); node.disconnect(); z.disconnect(); } catch (e) { } if (node.port) node.port.onmessage = null; st.getTracks().forEach(function (t) { t.stop(); }); if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) { } } }; });
    });
  };
  // Joins recorded pieces into one stretch, from frame a to frame b.
  E.join = function (l, a, b, k) { k = k || 'd'; var o = new Float32Array(Math.max(0, b - a)); l.forEach(function (q) { var x = q[k]; if (!x) return; var s = q.f - a, i0 = Math.max(0, -s), i1 = Math.min(x.length, o.length - s); if (i1 > i0) o.set(x.subarray(i0, i1), s + i0); }); return o; };
  // Finds how long after each click the microphone heard it.
  E.lag = function (x, sr, at) { var l = []; at.forEach(function (t) { var a = Math.round(t * sr), n = Math.round(.42 * sr), pk = 0, i, nf = 0; for (i = Math.max(0, a - Math.round(.05 * sr)); i < a; i++) nf = Math.max(nf, Math.abs(x[i] || 0)); for (i = a; i < a + n && i < x.length; i++) pk = Math.max(pk, Math.abs(x[i])); if (pk < .004 || pk < nf * 2.5) return; for (i = a; i < a + n; i++) if (Math.abs(x[i]) > pk * .4) { l.push((i - a) / sr); break; } }); if (l.length < 3) return null; l.sort(function (p, q) { return p - q; }); var m = l[Math.floor(l.length / 2)]; return l.filter(function (v) { return Math.abs(v - m) < .015; }).length >= 3 ? m : null; };

  // ================= project files =================
  E.i16 = function (f) { var o = new Int16Array(f.length); for (var i = 0; i < f.length; i++) o[i] = cl(f[i], -1, 1) * 32767; return o; };
  E.f32 = function (s) { var o = new Float32Array(s.length); for (var i = 0; i < s.length; i++) o[i] = s[i] / 32767; return o; };
  E.used = function (p) { var o = {}; if (p.v === 2) { p.clips.forEach(function (c) { if (c.a) o[c.a] = 1; if (c.tk) c.tk.forEach(function (k) { o[k[0]] = 1; }); }); p.ch.forEach(function (c) { if (c.d && c.d.a) o[c.d.a] = 1; }); p.ins.forEach(function (t) { t.fx.forEach(function (f) { if (f.a) o[f.a] = 1; }); }); } else { p.vox.forEach(function (v) { v.clips.forEach(function (c) { o[c.a] = 1; }); }); p.kit.forEach(function (k) { if (k.a) o[k.a] = 1; }); } return Object.keys(o); };
  E.pack = function (p, get) { var ids = E.used(p).filter(function (i) { return !E.isStock(i) && get(i); }), h = new TextEncoder().encode(JSON.stringify({ project: p, audio: ids.map(function (i) { return { id: i, sr: get(i).sr, n: get(i).d.length, st: get(i).r ? 1 : 0 }; }) })), n = new Uint8Array(8 + h.length + h.length % 2); n.set([84, 50, 68, 80]); new DataView(n.buffer).setUint32(4, h.length, true); n.set(h, 8); return new Blob([n].concat(ids.reduce(function (l, i) { var q = get(i); return l.concat(q.r ? [q.d, q.r] : [q.d]); }, [])), { type: 'application/octet-stream' }); };
  E.unpack = function (buf) {
    var u = new Uint8Array(buf), bad = new Error('That isn\'t a Studio project file.'); if (u.length < 12 || u[0] !== 84 || u[1] !== 50 || u[2] !== 68 || u[3] !== 80) throw bad; var n = new DataView(buf).getUint32(4, true), j, at = 8 + n + n % 2; if (n > 5e6 || at > u.length) throw bad;
    try { j = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + n))); } catch (e) { throw bad; } var a = {}, map = {}; (Array.isArray(j.audio) ? j.audio : []).slice(0, 2000).forEach(function (q) { var c = Math.floor(+q.n), sr = +q.sr; if (!(c >= 0) || at + c * (q.st ? 4 : 2) > u.length || !(sr >= 8000 && sr <= 192000) || !/^[a-z0-9]{6,24}$/.test(q.id)) throw new Error('That project file is damaged.'); var id = map[q.id] = E.uid(); a[id] = { sr: sr, d: new Int16Array(buf.slice(at, at + c * 2)) }; at += c * 2; if (q.st) { a[id].r = new Int16Array(buf.slice(at, at + c * 2)); at += c * 2; } });
    var p = E.clean(j.project); p.id = E.uid(); p.clips = p.clips.filter(function (c) { if (!c.a) return true; c.a = map[c.a] || (E.isStock(c.a) && c.a); if (c.tk) c.tk.forEach(function (k) { k[0] = map[k[0]] || c.a; }); return c.a; }); p.ch.forEach(function (c) { var k = c.d; if (k && k.a) { k.a = map[k.a] || (E.isStock(k.a) && k.a); if (!k.a) { delete k.a; if (k.k === 'sample') k.k = 'noise'; } } }); p.ins.forEach(function (t) { t.fx.forEach(function (f) { if (f.a) { f.a = map[f.a]; if (!f.a) delete f.a; } }); }); return { p: p, a: a };
  };
  E.AC = AC;
})();
