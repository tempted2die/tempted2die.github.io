(function () {
  var U = 'https://zuibwgeqtbzxnwzcjzke.supabase.co', K = 'sb_publishable_DmLutiDv49uZjWpy_H2u5g_0yMf7YAK', f = document.getElementById('f'), m = document.getElementById('msg');
  function post(p, b, t, how) {
    var h = { apikey: K, 'Content-Type': 'application/json' }; if (t) h.Authorization = 'Bearer ' + t;
    return fetch(U + p, { method: how || 'POST', headers: h, body: JSON.stringify(b) }).catch(function () { throw new Error('Can\'t reach the server. Check your connection and try again.'); }).then(function (r) {
      return r.text().then(function (x) { var j = x ? JSON.parse(x) : null; if (!r.ok) throw new Error(j && j.error_code === 'invalid_credentials' ? 'That email and password don\'t match.' : (j && (j.msg || j.message)) || 'Something went wrong. Try again.'); return j; });
    });
  }
  f.addEventListener('submit', function (e) {
    e.preventDefault(); var b = f.querySelector('button'); b.disabled = true; m.textContent = '';
    post('/auth/v1/token?grant_type=password', { email: f.email.value.trim(), password: f.password.value }).then(function (s) {
      var t = s.access_token;
      return post('/rest/v1/rpc/my_pics', {}, t).then(function (l) { return l && l.length ? post('/storage/v1/object/forum', { prefixes: l }, t, 'DELETE') : null; }).then(function () { return post('/rest/v1/rpc/delete_me', {}, t); });
    })
      .then(function () { f.reset(); m.textContent = 'Your account is deleted.'; }, function (x) { m.textContent = x.message; }).then(function () { b.disabled = false; });
  });
})();
