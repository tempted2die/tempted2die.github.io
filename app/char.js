// Characters. Everything is drawn from the lists below, so a look is only a few names and numbers.
(function () {
  'use strict';
  var A = window.App, has = Object.prototype.hasOwnProperty;
  function p(d, f, x) { return '<path d="' + d + '" fill="' + (f || 'none') + '"' + (x || '') + '/>'; }
  function o(x, y, rx, ry, f, e) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (e || '') + '/>'; }
  function r(x, y, w, h, f, e) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (e || '') + '/>'; }
  function txt(x, y, s, c, t) { return '<text x="' + x + '" y="' + y + '" font-family="Jacquard,serif" font-size="' + s + '" text-anchor="middle" fill="' + c + '" stroke="none">' + t + '</text>'; }
  function both(s) { return s + '<g transform="matrix(-1 0 0 1 120 0)">' + s + '</g>'; }
  var N = ' stroke="none"', W = ' stroke-width="2"', PINK = '#f0a0ac';
  var HOOD = ['#c41822', '#1c1b1e', '#f1f1ef', '#8a35bb', '#4a55d6', '#5cc42a', '#ea6a24', '#f52fd2'];
  var HAIR = ['#17120f', '#4a2c1a', '#8a5a30', '#d9b25f', '#b5381c', '#f52fd2', '#5cc42a', '#e8e6e1'];
  function whisk() { return both(p('M41 60L28 57M41 64L29 67', 0, W)); }
  function mouth(y) { return p('M53 ' + y + 'Q56.500 ' + (y + 4) + ' 60 ' + y + 'Q63.500 ' + (y + 4) + ' 67 ' + y, 0, ' stroke-width="2.500"'); }
  var HEAD = o(60, 52, 26, 23, '@');
  // back: behind the body. face: over the head. Eyes sit at 50 and 70 across, 50 down, on all of them, so everything fits everyone.
  var WHO = {
    rat: { n: 'Rat', c: ['#77737d', '#3b383f', '#b98d62', '#eceaea', '#d98fb0'], back: both(o(36, 33, 13, 13, '@') + o(36, 33, 7.500, 7.500, PINK, N)), face: o(60, 61, 11, 8, '#fff', ' fill-opacity=".45"' + N) + whisk() + p('M57 66h6v6h-6z', '#fff', W) + p('M60 66v6', 0, ' stroke-width="1.500"') + mouth(63) + o(60, 58, 4.500, 3.500, PINK, W) },
    cat: { n: 'Cat', c: ['#e99a4a', '#26242a', '#f1ece4', '#8d8f98', '#c9a27a'], back: both(p('M35 45L36 15L57 32Z', '@') + p('M41 33L41.500 23L49 30Z', PINK, N)), face: p('M60 31v9M51 32l2 7M69 32l-2 7', 0, W + ' opacity=".55"') + whisk() + mouth(62) + p('M56 57h8l-4 5z', PINK, W) },
    fawn: { n: 'Fawn', c: ['#b06a3a', '#7d4826', '#d9a566', '#efe6da', '#5e5552'], back: both(p('M40 42Q14 20 8 36Q14 54 38 50Z', '@') + p('M33 42Q18 31 14 37Q19 47 33 46Z', PINK, N)), face: o(60, 63, 12, 9, '#fff', ' fill-opacity=".7"' + N) + both(o(49, 36, 2.300, 2.300, '#fff', N) + o(42, 43, 2, 2, '#fff', N)) + o(60, 34, 2.300, 2.300, '#fff', N) + mouth(65) + o(60, 59, 5.500, 4, '#000', N) },
    bat: { n: 'Bat', c: ['#5b3f86', '#2b2930', '#8a4a3a', '#6d7a8c', '#a12b4d'], back: both(p('M39 48L24 8Q46 12 56 34Z', '@') + p('M38 35L31 16Q42 20 48 32Z', PINK, N)), face: p('M50 64Q60 71 70 64', 0, ' stroke-width="2.500"') + both(p('M52 66l2.500 6l3-5z', '#fff', W)) + p('M55 60Q60 53 65 60Q60 63 55 60Z', PINK, W) },
    bunny: { n: 'Bunny', c: ['#f3f0ee', '#c9b3a0', '#3a3740', '#f0a0c8', '#a9c4e4'], back: both(p('M42 40Q30 2 42 2Q54 4 55 36Z', '@') + p('M44 32Q38 10 43 10Q49 14 50 32Z', PINK, N)), face: p('M56 65h8v7h-8z', '#fff', W) + p('M60 65v7', 0, ' stroke-width="1.500"') + mouth(62) + p('M56 57.500h8l-4 4.500z', PINK, W) },
    skull: { n: 'Skull', c: ['#f4f1e8', '#d8cda9', '#b5e0a4', '#e7b9e0', '#4a4850'], head: p('M34 50C34 22 86 22 86 50C86 60 80 62 77 65V76H43V65C40 62 34 60 34 50Z', '@'), eye: both(o(50, 50, 8.500, 9, '#000', N)), glow: 1, face: p('M60 58l-4 6h8z', '#000', N) + p('M50 68v8M56.700 68v8M63.300 68v8M70 68v8', 0, W) },
    ghost: { n: 'Ghost', c: ['#ffffff', '#cfe6ee', '#e2cdf2', '#ffd9b8', '#9da39a'], head: p('M32 84C30 40 38 27 60 27S90 40 88 84Q82 76 76 83Q68 75 60 83Q52 75 44 83Q38 76 32 84Z', '@'), eye: both(o(50, 50, 5, 7, '#000', N)), glow: 1, face: o(60, 65, 4.500, 5.500, '#000', N) },
    person: { n: 'Person', c: ['#f6d3b8', '#e0ac82', '#bd8053', '#8a5636', '#54321f'], back: both(o(34, 54, 5, 7, '@')), face: p('M52 65Q60 71 68 65', 0, ' stroke-width="2.500"') + p('M60 54v5h-3', 0, W) + both(p('M44 40q6-4 12-1', 0, ' stroke-width="2.500"')) }
  };
  var STYLE = [
    ['Shaggy', '', 'M32 56C26 22 46 18 60 20S94 22 88 56L83 46L78 50L73 39L66 45L60 36L52 45L46 38L42 50L37 45Z'],
    ['Buzz', '', 'M35 46C35 24 50 26 60 26S85 24 85 46C78 34 70 36 60 36S42 34 35 46Z'],
    ['Long', 'M32 50C28 14 92 14 88 50L93 92Q86 98 80 92L82 50H38L40 92Q34 98 27 92Z', 'M34 52C32 20 50 23 60 24S88 20 86 52C80 42 68 40 60 28C52 40 40 42 34 52Z'],
    ['Locs', both(p('M38 38Q28 60 30 84Q36 90 39 84Q36 60 44 44Z', '#') + p('M34 36Q22 52 23 72Q29 77 32 71Q32 54 41 42Z', '#')), 'M34 46C32 18 88 18 86 46L79 40L74 47L67 39L60 46L53 39L46 47L41 40Z'],
    ['Mohawk', '', 'M52 40L50 20L46 8L56 14L60 2L64 14L74 8L70 20L68 40Q60 36 52 40Z'],
    ['None', '', '']
  ];
  var EYES = ['Open', 'Sleepy', 'Mad', 'Happy'];
  function eyes(w, n, dark) {
    if (w.glow) { var e = w.eye; return n === 0 ? e : n === 3 ? both(p('M42 53Q50 41 58 53', 0, ' stroke-width="4"')) : e + (n === 1 ? both(p('M39 39H60V49H39Z', '@', N) + p('M41 49H59', 0)) : both(p('M38 38H60V50L40 43Z', '@', N) + p('M41 43L59 50', 0))); }
    if (n === 3) return both(p('M44 52Q50 44 56 52', 0, dark ? ' stroke="#fff"' : ''));
    var b = both(o(50, 50, 6.500, 7, '#fff', W)) + o(51.500, 51, 3, 3.600, '#000', N) + o(68.500, 51, 3, 3.600, '#000', N);
    return b + (n === 1 ? both(p('M43 50A6.500 7 0 0 1 57 50Z', '@', W)) : n === 2 ? both(p('M42 41L58 48V42Z', '@', N) + p('M42 42L58 48', 0)) : '');
  }
  var BODY = 'M22 122C22 94 36 78 60 78S98 94 98 122Z';
  // Bands follow the shoulders: how far left the body reaches at each height.
  function band(y, h, f, e) { function at(v) { return v < 88 ? 37 - (v - 82) * .9 : v < 100 ? 31.5 - (v - 88) * .45 : 26 - (v - 100) * .2; } var a = at(y), b = at(y + h); return p('M' + a + ' ' + y + 'H' + (120 - a) + 'L' + (120 - b) + ' ' + (y + h) + 'H' + b + 'Z', f, e + N); }
  function stars(l, c) { return l.map(function (q) { return p('M' + q[0] + ' ' + (q[1] - q[2]) + 'l' + q[2] * .3 + ' ' + q[2] * .7 + 'l' + q[2] * .7 + ' ' + q[2] * .3 + 'l-' + q[2] * .7 + ' ' + q[2] * .3 + 'l-' + q[2] * .3 + ' ' + q[2] * .7 + 'l-' + q[2] * .3 + '-' + q[2] * .7 + 'l-' + q[2] * .7 + '-' + q[2] * .3 + 'l' + q[2] * .7 + '-' + q[2] * .3 + 'z', c, N); }).join(''); }
  function dots() { var s = ''; for (var y = 0; y < 13; y++) for (var x = 0; x < 13; x++) s += o(x * 10 + (y % 2 ? 5 : 0), y * 10, .8 + y * .36, .8 + y * .36, '#000', N); return s; }
  function fly(x, y, k, c, a) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + k + ')">' + p('M0 0C-14-14-20 2-4 4C-14 8-8 16 0 5C8 16 14 8 4 4C20 2 14-14 0 0Z', c, ' stroke-width="2"') + p('M0-2V8', 0, ' stroke-width="2.500"') + '</g>'; }
  function spikes(l) { return l.map(function (q) { return p('M' + (q[0] - 3) + ' ' + q[1] + 'l3-8l3 8z', '#e8e8ec', W); }).join(''); }
  // slot, name, drawing. Prices live on the server.
  var GEAR = {
    bg_half: ['scene', 'Halftone', function () { return r(0, 0, 120, 120, '#f52fd2', N) + dots(); }],
    bg_ghost: ['scene', 'Ghosttown', function () { return r(0, 0, 120, 120, '#7d7b8c', N) + o(94, 24, 11, 11, '#e9e4c8', N) + p('M0 120V62H14V46L22 38L30 46V70H40V56H54V84H70V48H84V60H96V40H108V54H120V120Z', '#26232e', N) + [[18, 52], [24, 60], [46, 64], [75, 56], [101, 48], [113, 64], [88, 70]].map(function (q) { return r(q[0], q[1], 4, 6, '#f5b81c', N); }).join(''); }],
    bg_fly: ['scene', 'Butterflies', function () { return r(0, 0, 120, 120, '#6db6ea', N) + p('M0 96Q34 78 66 92T120 84V120H0Z', '#5cc42a', N) + fly(18, 24, .9, '#ea6a24', -18) + fly(98, 18, 1, '#f5b81c', 14) + fly(104, 56, .7, '#f52fd2', 24) + fly(12, 62, .7, '#f5b81c', 10) + fly(58, 12, .6, '#ea6a24', 0); }],
    bg_storm: ['scene', 'Storm', function () { return r(0, 0, 120, 120, '#2a2f55', N) + p('M24 0L10 44H22L8 86L40 34H26L42 0Z', '#ffe45c', W) + p('M108 0L96 30H105L92 66L118 24H107L118 0Z', '#ffe45c', W) + [[50, 10], [64, 26], [82, 8], [48, 40], [78, 44], [6, 100], [112, 88]].map(function (q) { return p('M' + q[0] + ' ' + q[1] + 'l-5 12', 0, ' stroke="#9fb2ff" stroke-width="2"'); }).join(''); }],
    bg_space: ['scene', 'Space', function () { return r(0, 0, 120, 120, '#120b2e', N) + o(98, 26, 14, 14, '#ea6a24', W) + p('M79 32Q98 38 117 19', 0, ' stroke="#ffd9b8" stroke-width="4"') + stars([[16, 18, 7], [40, 8, 4], [10, 56, 5], [108, 62, 6], [70, 12, 5], [22, 88, 4], [102, 96, 4]], '#fff'); }],
    bg_fire: ['scene', 'Fire', function () { return r(0, 0, 120, 120, '#3a0508', N) + p('M0 120V66Q8 50 6 30Q22 46 22 64Q32 48 28 18Q50 38 48 62Q60 40 58 8Q80 34 76 62Q88 46 88 22Q104 44 100 64Q112 50 114 34Q118 50 120 60V120Z', '#e0301c', N) + p('M0 120V92Q12 78 12 62Q28 76 32 92Q42 74 40 56Q58 74 62 90Q74 74 76 56Q90 76 92 92Q106 82 106 64Q116 78 120 90V120Z', '#f9a21a', N); }],

    wings: ['back', 'Angel wings', function () { return both(p('M44 92C20 96 2 78 4 46C10 56 16 58 20 56C22 64 28 68 32 66C36 72 42 76 48 76Z', '#fff') + p('M14 66Q22 80 40 84M24 68Q30 78 42 80', 0, W)); }],
    batwings: ['back', 'Bat wings', function () { return both(p('M46 88L36 98L28 86L18 94L14 78L2 80Q4 50 16 40Q22 62 48 74Z', '#2b2930') + p('M16 40L28 86M16 42L14 78M20 50L38 90', 0, ' stroke="#6d5a9c" stroke-width="2"')); }],
    cape: ['back', 'Cape', function () { return p('M36 74Q8 92 6 122H114Q112 92 84 74Z', '#6b0d14') + p('M20 122Q22 100 32 88M100 122Q98 100 88 88', 0, W); }],

    stripes: ['top', 'Striped shirt', function () { return [88, 99, 110].map(function (y) { return band(y, 5.5, '#fff', ' fill-opacity=".85"'); }).join('') + p(BODY); }],
    flannel: ['top', 'Flannel', function () { return [[33, 90], [46, 82], [70, 82], [83, 90]].map(function (q) { return r(q[0], q[1], 5, 40, '#000', ' fill-opacity=".45"' + N); }).join('') + [90, 102, 114].map(function (y) { return band(y, 5, '#000', ' fill-opacity=".45"') + band(y + 6.5, 1.500, '#fff', ' fill-opacity=".7"'); }).join('') + p('M60 80V120', 0, W) + p(BODY); }],
    two: ['top', 'The 2 hoodie', function (c) { return txt(60, 119, 46, c === 2 ? '#000' : '#fff', '2'); }],
    bones: ['top', 'Ribcage', function (c) { var k = c === 2 ? '#000' : '#fff'; return p('M60 86V122' + [92, 101, 110].map(function (y) { return 'M56 ' + y + 'Q44 ' + (y - 3) + ' 40 ' + (y + 6) + 'M64 ' + y + 'Q76 ' + (y - 3) + ' 80 ' + (y + 6); }).join(''), 0, ' stroke="' + k + '" stroke-width="4"'); }],
    vest: ['top', 'Battle vest', function () { return p('M36 84C26 92 22 104 22 122H48L44 82ZM84 84C94 92 98 104 98 122H72L76 82Z', '#1d2740') + spikes([[34, 94], [41, 90], [79, 90], [86, 94]]) + r(29, 104, 12, 9, '#f5b81c', W) + p('M80 104h12l-6 11z', '#e0301c', W); }],

    bandana: ['neck', 'Bandana', function () { return p('M38 74Q60 86 82 74L78 84L60 102L42 84Z', '#c41822') + [[52, 84], [60, 88], [68, 84], [60, 95]].map(function (q) { return o(q[0], q[1], 1.800, 1.800, '#fff', N); }).join(''); }],
    scarf: ['neck', 'Scarf', function () { return p('M66 82L72 112H84L78 80Z', '#4a55d6') + p('M36 72Q60 90 84 72V82Q60 98 36 82Z', '#4a55d6') + p('M70 104h12M45 80v8M56 83v8M67 83v8M77 79v8', 0, ' stroke="#fff" stroke-width="2.500"'); }],
    spikes: ['neck', 'Spiked collar', function () { return p('M40 74Q60 84 80 74V81Q60 92 40 81Z', '#1c1b1e') + [[45, 82], [52, 85], [60, 86], [68, 85], [75, 82]].map(function (q) { return p('M' + (q[0] - 3.500) + ' ' + q[1] + 'l3.500 9l3.500-9z', '#e8e8ec', W); }).join(''); }],
    chain: ['neck', 'The 2 chain', function () { return p('M40 77Q46 98 60 99Q74 98 80 77', 0, ' stroke-width="7"') + p('M40 77Q46 98 60 99Q74 98 80 77', 0, ' stroke="#f5b81c" stroke-width="3.500" stroke-dasharray="4 2.500" stroke-linecap="butt"') + o(60, 106, 10, 10, '#f5b81c') + txt(60, 112, 19, '#000', '2'); }],

    bandaid: ['face', 'Band-aid', function () { return '<g transform="rotate(-24 76 62)">' + r(68, 58, 17, 7.500, '#e9b98c', W + ' rx="3.500"') + r(74, 58, 5, 7.500, '#f6d9bd', N) + '</g>'; }],
    shades: ['face', 'Shades', function () { return p('M34 46H86', 0, ' stroke-width="4"') + both(p('M39 45H58V51Q57 60 48 60T39 51Z', '#000') + p('M43 49l5 5', 0, ' stroke="#fff" stroke-width="2.500"')); }],
    patch: ['face', 'Eyepatch', function () { return p('M36 38L86 56', 0) + p('M41 43H59V52Q50 64 41 52Z', '#000'); }],
    threed: ['face', '3D glasses', function () { return p('M34 43H86V59H64L60 54L56 59H34Z', '#fff') + r(39, 47, 16, 8.500, '#ff3040', W) + r(65, 47, 16, 8.500, '#28c8ff', W); }],
    tears: ['face', 'Black tears', function () { return both(p('M47 56Q44 68 48 74Q51 68 50 57ZM54 57Q53 63 55 66Q57 62 56 56Z', '#000', N)); }],
    dead: ['face', 'Dead eyes', function () { return both(o(50, 50, 8.500, 8.500, '#fff', W) + p('M45 45L55 55M55 45L45 55', 0, ' stroke-width="4"')); }],
    ski: ['face', 'Ski mask', function (c, w) { return p('M33 54C31 20 89 20 87 54C87 72 76 78 60 78S33 72 33 54Z', '#1c1b1e') + both(o(50, 50, 9.500, 8, '#fff', ' stroke="#e0301c"')) + o(60, 66, 10, 5, '#e79a92', ' stroke="#e0301c"') + o(51.500, 51, 3.200, 3.800, '#000', N) + o(68.500, 51, 3.200, 3.800, '#000', N) + p('M53 66H67', 0, W); }],

    beanie: ['head', 'Beanie', function () { return p('M34 40C32 10 88 10 86 40Z', '#ea6a24') + p('M46 20Q44 30 45 36M60 17V36M74 20Q76 30 75 36', 0, W) + r(31, 33, 58, 10, '#f5b81c', ' rx="4"'); }],
    bucket: ['head', 'Bucket hat', function () { return p('M41 34L45 14H75L79 34Z', '#5cc42a') + p('M41 32L28 44Q60 34 92 44L79 32Q60 27 41 32Z', '#5cc42a') + p('M44 27Q60 22 76 27', 0, W); }],
    cone: ['head', 'Traffic cone', function () { return p('M45 34L56 -1H64L75 34Z', '#ff6a1a') + p('M52 13H68L71 23H49Z', '#fff', N) + p('M45 34L56 -1H64L75 34Z', 0) + r(36, 32, 48, 7, '#ff6a1a', ' rx="2"'); }],
    flowers: ['head', 'Flower crown', function () { return p('M34 40Q60 22 86 40', 0, ' stroke="#2f7d1c" stroke-width="5"') + [[36, 38, '#f52fd2'], [47, 31, '#fff'], [60, 28, '#f5b81c'], [73, 31, '#f52fd2'], [84, 38, '#fff']].map(function (q) { var s = '', i; for (i = 0; i < 5; i++) s += o((q[0] + Math.cos(i * 1.257 - 1.57) * 4.600).toFixed(1), (q[1] + Math.sin(i * 1.257 - 1.57) * 4.600).toFixed(1), 3.600, 3.600, q[2], ' stroke-width="1.500"'); return s + o(q[0], q[1], 2.500, 2.500, '#ea6a24', N); }).join(''); }],
    phones: ['head', 'Headphones', function () { return p('M33 50C30 12 90 12 87 50', 0, ' stroke-width="9"') + p('M33 50C30 12 90 12 87 50', 0, ' stroke="#e0101c" stroke-width="4.500"') + both(r(25, 42, 13, 21, '#e0101c', ' rx="5"') + r(34, 45, 5, 15, '#1c1b1e', W + ' rx="2"')); }],
    horns: ['head', 'Devil horns', function () { return both(p('M40 36Q28 26 32 8Q40 22 53 29Q48 36 40 36Z', '#e0101c') + p('M35 18Q38 25 44 29', 0, ' stroke="#fff" stroke-width="2"')); }],
    halo: ['head', 'Halo', function () { return o(60, 14, 23, 7, 'none', ' stroke-width="9"') + o(60, 14, 23, 7, 'none', ' stroke="#ffd84a" stroke-width="4.500"'); }],
    crown: ['head', 'Crown', function () { return p('M36 38L32 10L46 23L60 4L74 23L88 10L84 38Q60 30 36 38Z', '#f5b81c') + o(60, 26, 4, 5, '#e0101c', W) + both(o(44, 29, 3, 3.500, '#4a55d6', W)); }],

    balloon: ['hand', 'Balloon', function () { return p('M100 104Q96 76 103 52', 0, W) + o(103, 34, 13, 17, '#e0101c') + p('M97 26Q99 21 103 21', 0, ' stroke="#fff" stroke-width="3"') + p('M100 54h6l-3-4z', '#e0101c', W); }],
    sticks: ['hand', 'Drumsticks', function () { return p('M92 112L104 58M102 112L88 60', 0, ' stroke-width="7"') + p('M92 112L104 58M102 112L88 60', 0, ' stroke="#e0b070" stroke-width="3"') + o(104, 56, 3.500, 5, '#e0b070', W) + o(88, 58, 3.500, 5, '#e0b070', W); }],
    mic: ['hand', 'Mic', function () { return '<g transform="rotate(-14 98 92)">' + p('M94 80H102L100 114H96Z', '#1c1b1e') + r(91, 75, 14, 7, '#a9a9b2') + o(98, 67, 10, 10, '#d8d8de') + p('M90 62Q98 68 106 62M89 69Q98 75 107 69M95 58V77M101 58V77', 0, ' stroke-width="1.200"') + '</g>'; }],
    spray: ['hand', 'Spray can', function () { return r(90, 74, 18, 40, '#5cc42a', ' rx="3"') + r(94, 64, 10, 10, '#e8e8ec') + r(90, 84, 18, 14, '#fff', W) + txt(99, 96, 14, '#000', '2') + [[90, 60, 2], [84, 54, 3], [78, 62, 2], [82, 45, 2], [88, 48, 1.500]].map(function (q) { return o(q[0], q[1], q[2], q[2], '#5cc42a', ' stroke-width="1.200"'); }).join(''); }],
    board: ['hand', 'Skateboard', function () { return '<g transform="rotate(12 100 80)">' + r(91, 40, 18, 78, '#8a35bb', ' rx="9"') + p('M95 60L105 72L95 84L105 96', 0, ' stroke="#f5b81c"') + both('') + r(87, 52, 5, 8, '#fff', W) + r(108, 52, 5, 8, '#fff', W) + r(87, 98, 5, 8, '#fff', W) + r(108, 98, 5, 8, '#fff', W) + '</g>'; }],
    boom: ['hand', 'Boombox', function () { return p('M76 86V76H112V86', 0) + r(70, 84, 48, 30, '#c9c9d0', ' rx="3"') + o(81, 101, 8, 8, '#1c1b1e', W) + o(107, 101, 8, 8, '#1c1b1e', W) + o(81, 101, 3, 3, '#e0101c', N) + o(107, 101, 3, 3, '#e0101c', N) + r(90, 95, 8, 12, '#f5b81c', W) + p('M78 89H110', 0, W); }],
    guitar: ['hand', 'Guitar', function () { return '<g transform="rotate(26 86 96)">' + r(83, 34, 7, 56, '#4a2c1a') + p('M81 24H92L91 38H82Z', '#1c1b1e') + p('M86 82L104 78L98 98L108 118L86 112L64 118L74 98L68 78Z', '#e0101c') + r(80, 94, 13, 5, '#1c1b1e', W) + p('M85 38V104M88 38V104', 0, ' stroke="#fff" stroke-width="1"') + '</g>'; }]
  };
  var SLOTS = ['scene', 'back', 'top', 'neck', 'face', 'head', 'hand'], KINDS = Object.keys(WHO);
  function int(v, n) { v = Math.floor(+v); return v >= 0 && v < n ? v : 0; }
  // Turns whatever came in into a look made only of things on the lists above.
  function clean(l) {
    l = l && typeof l === 'object' ? l : {}; var z = { c: has.call(WHO, l.c) ? l.c : 'rat', f: int(l.f, 5), t: int(l.t, HOOD.length), e: int(l.e, 4), h: int(l.h, STYLE.length), k: int(l.k, HAIR.length) };
    SLOTS.forEach(function (s) { if (typeof l[s] === 'string' && has.call(GEAR, l[s]) && GEAR[l[s]][0] === s) z[s] = l[s]; }); return z;
  }
  // People who haven't made one yet get one picked from their name.
  function guess(name) { var h = 7; String(name || '').split('').forEach(function (q) { h = (h * 31 + q.charCodeAt(0)) % 100003; }); return { c: KINDS[h % KINDS.length], f: h % 5, t: Math.floor(h / 8) % HOOD.length, e: Math.floor(h / 64) % 4, h: Math.floor(h / 40) % 5, k: Math.floor(h / 11) % 5 }; }
  function draw(look, opt) {
    var l = clean(look), w = WHO[l.c], c = w.c[l.f], hood = HOOD[l.t], man = l.c === 'person', st = STYLE[l.h], hc = HAIR[l.k], dark = A.lum(c) < .03, s = ''; opt = opt || {};
    function g(slot) { return l[slot] ? GEAR[l[slot]][2](l.t, w) : ''; }
    if (!opt.bare) s += l.scene ? g('scene') : opt.flat ? r(0, 0, 120, 120, opt.flat, N) : '';
    s += g('back'); if (man && st[1]) s += st[1].charAt(0) === 'M' ? p(st[1], hc) : st[1].replace(/"#"/g, '"' + hc + '"');
    s += (w.back || '') + p(BODY, hood) + g('top') + p('M40 78Q60 92 80 78Q76 72 60 72T40 78Z', hood) + (l.neck ? '' : p('M54 86v10M66 86v10', 0, ' stroke="' + (l.t === 2 ? '#000' : '#fff') + '" stroke-width="2.500"')) + g('neck') + (w.head || HEAD);
    s += l.face === 'ski' ? g('face') : (l.face === 'dead' ? '' : eyes(w, l.e, dark)) + w.face + (man && st[2] && l.face !== 'ski' && !(l.h === 4 && /beanie|bucket|cone|crown/.test(l.head || '')) ? p(st[2], hc) : '') + g('face');
    s += g('head') + (l.hand ? g('hand') + o(98, 106, 8, 7.500, '@') : '');
    return '<svg xmlns="http://www.w3.org/2000/svg" class="' + (opt.cls || 'chr') + '" viewBox="' + (opt.cls === 'ava' ? '6 0 108 108' : '0 0 120 120') + '"' + (opt.size ? ' width="' + opt.size + '" height="' + opt.size + '"' : '') + ' aria-hidden="true"><g stroke="#000" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' + s.replace(/"@"/g, '"' + c + '"') + '</g></svg>';
  }
  var memo = {};
  A.char = {
    WHO: WHO, HOOD: HOOD, HAIR: HAIR, STYLE: STYLE, EYES: EYES, GEAR: GEAR, SLOTS: SLOTS, clean: clean, guess: guess, draw: draw,
    face: function (look, name) { var l = clean(look || guess(name)), k = JSON.stringify(l); return memo[k] || (memo[k] = draw(l, { cls: 'ava', flat: '#24231f' })); },
    picture: function (look) { return 'data:image/svg+xml,' + encodeURIComponent(draw(look, { bare: true, size: 240 })); }
  };
})();
