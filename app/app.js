(function () {
  'use strict';
  var D = window.T2D, $ = function (s) { return document.querySelector(s); };
  var inApp = / T2DApp\//.test(navigator.userAgent);
  var I = {
    play: 'M5 3v18l16-9z', pause: 'M5 3h5v18H5zM14 3h5v18h-5z', next: 'M4 3v18l12-9zM17 3h3v18h-3z', back: 'M15 3l3 3-6 6 6 6-3 3-9-9z',
    keys: 'M3 4h18v16H3zM5 6v12h3.300v-5H7V6zm12 0v7h-1.300v5H19V6zm-5.700 0v7H10v5h4v-5h-1.300V6z', disc: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 7a3 3 0 110 6 3 3 0 010-6z', wave: 'M2 10h2v4H2zM6 6h2v12H6zM10 2h2v20h-2zM14 7h2v10h-2zM18 4h2v16h-2z',
    beat: 'M3 4h18v16H3zM10 8v8l6-4z', more: 'M3 4h18v3H3zM3 10.5h18v3H3zM3 17h18v3H3z', drop: 'M13 2L4 14h6l-1 8 9-12h-6z', chat: 'M2 3h20v14H11l-6 5v-5H2z', heart: 'M12 21L3 12a5.5 5.5 0 119-6 5.5 5.5 0 119 6z', dots: 'M3 10h4v4H3zM10 10h4v4h-4zM17 10h4v4h-4z', coin: 'M12 2a10 10 0 100 20 10 10 0 000-20zM8.2 9.6a3.8 3.8 0 117 2L11.6 15H16v2.4H8v-2.2l5-4.6a1.4 1.4 0 10-2.4-1z', play2: 'M7 6h10a5 5 0 015 5v3a4 4 0 01-7.2 2.4L14 15h-4l-.8 1.4A4 4 0 012 14v-3a5 5 0 015-5zM7 9v2H5v2h2v2h2v-2h2v-2H9V9zM16 9v2h2V9zM14 12v2h2v-2z', fire: 'M13 1c1 4 6 6 6 12a7 7 0 01-14 0c0-3 1.500-5 3-6 0 2 1 3 2 3 1-3 0-6 3-9z', pic: 'M2 4h20v16H2zM5 7v8l4-4 4 4 2-2 4 4V7z', lock: 'M6 10V7a6 6 0 1112 0v3h2v12H4V10zm3 0h6V7a3 3 0 10-6 0z', link: 'M4 4h7v3H7v10h10v-4h3v7H4zM13 4h7v7h-3V9l-6 6-2-2 6-6h-2z'
  };
  function svg(n) { return '<svg viewBox="0 0 24 24" fill-rule="evenodd" aria-hidden="true"><path d="' + I[n] + '"/></svg>'; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function native(cmd, arg) { return inApp ? window.prompt('t2d:' + cmd, arg == null ? '' : String(arg)) : null; }
  function open(url) { if (inApp) native('open', url); else if (/^mailto:/.test(url)) location.href = url; else window.open(url, '_blank', 'noopener'); }
  // The web version (iPhone) gets its live feeds through the server; Android fetches them itself.
  var FEED = inApp ? '/live/' : ((window.T2D_CONFIG || {}).url || '') + '/functions/v1/feeds?feed=';
  var tt; function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('show'); }, 3500); }
  function date(d) { return new Date(d + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }); }
  function len(ms) { var s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function clean(t) { return t.replace(/ - (Single|EP)$/, ''); }
  function noFeat(t) { return t.replace(/ [\(\[]feat\.[^\)\]]*[\)\]]/i, ''); }
  // Blackletter capitals can't be read in a row, so big titles use one capital per word.
  function big(t) { return t.replace(/[A-Z][A-Z']+/g, function (w) { return w[0] + w.slice(1).toLowerCase(); }); }
  function kind(r) { return / - EP$/.test(r.raw) ? 'EP' : / - Single$/.test(r.raw) ? 'Single' : 'Album'; }
  function key(t) { return noFeat(t).toLowerCase().replace(/[^a-z0-9$#]/g, ''); }

  // Shared with fans.js and community.js
  var App = window.App = { pages: {}, $: $, D: D, esc: esc, svg: svg, toast: toast, native: native, open: open, store: store, inApp: inApp, noFeat: noFeat, key: key, img: img, row: row, lum: lum,
    theme: function (h) { shown = null; theme(h); }, topBack: topBack, colorOf: colorOf, goLive: goLive, stopMusic: function () { audio.pause(); },
    go: function (t, i, f) { go(t, i, f); }, back: function () { return back(); }, swap: function (t, i) { swap(t, i); }, render: function (k) { render(k); }, view: function () { return view; }, tabs: function (t) { TABS = t; }, V: null,
    releases: function () { return releases; }, isLive: function () { return live; } };

  // ---- catalogue ----
  var bundled = {}, releases = [], live = false, full = {};
  D.soundcloud.forEach(function (s) { if (s[3]) full[key(s[3])] = s[0]; });
  full[key('IM A F*****G MESS!')] = 'im-a-fucking-mess-prod-yunghydra';
  function make(id, raw, artist, d, total, tracks, art) {
    // His own release = every song on it credits him. Otherwise it is someone else's record he is on.
    var own = tracks.length >= total && tracks.every(function (t) { return /tempted2die/i.test(t.artist); });
    return { id: id, raw: raw, title: clean(raw), artist: artist, date: d, total: total, tracks: tracks, own: own, art: art };
  }
  D.releases.forEach(function (r) {
    bundled[r[0]] = 1;
    releases.push(make(r[0], r[1], r[2], r[3], r[4], r[5].map(function (t) { return { no: t[0], title: t[1], artist: t[2], ms: t[3] }; }), 'covers/' + r[0] + '.jpg'));
  });
  function sort() { releases.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.tracks.length - a.tracks.length; }); }
  sort();
  function parse(json) {
    var by = {};
    (json.results || []).forEach(function (s) {
      if (s.wrapperType !== 'track' || !s.collectionId) return;
      var c = by[s.collectionId] = by[s.collectionId] || { s: s, t: [] };
      var name = s.trackName === 'IM A F*****G MESS!' ? 'IM A FUCKING MESS!' : s.trackName;
      c.t.push({ no: s.trackNumber, title: name, artist: s.artistName, ms: s.trackTimeMillis, preview: s.previewUrl });
    });
    return Object.keys(by).map(function (id) {
      var s = by[id].s, old = find(+id), dates = json.results.filter(function (x) { return x.collectionId === +id && x.releaseDate; }).map(function (x) { return x.releaseDate.slice(0, 10); }).sort();
      by[id].t.sort(function (a, b) { return a.no - b.no; });
      return make(+id, s.collectionName, old ? old.artist : (s.collectionArtistName || s.artistName), dates[dates.length - 1] || '', s.trackCount || by[id].t.length, by[id].t,
        bundled[id] ? 'covers/' + id + '.jpg' : img(String(s.artworkUrl100).replace('100x100bb', '600x600bb')));
    });
  }
  function img(u) { return inApp ? '/img?u=' + encodeURIComponent(u) : u; }
  function find(id) { return releases.filter(function (r) { return r.id === id; })[0]; }
  var liveJob = null;
  function goLive() {
    if (!liveJob) liveJob = fetch(FEED + 'releases').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var l = parse(j); if (!l.length) throw 0;
      releases = l; sort(); live = true; if (view.tab === 'music') render(true);
    }).catch(function () { liveJob = null; });
    return liveJob;
  }

  // ---- colour flood ----
  var auto = store('colors') || {};
  function lum(h) { var c = [1, 3, 5].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  function colorOf(r) { return D.colors[r.id] || auto[r.id] || '#bcbbb8'; }
  var flood = '';
  function theme(hex) {
    flood = hex; var l = lum(hex), ink = (1.05 / (l + .05)) > ((l + .05) / .05) ? '#ffffff' : '#000000';
    document.documentElement.style.setProperty('--flood', hex); document.documentElement.style.setProperty('--ink', ink);
    native('bars', hex + (ink === '#000000' ? ' dark' : ' light'));
    var m = $('meta[name=theme-color]'); if (m) m.content = hex;
    halftone();
  }
  function learn(r, im) {
    if (D.colors[r.id] || auto[r.id]) return;
    try {
      var c = document.createElement('canvas'); c.width = c.height = 40; var x = c.getContext('2d'); x.drawImage(im, 0, 0, 40, 40);
      var p = x.getImageData(0, 0, 40, 40).data, b = {}, best = null, i;
      for (i = 0; i < p.length; i += 4) {
        var mx = Math.max(p[i], p[i + 1], p[i + 2]), mn = Math.min(p[i], p[i + 1], p[i + 2]), k = [p[i] >> 5, p[i + 1] >> 5, p[i + 2] >> 5].join();
        var q = b[k] = b[k] || { w: 0, n: 0, r: 0, g: 0, b: 0 }; q.w += .15 + (mx - mn) / 255 * (mx / 255); q.n++; q.r += p[i]; q.g += p[i + 1]; q.b += p[i + 2];
      }
      Object.keys(b).forEach(function (k) { if (!best || b[k].w > best.w) best = b[k]; });
      auto[r.id] = '#' + [best.r, best.g, best.b].map(function (v) { return ('0' + Math.round(v / best.n).toString(16)).slice(-2); }).join('');
      store('colors', auto); if (shown === r) theme(colorOf(r));
    } catch (e) { }
  }
  // Cover dissolves into the page colour as real halftone dots: downwards on phones, sideways on computers.
  function halftone() {
    var c = $('.hero canvas'); if (!c) return;
    var w = c.clientWidth, h = c.clientHeight, q = Math.min(3, window.devicePixelRatio || 1); c.width = w * q; c.height = h * q;
    var x = c.getContext('2d'), s = 9, from = h * .52; x.scale(q, q); x.fillStyle = flood; x.beginPath();
    if (matchMedia('(min-width:900px)').matches) { x.rotate(-Math.PI / 2); x.translate(-h, 0); var o = w; w = h; h = o; from = h * .6; }
    for (var y = from, row = 0; y < h + s; y += s / 2, row++) {
      var t = Math.min(1, (y - from) / (h - from - 14)), rad = t * t * s * .78 + t * 1.1;
      for (var px = row % 2 ? s / 2 : 0; px < w + s; px += s) { x.moveTo(px + rad, y); x.arc(px, y, rad, 0, 7); }
    }
    x.fill();
  }
  window.addEventListener('resize', halftone);

  // ---- views ----
  var view = { tab: 'music', id: null }, shown = null, scNow = null;
  function heroHTML(src, alt) { return '<div class="hero"><img' + (/^https:/.test(src) ? ' crossorigin="anonymous"' : '') + ' src="' + esc(src) + '" alt="' + esc(alt) + '"><canvas aria-hidden="true"></canvas></div>'; }
  function releaseHTML(r) {
    var t = noFeat(r.title), n = t.length, others = r.artist === 'tempted2die' ? '' : r.artist;
    return '<section class="rel">' + heroHTML(r.art, r.title + ' cover art') + '<div class="info"><div class="head"><h1 class="big' + (n > 22 ? ' small' : n > 12 ? ' mid' : '') + '" aria-label="' + esc(t) + '">' + esc(big(t)) + '</h1>' +
      '<p class="sub">' + (others ? esc(others) + '<br>' : '') + kind(r) + ', ' + date(r.date) + '</p>' +
      '<div class="acts"><button class="btn fill" data-playall="' + r.id + '">' + svg('play') + (r.tracks.length > 1 ? 'Play previews' : 'Play preview') + '</button>' +
      '<button class="btn" data-spotify="' + r.id + '">Spotify</button><button class="btn" data-url="https://music.apple.com/us/album/' + r.id + '">Apple Music</button></div></div>' +
      (r.own ? '' : '<p class="note" style="margin-top:12px">' + (r.tracks.length === 1 ? 'The song tempted2die is on:' : 'The ' + r.tracks.length + ' songs tempted2die is on:') + '</p>') +
      '<div class="list">' + r.tracks.map(function (t, i) {
        var f = full[key(t.title)], on = now && now.r.id === r.id && now.i === i;
        return '<div class="row' + (on ? ' on' : '') + '" data-tr="' + r.id + ':' + i + '"><button class="go" data-play="' + r.id + ':' + i + '" aria-label="Play preview of ' + esc(t.title) + '"><span class="n">' + (on ? svg(audio.paused ? 'play' : 'pause') : t.no) + '</span><span class="t"><b>' + esc(t.title) + '</b></span></button>' +
          (f ? '<button class="full" data-full="' + f + '">Full song</button>' : '') + '<span class="d">' + len(t.ms) + '</span></div>';
      }).join('') + '</div></div></section>';
  }
  function year(r) { return r.date.slice(0, 4); }
  function music() {
    var own = releases.filter(function (r) { return r.own; }), feat = releases.filter(function (r) { return !r.own; });
    var r = view.id ? find(view.id) : own[0]; shown = r; theme(colorOf(r));
    var h = view.id ? '<div class="top"><button data-back>' + svg('back') + 'All releases</button></div>' : '<div class="top home"><span class="mark">tempted2die</span></div>';
    h += releaseHTML(r);
    if (view.id) return h;
    h += '<div style="height:26px"></div>' + row('Full songs on SoundCloud', 'Every upload, start to finish', 'data-go="sound:"', 'wave');
    return h + '<h2>Releases</h2><div class="grid">' + own.slice(1).map(function (r) {
      return '<button class="cov" data-rel="' + r.id + '"><img loading="lazy" src="' + esc(r.art) + '" alt=""><b>' + esc(noFeat(r.title)) + '</b><i>' + kind(r) + ', ' + year(r) + '</i></button>';
    }).join('') + '</div><h2>Featured on</h2><div class="cols">' + feat.map(function (r) {
      return '<button class="row" data-rel="' + r.id + '"><img loading="lazy" src="' + esc(r.art) + '" alt=""><span class="t"><b>' + esc(noFeat(r.title)) + '</b><i>' + esc(r.artist) + ', ' + year(r) + '</i></span></button>';
    }).join('') + '</div>';
  }
  function scSplit(t) { var m = t.match(/^(.*?) \((prod\. .*|feat\. .*)\)$/i); return m ? [m[1], m[2]] : [t, '']; }
  function scSrc(path, play) { return 'https://w.soundcloud.com/player/?url=' + encodeURIComponent('https://soundcloud.com/tempted2diee' + (path ? '/' + path : '')) + '&color=%23000000&auto_play=' + !!play + '&hide_related=true&show_comments=false&show_reposts=false&show_teaser=false&visual=false'; }
  function sound() {
    shown = null; theme('#d3d3d8'); var y = '';
    return '<div class="top"><span class="mark">SoundCloud</span><button data-url="https://soundcloud.com/tempted2diee">Follow</button></div>' +
      '<p class="note">Full songs, including uploads that aren\'t on Apple Music. Pick one, or press play for the newest.</p>' +
      '<div class="sc"><p>' + (navigator.onLine ? 'Loading the player' : 'You\'re offline. Connect to play full songs.') + '</p>' + (navigator.onLine ? '<iframe id="scf" allow="autoplay; encrypted-media" title="SoundCloud player" src="' + esc(scSrc(scNow, App.scPlay)) + '"></iframe>' : '') + '</div>' +
      D.soundcloud.map(function (s) {
        var p = scSplit(s[1]), yy = s[2].slice(0, 4), h = yy !== y ? '<h2>' + yy + '</h2>' : ''; y = yy;
        return h + '<button class="row' + (scNow === s[0] ? ' on' : '') + '" data-sc="' + s[0] + '"><span class="t"><b>' + esc(p[0]) + '</b><i>' + esc(p[1]) + '</i></span><span class="d">' + new Date(s[2] + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + '</span></button>';
      }).join('');
  }
  var videos = D.videos.slice(), vidJob = false;
  function goVideos() {
    if (vidJob) return; vidJob = true;
    fetch(FEED + 'videos').then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (x) {
      var d = new DOMParser().parseFromString(x, 'text/xml'), have = {}, add = [];
      videos.forEach(function (v) { have[v[0]] = 1; });
      [].forEach.call(d.getElementsByTagName('entry'), function (e) {
        var id = e.getElementsByTagName('yt:videoId')[0], t = e.getElementsByTagName('title')[0];
        if (id && t && !have[id.textContent]) add.push([id.textContent, t.textContent, '']);
      });
      if (add.length) { videos = add.concat(videos); if (view.id === 'beats') render(true); }
    }).catch(function () { vidJob = false; });
  }
  function beats() {
    shown = null; theme('#ea6a24'); goVideos();
    return '<div class="top"><button data-back>' + svg('back') + '<span class="mark">Beats</span></button><button data-url="https://www.youtube.com/@tempted2die?sub_confirmation=1">Subscribe</button></div>' +
      '<p class="note" style="padding-bottom:20px">Beats and remixes from the YouTube channel. Using one? Put “(prod. tempted2die)” in your title.</p><div class="vids">' +
      videos.map(function (v) {
        return '<button class="vid" data-url="https://www.youtube.com/watch?v=' + v[0] + '"><div><img loading="lazy" alt="" src="' + esc(img('https://i.ytimg.com/vi/' + v[0] + '/hqdefault.jpg')) + '">' + (v[2] ? '<span>' + v[2] + '</span>' : '') + '</div><b>' + esc(v[1].replace(/ \(prod\. tempted2die\)/i, '')) + '</b></button>';
      }).join('') + '</div>';
  }
  function row(title, sub, attr, icon) { return '<button class="row" ' + attr + '><span class="t"><b>' + esc(title) + '</b>' + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</span>' + (icon ? svg(icon) : '') + '</button>'; }
  function more() {
    shown = null; theme('#000000'); var on = native('notify-state') === '1';
    return '<section class="rel">' + heroHTML('portrait.jpg', 'Portrait of tempted2die') + '<div class="info"><div class="head"><h1 class="big mid">tempted2die</h1><p class="sub">' + esc(D.bio) + '</p></div><div class="list" style="margin-top:28px">' +
      (App.accountRow ? App.accountRow() : '') +
      (inApp ? '<button class="row" role="switch" data-notify aria-checked="' + on + '"><span class="t"><b>Notify me about new ' + (App.online ? 'drops and releases' : 'releases') + '</b><i>Checks a few times a day</i></span><span class="tog"></span></button>' : '') +
      (inApp || standalone() ? '' : /Android/.test(navigator.userAgent) ? row('Get the Android app', 'Adds notifications and wallpapers', 'data-url="' + D.site + '"', 'link') : row(IOS ? 'Add to your Home Screen' : 'Install on this computer', 'Opens in its own window, like an app', 'data-go="more:install"')) + '</div></div></section>' +
      '<h2>For fans</h2><div class="cols">' + row('Beats', 'Type beats and remixes from YouTube', 'data-go="more:beats"') + row('Wallpapers', 'Any cover, for your phone or computer', 'data-go="more:wall"') +
      row('Who\'s on the records', 'Everyone he\'s made songs with', 'data-go="more:crew"') + '</div>' +
      '<h2>Follow</h2><div class="cols">' + D.links.map(function (l) { return row(l[0], '', 'data-url="' + l[1] + '"', 'link'); }).join('') +
      row('Business inquiries', D.email, 'data-url="mailto:' + D.email + '"', 'link') + row('Share tempted2die', '', 'data-share') + '</div>' +
      '<p class="note" style="padding-top:22px">Previews are 30 seconds long and come from Apple Music. The SoundCloud player follows SoundCloud\'s privacy policy.' + (App.online ? ' Accounts store your email, username and what you post. You can delete all of it from your account page.' : '') + '</p>';
  }
  function standalone() { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; }
  var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), installer = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installer = e; if (view.id === 'install') render(true); });
  window.addEventListener('appinstalled', function () { installer = null; toast('Installed. Open it like any other app.'); });
  function installPage() {
    theme('#4a55d6');
    if (!IOS) return topBack() + '<h1 class="big mid pad" style="padding-bottom:18px">Install on this computer</h1><p class="pad sub" style="margin-top:0">It gets its own window and icon. Nothing else is added to your computer, and you can remove it like any other app.</p>' +
      (installer ? '<div class="acts pad"><button class="btn fill" data-install>Install</button></div>' : '<div class="reply" style="margin-top:22px;padding-top:14px"><b style="font-size:18px">Chrome or Edge</b><p style="margin-top:4px">Click the install icon at the right end of the address bar, or open the browser menu and look for “Install”.</p></div><div class="reply" style="padding-top:14px"><b style="font-size:18px">Safari on a Mac</b><p style="margin-top:4px">Choose File, then “Add to Dock”.</p></div><div class="reply" style="padding-top:14px"><b style="font-size:18px">Any other browser</b><p style="margin-top:4px">Bookmark this page. Everything works right here in the tab.</p></div>');
    return topBack() + '<h1 class="big mid pad" style="padding-bottom:18px">Add it to your Home Screen</h1>' + [
      ['Open this page in Safari', 'On an iPhone, links from other apps can open in a mini browser that can\'t do this.'],
      ['Tap Share', 'The square with an arrow pointing up. On newer iPhones it may be behind the three dots.'],
      ['Tap “Add to Home Screen”', 'Scroll down the list if you don\'t see it, then tap Add.'],
      ['Open tempted2die from your Home Screen', 'Log in there. It doesn\'t share your login with Safari.']
    ].map(function (s, i) { return '<div class="reply" style="padding-top:14px"><b style="font-size:18px">' + (i + 1) + '. ' + s[0] + '</b><p style="margin-top:4px">' + s[1] + '</p></div>'; }).join('');
  }
  function topBack(label) { return '<div class="top"><button data-back>' + svg('back') + esc(label || 'Back') + '</button></div>'; }
  var V = { music: music, sound: sound, more: function () { return view.id && App.pages[view.id] ? App.pages[view.id]() : view.id === 'beats' ? beats() : more(); } };
  var TABS = [['music', 'Music', 'disc'], ['sound', 'SoundCloud', 'wave'], ['more', 'More', 'more']], stack = [];
  App.V = V; App.pages.install = installPage;
  function render(keep) {
    var y = keep ? window.scrollY : 0;
    if (App.leave) { App.leave(); App.leave = null; }
    $('#app').innerHTML = V[view.tab](view.id); $('#app').dataset.v = view.tab + (view.id && view.tab !== 'music' ? '-page' : '');
    var nav = $('#nav'); nav.style.gridTemplateColumns = 'repeat(' + TABS.filter(function (t) { return !t[3]; }).length + ',1fr)';
    nav.innerHTML = TABS.map(function (n) { var in_ = view.tab === 'play' && view.id === 'maker'; return '<button ' + (n[4] ? 'data-go="' + n[4] + '"' : 'data-tab="' + n[0] + '"') + (n[3] ? ' class="wide"' : '') + ((in_ ? n[0] === 'studio' : n[0] === view.tab) || (n[0] === 'music' && view.tab === 'sound' && innerWidth < 900) ? ' aria-current="page"' : '') + '>' + svg(n[2]) + n[1] + '</button>'; }).join('');
    halftone(); mini(); window.scrollTo(0, y);
    if (App.after) { var f = App.after; App.after = null; f(); }
    if (shown) { var im = $('.hero img'), r = shown; if (im.complete) learn(r, im); else im.onload = function () { learn(r, im); }; }
  }
  // Android keeps its own back stack. In a browser, the browser's back button does that job.
  function state(y) { return { tab: view.tab, id: view.id, y: y || 0 }; }
  function hash() { return '#' + view.tab + (view.id ? '/' + view.id : ''); }
  function go(tab, id, fresh) {
    if (inApp) { if (fresh) stack = tab === 'music' ? [] : [{ tab: 'music', id: null, y: 0 }]; else stack.push(state(window.scrollY)); }
    else history.replaceState(Object.assign({}, history.state, state(window.scrollY)), '', hash());
    view = { tab: tab, id: id || null };
    if (!inApp) history.pushState(Object.assign(state(), { in: true }), '', hash());
    render();
  }
  function swap(tab, id) { view = { tab: tab, id: id || null }; if (!inApp) history.replaceState(Object.assign({}, history.state, state()), '', hash()); render(); }
  function back() {
    if (!inApp) { if (history.state && history.state.in) history.back(); else swap(view.tab, null); return true; }
    var p = stack.pop(); if (!p) { if (view.id) p = { tab: view.tab, id: null, y: 0 }; else return false; }
    view = { tab: p.tab, id: p.id }; App.wantY = p.y; render(); window.scrollTo(0, p.y); return true;
  }
  function address() {
    var m = location.hash.match(/^#([a-z]+)(?:\/([a-z0-9]+))?$/i), id = m && m[2] || null; if (m && m[1] === 'studio') return { tab: 'play', id: 'maker' }; if (!m || !TABS.some(function (t) { return t[0] === m[1]; })) return { tab: 'music', id: null };
    if (m[1] === 'music') { id = +id || null; if (id && !find(id)) id = null; }
    return { tab: m[1], id: id };
  }
  if (!inApp) {
    history.scrollRestoration = 'manual';
    window.addEventListener('popstate', function (e) { if (App.closeSheet) App.closeSheet(); var p = e.state || address(); view = { tab: p.tab, id: p.id }; App.wantY = p.y; render(); window.scrollTo(0, p.y || 0); });
    document.addEventListener('keydown', function (e) { if (e.key === ' ' && e.target === document.body && now) { e.preventDefault(); if (audio.paused) start(); else audio.pause(); } });
  }

  // ---- previews ----
  var audio = new Audio(), now = null; audio.preload = 'none';
  function track() { return now && now.r.tracks[now.i]; }
  function play(id, i) {
    if (now && now.r.id === id && now.i === i && audio.src) { if (audio.paused) start(); else audio.pause(); return; }
    var r = find(id); if (!r) return;
    if (!r.tracks[i].preview) {
      goLive().then(function () { var q = find(id); if (q && q.tracks[i] && q.tracks[i].preview) play(id, i); else toast('Couldn\'t load that preview. Check your connection and try again.'); });
      return;
    }
    now = { r: r, i: i }; audio.src = r.tracks[i].preview; start(); mini();
  }
  function start() { if (App.quiet) App.quiet(); widget('pause'); var p = audio.play(); if (p) p.catch(function (e) { if (e.name !== 'AbortError') toast('That preview won\'t play right now. Try the full song instead.'); }); }
  function next() { if (!now) return; var n = now.i + 1; if (n < now.r.tracks.length) play(now.r.id, n); else { audio.pause(); audio.currentTime = 0; } }
  function mini() {
    var t = track(); $('#mini').classList.toggle('show', !!t); if (!t) return;
    if ($('#mi').getAttribute('src') !== now.r.art) $('#mi').src = now.r.art;
    $('#mt b').textContent = t.title; $('#mt i').textContent = now.r.drop ? 'Drop from tempted2die' : '30-second preview, ' + noFeat(now.r.title);
    if ('mediaSession' in navigator && window.MediaMetadata) try { navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: 'tempted2die', album: now.r.title, artwork: [{ src: new URL(now.r.art, location.href).href, sizes: '600x600' }] }); } catch (e) { }
    $('#mp').innerHTML = svg(audio.paused ? 'play' : 'pause'); $('#mp').setAttribute('aria-label', audio.paused ? 'Play' : 'Pause'); $('#mn').innerHTML = svg('next');
    [].forEach.call(document.querySelectorAll('[data-tr]'), function (e) {
      var k = e.getAttribute('data-tr').split(':'), on = +k[0] === now.r.id && +k[1] === now.i, r = find(+k[0]);
      e.classList.toggle('on', on); if (r) e.querySelector('.n').innerHTML = on ? svg(audio.paused ? 'play' : 'pause') : r.tracks[+k[1]].no;
    });
  }
  audio.addEventListener('play', mini); audio.addEventListener('pause', mini); audio.addEventListener('ended', next);
  audio.addEventListener('timeupdate', function () { $('#bar').style.transform = 'scaleX(' + (audio.duration ? audio.currentTime / audio.duration : 0) + ')'; });

  // ---- SoundCloud widget ----
  var SC = 'https://w.soundcloud.com';
  function widget(m, v) { var f = $('#scf'); if (f && f.contentWindow) f.contentWindow.postMessage(JSON.stringify(v ? { method: m, value: v } : { method: m }), SC); }
  window.addEventListener('message', function (e) {
    if (e.origin !== SC) return; var d; try { d = JSON.parse(e.data); } catch (x) { return; }
    if (d.method === 'ready') widget('addEventListener', 'play'); if (d.method === 'play') audio.pause();
  });

  // ---- taps ----
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var a = b.dataset, k;
    if (App.click && App.click(b, a)) return;
    if (a.tab) { if (a.tab === view.tab && !view.id) window.scrollTo(0, 0); else go(a.tab, null, true); }
    else if (a.rel) go('music', +a.rel);
    else if (a.go) { k = a.go.split(':'); go(k[0], k[1]); }
    else if ('back' in a) back();
    else if (a.play) { k = a.play.split(':'); play(+k[0], +k[1]); }
    else if (a.playall) { if (now && now.r.id === +a.playall) play(now.r.id, now.i); else play(+a.playall, 0); }
    else if (a.full) { scNow = a.full; audio.pause(); App.scPlay = true; go('sound'); App.scPlay = false; }
    else if (a.sc) {
      scNow = a.sc; audio.pause(); if ($('#scf')) $('#scf').src = scSrc(scNow, true); else toast('You\'re offline. Connect to play full songs.');
      [].forEach.call(document.querySelectorAll('[data-sc]'), function (x) { x.classList.toggle('on', x.dataset.sc === scNow); });
    }
    else if (a.spotify) { var id = +a.spotify, sp = D.spotifyAlbums[id]; open(sp ? 'https://open.spotify.com/album/' + sp : 'https://open.spotify.com/search/' + encodeURIComponent('tempted2die ' + noFeat(find(id).title))); }
    else if (a.url) open(a.url);
    else if ('notify' in a) { var want = b.getAttribute('aria-checked') !== 'true'; native('notify', want ? 1 : 0); b.setAttribute('aria-checked', want); }
    else if ('install' in a) { if (installer) { installer.prompt(); installer = null; } }
    else if ('share' in a) { if (inApp) native('share', 'tempted2die: ' + D.site); else if (navigator.share) navigator.share({ title: 'tempted2die', url: D.site }).catch(function () { }); else open(D.site); }
    else if (b.id === 'mp') { if (audio.paused) start(); else audio.pause(); }
    else if (b.id === 'mn') next();
    else if (b.id === 'mt' && now) { if (now.r.drop) go('drops', String(now.r.drop)); else if (view.id !== now.r.id) go('music', now.r.id); }
  });
  // Called by Android
  window.t2dBack = function () { return App.closeSheet && App.closeSheet() ? true : back(); };
  window.t2dStop = function () { audio.pause(); if (App.quiet) App.quiet(); if (App.stopGames) App.stopGames(); widget('pause'); };
  window.t2dNotify = function (on) { var b = $('[data-notify]'); if (b) b.setAttribute('aria-checked', !!on); if (!on) toast('Notifications are off for this app. Turn them on in Android settings.'); };

  App.playDrop = function (id, title, url) {
    if (now && now.r.drop === id && audio.src) { if (audio.paused) start(); else audio.pause(); return; }
    now = { r: { id: 'drop', drop: id, title: title, art: 'portrait.jpg', tracks: [{ title: title, preview: url }] }, i: 0 }; audio.src = url; start(); mini();
  };
  App.start = function () { if (!inApp) { view = address(); history.replaceState(Object.assign(state(), { in: !!(history.state && history.state.in) }), '', location.hash || location.pathname); } render(); goLive(); };
})();
