// Accounts, drops, forum and the owner's tools. Turns itself on when config.js has a server in it.
(function () {
  'use strict';
  var A = window.App, C = window.T2D_CONFIG || {}, $ = A.$, esc = A.esc, svg = A.svg;
  A.online = !!(C.url && C.key);
  if (!A.online) { A.start(); return; }

  // ---- server ----
  var ses = A.store('session'), me = ses ? A.store('me') : null, refreshing = null;
  function head(tok) { var h = { apikey: C.key }; if (tok) h.Authorization = 'Bearer ' + tok; else if (C.key.indexOf('sb_') !== 0) h.Authorization = 'Bearer ' + C.key; return h; }
  function http(path, opt, tok) {
    var h = head(tok); Object.keys(opt.headers || {}).forEach(function (k) { h[k] = opt.headers[k]; });
    if (opt.json) { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(opt.json); }
    return fetch(C.url + path, { method: opt.method || 'POST', headers: h, body: opt.body }).catch(function () { throw new Error('Can\'t reach the server. Check your connection.'); }).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { }
        if (!r.ok) { var e = new Error((j && (j.msg || j.message || j.error_description || j.error)) || 'Something went wrong. Try again.'); e.status = r.status; e.code = j && (j.error_code || j.code); throw e; }
        return j;
      });
    });
  }
  function keep(s) { ses = s ? { a: s.access_token, r: s.refresh_token, x: Date.now() + (s.expires_in || 3600) * 1000 } : null; A.store('session', ses); if (!s) setMe(null); }
  function setMe(m) { me = m; A.store('me', m); }
  function token() {
    if (!ses) return Promise.resolve(null);
    if (ses.x - Date.now() > 60000) return Promise.resolve(ses.a);
    if (!refreshing) refreshing = http('/auth/v1/token?grant_type=refresh_token', { json: { refresh_token: ses.r } }).then(function (s) { keep(s); refreshing = null; return ses.a; }, function (e) {
      refreshing = null; if (e.status >= 400 && e.status < 500) { keep(null); throw new Error('You\'ve been logged out. Log in again.'); } throw e;
    });
    return refreshing;
  }
  Object.assign(A.server, { url: C && C.url, key: C && C.key, ready: !!(C && C.url), token: token, now: function () { return ses && ses.a; }, me: function () { return me; }, uid: function () { try { return JSON.parse(atob(ses.a.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch (e) { return ''; } }, rpc: function (f, a) { return rpc(f, a); }, req: function (u, o) { return req(u, o); } });
  function req(path, opt) { return token().then(function (t) { return http(path, opt, t); }); }
  function rpc(fn, args) { return req('/rest/v1/rpc/' + fn, { json: args || {} }); }
  function sign(paths, bucket) {
    paths = paths.filter(Boolean); if (!paths.length) return Promise.resolve({});
    return req('/storage/v1/object/sign/' + (bucket || 'drops'), { json: { expiresIn: 7200, paths: paths } }).then(function (l) { var m = {}; (l || []).forEach(function (x) { if (x.signedURL) m[x.path] = C.url + '/storage/v1' + x.signedURL; }); return m; }).catch(function () { return {}; });
  }
  function fail(e) { A.toast(e.message); }
  function coins(n) { return Number(n).toLocaleString() + (n === 1 ? ' coin' : ' coins'); }
  // Reads the new balance and says what was just earned.
  function earned(msg) { var was = me && me.coins || 0; return rpc('me').then(function (m) { if (!m) return; setMe(m); if (m.coins > was) A.toast((msg ? msg + ' ' : '') + '+' + coins(m.coins - was) + '.'); else if (msg) A.toast(msg); }).catch(function () { }); }

  // ---- bits ----
  var CATS = [['all', 'Everything'], ['general', 'General'], ['music', 'The music'], ['beats', 'Beats and production'], ['yours', 'Your own stuff']];
  function catName(c) { return (CATS.filter(function (x) { return x[0] === c; })[0] || ['', 'Drops'])[1]; }
  function ago(d) { var s = (Date.now() - new Date(d)) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' hr ago'; if (s < 604800) { var n = Math.floor(s / 86400); return n + (n === 1 ? ' day ago' : ' days ago'); } return new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
  function who(o) { return A.char.face(o.look, o.author) + (o.by_owner ? '<span class="boss">' + esc(o.author) + '</span>' : '<b>' + esc(o.author) + '</b>' + (o.flair ? '<span class="tag">' + esc(o.flair) + '</span>' : '')); }
  // ---- forum pictures ----
  var PIC = {};
  function signPics(l) { var need = l.map(function (x) { return x.pic; }).concat(l.map(function (x) { return x.song; })).filter(function (p) { return p && !PIC[p]; }); return need.length ? sign(need, 'forum').then(function (m) { Object.keys(m).forEach(function (k) { PIC[k] = m[k]; }); }) : Promise.resolve(); }
  function picHTML(o) { return (o.pic && PIC[o.pic] ? '<img class="fpic" src="' + esc(PIC[o.pic]) + '" alt="Picture from ' + esc(o.author) + '" data-zoom>' : '') + (o.pic_wait ? '<p class="wait">' + svg('pic') + (o.mine ? 'Only you can see this picture until tempted2die checks it.' : me && me.owner ? 'Waiting for you to check it.' : 'A picture here is waiting to be checked.') + '</p>' : ''); }
  function songHTML(o) { return (o.song && PIC[o.song] ? '<div class="song"><audio controls preload="none" src="' + esc(PIC[o.song]) + '" aria-label="' + esc(o.title || o.text || 'Song') + ' by ' + esc(o.author) + '"></audio></div>' : '') + (o.song_wait ? '<p class="wait pad">' + svg('wave') + (o.mine ? 'Only you can hear this until tempted2die checks it.' : me && me.owner ? 'Waiting for you to check it.' : 'A song here is waiting to be checked.') + '</p>' : ''); }
  // Only one thing plays at a time.
  document.addEventListener('play', function (e) { if (e.target.closest && e.target.closest('.song')) { [].forEach.call(document.querySelectorAll('.song audio'), function (a) { if (a !== e.target) a.pause(); }); A.stopMusic(); } }, true);
  function beatHTML(t) { var c = A.beat.find(t); return c ? '<div class="acts pad" style="margin:4px 0 8px"><button class="btn" data-beat="' + esc(c) + '">' + svg('play') + 'Play the beat</button></div>' : ''; }
  function picField() { return me && (me.owner || me.day_old) ? '<label>Picture<small>' + (me.owner ? 'JPG, PNG or a photo from your phone' : 'Your first picture gets checked before other people see it. Location data is removed.') + '</small><input type="file" name="pic" accept="image/*"></label>' : '<p style="font-size:14px">You can add pictures once your account is a day old.</p>'; }
  // Redraws the picture smaller. That also strips the location and camera details phones hide in photos.
  function shrink(file) {
    if (!file || !file.size) return Promise.resolve(null);
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), i = new Image(), bad = function () { URL.revokeObjectURL(u); no(new Error('This phone can\'t open that picture. Try a JPG or PNG, or a screenshot of it.')); };
      i.onerror = bad; i.onload = function () {
        var k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function (b) { if (b && b.size < 4e6) ok(b); else bad(); }, 'image/jpeg', .84);
      }; i.src = u;
    });
  }
  function sendPic(file, say) {
    return shrink(file).then(function (b) { if (!b) return null; say('Uploading picture'); var r = new Uint8Array(12); crypto.getRandomValues(r); var uid = JSON.parse(atob(ses.a.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub, path = uid + '/' + [].map.call(r, function (n) { return ('0' + n.toString(16)).slice(-2); }).join('') + '.jpg'; return req('/storage/v1/object/forum/' + path, { body: b, headers: { 'Content-Type': 'image/jpeg' } }).then(function () { return path; }); });
  }
  function newPath(x) { var r = new Uint8Array(12); crypto.getRandomValues(r); return JSON.parse(atob(ses.a.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub + '/' + [].map.call(r, function (n) { return ('0' + n.toString(16)).slice(-2); }).join('') + x; }
  function sendSong(b, say) { if (b.size > 1e7) return Promise.reject(new Error('That song is too big to post. Make it shorter.')); say('Uploading your song'); return token().then(function () { var path = newPath('.mp3'); return req('/storage/v1/object/forum/' + path, { body: b, headers: { 'Content-Type': 'audio/mpeg' } }).then(function () { return path; }); }); }
  A.canPost = function () { return !needLogin(); };
  A.postSong = function (o) { if (A.songUp) URL.revokeObjectURL(A.songUp.url); A.songUp = { blob: o.blob, secs: o.secs, url: URL.createObjectURL(o.blob) }; A.draft = { cat: 'beats', title: o.title, body: '' }; A.go('forum', 'new'); };
  function dropFile(p) { return p && p.length ? req('/storage/v1/object/forum', { method: 'DELETE', json: { prefixes: [].concat(p) } }).catch(function () { }) : Promise.resolve(); }
  function count(n, w) { return n + ' ' + (n === 1 ? w : w === 'reply' ? 'replies' : w + 's'); }
  function err(f, m) { var e = f.querySelector('.err'); e.textContent = m || ''; if (m) e.scrollIntoView({ block: 'center' }); }
  function here(tab, id) { var v = A.view(); return v.tab === tab && (v.id || null) === (id || null); }
  // Each screen loads its data, then fills #slot, unless the person has moved on.
  function slot(tab, id, job, html) {
    var y = A.wantY; A.wantY = 0;
    A.after = function () {
      job().then(function (d) { if (!here(tab, id)) return; $('#slot').innerHTML = html(d); if (y) window.scrollTo(0, y); })
        .catch(function (e) { if (here(tab, id) && $('#slot')) $('#slot').innerHTML = '<div class="pad"><p class="sub">' + esc(e.message) + '</p><div class="acts"><button class="btn" data-retry>Try again</button></div></div>'; });
    };
    return '<div id="slot"><p class="pad sub">Loading</p></div>';
  }
  function needLogin() { if (me && !me.banned) return false; if (me) A.toast('This account can\'t post.'); else A.go('more', 'login'); return true; }

  // ---- drops ----
  var items = {};
  function likeBtn(t) { return '<button class="ico" data-like="' + t.id + '" aria-pressed="' + t.liked + '" aria-label="Like, ' + t.likes + '"><span style="display:flex;opacity:' + (t.liked ? 1 : .55) + '">' + svg('heart') + '</span><span>' + t.likes + '</span></button>'; }
  function dropHTML(t, url, whole) {
    items[t.id] = t; t.url = url;
    return '<article class="dropc"' + (whole ? ' style="border:0;padding-top:0"' : '') + '><h2>' + esc(t.title) + '</h2><p class="pad" style="font-size:14px;color:var(--dim)">' + ago(t.created_at) + (t.price ? ', ' + coins(t.price) + (t.sold != null ? ', unlocked by ' + t.sold : '') : t.members_only ? ', members only' : '') + '</p>' +
      (t.hidden && t.price ? (t.body ? '<p class="txt pad" style="margin-top:12px">' + esc(t.body) + '</p>' : '') + '<button class="locked" data-unlock="' + t.id + '">' + svg('coin') + '<span>Unlock the ' + esc(t.has.join(' and ') || 'drop') + ' for ' + coins(t.price) + '</span></button>' :
        t.hidden ? '<button class="locked" data-go="more:login">' + svg('lock') + '<span>Members only. Log in or make a free account to open it.</span></button>' :
        (t.image && url[t.image] ? /\.(mp4|mov|m4v|webm)$/i.test(t.image) ? '<video class="pic" controls playsinline preload="metadata" src="' + esc(url[t.image]) + '"></video>' : '<img class="pic" src="' + esc(url[t.image]) + '" alt="">' : '') + (t.body ? '<p class="txt pad" style="margin-top:12px">' + esc(t.body) + '</p>' : '') +
        (t.audio || t.link ? '<div class="acts pad">' + (t.audio ? '<button class="btn fill" data-dropplay="' + t.id + '">' + svg('play') + 'Play</button>' : '') + (t.link ? '<button class="btn" data-url="' + esc(t.link) + '">Open link</button>' : '') + '</div>' : '')) +
      '<div class="by pad">' + likeBtn(t) + (whole ? '' : '<button class="ico" data-go="drops:' + t.id + '">' + svg('chat') + count(t.replies, 'reply') + '</button>') + '<span class="r"><button data-menu="thread:' + t.id + '" aria-label="More options">' + svg('dots') + '</button></span></div></article>';
  }
  A.V.drops = function (id) {
    A.theme();
    if (id === 'new') return compose();
    if (id) return thread('drops', id);
    return '<div class="top"><span class="mark">Drops</span>' + (me && me.owner ? '<button data-go="drops:new">New drop</button>' : '') + '</div><p class="note" style="padding-bottom:20px">Exclusive songs and posts from tempted2die.</p>' + (me ? A.row(me.owner ? 'TemptedCoin' : coins(me.coins || 0), me.owner ? 'Gifts, DMs and prices' : 'Earn more, or see what they get you', 'data-go="more:coins"') + '<div style="height:26px"></div>' : '') +
      slot('drops', null, function () { return rpc('list_threads', { cat: 'drops' }).then(function (l) { return sign([].concat.apply([], l.map(function (t) { return [t.image, t.audio]; }))).then(function (u) { return [l, u]; }); }); }, function (d) {
        return d[0].length ? d[0].map(function (t) { return dropHTML(t, d[1]); }).join('') : A.none(6772750595, 'Nothing\'s dropped yet', me && me.owner ? 'Post the first one and it shows up here.' : A.inApp ? 'Turn on notifications under More and you\'ll know when it does.' : 'Songs and posts that aren\'t anywhere else land here first.', me && me.owner ? '<button class="btn fill" data-go="drops:new">New drop</button>' : '');
      });
  };
  function compose() {
    if (!me || !me.owner) return A.topBack() + '<p class="pad sub">Only tempted2die can post drops.</p>';
    return A.topBack('New drop') + '<form data-form="drop"><label>Title<input name="title" maxlength="100" required></label><label>What\'s it about<textarea name="body" maxlength="5000"></textarea></label>' +
      '<label>Song or audio<small>MP3, M4A or WAV, up to 50 MB</small><input type="file" name="audio" accept="audio/*"></label><label>Picture or video<small>Up to 50 MB</small><input type="file" name="image" accept="image/*,video/*"></label><label>Link<input name="link" type="url" placeholder="https://"></label>' +
      '<div><label class="check"><input type="radio" name="who" value="members" checked>Members only</label><label class="check"><input type="radio" name="who" value="all">Everyone, no account needed</label><label class="check"><input type="radio" name="who" value="coins">Costs TemptedCoin</label><label class="price">Price in coins<small>Fans see the title and description first, then pay to open the rest. Active fans can earn around 200 coins a day.</small><input name="price" type="number" inputmode="numeric" min="1" max="100000" step="1" value="300"></label></div><p class="err" role="alert"></p><button class="btn fill">Post drop</button></form>';
  }
  function upload(file) {
    if (!file || !file.size) return Promise.resolve(null);
    if (file.size > 50 * 1048576) return Promise.reject(new Error(file.name + ' is over 50 MB. Export it smaller, MP3 works best.'));
    var ext = (file.name.match(/\.([a-z0-9]{1,5})$/i) || ['', 'bin'])[1].toLowerCase(), b = new Uint8Array(12); crypto.getRandomValues(b);
    var path = [].map.call(b, function (n) { return ('0' + n.toString(16)).slice(-2); }).join('') + '.' + ext;
    return req('/storage/v1/object/drops/' + path, { body: file, headers: { 'Content-Type': file.type || 'audio/mpeg' } }).then(function () { return path; });
  }

  // ---- forum ----
  var cat = 'all';
  A.V.forum = function (id) {
    A.theme();
    if (id === 'new') return newThread();
    if (id) return thread('forum', id);
    var more = 0;
    return '<div class="top"><span class="mark">Forum</span><button data-newthread>Start a thread</button></div><div class="chips">' + CATS.map(function (c) { return '<button data-cat="' + c[0] + '" aria-pressed="' + (c[0] === cat) + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      slot('forum', null, function () { return rpc('list_threads', { cat: cat }).then(function (l) { return signPics(l).then(function () { return l; }); }); }, function (l) { return l.length ? rows(l) : A.none(1830868524, 'Nobody\'s posted here yet', 'Say something. It\'s quiet in here.', '<button class="btn fill" data-newthread>Start a thread</button>'); });
  };
  function rows(l) {
    return l.map(function (t) { return '<button class="row" data-go="forum:' + t.id + '">' + (t.pic && PIC[t.pic] ? '<img src="' + esc(PIC[t.pic]) + '" alt="">' : A.char.face(t.look, t.author)) + '<span class="t"><b>' + (t.pinned ? 'Pinned: ' : '') + esc(t.title) + '</b><i>' + (t.song_secs ? 'Song, ' + Math.floor(t.song_secs / 60) + ':' + ('0' + t.song_secs % 60).slice(-2) + ', ' : '') + esc(t.author) + ' in ' + catName(t.category) + ', ' + ago(t.last_at) + '</i></span><span class="d">' + count(t.replies, 'reply') + '</span></button>'; }).join('') +
      (l.length === 30 ? '<div class="acts pad"><button class="btn" data-older>Show older</button></div>' : '');
  }
  function newThread() {
    var dr = A.draft || {}, up = me && A.songUp; if (!up) A.draft = null; if (dr.cat) cat = dr.cat;
    return A.topBack(up ? 'Post your song' : 'New thread') + '<form data-form="thread"><fieldset style="border:0;padding:0"><legend style="font-weight:380;padding:0">Section</legend>' + CATS.slice(1).map(function (c) { return '<label class="check" style="margin-top:8px"><input type="radio" name="cat" value="' + c[0] + '"' + (c[0] === (cat === 'all' ? 'general' : cat) ? ' checked' : '') + '>' + c[1] + '</label>'; }).join('') + '</fieldset>' +
      '<label>Title<input name="title" maxlength="100" required value="' + esc(dr.title || '') + '"></label><label>Post<textarea name="body" maxlength="4900">' + esc(dr.body || '') + '</textarea></label>' + (up ? '<div class="song" style="padding:0"><p style="margin-bottom:8px"><b>Your song is attached.</b>' + (me.owner ? '' : ' If you haven\'t had a post checked yet, tempted2die listens to it before other people can.') + '</p><audio controls style="width:100%" src="' + up.url + '"></audio><button type="button" class="btn" data-dropsong style="margin-top:10px">Take the song off</button></div>' + picField().replace('<label>Picture', '<label>Cover picture') : picField()) + '<p class="err" role="alert"></p><button class="btn fill">Post thread</button></form>';
  }
  function thread(tab, id) {
    return A.topBack(tab === 'drops' ? 'Drops' : 'Forum') + slot(tab, id, function () { return rpc('get_thread', { tid: +id }).then(function (t) { return Promise.all([sign([t.image, t.audio]), signPics([t].concat(t.list))]).then(function (u) { return [t, u[0]]; }); }); }, function (d) {
      var t = d[0]; items[t.id] = t;
      var h = tab === 'drops' ? dropHTML(t, d[1], true) : '<h1 class="title">' + esc(t.title) + '</h1><div class="by pad">' + who(t) + '<span>' + ago(t.created_at) + '</span><span class="r"><button data-menu="thread:' + t.id + '" aria-label="More options">' + svg('dots') + '</button></span></div>' + (A.beat.strip(t.body) ? '<p class="txt pad">' + esc(A.beat.strip(t.body)) + '</p>' : '') + '<div class="pad">' + picHTML(t) + '</div>' + songHTML(t) + beatHTML(t.body) + '<div class="pad" style="padding-top:4px">' + likeBtn(t) + '</div>';
      if (t.hidden) return h;
      h += t.list.map(function (r) { items['r' + r.id] = r; return '<div class="reply"><div class="by">' + who(r) + '<span>' + ago(r.created_at) + '</span><span class="r"><button data-menu="reply:' + r.id + '" aria-label="More options">' + svg('dots') + '</button></span></div>' + (r.body ? '<p class="txt">' + esc(A.beat.strip(r.body)) + '</p>' : '') + picHTML(r) + '</div>'; }).join('');
      if (t.locked && !(me && me.owner)) return h + '<p class="pad sub" style="padding-top:8px">This thread is locked.</p>';
      return h + (me && !me.banned ? '<form data-form="reply" data-id="' + t.id + '" style="padding-top:20px"><label>Reply<textarea name="body" maxlength="3000" style="min-height:90px"></textarea></label>' + picField() + '<p class="err" role="alert"></p><button class="btn fill">Post reply</button></form>' : me ? '' : '<div class="acts pad"><button class="btn fill" data-go="more:login">Log in to reply</button></div>');
    });
  }

  // ---- account ----
  A.accountRow = function () { return me ? A.row(me.username, me.owner ? 'Owner tools' + (me.reports ? ', ' + count(me.reports, 'open report') : '') + (me.pics ? ', ' + count(me.pics, 'post') + ' to check' : '') : 'Your account', 'data-go="more:account"') + A.row('TemptedCoin', me.owner ? 'Gifts, DMs and prices' : coins(me.coins || 0), 'data-go="more:coins"') + A.row(me.owner ? 'DMs from fans' : 'DMs with tempted2die', me.dms ? me.owner ? me.dms + ' waiting for you' : 'New message' : '', 'data-go="more:dms"') : A.row('Log in or sign up', 'For drops, the forum and TemptedCoin', 'data-go="more:login"'); };
  A.pages.login = function () {
    A.theme();
    return A.topBack() + A.beside(1896133147, '<h1 class="big pad" style="padding-bottom:22px">Log in</h1><form data-form="login"><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="btn fill">Log in</button></form>' +
      '<div class="acts pad"><button class="btn" data-swap="signup">Make an account</button></div><p class="note">Forgot your password? Email ' + esc(A.D.email) + ' from the address you signed up with.</p>');
  };
  A.pages.signup = function () {
    A.theme();
    if (ses && !me) return A.topBack() + '<h1 class="big pad" style="padding-bottom:22px">Pick a name</h1><form data-form="name"><label>Username<small>3 to 20 letters, numbers or underscores. Everyone sees it.</small><input name="name" autocomplete="username" autocapitalize="none" maxlength="20" required></label>' + agree() + '<p class="err" role="alert"></p><button class="btn fill">Finish</button></form>';
    return A.topBack() + A.beside(1802828942, '<h1 class="big pad" style="padding-bottom:22px">Make an account</h1><form data-form="signup"><label>Username<small>3 to 20 letters, numbers or underscores. Everyone sees it, so don\'t use your real name.</small><input name="name" autocomplete="username" autocapitalize="none" maxlength="20" required></label><label>Email<small>Only used to log in. Never shown.</small><input name="email" type="email" autocomplete="email" required></label><label>Password<small>At least 8 characters</small><input name="password" type="password" autocomplete="new-password" minlength="8" required></label>' +
      agree() + '<p class="err" role="alert"></p><button class="btn fill">Make account</button></form><div class="acts pad"><button class="btn" data-swap="login">I already have one</button></div>');
  };
  function agree() { return '<div><label class="check"><input type="checkbox" name="agree">I\'m 13 or older and I\'ll follow the rules</label><button type="button" class="full" data-go="more:rules">Read the rules</button></div>'; }
  A.pages.rules = function () {
    A.theme();
    return A.topBack() + '<h1 class="big pad" style="padding-bottom:18px">The rules</h1>' + [
      ['Don\'t be cruel', 'Joke and argue all you want. No harassment, threats, slurs or hate.'],
      ['Keep private things private', 'Don\'t post anyone\'s address, number, workplace or private photos, including your own.'],
      ['Only post music you made', 'Your own beats, vocals and samples you\'re allowed to use. Don\'t upload other people\'s songs.'],
      ['Only post pictures that are yours to post', 'Don\'t post photos of other people without asking them. Your first picture gets checked before anyone else sees it.'],
      ['Nothing sexual, no gore', 'That goes for pictures too. People as young as 13 are here. Anything sexual about a minor gets removed and reported to the authorities.'],
      ['No selling, spam or scams', 'Sharing your own music is fine. Put it in “Your own stuff”.'],
      ['Don\'t leak drops', 'Members-only and unlocked stuff stays in here.'],
      ['Don\'t farm coins', 'Junk posts get deleted, and their coins go with them. Making extra accounts for coins can get all of them banned.'],
      ['TemptedCoin only works here', 'It isn\'t money or crypto. It can\'t be traded, sent to other people or cashed out. If you\'re under 18, ask a parent before buying any.'],
      ['DMs are 18 and up', 'They\'re between you and tempted2die, but they\'re stored on the server. Don\'t send anything you wouldn\'t want kept.'],
      ['Look out for each other', 'If someone sounds like they might hurt themselves, report the post and pick “I\'m worried about them”. If it\'s happening right now, call your local emergency number.']
    ].map(function (r) { return '<div class="reply" style="padding-top:14px"><b>' + r[0] + '</b><p style="margin-top:4px">' + r[1] + '</p></div>'; }).join('') + '<p class="note" style="padding-top:8px">Break these and your posts or account can be removed. Report or block anyone from the three dots on their post.</p>';
  };
  A.pages.account = function () {
    A.theme(); if (!me) return A.pages.login();
    return A.topBack() + slot('more', 'account', function () { return rpc('me').then(function (m) { if (!m) throw new Error('Your account needs a username.'); setMe(m); return m; }); }, function (m) {
      return '<h1 class="big pad" style="padding-bottom:18px">' + esc(m.username) + '</h1><button class="row mychr" data-go="play:me">' + A.char.face(m.look, m.username) + '<span class="t"><b>Your character</b><i>' + (m.look ? 'Change your look' : 'You haven\'t made one yet, so this one got picked for you') + '</i></span></button>' + (m.banned ? '<p class="pad sub">This account can\'t post anymore.</p>' : '') +
        (m.owner ? '<p class="pad" style="padding-bottom:18px">' + count(m.members, 'member') + '</p>' + A.row('Post a drop', 'A song, picture, link or message', 'data-go="drops:new"') + A.row('Reports', m.reports ? count(m.reports, 'open report') : 'None open', 'data-go="more:reports"') + A.row('Pictures and songs to check', m.pics ? m.pics + ' waiting' : 'None waiting', 'data-go="more:pics"') + A.row('Poll', 'Ask your fans something', 'data-go="more:poll"') + A.row('Banned accounts', '', 'data-go="more:banned"') : '') +
        A.row('The rules', '', 'data-go="more:rules"') + m.blocked.map(function (n) { return A.row('Unblock ' + n, 'You don\'t see their posts', 'data-unblock="' + esc(n) + '"'); }).join('') + A.row('Log out', '', 'data-logout') +
        (m.owner ? '' : A.row('Delete my account', 'Removes your account, posts, DMs and coins', 'data-delme')) +
        (m.claim_open && !m.owner ? '<h2>Are you tempted2die?</h2><form data-form="claim"><label>Owner code<input name="code" autocomplete="off" autocapitalize="characters" required></label><p class="err" role="alert"></p><button class="btn fill">Make this the owner account</button></form>' : '');
    });
  };
  A.pages.reports = function () {
    A.theme();
    return A.topBack() + '<h1 class="big pad" style="padding-bottom:18px">Reports</h1>' + slot('more', 'reports', function () { return rpc('owner_reports').then(function (l) { return signPics(l).then(function () { return l; }); }); }, function (l) {
      return l.length ? l.map(function (r) { items['q' + r.id] = r; return '<div class="reply"><p style="padding-top:12px"><b>' + esc(r.reason) + '</b></p><p style="font-size:14px">' + esc(r.author || 'someone') + ', reported by ' + esc(r.reporter || 'a deleted account') + ' ' + ago(r.created_at) + '</p><p class="txt" style="margin:10px 0">' + esc(r.text) + '</p>' + (r.pic && PIC[r.pic] ? '<img class="fpic" src="' + esc(PIC[r.pic]) + '" alt="Reported picture">' : '') + (r.song ? songHTML({ song: r.song, text: r.text, author: r.author }) : '') + '<div class="acts"><button class="btn" data-rep="delete:' + r.id + '">Delete it</button><button class="btn" data-rep="ban:' + r.id + '">Ban them</button><button class="btn" data-rep="ok:' + r.id + '">Leave it</button></div></div>'; }).join('') : '<p class="pad sub">Nothing to deal with.</p>';
    });
  };
  A.pages.banned = function () {
    A.theme();
    return A.topBack() + '<h1 class="big pad" style="padding-bottom:18px">Banned accounts</h1>' + slot('more', 'banned', function () { return rpc('owner_banned'); }, function (l) { return l.length ? l.map(function (n) { return A.row(n, 'Tap to let them back in', 'data-unban="' + esc(n) + '"'); }).join('') : '<p class="pad sub">Nobody\'s banned.</p>'; });
  };
  // ---- TemptedCoin ----
  var WHY = { post: 'Forum post', removed: 'Post removed', game: 'Game', unlock: 'Unlocked', refund: 'Drop taken down', dm: 'DM with tempted2die', 'dm refund': 'DM refunded', gift: 'Gift from tempted2die', 'check-in': 'Daily check-in', mission: 'Mission', badge: 'Badge', tag: 'Name tag', gear: 'Character', poll: 'Voted in a poll', bought: 'Bought', 'payment returned': 'Payment refunded' };
  function shop() { return http('/functions/v1/coins', { method: 'GET' }).catch(function () { return { ready: false, packs: [] }; }); }
  function heading(t) { return '<h1 class="big pad" style="padding-bottom:18px">' + t + '</h1>'; }
  function noteOf(x) { return !x.note ? '' : x.why === 'gear' ? (A.char.GEAR[x.note] || ['', ''])[1] : x.why === 'game' ? (A.GAMES[x.note] || [''])[0] : MIS[x.note] ? MIS[x.note] : BAD[x.note] ? BAD[x.note][0] : x.note; }
  function log(l) { return l.length ? l.map(function (x) { return '<div class="row off"><span class="t"><b>' + (x.why === 'game' && noteOf(x) ? esc(noteOf(x)) : esc(WHY[x.why] || x.why) + (noteOf(x) ? ': ' + esc(noteOf(x)) : '')) + '</b><i>' + ago(x.at) + '</i></span><span class="d">' + (x.amount > 0 ? '+' : '\u2212') + Math.abs(x.amount).toLocaleString() + '</span></div>'; }).join('') : '<p class="pad sub" style="margin-top:0">Nothing yet.</p>'; }
  A.pages.coins = function () {
    A.theme();
    if (!me) return A.topBack() + A.beside(1820199357, heading('TemptedCoin') + '<p class="pad" style="max-width:44ch">Earn it by playing games, checking in and posting in the forum. Spend it on unreleased songs, unreleased videos and pictures, and DMs with me.</p><div class="acts pad"><button class="btn fill" data-go="more:login">Log in or sign up</button></div>');
    return A.topBack() + slot('more', 'coins', function () { return Promise.all([rpc('my_coins'), shop()]); }, function (d) {
      var c = d[0], s = d[1]; me.coins = c.coins; setMe(me);
      if (me.owner) return heading('TemptedCoin') + '<h2 style="padding-top:10px">Give coins</h2><form data-form="gift"><label>Fan\'s username<input name="name" autocapitalize="none" autocomplete="off" maxlength="20" required></label><label>How many<input name="amount" type="number" inputmode="numeric" min="1" max="100000" step="1" required></label><p class="err" role="alert"></p><button class="btn fill">Give coins</button></form>' +
        '<h2>DMs</h2><form data-form="dmset"><label class="check"><input type="checkbox" name="open"' + (c.dm_open ? ' checked' : '') + '>Fans can buy DMs</label><label>Price in coins<input name="price" type="number" inputmode="numeric" min="1" max="100000" step="1" value="' + c.dm_price + '" required></label><p class="err" role="alert"></p><button class="btn fill">Save</button></form>' +
        '<h2>Games</h2><form data-form="cap"><label>Most coins a fan can earn from games a day<input name="cap" type="number" inputmode="numeric" min="0" max="10000" step="1" value="' + c.game_cap + '" required></label><p class="err" role="alert"></p><button class="btn fill">Save</button></form><h2>Sell something</h2>' + A.row('Post a drop that costs coins', 'Pick “Costs TemptedCoin” when you make it', 'data-go="drops:new"') + '<h2>Buying with money</h2><p class="pad">' + (s.ready ? 'Open. ' : 'Not open yet. It needs a Stripe account. ') + 'Packs: ' + s.packs.map(function (p) { return coins(p.coins) + ' for $' + (p.cents / 100).toFixed(2); }).join(', ') + '.</p>';
      return '<h1 class="big pad">' + c.coins.toLocaleString() + '</h1><p class="pad sub" style="margin-top:4px">TemptedCoin</p>' +
        '<h2>Spend</h2>' + A.row('Unreleased songs and media', 'In Drops, marked with a price', 'data-go="drops:"', 'drop') + A.row('Your character', 'Hats, chains, wings, backgrounds and more', 'data-go="play:me"', 'heart') + A.row('Name tags', 'A title next to your name in the forum', 'data-go="play:tags"') + A.row('DM tempted2die', c.dm_open ? coins(c.dm_price) + ', 18 and up' : 'Closed right now', 'data-go="more:dms"') +
        '<h2>Earn</h2>' + A.row('Play', c.game_left ? 'Games pay up to ' + coins(c.game_left) + ' more today. Check-ins, missions and badges pay on top' : 'You\'ve hit today\'s limit for games. Missions and badges still pay', 'data-go="play:"', 'play2') + A.row('Post in the forum', c.post_left ? '10 for a thread, 3 for a reply, up to ' + c.post_left + ' more today' : 'You\'ve hit today\'s 50', 'data-go="forum:"') + '<p class="note" style="padding-top:10px">Posts need at least 20 characters to earn. Daily limits reset at midnight UTC.</p>' +
        '<h2>Buy</h2>' + (s.ready ? s.packs.map(function (p) { return '<button class="row" data-buy="' + esc(p.id) + '"><span class="t"><b>' + coins(p.coins) + '</b></span><span class="d" style="font-weight:480;opacity:1">$' + (p.cents / 100).toFixed(2) + '</span></button>'; }).join('') + '<p class="note" style="padding-top:10px">You pay on Stripe\'s page. Coins only work in this app and can\'t be cashed out. Under 18? Ask a parent first. Problem with a purchase? Email ' + esc(A.D.email) + '.</p>' : '<p class="pad">Buying coins isn\'t open yet. You can earn them for now.</p>') +
        '<h2>History</h2>' + log(c.log);
    });
  };
  A.pages.paid = function () {
    A.theme(); var before = me && me.coins || 0, tries = 0;
    function look() { rpc('me').then(function (m) { if (!m) return; setMe(m); if (!here('more', 'paid')) return; if (m.coins > before) { $('#paid').textContent = 'You have ' + coins(m.coins) + ' now.'; } else if (++tries < 8) setTimeout(look, 2500); else $('#paid').textContent = 'It\'s taking a while. Your coins will show up here once Stripe confirms the payment.'; }).catch(function () { }); }
    if (me) A.after = look;
    return A.topBack() + heading('Thanks') + '<p class="pad" id="paid">' + (me ? 'Adding your coins.' : 'Your coins are on your account. Log in to see them.') + '</p><div class="acts pad"><button class="btn fill" data-go="more:coins">See my coins</button></div>';
  };

  // ---- game pays ----
  A.quizBegin = function (q) { q.ticket = me ? rpc('game_begin', { name: 'quiz' }).catch(function () { return null; }) : Promise.resolve(null); };
  A.quizNote = function (q) { return q ? q.note || '' : A.game.hint(); };
  function paid(r) {
    if (!r) return ''; if (r.pay) { me.coins = (me.coins || 0) + r.pay; setMe(me); }
    return r.pay ? '+' + coins(r.pay) + (r.full ? '. That\'s today\'s limit for games.' : '') : r.full ? 'You\'ve hit today\'s limit for games. Your score still counts.' : !r.counted ? 'That one didn\'t count.' : me.owner ? '' : 'No coins this time.';
  }
  A.game = {
    begin: function (k) { return me ? rpc('game_begin', { name: k }).catch(function () { return null; }) : null; },
    finish: function (t, score) { return t.then(function (id) { return id ? rpc('game_finish', { play: id, points: score }) : null; }).then(paid).catch(function () { return 'Couldn\'t save that score.'; }); },
    hint: function () { return !me ? 'Log in and games earn TemptedCoin.' : me.owner ? '' : 'Pays TemptedCoin.'; }
  };
  A.quizDone = function (q) { A.game.finish(q.ticket, q.score).then(function (n) { q.note = n; if ($('#earned')) $('#earned').textContent = n; }); };

  // ---- Play tab ----
  var MIS = { games3: 'Finish 3 different games', games5: 'Finish 5 different games', reply2: 'Reply in 2 threads that aren\'t yours', like3: 'Like 3 posts', thread1: 'Start a forum thread', quiz7: 'Get 7 or more in Guess the song', rat300: 'Score 300 in Rat run', hits70: 'Hit 70% in Hit the note', cover25: 'Score 25 in Cover up', scramble6: 'Unscramble 6 titles in one game', match20: 'Score 20 in Match the covers', first10: 'Get a streak of 10 in Which came first?' };
  var BAD = { post1: ['First words', 'Post in the forum'], unlock1: ['Vault key', 'Unlock a drop'], allgames: ['Regular', 'Finish all 8 games'], quiz10: ['Perfect ear', 'Get 10 of 10 in Guess the song'], hits95: ['Drummer', 'Hit 95% in Hit the note'], rat1000: ['Rat king', 'Score 1,000 in Rat run'], streak7: ['Week one', 'Check in 7 days in a row'], streak30: ['Never left', 'Check in 30 days in a row'], posts25: ['Loud', 'Post 25 times'], liked10: ['Liked', 'Get 10 likes on your threads'], song1: ['Dropped one', 'Post a song you made in the Studio'], pic1: ['Shutterbug', 'Get a picture approved'], poll1: ['Had a say', 'Vote in a poll'] };
  function task(title, sub, m, key) { return '<div class="row off"><span class="t"><b>' + esc(title) + '</b><i>' + esc(sub) + '</i></span>' + (m.got ? '<span class="d">Done</span>' : m.have >= m.need ? '<button class="btn fill sm" data-claim="' + key + '">Get ' + m.pay + '</button>' : '<span class="d">' + (m.need > 1 ? m.have + ' of ' + m.need + ', ' : '') + '+' + m.pay + '</span>') + '</div>'; }
  function pollHTML(p) {
    if (!p) return ''; var total = (p.counts || []).reduce(function (a, b) { return a + b; }, 0);
    return '<h2>Poll</h2><div class="pad"><p style="font-size:20px;font-weight:300;margin-bottom:12px">' + esc(p.question) + '</p>' + p.options.map(function (o, i) { var n = p.counts ? p.counts[i] : 0, w = total ? Math.round(n / total * 100) : 0; return p.counts ? '<div class="bar' + (p.mine === i ? ' mine' : '') + '"><span style="width:' + w + '%"></span><b>' + esc(o) + '</b><i>' + w + '%</i></div>' : '<button class="btn" style="width:100%;margin-bottom:8px;white-space:normal" data-vote="' + p.id + ':' + i + '">' + esc(o) + '</button>'; }).join('') + '<p style="font-size:14px;margin-top:6px">' + (p.counts ? count(total, 'vote') : 'Voting earns 5 coins.') + '</p></div>';
  }
  function tiles(best) { return '<div class="photos">' + Object.keys(A.GAMES).map(function (k) { var g = A.GAMES[k], b = best && best[k]; return '<button class="cov" data-go="play:' + k + '">' + A.photo('covers/' + A.SHOT[k] + '.jpg', b ? b.toLocaleString() + (k === 'hits' ? '%' : '') : '') + '<b>' + esc(g[0]) + '</b><i>' + esc(g[1]) + '</i></button>'; }).join('') + '</div>'; }
  A.V.play = function (id) {
    if (A.quitGame) A.quitGame(id); if (id === 'quiz') return A.pages.quiz(); if (A.games[id]) return A.games[id](); if (id === 'board') return board(); if (id === 'tags') return tags(); if (id === 'me') return closet(); if (id === 'badges') return badges();
    A.theme(); var s = A.songOfDay(); if (!A.isLive()) A.goLive().then(function () { if (A.isLive() && here('play', null) && !s) A.render(true); });
    return '<div class="top"><span class="mark">Play</span>' + (me && !me.owner ? '<button data-go="more:coins">' + svg('coin') + (me.coins || 0).toLocaleString() + '</button>' : '') + '</div>' + slot('play', null, function () { return rpc('hub'); }, function (h) {
      if (me && h.coins != null) { me.coins = h.coins; setMe(me); }
      return (!me ? '<p class="note" style="padding-bottom:20px">Play anything. <button class="full" style="min-height:0;padding:0;color:var(--hot);text-decoration:none;font-size:inherit" data-go="more:login">Log in</button> and it earns TemptedCoin.</p>' : h.cap != null && !me.owner ? '<p class="note" style="padding-bottom:20px">' + (h.game_left ? 'Games pay up to ' + coins(h.game_left) + ' more today.' : 'You\'ve hit today\'s limit for games. Scores still count.') + '</p>' : '') + tiles(h.best) +
        (!me || me.owner ? '' : '<div class="streak pad"><div class="days">' + [1, 2, 3, 4, 5, 6, 7].map(function (d) { var n = h.streak ? (h.streak - 1) % 7 + 1 : 0; return '<span class="' + (d <= n && !(n === 7 && !h.checked) ? 'on' : '') + '">' + [5, 10, 10, 15, 15, 20, 50][d - 1] + '</span>'; }).join('') + '</div>' + (h.checked ? '<p>Checked in. ' + (h.streak > 1 ? h.streak + ' days in a row. ' : '') + 'Tomorrow pays ' + h.next_pay + '.</p>' : '<button class="btn fill" data-checkin>Check in for ' + coins(h.next_pay) + '</button>') + '</div>') +
        '<div style="height:30px"></div><div class="cols"><button class="row mychr" data-go="play:me">' + A.char.face(me ? me.look : A.store('draft-look') || { c: 'rat' }, me && me.username) + '<span class="t"><b>Your character</b><i>' + (me && me.look ? 'Change your look or buy something new' : 'Pick one and dress it up. It shows next to your name') + '</i></span></button>' +
        A.row('This week\'s scores', 'Resets every Monday', 'data-go="play:board"') + A.row('Studio', 'Make a whole song: drums, synths, vocals, mixing', 'data-go="play:maker"') + '</div>' +
        (h.missions && !me.owner ? '<h2>Today\'s missions</h2>' + h.missions.map(function (m) { return task(MIS[m.key] || m.key, m.got ? 'Back tomorrow with a new one' : 'Resets at midnight UTC', m, m.key); }).join('') : '') +
        (s ? '<h2>Song of the day</h2><button class="row" data-play="' + s.r.id + ':' + s.r.tracks.map(function (t) { return A.noFeat(t.title); }).indexOf(s.t) + '"><img src="' + esc(s.r.art) + '" alt=""><span class="t"><b>' + esc(s.t) + '</b><i>' + esc(A.noFeat(s.r.title)) + '</i></span>' + svg('play') + '</button>' + A.row('Talk about it', 'Starts a forum thread', 'data-sotd') : '') +
        pollHTML(h.poll) + (h.badges && !me.owner ? '<h2>Yours</h2>' + A.row('Badges', h.badges.filter(function (b) { return b.got; }).length + ' of ' + h.badges.length + (h.badges.some(function (b) { return !b.got && b.have >= b.need; }) ? ', one is ready to collect' : ''), 'data-go="play:badges"') + A.row('Name tags', h.flair ? 'Wearing “' + h.flair + '”' : 'A title next to your name in the forum', 'data-go="play:tags"') : '');
    });
  };
  var bk = 'hits';
  function board() {
    A.theme();
    return A.topBack() + heading('This week\'s scores') + '<div class="chips">' + Object.keys(A.GAMES).map(function (k) { return '<button data-board="' + k + '" aria-pressed="' + (k === bk) + '">' + esc(A.GAMES[k][0]) + '</button>'; }).join('') + '</div>' + slot('play', 'board', function () { return rpc('board', { name: bk }); }, function (l) {
      return l.length ? l.map(function (x, i) { return '<div class="row off' + (x.me ? ' on' : '') + '"><span class="n">' + (i + 1) + '</span>' + A.char.face(x.look, x.name) + '<span class="t"><b>' + esc(x.name) + '</b>' + (x.flair ? '<i>' + esc(x.flair) + '</i>' : '') + '</span><span class="d">' + x.score.toLocaleString() + (bk === 'hits' ? '%' : '') + '</span></div>'; }).join('') : A.none(A.SHOT[bk], 'First place is open', 'Nobody\'s played this one this week.', '<button class="btn fill" data-go="play:' + bk + '">Play ' + esc(A.GAMES[bk][0]) + '</button>');
    });
  }
  function badges() { A.theme(); if (!me) return A.pages.login(); return A.topBack('Play') + heading('Badges') + slot('play', 'badges', function () { return rpc('hub'); }, function (h) { return h.badges.map(function (b) { var n = BAD[b.key] || [b.key, '']; return task(n[0], n[1], b, b.key); }).join(''); }); }
  function tags() {
    A.theme(); if (!me) return A.pages.login();
    return A.topBack() + heading('Name tags') + '<p class="pad" style="padding-bottom:14px">Shows next to your name in the forum and on the score boards. Buy one once and it\'s yours.</p>' + slot('play', 'tags', function () { return rpc('hub'); }, function (h) {
      return h.tags.map(function (t) { var on = h.flair === t.name; return '<div class="row off"><span class="t"><b><span class="tag" style="margin:0">' + esc(t.name) + '</span></b></span><button class="btn sm' + (on ? ' fill' : '') + '" data-tagset="' + esc(on ? '' : t.name) + '" data-cost="' + (t.own ? 0 : t.price) + '">' + (on ? 'Take off' : t.own ? 'Wear it' : coins(t.price)) + '</button></div>'; }).join('');
    });
  }
  // ---- your character ----
  A.myLook = function () { return me && me.look; };
  var cd = null, cg = {}, ct = 'who', CT = [['who', 'Character'], ['col', 'Colors'], ['head', 'Hats'], ['face', 'Face'], ['neck', 'Neck'], ['top', 'Shirts'], ['hand', 'Hands'], ['back', 'Back'], ['scene', 'Background']];
  function closet() {
    A.theme();
    return A.topBack('Play') + heading('Your character') + slot('play', 'me', function () { return rpc('closet'); }, function (d) {
      cg = {}; d.gear.forEach(function (g) { cg[g.key] = g; }); if (me && d.coins != null) { me.coins = d.coins; me.look = d.look; setMe(me); }
      cd = A.char.clean(A.store('draft-look') || d.look || (me ? A.char.guess(me.username) : { c: 'rat' }));
      return '<div class="closet"><div class="stage"><div id="cbig"></div><div id="cbuy"></div></div><div class="cside"><div class="chips">' + CT.map(function (t) { return '<button data-ctab="' + t[0] + '" aria-pressed="' + (t[0] === ct) + '">' + t[1] + '</button>'; }).join('') + '</div><div id="clist">' + clist() + '</div></div></div>' + (setTimeout(cpaint, 0), '');
    });
  }
  function copy(k, v) { var z = {}; Object.keys(cd).forEach(function (q) { z[q] = cd[q]; }); if (v === '') delete z[k]; else z[k] = v; return z; }
  function tile(k, v, name, sub) { var on = v === '' ? !cd[k] : cd[k] === v; return '<button data-try="' + k + ':' + v + '" aria-pressed="' + on + '">' + A.char.draw(copy(k, v)) + '<b>' + esc(name) + '</b>' + (sub ? '<i>' + sub + '</i>' : '') + '</button>'; }
  function dots(k, title, l) { return '<h3>' + title + '</h3><div class="dots">' + l.map(function (c, i) { return '<button data-try="' + k + ':' + i + '" aria-pressed="' + (cd[k] === i) + '" aria-label="' + title + ' ' + (i + 1) + '"><span style="background:' + c + '"></span></button>'; }).join('') + '</div>'; }
  function clist() {
    var C = A.char;
    if (ct === 'who') return '<div class="tiles3">' + Object.keys(C.WHO).map(function (k) { return tile('c', k, C.WHO[k].n); }).join('') + '</div>';
    if (ct === 'col') return dots('f', cd.c === 'person' ? 'Skin' : cd.c === 'skull' ? 'Bone' : cd.c === 'ghost' ? 'Sheet' : 'Fur', C.WHO[cd.c].c) + dots('t', 'Hoodie', C.HOOD) + '<h3>Eyes</h3><div class="tiles3">' + C.EYES.map(function (n, i) { return tile('e', i, n); }).join('') + '</div>' + (cd.c === 'person' ? dots('k', 'Hair color', C.HAIR) + '<h3>Hair</h3><div class="tiles3">' + C.STYLE.map(function (s, i) { return tile('h', i, s[0]); }).join('') + '</div>' : '');
    return '<div class="tiles3">' + tile(ct, '', 'Nothing') + Object.keys(cg).filter(function (k) { return cg[k].slot === ct && C.GEAR[k]; }).map(function (k) { return tile(ct, k, C.GEAR[k][1], cg[k].own ? 'Yours' : svg('coin') + cg[k].price); }).join('') + '</div>';
  }
  function cneed() { return A.char.SLOTS.map(function (s) { return cg[cd[s]]; }).filter(function (g) { return g && !g.own; }); }
  function cpaint() {
    if (!$('#cbig')) return; var need = cneed(), cost = need.reduce(function (a, g) { return a + g.price; }, 0), same = me && me.look && JSON.stringify(A.char.clean(me.look)) === JSON.stringify(cd);
    $('#cbig').innerHTML = A.char.draw(cd);
    $('#cbuy').innerHTML = (me && !me.owner ? '<p class="bal">' + svg('coin') + (me.coins || 0).toLocaleString() + '</p>' : '') + (!me ? '<button class="btn fill" data-go="more:login">Log in to save</button>' : cost > me.coins && !me.owner ? '<p>This look costs ' + coins(cost) + '. You need ' + (cost - me.coins).toLocaleString() + ' more.</p><button class="btn" data-go="play:">Earn coins</button>' : same ? '<p><b>Wearing this now</b></p>' : '<button class="btn fill" data-cwear="' + cost + '">' + (cost ? 'Buy ' + (need.length > 1 ? need.length + ' things' : esc(A.char.GEAR[need[0].key][1])) + ' for ' + coins(cost) : 'Save') + '</button>') + '<button class="btn" data-crand>Shuffle</button>';
  }
  function ctry(k, v) { cd = A.char.clean(copy(k, /^[ftehk]$/.test(k) ? +v : v)); if (!me) A.store('draft-look', cd); $('#clist').innerHTML = clist(); cpaint(); }
  function cwear(b, pay) {
    b.disabled = true; rpc('wear', { look: cd, pay: pay }).then(function (r) { A.store('draft-look', null); A.char.SLOTS.forEach(function (s) { if (cg[cd[s]]) cg[cd[s]].own = true; }); me.look = r.look; me.coins = r.coins; setMe(me); A.toast(r.bought ? 'Bought. You\'re wearing it.' : 'Saved.'); if ($('#clist')) { $('#clist').innerHTML = clist(); cpaint(); } }).catch(function (e) { b.disabled = false; fail(e); });
  }
  // Only picks from what's free or already owned.
  function crand() { function n(m) { return Math.floor(Math.random() * m); } var C = A.char, k = Object.keys(C.WHO), z = { c: k[n(k.length)], f: n(5), t: n(C.HOOD.length), e: n(4), h: n(C.STYLE.length), k: n(C.HAIR.length) }; C.SLOTS.forEach(function (s) { var o = Object.keys(cg).filter(function (g) { return cg[g].own && cg[g].slot === s; }); if (o.length && Math.random() < .7) z[s] = o[n(o.length)]; }); cd = C.clean(z); if (!me) A.store('draft-look', cd); $('#clist').innerHTML = clist(); cpaint(); }

  A.newThread = function () { if (!needLogin()) { if (A.view().tab === 'forum') A.render(); else A.go('forum', 'new'); } };
  A.beatDone = function () { [].forEach.call(document.querySelectorAll('[data-beat]'), function (b) { b.innerHTML = svg('play') + 'Play the beat'; }); };

  // ---- owner: pictures and polls ----
  A.pages.pics = function () {
    A.theme();
    return A.topBack() + heading('Posts to check') + '<p class="pad" style="padding-bottom:14px;max-width:56ch">Show it, and every picture and song that fan posts after shows right away. Two reports send a post back here.</p>' + slot('more', 'pics', function () { return rpc('owner_pics').then(function (l) { return signPics(l).then(function () { return l; }); }); }, function (l) {
      return l.length ? l.map(function (p) { items['p' + p.kind + p.id] = p; return '<div class="reply"><div class="by"><b>' + esc(p.author) + '</b><span>' + ago(p.created_at) + '</span></div>' + (p.text ? '<p class="txt">' + esc(p.text) + '</p>' : '') + (p.pic ? PIC[p.pic] ? '<img class="fpic" src="' + esc(PIC[p.pic]) + '" alt="Picture from ' + esc(p.author) + '">' : '<p>The picture didn\'t load.</p>' : '') + (p.song ? PIC[p.song] ? songHTML({ song: p.song, text: p.text, author: p.author }) : '<p>The song didn\'t load.</p>' : '') + '<div class="acts"><button class="btn fill" data-pic="1:' + p.kind + p.id + '">Show it</button><button class="btn" data-pic="0:' + p.kind + p.id + '">Remove it</button><button class="btn" data-banfan="' + esc(p.author) + '">Ban ' + esc(p.author) + '</button></div></div>'; }).join('') : '<p class="pad sub">Nothing to check.</p>';
    });
  };
  A.pages.poll = function () {
    A.theme();
    return A.topBack() + heading('Poll') + slot('more', 'poll', function () { return rpc('hub'); }, function (h) {
      return (h.poll ? pollHTML(h.poll).replace('<h2>Poll</h2>', '<h2 style="padding-top:0">Up now</h2>') + '<div class="acts pad"><button class="btn" data-pollend>End it</button></div>' : '') + '<h2>' + (h.poll ? 'Replace it' : 'New poll') + '</h2><form data-form="poll"><label>Question<input name="question" maxlength="140" required></label>' + [1, 2, 3, 4].map(function (n) { return '<label>Answer ' + n + (n > 2 ? '<small>Optional</small>' : '') + '<input name="o' + n + '" maxlength="60"' + (n < 3 ? ' required' : '') + '></label>'; }).join('') + '<label>Days it stays up<input name="days" type="number" inputmode="numeric" min="1" max="60" value="7" required></label><p class="err" role="alert"></p><button class="btn fill">Post poll</button></form>';
    });
  };

  // ---- DMs ----
  A.pages.dms = function () {
    A.theme(); if (!me) return A.pages.login();
    return A.topBack() + slot('more', 'dms', function () { return Promise.all([rpc('dm_list'), rpc('my_coins')]); }, function (d) {
      var l = d[0], c = d[1], open = l.some(function (x) { return x.status === 'open'; });
      var rows = l.map(function (x) { return '<button class="row" data-go="more:dm' + x.id + '"><span class="t"><b>' + (me.owner ? esc(x.fan) : 'tempted2die') + '</b><i>' + esc(x.last) + '</i></span><span class="d">' + (x.status === 'refunded' ? 'Refunded' : x.status === 'closed' ? 'Ended' : me.owner ? x.waiting ? 'Reply' : ago(x.last_at) : x.unread ? 'New' : ago(x.last_at)) + '</span></button>'; }).join('');
      if (me.owner) return heading('DMs') + (rows || '<p class="pad sub">No DMs yet.</p>') + '<p class="note" style="padding-top:14px">Fans get their coins back if you don\'t answer within 7 days.</p>';
      return heading('DM tempted2die') + rows + (open ? '' : !c.dm_open ? '<p class="pad sub">DMs are closed right now.</p>' :
        '<p class="pad" style="padding-top:8px;max-width:52ch">' + coins(c.dm_price) + ' gets you a private chat and up to 10 messages. If I don\'t answer within 7 days, you get your coins back.</p>' +
        (c.coins < c.dm_price ? '<p class="pad sub">You have ' + coins(c.coins) + '. You need ' + (c.dm_price - c.coins).toLocaleString() + ' more.</p><div class="acts pad"><button class="btn fill" data-go="more:coins">Get coins</button></div>' :
          '<form data-form="dmstart" data-price="' + c.dm_price + '" style="padding-top:20px"><label>Your first message<textarea name="body" maxlength="1000" required></textarea></label><label class="check"><input type="checkbox" name="adult">I\'m 18 or older</label><p class="err" role="alert"></p><button class="btn fill">Send for ' + coins(c.dm_price) + '</button></form>'));
    });
  };
  function dm(id) {
    A.theme(); if (!me) return A.pages.login();
    return A.topBack('DMs') + slot('more', 'dm' + id, function () { return rpc('dm_get', { did: +id }); }, function (d) {
      if (!me.owner && me.dms) { me.dms = 0; setMe(me); }
      return '<h1 class="title" style="padding-bottom:16px">' + (d.owner ? esc(d.fan) : 'tempted2die') + '</h1>' + d.list.map(function (m) { return '<div class="msg' + (m.mine ? ' mine' : '') + '"><p class="txt">' + esc(m.body) + '</p><i>' + ago(m.created_at) + '</i></div>'; }).join('') +
        (d.status !== 'open' ? '<p class="pad sub">' + (d.status === 'refunded' ? 'This chat ended without an answer, so the coins went back.' : 'This chat has ended.') + '</p>' :
          (d.owner || d.left > 0 ? '<form data-form="dmsend" data-id="' + d.id + '" style="padding-top:18px"><label>Message' + (d.owner ? '' : '<small>' + count(d.left, 'message') + ' left</small>') + '<textarea name="body" maxlength="1000" style="min-height:90px" required></textarea></label><p class="err" role="alert"></p><button class="btn fill">Send</button></form>' : '<p class="pad sub">You\'ve used all 10 messages. Replies still show up here.</p>') +
          '<div class="acts pad"><button class="btn" data-enddm="' + d.id + ':' + (d.answered ? 1 : 0) + '">End chat</button>' + (d.owner ? '<button class="btn" data-banfan="' + esc(d.fan) + '">Ban ' + esc(d.fan) + '</button>' : '') + '</div>');
    });
  }
  var plainMore = A.V.more;
  A.V.more = function (id) { var m = /^dm(\d+)$/.exec(id || ''); return m ? dm(m[1]) : plainMore(id); };

  function loggedIn() { return rpc('me').then(function (m) { setMe(m); if (!m) { A.go('more', 'signup'); return; } A.toast('Logged in as ' + m.username + '.'); if (A.store('jam-code')) A.go('play', 'maker'); else A.go('drops', null, true); }); }

  // ---- forms ----
  var FORMS = {
    login: function (f) { return http('/auth/v1/token?grant_type=password', { json: { email: f.email.trim(), password: f.password } }).then(function (s) { keep(s); return loggedIn(); }, function (e) { throw new Error(e.code === 'invalid_credentials' || /invalid login/i.test(e.message) ? 'That email and password don\'t match.' : e.message); }); },
    signup: function (f) {
      if (!f.agree) throw new Error('Tick the box to agree to the rules first.'); if (f.password.length < 8) throw new Error('Use at least 8 characters for your password.');
      return rpc('username_problem', { name: f.name.trim() }).then(function (p) { if (p) throw new Error(p); return http('/auth/v1/signup', { json: { email: f.email.trim(), password: f.password } }); }).then(function (s) {
        if (!s.access_token) throw new Error('Check your email to confirm your account, then log in.');
        keep(s); return rpc('create_profile', { name: f.name.trim(), agreed: true });
      }).then(function (m) { setMe(m); A.toast('Welcome, ' + m.username + '.'); A.go('drops', null, true); }, function (e) { throw new Error(/already registered/i.test(e.message) ? 'That email already has an account. Log in instead.' : e.message); });
    },
    name: function (f) { if (!f.agree) throw new Error('Tick the box to agree to the rules first.'); return rpc('create_profile', { name: f.name.trim(), agreed: true }).then(function (m) { setMe(m); A.go('drops', null, true); }); },
    claim: function (f) { return rpc('claim_owner', { code: f.code }).then(function (m) { setMe(m); A.toast('This is the owner account now.'); A.render(); }); },
    thread: function (f, el, say) {
      var up = A.songUp, song = null, pic = null; if (up && !f.body.trim()) f.body = 'Made this in the Studio.';
      return (up ? sendSong(up.blob, say) : Promise.resolve(null)).then(function (q) { song = q; return sendPic(f.pic, say); }).then(function (q) { pic = q; say('Posting'); return song ? rpc('post_song', { title: f.title, body: f.body, song: song, secs: up.secs, cat: f.cat, pic: pic }) : rpc('post_thread', { cat: f.cat, title: f.title, body: f.body, pic: pic }); }).catch(function (e) { dropFile([song, pic].filter(Boolean)); throw e; })
        .then(function (id) { if (up) { URL.revokeObjectURL(up.url); A.songUp = null; A.draft = null; } A.swap('forum', String(id)); earned(); });
    },
    cap: function (f) { return rpc('owner_game_cap', { cap: Math.round(+f.cap) }).then(function () { A.toast('Saved.'); }); },
    poll: function (f) { return rpc('owner_poll', { question: f.question, options: [f.o1, f.o2, f.o3 || '', f.o4 || ''], days: Math.round(+f.days) }).then(function () { A.toast('Your poll is up.'); A.render(); }); },
    gift: function (f, el) { return rpc('owner_gift', { name: f.name, amount: Math.round(+f.amount) }).then(function () { el.reset(); A.toast('Sent ' + coins(+f.amount) + ' to ' + f.name.trim() + '.'); }); },
    dmset: function (f) { return rpc('owner_dm_settings', { open_: !!f.open, price: Math.round(+f.price) }).then(function () { A.toast('Saved.'); }); },
    dmstart: function (f, el) { if (!f.adult) throw new Error('DMs are only for people 18 and older.'); return rpc('dm_start', { body: f.body, adult: true, expected: +el.dataset.price }).then(function (id) { earned(); A.swap('more', 'dm' + id); }); },
    dmsend: function (f, el) { return rpc('dm_send', { did: +el.dataset.id, body: f.body }).then(function () { A.render(true); if (me.owner) earned(); }); },
    reply: function (f, el, say) { return sendPic(f.pic, say).then(function (p) { say('Posting'); return rpc('post_reply', { tid: +el.dataset.id, body: f.body, pic: p }).catch(function (e) { dropFile(p); throw e; }); }).then(function () { A.render(true); earned(); }); },
    drop: function (f, el, say) {
      var link = f.link.trim(); if (link && !/^https:\/\//.test(link)) throw new Error('Links need to start with https://');
      var cost = f.who === 'coins' ? Math.round(+f.price) : 0; if (f.who === 'coins' && !(cost > 0)) throw new Error('Set a price of at least 1 coin.');
      if (cost && !(f.audio && f.audio.size) && !(f.image && f.image.size) && !link) throw new Error('Add a song, picture, video or link for people to unlock.');
      say('Uploading audio'); return upload(f.audio).then(function (a) { say('Uploading picture or video'); return upload(f.image).then(function (i) { say('Posting'); return rpc('new_thread', { cat: 'drops', title: f.title, body: f.body, members_only: f.who !== 'all', image: i, audio: a, link: link || null, cost: cost }); }); })
        .then(function () { A.toast('Your drop is live.'); A.go('drops', null, true); });
    }
  };
  document.addEventListener('submit', function (e) {
    e.preventDefault(); var el = e.target, b = el.querySelector('.btn.fill'), label = b.textContent, f = {}; if (b.disabled) return;
    new FormData(el).forEach(function (v, k) { f[k] = v; }); err(el, ''); b.disabled = true;
    function say(t) { b.textContent = t; }
    Promise.resolve().then(function () { return FORMS[el.dataset.form](f, el, say); }).catch(function (x) { err(el, x.message); }).then(function () { b.disabled = false; b.textContent = label; });
  });
  function typing(e) { return /^(TEXTAREA|SELECT)$/.test(e.tagName) || e.tagName === 'INPUT' && !/checkbox|radio|file|range/.test(e.type); }
  document.addEventListener('focusin', function (e) { if (typing(e.target)) document.body.classList.add('typing'); });
  // Wait a moment before the tab bar comes back, or it lands under the finger and swallows the tap.
  document.addEventListener('focusout', function (e) { if (typing(e.target)) setTimeout(function () { if (!typing(document.activeElement)) document.body.classList.remove('typing'); }, 300); });

  // ---- sheets ----
  var sheet = $('#sheet'), REASONS = ['Harassment or hate', 'Private information', 'Sexual or violent', 'Spam or scam', 'I\'m worried about them', 'Something else'];
  function show(title, btns) { sheet.innerHTML = '<p>' + esc(title) + '</p>' + btns.map(function (b) { return A.row(b[0], '', 'data-act="' + esc(b[1]) + '"'); }).join('') + A.row('Cancel', '', 'data-act="close"'); if (!sheet.open) sheet.showModal(); }
  A.closeSheet = function () { if (!sheet.open) return false; sheet.close(); return true; };
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
  function menu(k) {
    var p = k.split(':'), o = items[p[0] === 'reply' ? 'r' + p[1] : p[1]], l = [], own = me && me.owner; if (!o) return;
    if (own && p[0] === 'thread') { l.push([o.pinned ? 'Unpin' : 'Pin to the top', 'own:pin:' + p[1]], [o.locked ? 'Unlock' : 'Lock replies', 'own:lock:' + p[1]]); }
    if (o.mine || own) l.push(['Delete', 'askdel:' + k]);
    if (!o.mine) { l.push(['Report this post', 'report:' + k]); if (!o.by_owner) { l.push(['Block ' + o.author, 'block:' + o.author]); if (own) l.push(['Ban ' + o.author, 'askban:' + o.author]); } }
    show(o.title || 'Reply by ' + o.author, l);
  }
  function done(msg, leave) { return function () { A.toast(msg); if (leave && A.view().id) A.back(); else A.render(true); }; }
  function erase(kind, id) {
    var o = items[kind === 'reply' ? 'r' + id : id]; return rpc('remove_post', { kind: kind, pid: +id }).then(function () {
      if (o) dropFile([o.pic, o.song].filter(Boolean));
      var f = kind === 'thread' && o && me.owner ? [o.image, o.audio].filter(Boolean) : []; if (f.length) req('/storage/v1/object/drops', { method: 'DELETE', json: { prefixes: f } }).catch(function () { });
    });
  }
  function act(s) {
    var p = s.split(':'), k = p.slice(1).join(':'); sheet.close();
    if (p[0] === 'getcoins') A.go('more', 'coins');
    else if (p[0] === 'report') { if (needLogin()) return; show('What\'s wrong with it?', REASONS.map(function (r, i) { return [r, 'why:' + i + ':' + k]; })); }
    else if (p[0] === 'why') rpc('report_post', { kind: p[2], pid: +p[3], reason: REASONS[p[1]] }).then(function () { A.toast('Reported. Thanks for looking out.'); }).catch(fail);
    else if (p[0] === 'block') { if (!needLogin()) rpc('set_block', { name: k, on_: true }).then(done('You won\'t see posts from ' + k + ' anymore.')).catch(fail); }
    else if (p[0] === 'askdel') show('Delete this for good?', [['Delete it', 'del:' + k]]);
    else if (p[0] === 'del') erase(p[1], p[2]).then(done('Deleted.', p[1] === 'thread')).catch(fail);
    else if (p[0] === 'askban') show('Ban ' + k + '? They can still read, but can\'t post or open members-only drops.', [['Ban ' + k, 'own:ban:' + k]]);
    else if (p[0] === 'own') rpc('owner_action', { act: p[1], target: p[2] }).then(done('Done.')).catch(fail);
    else if (p[0] === 'unlock') rpc('unlock_drop', { tid: +k }).then(function () { A.toast('Unlocked.'); A.render(true); earned(); }).catch(fail);
    else if (p[0] === 'tag') rpc('set_tag', { tag: k }).then(function () { A.toast('Wearing it.'); A.render(true); }).catch(fail);
    else if (p[0] === 'enddm') rpc('dm_end', { did: +k }).then(function () { A.render(true); earned(); }).catch(fail);
    else if (p[0] === 'delme') rpc('my_pics').then(function (l) { return l && l.length ? dropFile(l) : null; }).then(function () { return rpc('delete_me'); }).then(function () { keep(null); A.toast('Your account is gone.'); A.go('more', null, true); }).catch(fail);
  }
  A.click = function (b, a) {
    var k;
    if (a.act) act(a.act);
    else if (a.menu) menu(a.menu);
    else if (a.unlock) {
      if (needLogin()) return true; var dr = items[a.unlock], have = me.coins || 0;
      if (have < dr.price) show('You have ' + coins(have) + '. “' + dr.title + '” costs ' + dr.price.toLocaleString() + '.', [['Get coins', 'getcoins']]);
      else show('Unlock “' + dr.title + '”? You\'ll have ' + coins(have - dr.price) + ' left.', [['Unlock for ' + coins(dr.price), 'unlock:' + dr.id]]);
    }
    else if ('checkin' in a) { b.disabled = true; rpc('check_in').then(function (r) { A.toast('Day ' + r.streak + '. +' + coins(r.pay) + '.'); A.render(true); }).catch(function (e) { b.disabled = false; fail(e); }); }
    else if (a.claim) { b.disabled = true; rpc('claim', { what: a.claim }).then(function (n) { A.toast('+' + coins(n) + '.'); A.render(true); }).catch(function (e) { b.disabled = false; fail(e); }); }
    else if (a.vote) { if (!needLogin()) { k = a.vote.split(':'); rpc('vote', { pid: +k[0], pick: +k[1] }).then(function () { A.toast(me.owner ? 'Voted.' : 'Voted. +5 coins.'); A.render(true); }).catch(fail); } }
    else if (a.board) { bk = a.board; A.render(true); }
    else if ('tagset' in a) { var go = function () { rpc('set_tag', { tag: a.tagset }).then(function () { A.toast(a.tagset ? 'Wearing it.' : 'Took it off.'); A.render(true); }).catch(fail); }; if (+a.cost > 0) show('Buy “' + a.tagset + '” for ' + coins(+a.cost) + '?', [['Buy it', 'tag:' + a.tagset]]); else go(); }
    else if ('sotd' in a) { var sd = A.songOfDay(); A.draft = { cat: 'music', title: 'Song of the day: ' + sd.t, body: '' }; A.newThread(); }
    else if (a.beat) { b.innerHTML = A.beat.play(a.beat) ? svg('pause') + 'Stop' : svg('play') + 'Play the beat'; }
    else if (a.pic) { k = a.pic.split(':'); var pc = items['p' + k[1]]; rpc('owner_pic', { kind: pc.kind, pid: pc.id, ok: k[0] === '1' }).then(function () { return k[0] === '1' ? null : dropFile([pc.pic, pc.song].filter(Boolean)); }).then(done(k[0] === '1' ? 'Showing.' : 'Removed.')).catch(fail); }
    else if ('pollend' in a) rpc('owner_poll_end').then(done('Poll ended.')).catch(fail);
    else if ('dropsong' in a) { URL.revokeObjectURL(A.songUp.url); A.songUp = null; A.draft = null; A.render(); }
    else if (a.ctab) { ct = a.ctab; [].forEach.call(document.querySelectorAll('[data-ctab]'), function (q) { q.setAttribute('aria-pressed', q.dataset.ctab === ct); }); $('#clist').innerHTML = clist(); }
    else if (a.try) { k = a.try.split(':'); ctry(k[0], k[1]); }
    else if (a.cwear) cwear(b, +a.cwear);
    else if ('crand' in a) crand();
    else if (a.buy) { b.disabled = true; req('/functions/v1/coins', { json: { pack: a.buy } }).then(function (r) { if (!/^https:\/\/checkout\.stripe\.com\//.test(r.url)) throw new Error('The payment page didn\'t open. Try again.'); if (A.inApp) A.open(r.url); else location.href = r.url; }).catch(fail).then(function () { b.disabled = false; }); }
    else if (a.enddm) { k = a.enddm.split(':'); show(k[1] === '1' ? 'End this chat? Nobody can send more messages.' : 'End this chat? There\'s no answer yet, so the coins go back.', [['End chat', 'enddm:' + k[0]]]); }
    else if (a.banfan) act('askban:' + a.banfan);
    else if ('retry' in a) A.render(true);
    else if (a.cat) { cat = a.cat; A.render(); }
    else if ('newthread' in a) { if (!needLogin()) A.go('forum', 'new'); }
    else if ('older' in a) { var n = document.querySelectorAll('#slot .row').length; b.disabled = true; rpc('list_threads', { cat: cat, skip: n }).then(function (l) { return signPics(l).then(function () { return l; }); }).then(function (l) { b.parentNode.outerHTML = rows(l); }).catch(function (e) { b.disabled = false; fail(e); }); }
    else if (a.swap) A.swap('more', a.swap);
    else if (a.like) { if (!needLogin()) rpc('toggle_like', { tid: +a.like }).then(function (on) { var t = items[a.like]; t.likes += on ? 1 : -1; t.liked = on; b.outerHTML = likeBtn(t); }).catch(fail); }
    else if (a.dropplay) { var t = items[a.dropplay]; if (t.url[t.audio]) A.playDrop(t.id, t.title, t.url[t.audio]); else A.toast('That song didn\'t load. Open Drops again.'); }
    else if (a.unblock) rpc('set_block', { name: a.unblock, on_: false }).then(done('Unblocked.')).catch(fail);
    else if (a.unban) rpc('owner_action', { act: 'unban', target: a.unban }).then(done('They\'re back.')).catch(fail);
    else if ('logout' in a) { req('/auth/v1/logout', {}).catch(function () { }).then(function () { keep(null); A.go('more', null, true); }); }
    else if ('delme' in a) show('Delete your account, posts, DMs and coins for good? Coins can\'t be brought back.', [['Delete everything', 'delme']]);
    else if (a.rep) {
      k = a.rep.split(':'); var r = items['q' + k[1]];
      (k[0] === 'delete' ? erase(r.kind, r.pid).then(function () { return dropFile([r.pic, r.song].filter(Boolean)); }) : (k[0] === 'ban' ? rpc('owner_action', { act: 'ban', target: r.author }) : Promise.resolve()).then(function () { return rpc('owner_action', { act: 'resolve', target: String(r.id) }); })).then(done('Done.')).catch(fail);
    }
    else return A.fanClick(b, a) || A.gameClick(b, a);
    return true;
  };

  A.tabs([['music', 'Music', 'disc'], ['sound', 'SoundCloud', 'wave', 1], ['drops', 'Drops', 'drop'], ['play', 'Play', 'play2'], ['studio', 'Studio', 'keys', 0, 'play:maker'], ['forum', 'Forum', 'chat'], ['more', 'More', 'more']]);
  document.addEventListener('click', function (e) { if (e.target.dataset && 'zoom' in e.target.dataset) e.target.classList.toggle('full'); });
  A.start();
  if (ses) rpc('me').then(function (m) { if (m) setMe(m); }).catch(function () { });
})();
