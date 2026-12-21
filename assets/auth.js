/* Aixent accounts: sign up, log in, the sign-up gate in front of live demos, and signed-in nav state.
 *
 * Two providers, picked in assets/config.js (auth.provider):
 *  - 'local' (default): accounts are kept in this browser. Good for a demo workspace: nothing secret sits behind it,
 *    and every sign-up is emailed to the team as a lead.
 *  - 'supabase': real accounts on a Supabase project (free tier is enough). Set auth.supabaseUrl and auth.supabaseAnonKey.
 *    Optional: auth.googleSignIn = true once Google is enabled in Supabase → Authentication → Providers.
 * Either way, sign-ups and high-intent actions are emailed to the lead address in config.js.
 */
(function () {
  'use strict';
  var A = window.Aixent || (window.Aixent = {});
  var C = window.AIXENT_CONFIG || {};
  var AC = C.auth || {};
  var SB = AC.provider === 'supabase' && AC.supabaseUrl && AC.supabaseAnonKey ? AC.supabaseUrl.replace(/\/+$/, '') : '';
  var PROVIDER = SB ? 'supabase' : 'local';
  var SESSION_KEY = 'aixent_auth', USERS_KEY = 'aixent_users';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var esc = A.esc || function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (s, r) { return (r || document).querySelector(s); };

  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }

  var session = read(SESSION_KEY);
  if (session && session.provider !== PROVIDER) session = null;
  var listeners = [];
  function user() { return session ? session.user : null; }
  function setSession(s) { session = s; write(SESSION_KEY, s); listeners.forEach(function (fn) { try { fn(user()); } catch (e) { /* listener error */ } }); updateNav(); }

  /* ── password hashing for local accounts (PBKDF2, WebCrypto) ── */
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function hashPw(pw, salt) {
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      var enc = new TextEncoder();
      return crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']).then(function (key) {
        return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
      }).then(hex);
    }
    var h = 5381, s = salt + ':' + pw; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return Promise.resolve('w' + (h >>> 0).toString(16));
  }
  function randId(n) { var a = new Uint8Array(n || 12); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; }); return hex(a.buffer); }

  /* ── Supabase REST ── */
  function sb(path, body, token, method) {
    var h = { 'apikey': AC.supabaseAnonKey, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return fetch(SB + path, { method: method || 'POST', headers: h, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.msg || j.error_description || j.message || j.error || ('Error ' + r.status));
        return j;
      });
    });
  }
  function fromSb(u, prev) {
    var md = (u && u.user_metadata) || {};
    return Object.assign({}, prev || {}, { id: u.id, email: u.email, name: md.name || md.full_name || (prev && prev.name) || u.email.split('@')[0], company: md.company || '', phone: md.phone || '', role: md.role || '', intent: md.intent || '', plan: md.plan || (prev && prev.plan) || 'Free workspace', createdAt: u.created_at || (prev && prev.createdAt) || new Date().toISOString() });
  }
  function sbSession(j, extra) {
    return { provider: 'supabase', token: j.access_token, refresh: j.refresh_token, expiresAt: Date.now() + (j.expires_in || 3600) * 1000, user: fromSb(j.user, extra) };
  }
  function refreshIfNeeded() {
    if (PROVIDER !== 'supabase' || !session || !session.refresh) return Promise.resolve();
    if (session.expiresAt - Date.now() > 60000) return Promise.resolve();
    return sb('/auth/v1/token?grant_type=refresh_token', { refresh_token: session.refresh }).then(function (j) { setSession(sbSession(j, session.user)); })
      .catch(function () { setSession(null); });
  }

  /* ── public API ── */
  function friendly(e) { return String(e && e.message || e).replace(/^Error:\s*/, ''); }

  function signUp(f) {
    f = f || {};
    var email = String(f.email || '').trim().toLowerCase(), name = String(f.name || '').trim();
    if (name.length < 2) return Promise.reject(new Error('Please enter your name.'));
    if (!EMAIL_RE.test(email)) return Promise.reject(new Error('Please enter a valid email address.'));
    if (String(f.password || '').length < 8) return Promise.reject(new Error('Use at least 8 characters for your password.'));
    var profile = { email: email, name: name, company: String(f.company || '').trim(), phone: String(f.phone || '').trim(), role: String(f.role || '').trim(), intent: f.intent || '', plan: 'Free workspace', createdAt: new Date().toISOString() };
    var done;
    if (PROVIDER === 'supabase') {
      done = sb('/auth/v1/signup', { email: email, password: f.password, data: { name: profile.name, company: profile.company, phone: profile.phone, role: profile.role, intent: profile.intent } })
        .then(function (j) {
          if (j.access_token) { setSession(sbSession(j, profile)); return { user: user() }; }
          return { confirm: true, user: profile }; // email confirmation is switched on in Supabase
        });
    } else {
      var users = read(USERS_KEY) || {};
      if (users[email]) return Promise.reject(Object.assign(new Error('There is already an account for ' + email + ' on this device. Log in instead.'), { code: 'exists' }));
      var salt = randId(16);
      done = hashPw(f.password, salt).then(function (h) {
        profile.id = 'u_' + randId(8);
        users[email] = { user: profile, salt: salt, hash: h };
        write(USERS_KEY, users);
        setSession({ provider: 'local', user: profile });
        return { user: profile };
      });
    }
    return done.then(function (res) {
      if (A.track) A.track('lead', 'Created an account');
      if (A.sendLead) A.sendLead('New sign-up: ' + profile.name + (profile.company ? ' · ' + profile.company : ''), {
        name: profile.name, email: profile.email, 'Company': profile.company || '-', 'Phone': profile.phone || '-', 'Role': profile.role || '-',
        'Looking for': profile.intent || '-', 'Signed up from': f.source || location.pathname, 'Account type': PROVIDER === 'supabase' ? 'Supabase account' : 'Workspace on this device'
      }, { autoresponse: 'Welcome to Aixent, ' + profile.name.split(' ')[0] + '! Your free workspace is ready: try every live demo, build a draft agent, and book a call with an expert whenever you like. Just reply to this email if you have a question.' });
      return res;
    }).catch(function (e) { throw new Error(friendly(e)); });
  }

  function signIn(email, password) {
    email = String(email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return Promise.reject(new Error('Please enter a valid email address.'));
    if (!password) return Promise.reject(new Error('Please enter your password.'));
    if (PROVIDER === 'supabase') {
      return sb('/auth/v1/token?grant_type=password', { email: email, password: password })
        .then(function (j) { setSession(sbSession(j)); if (A.track) A.track('form', 'Logged in'); return { user: user() }; })
        .catch(function (e) { throw new Error(/invalid/i.test(friendly(e)) ? 'That email and password don\'t match.' : friendly(e)); });
    }
    var rec = (read(USERS_KEY) || {})[email];
    if (!rec) return Promise.reject(Object.assign(new Error('We couldn\'t find an account for ' + email + ' on this device.'), { code: 'not_found' }));
    return hashPw(password, rec.salt).then(function (h) {
      if (h !== rec.hash) throw new Error('That email and password don\'t match.');
      setSession({ provider: 'local', user: rec.user });
      if (A.track) A.track('form', 'Logged in');
      return { user: rec.user };
    });
  }

  function signOut() {
    if (PROVIDER === 'supabase' && session && session.token) sb('/auth/v1/logout', null, session.token).catch(function () { /* already gone */ });
    setSession(null);
  }

  function updateProfile(fields) {
    var u = user();
    if (!u) return Promise.reject(new Error('Not signed in.'));
    var next = Object.assign({}, u, fields);
    if (PROVIDER === 'supabase') {
      return refreshIfNeeded().then(function () {
        return sb('/auth/v1/user', { data: { name: next.name, company: next.company, phone: next.phone, role: next.role, plan: next.plan } }, session.token, 'PUT');
      }).then(function () { session.user = next; setSession(session); return next; });
    }
    var users = read(USERS_KEY) || {};
    if (users[u.email]) { users[u.email].user = next; write(USERS_KEY, users); }
    session.user = next; setSession(session);
    return Promise.resolve(next);
  }

  function resetPassword(email) {
    email = String(email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return Promise.reject(new Error('Enter your email above first.'));
    if (PROVIDER === 'supabase') {
      return sb('/auth/v1/recover', { email: email }).then(function () { return 'If there\'s an account for ' + email + ', a reset link is on its way.'; });
    }
    if (A.sendLead) A.sendLead('Password help: ' + email, { email: email, 'Request': 'Asked for help signing in to their Aixent workspace' });
    return Promise.resolve('Workspaces are kept on the device you signed up on. We\'ve let our team know, and they\'ll email ' + email + ' to help. You can also create a new workspace on this device.');
  }

  function deleteAccount() {
    var u = user();
    if (!u) return;
    if (PROVIDER === 'local') { var users = read(USERS_KEY) || {}; delete users[u.email]; write(USERS_KEY, users); }
    try { localStorage.removeItem('aixent_ws_' + u.id); } catch (e) { /* ignore */ }
    if (A.sendLead) A.sendLead('Account deletion request: ' + u.email, { email: u.email, name: u.name, 'Request': 'Delete my Aixent account and data' });
    signOut();
  }

  function googleUrl(next) {
    if (PROVIDER !== 'supabase' || !AC.googleSignIn) return '';
    var back = new URL(next || 'app', location.href).href;
    return SB + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(back);
  }
  // Returning from Google: Supabase puts the session in the URL hash.
  if (SB && /access_token=/.test(location.hash)) {
    var hp = {}; location.hash.slice(1).split('&').forEach(function (kv) { var i = kv.indexOf('='); hp[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); });
    history.replaceState(null, '', location.pathname + location.search);
    sb('/auth/v1/user', null, hp.access_token, 'GET').then(function (u) {
      setSession(sbSession({ access_token: hp.access_token, refresh_token: hp.refresh_token, expires_in: +hp.expires_in || 3600, user: u }));
      if (A.sendLead && Date.now() - new Date(u.created_at).getTime() < 5 * 60000) A.sendLead('New sign-up (Google): ' + user().name, { name: user().name, email: u.email, 'Account type': 'Google via Supabase' });
    }).catch(function () { /* leave signed out */ });
  }

  /* ── per-user workspace data (progress, drafts) ── */
  var workspace = {
    get: function () { var u = user(); return (u && read('aixent_ws_' + u.id)) || {}; },
    set: function (patch) { var u = user(); if (!u) return {}; var w = Object.assign(workspace.get(), patch); write('aixent_ws_' + u.id, w); return w; },
    done: function (key) { var w = workspace.get(); var d = w.done || {}; if (!d[key]) { d[key] = Date.now(); workspace.set({ done: d }); listeners.forEach(function (fn) { try { fn(user()); } catch (e) { /* ignore */ } }); } }
  };

  /* ── forms (used by the modal and by the login / signup pages) ── */
  var EYE = 'Show';
  function field(name, label, type, extra) {
    extra = extra || {};
    var opt = extra.optional ? '<em>optional</em>' : '';
    if (type === 'password') {
      return '<label class="df-field"><span>' + label + '</span><div class="af-pw"><input name="' + name + '" type="password" autocomplete="' + (extra.ac || 'current-password') + '" ' + (extra.optional ? '' : 'required ') + 'minlength="' + (extra.min || 1) + '" placeholder="' + (extra.ph || '') + '"><button type="button" data-pw-toggle>' + EYE + '</button></div>' + (extra.meter ? '<div class="pw-meter"><i></i></div>' : '') + '</label>';
    }
    if (type === 'select') {
      return '<label class="df-field' + (extra.full ? ' df-full' : '') + '"><span>' + label + opt + '</span><select name="' + name + '">' + extra.options.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select></label>';
    }
    return '<label class="df-field' + (extra.full ? ' df-full' : '') + '"><span>' + label + opt + '</span><input name="' + name + '" type="' + type + '" autocomplete="' + (extra.ac || 'on') + '" ' + (extra.optional ? '' : 'required ') + 'placeholder="' + (extra.ph || '') + '"' + (extra.value ? ' value="' + esc(extra.value) + '"' : '') + '></label>';
  }

  function signupHtml(opts) {
    var g = googleUrl(opts.next);
    return (g ? '<a class="btn-outline-lg btn-google" href="' + g + '">' + GOOGLE + ' Continue with Google</a><div class="af-or">or</div>' : '') +
      '<form class="auth-form" data-mode="signup" novalidate>' +
      '<div class="df-grid">' +
      field('name', 'Full name', 'text', { ac: 'name', ph: 'Priya Sharma' }) +
      field('company', 'Company', 'text', { ac: 'organization', ph: 'Acme Realty', optional: true }) +
      field('email', 'Work email', 'email', { ac: 'email', ph: 'you@company.com', full: true, value: opts.email }) +
      (opts.compact ? '' : field('phone', 'Phone', 'tel', { ac: 'tel', ph: '+91 98765 43210', optional: true }) +
        field('intent', 'What brings you here?', 'select', { options: ['Just exploring', 'Planning a pilot for my team', 'Ready to buy a plan', 'Need help choosing'] })) +
      '</div>' +
      field('password', 'Password', 'password', { ac: 'new-password', min: 8, ph: 'At least 8 characters', meter: true }) +
      '<p class="af-status" role="alert"></p>' +
      '<button class="btn-violet af-submit" type="submit"><span>Create free account</span> ' + ARROW + '</button>' +
      '<p class="af-terms">By creating an account you agree to our <a href="terms">Terms</a> and <a href="privacy">Privacy Policy</a>. We\'ll email you about your workspace; no spam.</p>' +
      '</form>';
  }
  function loginHtml(opts) {
    var g = googleUrl(opts.next);
    return (g ? '<a class="btn-outline-lg btn-google" href="' + g + '">' + GOOGLE + ' Continue with Google</a><div class="af-or">or</div>' : '') +
      '<form class="auth-form" data-mode="login" novalidate>' +
      field('email', 'Email', 'email', { ac: 'email', ph: 'you@company.com', value: opts.email }) +
      field('password', 'Password', 'password', { ac: 'current-password', ph: 'Your password' }) +
      '<div class="af-row"><label style="display:flex;gap:6px;align-items:center;color:var(--ink3)"><input type="checkbox" checked disabled> Keep me signed in</label><button type="button" class="af-link" data-forgot>Forgot password?</button></div>' +
      '<p class="af-status" role="alert"></p>' +
      '<button class="btn-violet af-submit" type="submit"><span>Log in</span> ' + ARROW + '</button>' +
      '</form>';
  }
  var ARROW = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
  var GOOGLE = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  function pwScore(pw) { var s = 0; if (pw.length >= 8) s++; if (pw.length >= 12) s++; if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++; if (/\d/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++; return s; }

  // Wire a rendered form. opts: { onDone(user, mode, res), onSwitch(mode, email), source }
  function wire(root, opts) {
    var form = $('form', root), status = $('.af-status', root), btn = $('.af-submit', root), mode = form.getAttribute('data-mode');
    function fv(n) { var el = form.elements.namedItem(n); return el ? el.value : ''; }
    root.querySelectorAll('[data-pw-toggle]').forEach(function (b) {
      b.addEventListener('click', function () { var i = b.previousElementSibling; var show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; });
    });
    var meter = $('.pw-meter i', root);
    if (meter) form.elements.namedItem('password').addEventListener('input', function () {
      var s = pwScore(fv('password'));
      meter.style.width = (s * 20) + '%'; meter.style.background = s < 2 ? 'var(--red)' : s < 4 ? 'var(--amber)' : 'var(--green)';
    });
    var forgot = $('[data-forgot]', root);
    if (forgot) forgot.addEventListener('click', function () {
      status.className = 'af-status'; status.textContent = '';
      resetPassword(fv('email')).then(function (msg) { status.className = 'af-status ok'; status.textContent = msg; })
        .catch(function (e) { status.className = 'af-status'; status.textContent = friendly(e); form.elements.namedItem('email').focus(); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'af-status'; status.textContent = '';
      var label = $('span', btn), was = label.textContent;
      btn.disabled = true; label.textContent = mode === 'signup' ? 'Creating your workspace…' : 'Logging in…';
      var p = mode === 'signup'
        ? signUp({ name: fv('name'), email: fv('email'), company: fv('company'), phone: fv('phone'), intent: fv('intent'), password: fv('password'), source: opts.source })
        : signIn(fv('email'), fv('password'));
      p.then(function (res) {
        if (res.confirm) {
          btn.disabled = false; label.textContent = was;
          status.className = 'af-status ok';
          status.textContent = 'Almost there: we\'ve sent a confirmation link to ' + res.user.email + '. Open it, then log in.';
          return;
        }
        opts.onDone && opts.onDone(res.user, mode, res);
      }).catch(function (err) {
        btn.disabled = false; label.textContent = was;
        status.innerHTML = esc(friendly(err));
        if (err.code === 'not_found' || err.code === 'exists') {
          var sw = document.createElement('button');
          sw.type = 'button'; sw.className = 'af-link'; sw.style.marginLeft = '6px';
          sw.textContent = err.code === 'exists' ? 'Log in →' : 'Create a free account →';
          sw.addEventListener('click', function () { opts.onSwitch && opts.onSwitch(err.code === 'exists' ? 'login' : 'signup', fv('email')); });
          status.appendChild(sw);
        }
      });
    });
  }

  // Render a sign-up / log-in form with tabs into a container.
  function mount(root, opts) {
    opts = opts || {};
    var mode = opts.mode || 'signup';
    function draw(m, email) {
      mode = m;
      root.innerHTML = (opts.tabs === false ? '' : '<div class="auth-tabs" role="tablist"><button type="button" role="tab" aria-selected="' + (m === 'signup') + '" data-tab="signup">Create account</button><button type="button" role="tab" aria-selected="' + (m === 'login') + '" data-tab="login">Log in</button></div>') +
        (m === 'signup' ? signupHtml({ compact: opts.compact, next: opts.next, email: email }) : loginHtml({ next: opts.next, email: email }));
      root.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { draw(b.getAttribute('data-tab')); }); });
      wire(root, { onDone: opts.onDone, source: opts.source, onSwitch: function (m2, em) { if (opts.onSwitch) opts.onSwitch(m2, em); else draw(m2, em); } });
      if (opts.onMode) opts.onMode(m);
      var first = root.querySelector(email ? 'input[name=password]' : 'input');
      if (first && opts.focus !== false) setTimeout(function () { first.focus({ preventScroll: true }); }, 50);
    }
    draw(mode, opts.email);
    return { show: draw };
  }

  /* ── modal gate in front of live demos ── */
  var modal = null;
  function closeModal() { if (!modal) return; modal.el.remove(); document.removeEventListener('keydown', modal.key); var f = modal.focus; modal = null; if (f && f.focus) f.focus({ preventScroll: true }); }
  function openAuth(o) {
    o = o || {};
    closeModal();
    var el = document.createElement('div');
    el.className = 'ax-modal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'axModalTitle');
    el.innerHTML = '<div class="ax-modal-box"><button class="ax-modal-x" type="button" aria-label="Close">×</button>' +
      '<div class="ax-modal-head"><div class="gate-ico">' + (o.icon || '✨') + '</div><h2 id="axModalTitle">' + esc(o.title || 'Create your free workspace') + '</h2><p>' + esc(o.sub || 'Try every live demo, build a draft agent and talk to an expert. Free, takes 20 seconds.') + '</p></div>' +
      '<div class="ax-modal-body"></div></div>';
    document.body.appendChild(el);
    modal = { el: el, focus: document.activeElement, key: function (e) { if (e.key === 'Escape') closeModal(); } };
    document.addEventListener('keydown', modal.key);
    el.addEventListener('click', function (e) { if (e.target === el) closeModal(); });
    $('.ax-modal-x', el).addEventListener('click', closeModal);
    mount($('.ax-modal-body', el), {
      mode: o.mode || 'signup', compact: true, source: o.source || ('Gate: ' + (o.what || 'demo')),
      onDone: function (u, mode) {
        closeModal();
        if (mode === 'signup') { celebrate(); toast('🎉 Your workspace is ready, ' + esc(u.name.split(' ')[0]) + '.', 'app', 'Open dashboard →'); }
        else toast('👋 Welcome back, ' + esc(u.name.split(' ')[0]) + '.', 'app', 'Open dashboard →');
        if (o.onDone) o.onDone(u);
      }
    });
    if (A.track) A.track('form', 'Saw sign-up prompt: ' + (o.what || 'demo'));
  }
  function gate(what, cb, o) {
    if (C.gateDemos === false || user()) { cb && cb(); return true; }
    openAuth(Object.assign({ what: what, title: 'Try ' + what + ' live', sub: 'Create your free Aixent workspace to use every live demo. It takes 20 seconds, no card needed.', onDone: function () { cb && cb(); } }, o || {}));
    return false;
  }

  /* ── toast + confetti ── */
  function toast(msgHtml, href, linkText, ms) {
    var old = $('.ax-toast'); if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'ax-toast'; t.setAttribute('role', 'status');
    t.innerHTML = '<span>' + msgHtml + '</span>' + (href ? '<a href="' + href + '">' + esc(linkText || 'Open') + '</a>' : '');
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, ms || 6000);
  }
  function celebrate() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var c = document.createElement('canvas'); c.className = 'fx-confetti'; document.body.appendChild(c);
    var x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, cols = ['#5B4FE8', '#A78BFA', '#60A5FA', '#00C07F', '#F59E0B', '#EF4444'];
    var ps = []; for (var i = 0; i < 150; i++) ps.push({ x: W / 2 + (Math.random() - .5) * 120, y: H * .45, vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 4, r: Math.random() * 6 + 3, c: cols[i % cols.length], a: Math.random() * 6, s: (Math.random() - .5) * .3 });
    var t0 = performance.now();
    (function f(now) {
      x.clearRect(0, 0, W, H);
      ps.forEach(function (p) { p.vy += .42; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.s; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
      if (now - t0 < 2600) requestAnimationFrame(f); else c.remove();
    })(t0);
  }

  /* ── nav state ── */
  function updateNav() {
    var u = user();
    document.querySelectorAll('[data-auth="out"]').forEach(function (el) { el.hidden = !!u; });
    document.querySelectorAll('[data-auth="in"]').forEach(function (el) { el.hidden = !u; });
    document.querySelectorAll('[data-auth-cta]').forEach(function (el) {
      if (!el.hasAttribute('data-out-html')) { el.setAttribute('data-out-html', el.innerHTML); el.setAttribute('data-out-href', el.getAttribute('href')); }
      if (u) { el.innerHTML = 'Dashboard ' + ARROW; el.setAttribute('href', 'app'); }
      else { el.innerHTML = el.getAttribute('data-out-html'); el.setAttribute('href', el.getAttribute('data-out-href')); }
    });
    document.querySelectorAll('[data-user-name]').forEach(function (el) { el.textContent = u ? u.name.split(' ')[0] : ''; });
  }

  // Links marked data-signup open the modal in place (keeping the visitor on the page) instead of navigating.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-signup]');
    if (!a || user() || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    var plan = a.getAttribute('data-plan');
    openAuth({ what: a.getAttribute('data-signup') || 'site', title: plan ? 'Start with ' + plan : 'Create your free workspace', icon: plan ? '🚀' : '✨',
      sub: plan ? 'Create your workspace, then pick ' + plan + ' in Plans. Our team sets everything up for you.' : undefined,
      onDone: function () { if (A.skipReport) A.skipReport(); location.href = plan ? 'app#plans=' + encodeURIComponent(plan) : 'app'; } });
  });

  /* ── stand-alone login / signup pages ── */
  function bootAuthPage() {
    var host = $('[data-auth-page]');
    if (!host) return;
    var params = new URLSearchParams(location.search);
    var next = params.get('next') || 'app';
    if (!/^[a-z0-9\-#=_%.]*$/i.test(next) || /^\/\//.test(next)) next = 'app'; // stay on this site
    if (params.get('plan')) next = 'app#plans=' + encodeURIComponent(params.get('plan'));
    if (user()) { location.replace(next); return; }
    document.querySelectorAll('[data-keep-query]').forEach(function (a) { a.setAttribute('href', a.getAttribute('href') + location.search); });
    var title = $('[data-auth-title]'), sub = $('[data-auth-sub]');
    mount(host, {
      mode: host.getAttribute('data-auth-page'), next: next, tabs: false, source: 'Sign-up page',
      email: params.get('email') || '',
      onSwitch: function (m, em) { location.href = (m === 'login' ? 'login' : 'signup') + '?email=' + encodeURIComponent(em || '') + (params.get('next') ? '&next=' + encodeURIComponent(params.get('next')) : ''); },
      onDone: function (u, mode) {
        if (A.skipReport) A.skipReport();
        if (mode === 'signup') { celebrate(); setTimeout(function () { location.href = next; }, 900); }
        else location.href = next;
      }
    });
    if (title && params.get('plan')) { title.textContent = 'Start with ' + params.get('plan'); if (sub) sub.textContent = 'Create your workspace first. Our team handles setup once you choose a plan.'; }
  }

  A.auth = { provider: PROVIDER, user: user, signUp: signUp, signIn: signIn, signOut: signOut, updateProfile: updateProfile, resetPassword: resetPassword, deleteAccount: deleteAccount, onChange: function (fn) { listeners.push(fn); }, mount: mount, open: openAuth, ready: refreshIfNeeded() };
  A.workspace = workspace;
  A.gate = gate;
  A.toast = toast;
  A.celebrate = celebrate;

  function boot() { updateNav(); bootAuthPage(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
