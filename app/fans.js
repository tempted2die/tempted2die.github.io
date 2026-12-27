// Fan resources: wallpapers, guess the song, who's on the records.
(function () {
  'use strict';
  var A = window.App, $ = A.$, esc = A.esc;
  function own() { return A.releases().filter(function (r) { return r.own; }); }

  // ---- wallpapers ----
  var wid = null;
  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; if (/^https:/.test(src)) i.crossOrigin = 'anonymous'; i.src = src; }); }
  function dots(x, w, y0, y1, up) { // halftone from clear to solid
    var s = 27, row = 0;
    for (var y = y0; y <= y1; y += s / 2, row++) {
      var t = (y - y0) / (y1 - y0); if (up) t = 1 - t; var rad = Math.min(1, t * 1.05) * Math.min(1, t * 1.05) * s * .8;
      for (var px = row % 2 ? s / 2 : 0; px < w + s; px += s) { x.moveTo(px + rad, y); x.arc(px, y, rad, 0, 7); }
    }
  }
  var pc = !A.inApp && matchMedia('(min-width:900px)').matches;
  function draw(r) {
    var c = $('#wall'), W = c.width, H = c.height, x = c.getContext('2d'), flood = A.colorOf(r), top = 560;
    return Promise.all([load(r.art), document.fonts.load('200px Jacquard')]).then(function (q) {
      x.fillStyle = flood; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.textAlign = 'center';
      var ink = getComputedStyle(document.documentElement).getPropertyValue('--ink');
      if (pc) {
        x.drawImage(q[0], W - H, 0, H, H); x.save(); x.translate(W - H, H); x.rotate(-Math.PI / 2); x.beginPath(); dots(x, H, 0, 620, true); x.fill(); x.fillRect(0, -40, H, 40); x.restore();
        x.fillStyle = ink; x.font = '230px Jacquard'; x.fillText('tempted2die', (W - H) / 2 + 60, H / 2 + 60); return;
      }
      x.drawImage(q[0], 0, top, W, W);
      x.beginPath(); dots(x, W, top, top + 300, true); dots(x, W, top + W - 380, top + W, false); x.fill();
      x.fillRect(0, top - 40, W, 40); x.fillRect(0, top + W, W, 60);
      x.fillStyle = ink; x.font = '200px Jacquard'; x.fillText('tempted2die', W / 2, top + W + 190);
    });
  }
  A.pages.wall = function () {
    var list = own(), r = list.filter(function (r) { return r.id === wid; })[0] || list[0]; wid = r.id; A.theme(A.colorOf(r));
    A.after = function () { draw(r).catch(function () { A.toast('That cover didn\'t load. Pick another one.'); }); var p = $('.strip [aria-pressed=true]'); if (p) p.parentNode.scrollLeft = p.offsetLeft - 120; };
    return A.topBack('Wallpapers') + (A.inApp ? '' : '<div class="chips"><button data-shape="0" aria-pressed="' + !pc + '">Phone</button><button data-shape="1" aria-pressed="' + pc + '">Computer</button></div>') + '<canvas class="wall' + (pc ? ' pc' : '') + '" id="wall" width="' + (pc ? 2560 : 1080) + '" height="' + (pc ? 1440 : 2340) + '" role="img" aria-label="Wallpaper made from the ' + esc(r.title) + ' cover"></canvas><div class="strip">' + list.map(function (q) {
      return '<button data-wall="' + q.id + '" aria-pressed="' + (q === r) + '" aria-label="' + esc(q.title) + '"><img src="' + esc(q.art) + '" alt=""></button>';
    }).join('') + '</div><div class="acts pad" style="margin-top:0">' + (A.inApp ? '<button class="btn fill" data-wset>Set as wallpaper</button>' : '') + '<button class="btn" data-wsave>' + (A.inApp || navigator.maxTouchPoints > 0 ? 'Save to photos' : 'Download') + '</button></div>';
  };

  // ---- guess the song ----
  var q = null, sound = new Audio();
  A.quiet = function () { sound.pause(); };
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pool() {
    var seen = {}, out = [];
    A.releases().forEach(function (r) { r.tracks.forEach(function (t) { var k = A.key(t.title).replace(/(remix|djversion)$/, ''); if (t.preview && !seen[k]) { seen[k] = 1; out.push({ t: A.noFeat(t.title), p: t.preview, r: r }); } }); });
    return out;
  }
  function begin() {
    function set() { var p = shuffle(pool()); if (p.length < 8) return false; q = { list: p.slice(0, Math.min(10, p.length)), all: p, n: 0, score: 0, done: false }; if (A.quizBegin) A.quizBegin(q); ask(); return true; }
    if (!set()) A.goLive().then(function () { if (!set()) A.toast('Couldn\'t load the songs. Check your connection and try again.'); });
  }
  function ask() {
    var s = q.list[q.n], others = shuffle(q.all.filter(function (o) { return o !== s; })).slice(0, 3); q.opts = shuffle(others.concat(s)); q.pick = null;
    A.render(); A.stopMusic(); sound.src = s.p; var p = sound.play(); if (p) p.catch(function () { });
  }
  A.pages.quiz = function () {
    A.theme('#4a55d6'); A.leave = function () { sound.pause(); };
    var best = A.store('quiz') || 0;
    if (!q || q.done) return A.topBack('Guess the song') + '<div class="pad"><h1 class="big">' + (q ? q.score + ' of ' + q.list.length : 'Know the songs?') + '</h1><p class="sub">' +
      (q ? (q.score === q.list.length ? 'Perfect run. Nobody can tell you anything.' : q.score >= q.list.length * .6 ? 'You\'ve been listening.' : 'Go put 3DIE on and come back.') : 'You hear a preview. Pick the title.') + (best ? '<br>Your best: ' + best : '') + (A.quizNote ? '<br><span id="earned">' + esc(A.quizNote(q)) + '</span>' : '') +
      '</p><div class="acts"><button class="btn fill" data-qstart>' + A.svg('play') + (q ? 'Play again' : 'Start') + '</button>' + (A.game ? '<button class="btn" data-go="play:board">This week\'s scores</button>' : '') + '</div></div>';
    var s = q.list[q.n], done = q.pick !== null;
    return A.topBack('Guess the song') + '<p class="pad sub" style="margin:0 0 6px">Song ' + (q.n + 1) + ' of ' + q.list.length + ', ' + q.score + ' right</p><h1 class="big mid pad" style="padding-bottom:22px">' + (done ? (q.opts[q.pick] === s ? 'Yep.' : 'Nope.') : 'What is it?') + '</h1><div class="opts">' +
      q.opts.map(function (o, i) { return '<button class="btn' + (done ? o === s ? ' yes' : i === q.pick ? ' no' : '' : '') + '" data-qpick="' + i + '"' + (done ? ' disabled style="opacity:' + (o === s ? 1 : .55) + '"' : '') + '>' + esc(o.t) + '</button>'; }).join('') + '</div>' +
      '<div class="acts pad" style="margin-top:24px">' + (done ? '<button class="btn fill" data-qnext>' + (q.n + 1 < q.list.length ? 'Next song' : 'See your score') + '</button>' : '<button class="btn" data-qagain>Hear it again</button>') + '</div>';
  };

  // ---- who's on the records ----
  var SP = { abyssell: '5MmjSTCM1TjaTwcPnYtgUq', y8ti: '6JEyam5ZGiU59l106MFSkq', acecorp: '632YQOXxG4Obyi59ZgC5GV', hashtagethan: '3IUKVN4VhXsaQlQRks4ZYn', bengar: '5nZNL18bHuKr73lXGhOTtn' };
  A.pages.crew = function () {
    A.theme('#eba3a0'); var by = {}, seen = {};
    A.releases().forEach(function (r) { r.tracks.forEach(function (t) {
      var k = A.key(t.title); if (seen[k]) return; seen[k] = 1; var f = t.title.match(/[\(\[]feat\. ([^\)\]]*)/i), here = {};
      (t.artist.replace(/ACE CORP x tempted2die x Y8TI/, '') + (f ? ',' + f[1] : '')).split(/\s*(?:,|&)\s*/).forEach(function (n) {
        if (n === '#ethan') n = 'hashtagethan'; n = n.trim(); if (!n || /^tempted2die$/i.test(n)) return; var id = n.toLowerCase().replace(/ /g, ''); if (here[id]) return; here[id] = 1;
        (by[id] = by[id] || { n: n, s: [] }).s.push(A.noFeat(t.title));
      });
    }); });
    return A.topBack('Back') + '<h1 class="big mid pad" style="padding-bottom:18px">Who\'s on the records</h1>' + Object.keys(by).sort(function (a, b) { return by[b].s.length - by[a].s.length || (a < b ? -1 : 1); }).map(function (id) {
      var p = by[id], u = SP[id] ? 'https://open.spotify.com/artist/' + SP[id] : 'https://open.spotify.com/search/' + encodeURIComponent(p.n) + '/artists';
      return '<button class="row" data-url="' + esc(u) + '"><span class="t"><b>' + esc(p.n) + '</b><i>' + esc(p.s.slice(0, 4).join(', ') + (p.s.length > 4 ? ' and ' + (p.s.length - 4) + ' more' : '')) + '</i></span><span class="d">' + p.s.length + (p.s.length === 1 ? ' song' : ' songs') + '</span></button>';
    }).join('');
  };

  A.fanClick = function (b, a) {
    if (a.shape) { pc = a.shape === '1'; A.render(true); }
    else if (a.wall) { wid = +a.wall; A.render(true); }
    else if ('wset' in a || 'wsave' in a) {
      var c = $('#wall'), url; try { url = c.toDataURL('image/jpeg', .92); } catch (e) { A.toast('That cover can\'t be saved right now.'); return true; }
      if (A.inApp) A.toast(A.native('wset' in a ? 'wall-set' : 'wall-save', url.split(',')[1]) || 'That didn\'t work on this phone.');
      else {
        // iPhone: the share sheet has "Save Image". Computers just download it.
        var bin = atob(url.split(',')[1]), u8 = new Uint8Array(bin.length), n; for (n = 0; n < bin.length; n++) u8[n] = bin.charCodeAt(n);
        var file = new File([u8], 'tempted2die-wallpaper.jpg', { type: 'image/jpeg' });
        if (navigator.maxTouchPoints > 0 && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () { }); return true; }
        var l = document.createElement('a'); l.href = url; l.download = 'tempted2die-wallpaper.jpg'; l.click(); }
    }
    else if ('qstart' in a) begin();
    else if (a.qpick) { q.pick = +a.qpick; if (q.opts[q.pick] === q.list[q.n]) q.score++; A.render(true); }
    else if ('qagain' in a) { A.stopMusic(); sound.currentTime = 0; sound.play(); }
    else if ('qnext' in a) { if (++q.n < q.list.length) ask(); else { q.done = true; if (q.score > (A.store('quiz') || 0)) A.store('quiz', q.score); A.render(); if (A.quizDone) A.quizDone(q); } }
    else return false;
    return true;
  };
  A.click = function (b, a) { return A.fanClick(b, a) || (A.gameClick ? A.gameClick(b, a) : false); };
})();
