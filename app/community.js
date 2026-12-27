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
  function coins(n) { return Number(n).toLocaleString() + (n === 1 ? ' coin' : ' coins'); }
  // Reads the new balance and says what was just earned.
  function earned(msg) { var was = me && me.coins || 0; return rpc('me').then(function (m) { if (!m) return; setMe(m); if (m.coins > was) A.toast((msg ? msg + ' ' : '') + '+' + coins(m.coins - was) + '.'); else if (msg) A.toast(msg); }).catch(function () { }); }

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
    return '<article class="dropc"' + (whole ? ' style="border:0;padding-top:0"' : '') + '><h2>' + esc(t.title) + '</h2><p class="pad" style="font-size:14px">' + ago(t.created_at) + (t.price ? ', ' + coins(t.price) + (t.sold != null ? ', unlocked by ' + t.sold : '') : t.members_only ? ', members only' : '') + '</p>' +
      (t.hidden && t.price ? (t.body ? '<p class="txt pad" style="margin-top:12px">' + esc(t.body) + '</p>' : '') + '<button class="locked" data-unlock="' + t.id + '">' + svg('coin') + '<span>Unlock the ' + esc(t.has.join(' and ') || 'drop') + ' for ' + coins(t.price) + '</span></button>' :
        t.hidden ? '<button class="locked" data-go="more:login">' + svg('lock') + '<span>Members only. Log in or make a free account to open it.</span></button>' :
        (t.image && url[t.image] ? /\.(mp4|mov|m4v|webm)$/i.test(t.image) ? '<video class="pic" controls playsinline preload="metadata" src="' + esc(url[t.image]) + '"></video>' : '<img class="pic" src="' + esc(url[t.image]) + '" alt="">' : '') + (t.body ? '<p class="txt pad" style="margin-top:12px">' + esc(t.body) + '</p>' : '') +
        (t.audio || t.link ? '<div class="acts pad">' + (t.audio ? '<button class="btn fill" data-dropplay="' + t.id + '">' + svg('play') + 'Play</button>' : '') + (t.link ? '<button class="btn" data-url="' + esc(t.link) + '">Open link</button>' : '') + '</div>' : '')) +
      '<div class="by pad" style="padding:0 12px">' + likeBtn(t) + (whole ? '' : '<button class="ico" data-go="drops:' + t.id + '">' + svg('chat') + count(t.replies, 'reply') + '</button>') + '<span class="r"><button data-menu="thread:' + t.id + '" aria-label="More options">' + svg('dots') + '</button></span></div></article>';
  }
  A.V.drops = function (id) {
    A.theme('#e0101c');
    if (id === 'new') return compose();
    if (id) return thread('drops', id);
    return '<div class="top"><span class="mark">Drops</span>' + (me && me.owner ? '<button data-go="drops:new">New drop</button>' : '') + '</div><p class="note" style="padding-bottom:20px">Exclusive songs and posts from tempted2die.</p>' + (me ? A.row(me.owner ? 'TemptedCoin' : coins(me.coins || 0), me.owner ? 'Gifts, DMs and prices' : 'Earn more, or see what they get you', 'data-go="more:coins"', 'coin') : '') +
      slot('drops', null, function () { return rpc('list_threads', { cat: 'drops' }).then(function (l) { return sign([].concat.apply([], l.map(function (t) { return [t.image, t.audio]; }))).then(function (u) { return [l, u]; }); }); }, function (d) {
        return d[0].length ? d[0].map(function (t) { return dropHTML(t, d[1]); }).join('') : '<p class="pad sub">' + (me && me.owner ? 'Nothing here yet. Tap “New drop” to post the first one.' : A.inApp ? 'Nothing yet. Turn on notifications under More and you\'ll know when the first one lands.' : 'Nothing yet. Check back soon.') + '</p>';
      });
  };
  function compose() {
    if (!me || !me.owner) return A.topBack() + '<p class="pad sub">Only tempted2die can post drops.</p>';
    return A.topBack('New drop') + '<form data-form="drop"><label>Title<input name="title" maxlength="100" required></label><label>What\'s it about<textarea name="body" maxlength="5000"></textarea></label>' +
      '<label>Song or audio<small>MP3, M4A or WAV, up to 50 MB</small><input type="file" name="audio" accept="audio/*"></label><label>Picture or video<small>Up to 50 MB</small><input type="file" name="image" accept="image/*,video/*"></label><label>Link<input name="link" type="url" placeholder="https://"></label>' +
      '<div><label class="check"><input type="radio" name="who" value="members" checked>Members only</label><label class="check"><input type="radio" name="who" value="all">Everyone, no account needed</label><label class="check"><input type="radio" name="who" value="coins">Costs TemptedCoin</label><label class="price">Price in coins<small>Fans see the title and description first, then pay to open the rest. A full game pays 50 coins.</small><input name="price" type="number" inputmode="numeric" min="1" max="100000" step="1" value="300"></label></div><p class="err" role="alert"></p><button class="btn fill">Post drop</button></form>';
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
  A.accountRow = function () { return me ? A.row(me.username, me.owner ? 'Owner tools' + (me.reports ? ', ' + count(me.reports, 'open report') : '') : 'Your account', 'data-go="more:account"') + A.row('TemptedCoin', me.owner ? 'Gifts, DMs and prices' : coins(me.coins || 0), 'data-go="more:coins"', 'coin') + A.row(me.owner ? 'DMs from fans' : 'DMs with tempted2die', me.dms ? me.owner ? me.dms + ' waiting for you' : 'New message' : '', 'data-go="more:dms"', 'chat') : A.row('Log in or sign up', 'For drops, the forum and TemptedCoin', 'data-go="more:login"'); };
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
      ['Don\'t leak drops', 'Members-only and unlocked stuff stays in here.'],
      ['Don\'t farm coins', 'Junk posts get deleted, and their coins go with them. Making extra accounts for coins can get all of them banned.'],
      ['TemptedCoin only works here', 'It isn\'t money or crypto. It can\'t be traded, sent to other people or cashed out. If you\'re under 18, ask a parent before buying any.'],
      ['DMs are 18 and up', 'They\'re between you and tempted2die, but they\'re stored on the server. Don\'t send anything you wouldn\'t want kept.'],
      ['Look out for each other', 'If someone sounds like they might hurt themselves, report the post and pick “I\'m worried about them”. If it\'s happening right now, call your local emergency number.']
    ].map(function (r) { return '<div class="reply" style="padding-top:14px"><b style="font-size:18px">' + r[0] + '</b><p style="margin-top:4px">' + r[1] + '</p></div>'; }).join('') + '<p class="note" style="padding-top:8px">Break these and your posts or account can be removed. Report or block anyone from the three dots on their post.</p>';
  };
  A.pages.account = function () {
    A.theme('#7a3bdc'); if (!me) return A.pages.login();
    return A.topBack() + slot('more', 'account', function () { return rpc('me').then(function (m) { if (!m) throw new Error('Your account needs a username.'); setMe(m); return m; }); }, function (m) {
      return '<h1 class="big mid pad" style="padding-bottom:18px">' + esc(m.username) + '</h1>' + (m.banned ? '<p class="pad sub">This account can\'t post anymore.</p>' : '') +
        (m.owner ? '<p class="pad" style="padding-bottom:18px">' + count(m.members, 'member') + '</p>' + A.row('Post a drop', 'A song, picture, link or message', 'data-go="drops:new"') + A.row('Reports', m.reports ? count(m.reports, 'open report') : 'None open', 'data-go="more:reports"') + A.row('Banned accounts', '', 'data-go="more:banned"') : '') +
        A.row('The rules', '', 'data-go="more:rules"') + m.blocked.map(function (n) { return A.row('Unblock ' + n, 'You don\'t see their posts', 'data-unblock="' + esc(n) + '"'); }).join('') + A.row('Log out', '', 'data-logout') +
        (m.owner ? '' : A.row('Delete my account', 'Removes your account, posts, DMs and coins', 'data-delme')) +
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
  // ---- TemptedCoin ----
  var WHY = { post: 'Forum post', removed: 'Post removed', game: 'Guess the song', unlock: 'Unlocked', refund: 'Drop taken down', dm: 'DM with tempted2die', 'dm refund': 'DM refunded', gift: 'Gift from tempted2die', bought: 'Bought', 'payment returned': 'Payment refunded' };
  function shop() { return http('/functions/v1/coins', { method: 'GET' }).catch(function () { return { ready: false, packs: [] }; }); }
  function heading(t) { return '<h1 class="big mid pad" style="padding-bottom:18px">' + t + '</h1>'; }
  function log(l) { return l.length ? l.map(function (x) { return '<div class="row off"><span class="t"><b>' + esc(WHY[x.why] || x.why) + (x.note ? ': ' + esc(x.note) : '') + '</b><i>' + ago(x.at) + '</i></span><span class="d">' + (x.amount > 0 ? '+' : '\u2212') + Math.abs(x.amount).toLocaleString() + '</span></div>'; }).join('') : '<p class="pad sub" style="margin-top:0">Nothing yet.</p>'; }
  A.pages.coins = function () {
    A.theme('#f5b81c');
    if (!me) return A.topBack() + heading('TemptedCoin') + '<p class="pad" style="max-width:44ch">Earn it in the forum and the song game. Spend it on unreleased songs, unreleased videos and pictures, and DMs with me.</p><div class="acts pad"><button class="btn fill" data-go="more:login">Log in or sign up</button></div>';
    return A.topBack() + slot('more', 'coins', function () { return Promise.all([rpc('my_coins'), shop()]); }, function (d) {
      var c = d[0], s = d[1]; me.coins = c.coins; setMe(me);
      if (me.owner) return heading('TemptedCoin') + '<h2 style="padding-top:10px">Give coins</h2><form data-form="gift"><label>Fan\'s username<input name="name" autocapitalize="none" autocomplete="off" maxlength="20" required></label><label>How many<input name="amount" type="number" inputmode="numeric" min="1" max="100000" step="1" required></label><p class="err" role="alert"></p><button class="btn fill">Give coins</button></form>' +
        '<h2>DMs</h2><form data-form="dmset"><label class="check"><input type="checkbox" name="open"' + (c.dm_open ? ' checked' : '') + '>Fans can buy DMs</label><label>Price in coins<input name="price" type="number" inputmode="numeric" min="1" max="100000" step="1" value="' + c.dm_price + '" required></label><p class="err" role="alert"></p><button class="btn fill">Save</button></form>' +
        '<h2>Sell something</h2>' + A.row('Post a drop that costs coins', 'Pick “Costs TemptedCoin” when you make it', 'data-go="drops:new"') + '<h2>Buying with money</h2><p class="pad">' + (s.ready ? 'Open. ' : 'Not open yet. It needs a Stripe account. ') + 'Packs: ' + s.packs.map(function (p) { return coins(p.coins) + ' for $' + (p.cents / 100).toFixed(2); }).join(', ') + '.</p>';
      return '<h1 class="big pad">' + c.coins.toLocaleString() + '</h1><p class="pad sub" style="margin-top:4px">TemptedCoin</p>' +
        '<h2>Spend</h2>' + A.row('Unreleased songs and media', 'In Drops, marked with a price', 'data-go="drops:"', 'drop') + A.row('DM tempted2die', c.dm_open ? coins(c.dm_price) + ', 18 and up' : 'Closed right now', 'data-go="more:dms"', 'chat') +
        '<h2>Earn</h2>' + A.row('Guess the song', c.games_left ? '5 coins a right answer, ' + count(c.games_left, 'paid game') + ' left today' : 'You\'ve played your 3 paid games today', 'data-go="more:quiz"') + A.row('Post in the forum', c.post_left ? '10 for a thread, 3 for a reply, up to ' + c.post_left + ' more today' : 'You\'ve hit today\'s 50', 'data-go="forum:"') + '<p class="note" style="padding-top:10px">Posts need at least 20 characters to earn. Daily limits reset at midnight UTC.</p>' +
        '<h2>Buy</h2>' + (s.ready ? s.packs.map(function (p) { return '<button class="row" data-buy="' + esc(p.id) + '"><span class="t"><b>' + coins(p.coins) + '</b></span><span class="d" style="font-weight:700;opacity:1">$' + (p.cents / 100).toFixed(2) + '</span></button>'; }).join('') + '<p class="note" style="padding-top:10px">You pay on Stripe\'s page. Coins only work in this app and can\'t be cashed out. Under 18? Ask a parent first. Problem with a purchase? Email ' + esc(A.D.email) + '.</p>' : '<p class="pad">Buying coins isn\'t open yet. You can earn them for now.</p>') +
        '<h2>History</h2>' + log(c.log);
    });
  };
  A.pages.paid = function () {
    A.theme('#f5b81c'); var before = me && me.coins || 0, tries = 0;
    function look() { rpc('me').then(function (m) { if (!m) return; setMe(m); if (!here('more', 'paid')) return; if (m.coins > before) { $('#paid').textContent = 'You have ' + coins(m.coins) + ' now.'; } else if (++tries < 8) setTimeout(look, 2500); else $('#paid').textContent = 'It\'s taking a while. Your coins will show up here once Stripe confirms the payment.'; }).catch(function () { }); }
    if (me) A.after = look;
    return A.topBack() + heading('Thanks') + '<p class="pad" id="paid">' + (me ? 'Adding your coins.' : 'Your coins are on your account. Log in to see them.') + '</p><div class="acts pad"><button class="btn fill" data-go="more:coins">See my coins</button></div>';
  };

  // ---- game pays ----
  A.quizBegin = function (q) { q.ticket = me ? rpc('quiz_begin').catch(function () { return null; }) : Promise.resolve(null); };
  A.quizNote = function (q) { return q ? q.note || '' : me ? '5 coins a right answer. Your first 3 games each day pay.' : 'Log in and right answers earn TemptedCoin.'; };
  A.quizDone = function (q) {
    q.ticket.then(function (id) { return id && q.score ? rpc('quiz_finish', { game: id, score: q.score }) : null; }).then(function (n) {
      if (n == null) return; q.note = n ? '+' + coins(n) : 'No coins this time. Your first 3 games each day pay.'; if (n) { me.coins = (me.coins || 0) + n; setMe(me); }
      if ($('#earned')) $('#earned').textContent = q.note;
    }).catch(function () { });
  };

  // ---- DMs ----
  A.pages.dms = function () {
    A.theme('#1c1b1e'); if (!me) return A.pages.login();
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
    A.theme('#1c1b1e'); if (!me) return A.pages.login();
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
    thread: function (f) { return rpc('new_thread', { cat: f.cat, title: f.title, body: f.body }).then(function (id) { A.swap('forum', String(id)); earned(); }); },
    gift: function (f, el) { return rpc('owner_gift', { name: f.name, amount: Math.round(+f.amount) }).then(function () { el.reset(); A.toast('Sent ' + coins(+f.amount) + ' to ' + f.name.trim() + '.'); }); },
    dmset: function (f) { return rpc('owner_dm_settings', { open_: !!f.open, price: Math.round(+f.price) }).then(function () { A.toast('Saved.'); }); },
    dmstart: function (f, el) { if (!f.adult) throw new Error('DMs are only for people 18 and older.'); return rpc('dm_start', { body: f.body, adult: true, expected: +el.dataset.price }).then(function (id) { earned(); A.swap('more', 'dm' + id); }); },
    dmsend: function (f, el) { return rpc('dm_send', { did: +el.dataset.id, body: f.body }).then(function () { A.render(true); if (me.owner) earned(); }); },
    reply: function (f, el) { return rpc('new_reply', { tid: +el.dataset.id, body: f.body }).then(function () { A.render(true); earned(); }); },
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
  function typing(e) { return /^(TEXTAREA|SELECT)$/.test(e.tagName) || e.tagName === 'INPUT' && !/checkbox|radio|file/.test(e.type); }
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
    var o = items[id]; return rpc('remove_post', { kind: kind, pid: +id }).then(function () {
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
    else if (p[0] === 'enddm') rpc('dm_end', { did: +k }).then(function () { A.render(true); earned(); }).catch(fail);
    else if (p[0] === 'delme') rpc('delete_me').then(function () { keep(null); A.toast('Your account is gone.'); A.go('more', null, true); }).catch(fail);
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
    else if (a.buy) { b.disabled = true; req('/functions/v1/coins', { json: { pack: a.buy } }).then(function (r) { if (!/^https:\/\/checkout\.stripe\.com\//.test(r.url)) throw new Error('The payment page didn\'t open. Try again.'); if (A.inApp) A.open(r.url); else location.href = r.url; }).catch(fail).then(function () { b.disabled = false; }); }
    else if (a.enddm) { k = a.enddm.split(':'); show(k[1] === '1' ? 'End this chat? Nobody can send more messages.' : 'End this chat? There\'s no answer yet, so the coins go back.', [['End chat', 'enddm:' + k[0]]]); }
    else if (a.banfan) act('askban:' + a.banfan);
    else if ('retry' in a) A.render(true);
    else if (a.cat) { cat = a.cat; A.render(); }
    else if ('newthread' in a) { if (!needLogin()) A.go('forum', 'new'); }
    else if ('older' in a) { var n = document.querySelectorAll('#slot .row').length; b.disabled = true; rpc('list_threads', { cat: cat, skip: n }).then(function (l) { b.parentNode.outerHTML = rows(l); }).catch(function (e) { b.disabled = false; fail(e); }); }
    else if (a.swap) A.swap('more', a.swap);
    else if (a.like) { if (!needLogin()) rpc('toggle_like', { tid: +a.like }).then(function (on) { var t = items[a.like]; t.likes += on ? 1 : -1; t.liked = on; b.outerHTML = likeBtn(t); }).catch(fail); }
    else if (a.dropplay) { var t = items[a.dropplay]; if (t.url[t.audio]) A.playDrop(t.id, t.title, t.url[t.audio]); else A.toast('That song didn\'t load. Open Drops again.'); }
    else if (a.unblock) rpc('set_block', { name: a.unblock, on_: false }).then(done('Unblocked.')).catch(fail);
    else if (a.unban) rpc('owner_action', { act: 'unban', target: a.unban }).then(done('They\'re back.')).catch(fail);
    else if ('logout' in a) { req('/auth/v1/logout', {}).catch(function () { }).then(function () { keep(null); A.go('more', null, true); }); }
    else if ('delme' in a) show('Delete your account, posts, DMs and coins for good? Coins can\'t be brought back.', [['Delete everything', 'delme']]);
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
