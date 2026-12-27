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
  function req(path, opt) { return token().then(function (t) { return http(path, opt, t); }); }
  function rpc(fn, args) { return req('/rest/v1/rpc/' + fn, { json: args || {} }); }
  function sign(paths) {
    paths = paths.filter(Boolean); if (!paths.length) return Promise.resolve({});
    return req('/storage/v1/object/sign/drops', { json: { expiresIn: 7200, paths: paths } }).then(function (l) { var m = {}; (l || []).forEach(function (x) { if (x.signedURL) m[x.path] = C.url + '/storage/v1' + x.signedURL; }); return m; }).catch(function () { return {}; });
  }
  function fail(e) { A.toast(e.message); }

  // ---- bits ----
  var CATS = [['all', 'Everything'], ['general', 'General'], ['music', 'The music'], ['beats', 'Beats and production'], ['yours', 'Your own stuff']];
  function catName(c) { return (CATS.filter(function (x) { return x[0] === c; })[0] || ['', 'Drops'])[1]; }
  function ago(d) { var s = (Date.now() - new Date(d)) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' hr ago'; if (s < 604800) { var n = Math.floor(s / 86400); return n + (n === 1 ? ' day ago' : ' days ago'); } return new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
  function who(o) { return o.by_owner ? '<span class="boss">' + esc(o.author) + '</span>' : '<b>' + esc(o.author) + '</b>'; }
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
    return '<article class="dropc"' + (whole ? ' style="border:0;padding-top:0"' : '') + '><h2>' + esc(t.title) + '</h2><p class="pad" style="font-size:14px">' + ago(t.created_at) + (t.members_only ? ', members only' : '') + '</p>' +
      (t.hidden ? '<button class="locked" data-go="more:login">' + svg('lock') + '<span>Members only. Log in or make a free account to open it.</span></button>' :
        (t.image && url[t.image] ? '<img class="pic" src="' + esc(url[t.image]) + '" alt="">' : '') + (t.body ? '<p class="txt pad" style="margin-top:12px">' + esc(t.body) + '</p>' : '') +
        (t.audio || t.link ? '<div class="acts pad">' + (t.audio ? '<button class="btn fill" data-dropplay="' + t.id + '">' + svg('play') + 'Play</button>' : '') + (t.link ? '<button class="btn" data-url="' + esc(t.link) + '">Open link</button>' : '') + '</div>' : '')) +
      '<div class="by pad" style="padding:0 12px">' + likeBtn(t) + (whole ? '' : '<button class="ico" data-go="drops:' + t.id + '">' + svg('chat') + count(t.replies, 'reply') + '</button>') + '<span class="r"><button data-menu="thread:' + t.id + '" aria-label="More options">' + svg('dots') + '</button></span></div></article>';
  }
  A.V.drops = function (id) {
    A.theme('#e0101c');
    if (id === 'new') return compose();
    if (id) return thread('drops', id);
    return '<div class="top"><span class="mark">Drops</span>' + (me && me.owner ? '<button data-go="drops:new">New drop</button>' : '') + '</div><p class="note" style="padding-bottom:20px">Exclusive songs and posts from tempted2die.</p>' +
      slot('drops', null, function () { return rpc('list_threads', { cat: 'drops' }).then(function (l) { return sign([].concat.apply([], l.map(function (t) { return [t.image, t.audio]; }))).then(function (u) { return [l, u]; }); }); }, function (d) {
        return d[0].length ? d[0].map(function (t) { return dropHTML(t, d[1]); }).join('') : '<p class="pad sub">' + (me && me.owner ? 'Nothing here yet. Tap “New drop” to post the first one.' : A.inApp ? 'Nothing yet. Turn on notifications under More and you\'ll know when the first one lands.' : 'Nothing yet. Check back soon.') + '</p>';
      });
  };
  function compose() {
    if (!me || !me.owner) return A.topBack() + '<p class="pad sub">Only tempted2die can post drops.</p>';
    return A.topBack('New drop') + '<form data-form="drop"><label>Title<input name="title" maxlength="100" required></label><label>What\'s it about<textarea name="body" maxlength="5000"></textarea></label>' +
      '<label>Song or audio<small>MP3, M4A or WAV, up to 50 MB</small><input type="file" name="audio" accept="audio/*"></label><label>Picture<input type="file" name="image" accept="image/*"></label><label>Link<input name="link" type="url" placeholder="https://"></label>' +
      '<div><label class="check"><input type="radio" name="who" value="members" checked>Members only</label><label class="check"><input type="radio" name="who" value="all">Everyone, no account needed</label></div><p class="err" role="alert"></p><button class="btn fill">Post drop</button></form>';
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
    A.theme('#5cc42a');
    if (id === 'new') return newThread();
    if (id) return thread('forum', id);
    var more = 0;
    return '<div class="top"><span class="mark">Forum</span><button data-newthread>Start a thread</button></div><div class="chips">' + CATS.map(function (c) { return '<button data-cat="' + c[0] + '" aria-pressed="' + (c[0] === cat) + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      slot('forum', null, function () { return rpc('list_threads', { cat: cat }); }, function (l) { return l.length ? rows(l) : '<p class="pad sub">Nobody\'s posted here yet. Start the first thread.</p>'; });
  };
  function rows(l) {
    return l.map(function (t) { return '<button class="row" data-go="forum:' + t.id + '"><span class="t"><b>' + (t.pinned ? 'Pinned: ' : '') + esc(t.title) + '</b><i>' + esc(t.author) + ' in ' + catName(t.category) + ', ' + ago(t.last_at) + '</i></span><span class="d">' + count(t.replies, 'reply') + '</span></button>'; }).join('') +
      (l.length === 30 ? '<div class="acts pad"><button class="btn" data-older>Show older</button></div>' : '');
  }
  function newThread() {
    return A.topBack('New thread') + '<form data-form="thread"><fieldset style="border:0;padding:0"><legend style="font-weight:680;padding:0">Section</legend>' + CATS.slice(1).map(function (c) { return '<label class="check" style="margin-top:8px"><input type="radio" name="cat" value="' + c[0] + '"' + (c[0] === (cat === 'all' ? 'general' : cat) ? ' checked' : '') + '>' + c[1] + '</label>'; }).join('') + '</fieldset>' +
      '<label>Title<input name="title" maxlength="100" required></label><label>Post<textarea name="body" maxlength="5000" required></textarea></label><p class="err" role="alert"></p><button class="btn fill">Post thread</button></form>';
  }
  function thread(tab, id) {
    return A.topBack(tab === 'drops' ? 'Drops' : 'Forum') + slot(tab, id, function () { return rpc('get_thread', { tid: +id }).then(function (t) { return sign([t.image, t.audio]).then(function (u) { return [t, u]; }); }); }, function (d) {
      var t = d[0]; items[t.id] = t;
      var h = tab === 'drops' ? dropHTML(t, d[1], true) : '<h1 class="title">' + esc(t.title) + '</h1><div class="by pad">' + who(t) + '<span>' + ago(t.created_at) + '</span><span class="r"><button data-menu="thread:' + t.id + '" aria-label="More options">' + svg('dots') + '</button></span></div><p class="txt pad">' + esc(t.body) + '</p><div style="padding:6px 12px">' + likeBtn(t) + '</div>';
      if (t.hidden) return h;
      h += t.list.map(function (r) { items['r' + r.id] = r; return '<div class="reply"><div class="by">' + who(r) + '<span>' + ago(r.created_at) + '</span><span class="r"><button data-menu="reply:' + r.id + '" aria-label="More options">' + svg('dots') + '</button></span></div><p class="txt">' + esc(r.body) + '</p></div>'; }).join('');
      if (t.locked && !(me && me.owner)) return h + '<p class="pad sub" style="padding-top:8px">This thread is locked.</p>';
      return h + (me && !me.banned ? '<form data-form="reply" data-id="' + t.id + '" style="padding-top:20px"><label>Reply<textarea name="body" maxlength="3000" style="min-height:90px" required></textarea></label><p class="err" role="alert"></p><button class="btn fill">Post reply</button></form>' : me ? '' : '<div class="acts pad"><button class="btn fill" data-go="more:login">Log in to reply</button></div>');
    });
  }

  // ---- account ----
  A.accountRow = function () { return me ? A.row(me.username, me.owner ? 'Owner tools' + (me.reports ? ', ' + count(me.reports, 'open report') : '') : 'Your account', 'data-go="more:account"') : A.row('Log in or sign up', 'For drops and the forum', 'data-go="more:login"'); };
  A.pages.login = function () {
    A.theme('#7a3bdc');
    return A.topBack() + '<h1 class="big mid pad" style="padding-bottom:22px">Log in</h1><form data-form="login"><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="btn fill">Log in</button></form>' +
      '<div class="acts pad"><button class="btn" data-swap="signup">Make an account</button></div><p class="note">Forgot your password? Email ' + esc(A.D.email) + ' from the address you signed up with.</p>';
  };
  A.pages.signup = function () {
    A.theme('#7a3bdc');
    if (ses && !me) return A.topBack() + '<h1 class="big mid pad" style="padding-bottom:22px">Pick a name</h1><form data-form="name"><label>Username<small>3 to 20 letters, numbers or underscores. Everyone sees it.</small><input name="name" autocomplete="username" autocapitalize="none" maxlength="20" required></label>' + agree() + '<p class="err" role="alert"></p><button class="btn fill">Finish</button></form>';
    return A.topBack() + '<h1 class="big mid pad" style="padding-bottom:22px">Make an account</h1><form data-form="signup"><label>Username<small>3 to 20 letters, numbers or underscores. Everyone sees it, so don\'t use your real name.</small><input name="name" autocomplete="username" autocapitalize="none" maxlength="20" required></label><label>Email<small>Only used to log in. Never shown.</small><input name="email" type="email" autocomplete="email" required></label><label>Password<small>At least 8 characters</small><input name="password" type="password" autocomplete="new-password" minlength="8" required></label>' +
      agree() + '<p class="err" role="alert"></p><button class="btn fill">Make account</button></form><div class="acts pad"><button class="btn" data-swap="login">I already have one</button></div>';
  };
  function agree() { return '<div><label class="check"><input type="checkbox" name="agree">I\'m 13 or older and I\'ll follow the rules</label><button type="button" class="full" data-go="more:rules">Read the rules</button></div>'; }
  A.pages.rules = function () {
    A.theme('#7a3bdc');
    return A.topBack() + '<h1 class="big mid pad" style="padding-bottom:18px">The rules</h1>' + [
      ['Don\'t be cruel', 'Joke and argue all you want. No harassment, threats, slurs or hate.'],
      ['Keep private things private', 'Don\'t post anyone\'s address, number, workplace or private photos, including your own.'],
      ['Nothing sexual, no gore', 'People as young as 13 are here. Anything sexual about a minor gets removed and reported to the authorities.'],
      ['No selling, spam or scams', 'Sharing your own music is fine. Put it in “Your own stuff”.'],
      ['Don\'t leak drops', 'Members-only songs stay in here.'],
      ['Look out for each other', 'If someone sounds like they might hurt themselves, report the post and pick “I\'m worried about them”. If it\'s happening right now, call your local emergency number.']
    ].map(function (r) { return '<div class="reply" style="padding-top:14px"><b style="font-size:18px">' + r[0] + '</b><p style="margin-top:4px">' + r[1] + '</p></div>'; }).join('') + '<p class="note" style="padding-top:8px">Break these and your posts or account can be removed. Report or block anyone from the three dots on their post.</p>';
  };
  A.pages.account = function () {
    A.theme('#7a3bdc'); if (!me) return A.pages.login();
    return A.topBack() + slot('more', 'account', function () { return rpc('me').then(function (m) { if (!m) throw new Error('Your account needs a username.'); setMe(m); return m; }); }, function (m) {
      return '<h1 class="big mid pad" style="padding-bottom:18px">' + esc(m.username) + '</h1>' + (m.banned ? '<p class="pad sub">This account can\'t post anymore.</p>' : '') +
        (m.owner ? '<p class="pad" style="padding-bottom:18px">' + count(m.members, 'member') + '</p>' + A.row('Post a drop', 'A song, picture, link or message', 'data-go="drops:new"') + A.row('Reports', m.reports ? count(m.reports, 'open report') : 'None open', 'data-go="more:reports"') + A.row('Banned accounts', '', 'data-go="more:banned"') : '') +
        A.row('The rules', '', 'data-go="more:rules"') + m.blocked.map(function (n) { return A.row('Unblock ' + n, 'You don\'t see their posts', 'data-unblock="' + esc(n) + '"'); }).join('') + A.row('Log out', '', 'data-logout') +
        (m.owner ? '' : A.row('Delete my account', 'Removes your account, posts and replies', 'data-delme')) +
        (m.claim_open && !m.owner ? '<h2>Are you tempted2die?</h2><form data-form="claim"><label>Owner code<input name="code" autocomplete="off" autocapitalize="characters" required></label><p class="err" role="alert"></p><button class="btn fill">Make this the owner account</button></form>' : '');
    });
  };
  A.pages.reports = function () {
    A.theme('#7a3bdc');
    return A.topBack() + '<h1 class="big mid pad" style="padding-bottom:18px">Reports</h1>' + slot('more', 'reports', function () { return rpc('owner_reports'); }, function (l) {
      return l.length ? l.map(function (r) { items['q' + r.id] = r; return '<div class="reply"><p style="padding-top:12px"><b>' + esc(r.reason) + '</b></p><p style="font-size:14px">' + esc(r.author || 'someone') + ', reported by ' + esc(r.reporter || 'a deleted account') + ' ' + ago(r.created_at) + '</p><p class="txt" style="margin:10px 0">' + esc(r.text) + '</p><div class="acts"><button class="btn" data-rep="delete:' + r.id + '">Delete it</button><button class="btn" data-rep="ban:' + r.id + '">Ban them</button><button class="btn" data-rep="ok:' + r.id + '">Leave it</button></div></div>'; }).join('') : '<p class="pad sub">Nothing to deal with.</p>';
    });
  };
  A.pages.banned = function () {
    A.theme('#7a3bdc');
    return A.topBack() + '<h1 class="big mid pad" style="padding-bottom:18px">Banned accounts</h1>' + slot('more', 'banned', function () { return rpc('owner_banned'); }, function (l) { return l.length ? l.map(function (n) { return A.row(n, 'Tap to let them back in', 'data-unban="' + esc(n) + '"'); }).join('') : '<p class="pad sub">Nobody\'s banned.</p>'; });
  };
  function loggedIn() { return rpc('me').then(function (m) { setMe(m); if (!m) { A.go('more', 'signup'); return; } A.toast('Logged in as ' + m.username + '.'); A.go('drops', null, true); }); }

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
    thread: function (f) { return rpc('new_thread', { cat: f.cat, title: f.title, body: f.body }).then(function (id) { A.back(); A.go('forum', String(id)); }); },
    reply: function (f, el) { return rpc('new_reply', { tid: +el.dataset.id, body: f.body }).then(function () { A.render(true); }); },
    drop: function (f, el, say) {
      var link = f.link.trim(); if (link && !/^https:\/\//.test(link)) throw new Error('Links need to start with https://');
      say('Uploading audio'); return upload(f.audio).then(function (a) { say('Uploading picture'); return upload(f.image).then(function (i) { say('Posting'); return rpc('new_thread', { cat: 'drops', title: f.title, body: f.body, members_only: f.who === 'members', image: i, audio: a, link: link || null }); }); })
        .then(function () { A.toast('Your drop is live.'); A.go('drops', null, true); });
    }
  };
  document.addEventListener('submit', function (e) {
    e.preventDefault(); var el = e.target, b = el.querySelector('.btn.fill'), label = b.textContent, f = {}; if (b.disabled) return;
    new FormData(el).forEach(function (v, k) { f[k] = v; }); err(el, ''); b.disabled = true;
    function say(t) { b.textContent = t; }
    Promise.resolve().then(function () { return FORMS[el.dataset.form](f, el, say); }).catch(function (x) { err(el, x.message); }).then(function () { b.disabled = false; b.textContent = label; });
  });
  function typing(e) { return /^(TEXTAREA|SELECT)$/.test(e.tagName) || e.tagName === 'INPUT' && !/checkbox|radio|file/.test(e.type); }
  document.addEventListener('focusin', function (e) { if (typing(e.target)) document.body.classList.add('typing'); });
  document.addEventListener('focusout', function (e) { if (typing(e.target)) document.body.classList.remove('typing'); });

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
    var o = items[id]; return rpc('remove_post', { kind: kind, pid: +id }).then(function () {
      var f = kind === 'thread' && o && me.owner ? [o.image, o.audio].filter(Boolean) : []; if (f.length) req('/storage/v1/object/drops', { method: 'DELETE', json: { prefixes: f } }).catch(function () { });
    });
  }
  function act(s) {
    var p = s.split(':'), k = p.slice(1).join(':'); sheet.close();
    if (p[0] === 'report') { if (needLogin()) return; show('What\'s wrong with it?', REASONS.map(function (r, i) { return [r, 'why:' + i + ':' + k]; })); }
    else if (p[0] === 'why') rpc('report_post', { kind: p[2], pid: +p[3], reason: REASONS[p[1]] }).then(function () { A.toast('Reported. Thanks for looking out.'); }).catch(fail);
    else if (p[0] === 'block') { if (!needLogin()) rpc('set_block', { name: k, on_: true }).then(done('You won\'t see posts from ' + k + ' anymore.')).catch(fail); }
    else if (p[0] === 'askdel') show('Delete this for good?', [['Delete it', 'del:' + k]]);
    else if (p[0] === 'del') erase(p[1], p[2]).then(done('Deleted.', p[1] === 'thread')).catch(fail);
    else if (p[0] === 'askban') show('Ban ' + k + '? They can still read, but can\'t post or open members-only drops.', [['Ban ' + k, 'own:ban:' + k]]);
    else if (p[0] === 'own') rpc('owner_action', { act: p[1], target: p[2] }).then(done('Done.')).catch(fail);
    else if (p[0] === 'delme') rpc('delete_me').then(function () { keep(null); A.toast('Your account is gone.'); A.go('more', null, true); }).catch(fail);
  }
  A.click = function (b, a) {
    var k;
    if (a.act) act(a.act);
    else if (a.menu) menu(a.menu);
    else if ('retry' in a) A.render(true);
    else if (a.cat) { cat = a.cat; A.render(); }
    else if ('newthread' in a) { if (!needLogin()) A.go('forum', 'new'); }
    else if ('older' in a) { var n = document.querySelectorAll('#slot .row').length; b.disabled = true; rpc('list_threads', { cat: cat, skip: n }).then(function (l) { b.parentNode.outerHTML = rows(l); }).catch(function (e) { b.disabled = false; fail(e); }); }
    else if (a.swap) { A.back(); A.go('more', a.swap); }
    else if (a.like) { if (!needLogin()) rpc('toggle_like', { tid: +a.like }).then(function (on) { var t = items[a.like]; t.likes += on ? 1 : -1; t.liked = on; b.outerHTML = likeBtn(t); }).catch(fail); }
    else if (a.dropplay) { var t = items[a.dropplay]; if (t.url[t.audio]) A.playDrop(t.id, t.title, t.url[t.audio]); else A.toast('That song didn\'t load. Open Drops again.'); }
    else if (a.unblock) rpc('set_block', { name: a.unblock, on_: false }).then(done('Unblocked.')).catch(fail);
    else if (a.unban) rpc('owner_action', { act: 'unban', target: a.unban }).then(done('They\'re back.')).catch(fail);
    else if ('logout' in a) { req('/auth/v1/logout', {}).catch(function () { }).then(function () { keep(null); A.go('more', null, true); }); }
    else if ('delme' in a) show('Delete your account, posts and replies for good?', [['Delete everything', 'delme']]);
    else if (a.rep) {
      k = a.rep.split(':'); var r = items['q' + k[1]];
      (k[0] === 'delete' ? erase(r.kind, r.pid) : (k[0] === 'ban' ? rpc('owner_action', { act: 'ban', target: r.author }) : Promise.resolve()).then(function () { return rpc('owner_action', { act: 'resolve', target: String(r.id) }); })).then(done('Done.')).catch(fail);
    }
    else return A.fanClick(b, a);
    return true;
  };

  A.tabs([['music', 'Music', 'disc'], ['drops', 'Drops', 'drop'], ['forum', 'Forum', 'chat'], ['sound', 'SoundCloud', 'wave'], ['more', 'More', 'more']]);
  A.start();
  if (ses) rpc('me').then(function (m) { if (m) setMe(m); }).catch(function () { });
})();
