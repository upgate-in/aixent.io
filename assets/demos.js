/* Interactive agent demos on the landing page. Needs assets/site.js (window.Aixent). */
(function () {
  'use strict';
  var A = window.Aixent || { track: function () {}, esc: function (s) { return s; } };
  var esc = A.esc;
  var AUDIO = 'assets/audio/';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function mmss(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function clock() { return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }

  // Interactive demos need a free account when config.gateDemos is on. Returns true when the visitor can go ahead;
  // otherwise it opens sign-up and runs retry() once they're in. The voice samples and sample call stay open.
  function allowed(what, retry) {
    var cfg = window.AIXENT_CONFIG || {};
    if (cfg.gateDemos === false || !A.gate || !A.auth || A.auth.user()) return true;
    A.gate(what, retry);
    return false;
  }
  // Tell the dashboard which demos this visitor has tried.
  function tried(key) { if (A.workspace && A.auth && A.auth.user()) A.workspace.done(key); }

  // Only one thing plays at a time across all demos.
  var stopOthers = [];
  function claimAudio(stopper) { stopOthers.forEach(function (fn) { if (fn !== stopper) fn(); }); }
  function registerStopper(fn) { stopOthers.push(fn); return fn; }
  function isAbort(e) { return !!e && e.name === 'AbortError'; }

  /* ═════════ 1. Voice gallery ═════════ */
  // assets/voices.js (written by tools/make_voices.py) lists the voices and sample calls whose clips exist.
  // Until it lists any, the original twelve voices and the original sample call play.
  var VM = window.AIXENT_VOICES || {};
  var HAS_VOICES = !!(VM.voices && VM.voices.length);
  var GROUP_LOOK = {
    'en-in':      { tag: 'v', color: 'rgba(91,79,232,.1)' },
    'en-south':   { tag: 'c', color: 'rgba(0,192,127,.1)' },
    'hi':         { tag: 's', color: 'rgba(59,130,246,.1)' },
    'hi-dialect': { tag: 'w', color: 'rgba(245,158,11,.1)' },
    'regional':   { tag: 'r', color: 'rgba(236,72,153,.1)' }
  };
  var NATIVE = { en: 'English', hi: 'हिन्दी', ta: 'தமிழ்', te: 'తెలుగు', kn: 'ಕನ್ನಡ', ml: 'മലയാളം', bn: 'বাংলা', mr: 'मराठी', gu: 'ગુજરાતી', pa: 'ਪੰਜਾਬੀ' };
  var avatars = HAS_VOICES ? VM.voices.map(function (v) {
    var g = GROUP_LOOK[v.group] || GROUP_LOOK['en-in'];
    return { id: v.id, emoji: v.emoji, name: v.name, role: v.role, tag: g.tag, tagLabel: v.tag || v.label, lang: NATIVE[v.lang] || v.lang.toUpperCase(),
             color: g.color, group: v.group, code: v.lang, label: v.label, src: 'voice-' + v.id, show: v.show || '', tr: v.tr || '' };
  }) : [
    { id: 'aira',  emoji: '👩‍💼', name: 'Aira',  role: 'Sales specialist',   tag: 'v', tagLabel: 'VOICE',    lang: 'EN',       color: 'rgba(91,79,232,.1)' },
    { id: 'kiran', emoji: '🧑‍💻', name: 'Kiran', role: 'Tech support',       tag: 'c', tagLabel: 'CHAT',     lang: 'HINGLISH', color: 'rgba(0,192,127,.1)' },
    { id: 'arjun', emoji: '👨‍🎤', name: 'Arjun', role: 'Outbound caller',    tag: 'v', tagLabel: 'VOICE',    lang: 'EN',       color: 'rgba(91,79,232,.1)' },
    { id: 'zara',  emoji: '👩‍🔬', name: 'Zara',  role: 'Customer success',   tag: 'c', tagLabel: 'CHAT',     lang: 'EN-UK',    color: 'rgba(0,192,127,.1)' },
    { id: 'rahul', emoji: '🧑‍🏫', name: 'Rahul', role: 'Lead qualifier',     tag: 's', tagLabel: 'SALES',    lang: 'HINGLISH', color: 'rgba(59,130,246,.1)' },
    { id: 'priya', emoji: '👩‍🦱', name: 'Priya', role: 'WhatsApp agent',     tag: 'w', tagLabel: 'WHATSAPP', lang: 'HINDI',    color: 'rgba(245,158,11,.1)' },
    { id: 'dev',   emoji: '👨‍💼', name: 'Dev',   role: 'Enterprise sales',   tag: 'v', tagLabel: 'VOICE',    lang: 'EN-UK',    color: 'rgba(91,79,232,.1)' },
    { id: 'meera', emoji: '👩‍🦳', name: 'Meera', role: 'Support specialist', tag: 'c', tagLabel: 'CHAT',     lang: 'HINDI',    color: 'rgba(0,192,127,.1)' },
    { id: 'vivek', emoji: '🧑‍🎤', name: 'Vivek', role: 'Cold outreach',      tag: 's', tagLabel: 'SALES',    lang: 'EN',       color: 'rgba(59,130,246,.1)' },
    { id: 'anaya', emoji: '👩‍💻', name: 'Anaya', role: 'Order management',   tag: 'w', tagLabel: 'WHATSAPP', lang: 'EN',       color: 'rgba(245,158,11,.1)' },
    { id: 'rishi', emoji: '👨‍🔬', name: 'Rishi', role: 'Finance specialist', tag: 'v', tagLabel: 'VOICE',    lang: 'EN-UK',    color: 'rgba(91,79,232,.1)' },
    { id: 'siya',  emoji: '👩‍🎓', name: 'Siya',  role: 'HR assistant',       tag: 'c', tagLabel: 'CHAT',     lang: 'EN',       color: 'rgba(0,192,127,.1)' }
  ].map(function (a) { a.src = 'avatar-' + a.id; a.label = a.lang; return a; });

  // A one-line description of the voice library, for text marked data-voice-summary="… {n} … {langs} … {hi} … {regional} …"
  var summary = null;
  if (HAS_VOICES) {
    var codes = {}, regional = {};
    avatars.forEach(function (a) { codes[a.code] = 1; if (a.group === 'regional') regional[a.code] = 1; });
    summary = { n: avatars.length, langs: Object.keys(codes).length, regional: Object.keys(regional).length,
                hi: avatars.filter(function (a) { return a.group === 'hi' || a.group === 'hi-dialect'; }).length };
    $$('[data-voice-summary]').forEach(function (el) {
      el.textContent = el.getAttribute('data-voice-summary').replace(/\{(\w+)\}/g, function (m, k) { return k in summary ? summary[k] : m; });
    });
  }

  var PLAY_ICONS = '<svg class="i-play" viewBox="0 0 24 24"><polygon points="7 4 20 12 7 20"/></svg><svg class="i-stop" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
  function makeCard(a, copy) {
    var hidden = copy ? ' aria-hidden="true" tabindex="-1"' : ' tabindex="0"';
    return '<div class="avatar-card" role="button" data-id="' + a.id + '" aria-label="Play ' + esc(a.name) + '\'s voice sample (' + esc(a.role) + ', ' + esc(a.label) + ')"' + hidden + '>' +
      '<div class="avatar-face" style="background:' + a.color + '">' + a.emoji +
        '<div class="voice-ring"></div><div class="voice-ring"></div><span class="av-play">' + PLAY_ICONS + '</span></div>' +
      '<div class="avatar-name">' + esc(a.name) + '</div>' +
      '<div class="avatar-role">' + esc(a.role) + '</div>' +
      '<div class="avatar-tag"><span class="atag atag-' + a.tag + '">' + esc(a.tagLabel) + '</span><span class="alang"' + (a.code ? ' lang="' + a.code + '"' : '') + '>' + esc(a.lang) + '</span></div>' +
      '<div class="waveform-mini">' + Array(7).join('<div class="wm-bar"></div>') + '</div>' +
      '<div class="av-progress"><i></i></div></div>';
  }
  var track = $('#carouselTrack');
  if (track) {
    var wrap = track.parentNode, group = 'all', caption = null, words = [], raf = 0;
    var avAudio = new Audio(), avCurrent = null;
    avAudio.preload = 'none';
    function byId(id) { return avatars.filter(function (x) { return x.id === id; })[0]; }
    function render() {
      var list = group === 'all' ? avatars : avatars.filter(function (a) { return a.group === group; });
      var loop = group === 'all';
      // the full set scrolls past in a loop (two copies); a filtered set sits still
      track.innerHTML = list.map(function (a) { return makeCard(a, false); }).join('') + (loop ? list.map(function (a) { return makeCard(a, true); }).join('') : '');
      track.classList.toggle('static', !loop);
      wrap.classList.toggle('is-static', !loop);
      track.style.animationDuration = loop ? Math.round(list.length * 2.7) + 's' : '';
      // one row for up to six cards, otherwise two even rows
      track.style.setProperty('--cols', list.length <= 6 ? list.length : Math.ceil(list.length / 2));
      if (avCurrent) $$('.avatar-card[data-id="' + avCurrent + '"]', track).forEach(function (c) { c.classList.add('playing'); });
    }
    if (HAS_VOICES) {
      var filters = document.createElement('div');
      filters.className = 'voice-filters';
      filters.setAttribute('role', 'group');
      filters.setAttribute('aria-label', 'Show voices by language');
      var groups = [{ id: 'all', label: 'All voices' }].concat((VM.groups || []).filter(function (g) { return avatars.some(function (a) { return a.group === g.id; }); }));
      filters.innerHTML = groups.map(function (g) {
        var n = g.id === 'all' ? avatars.length : avatars.filter(function (a) { return a.group === g.id; }).length;
        return '<button type="button" class="vf" data-group="' + g.id + '" aria-pressed="' + (g.id === 'all') + '">' + esc(g.label) + ' <span>' + n + '</span></button>';
      }).join('');
      wrap.parentNode.insertBefore(filters, wrap);
      filters.addEventListener('click', function (e) {
        var b = e.target.closest('.vf'); if (!b || b.dataset.group === group) return;
        group = b.dataset.group;
        $$('.vf', filters).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (avCurrent && group !== 'all' && byId(avCurrent).group !== group) stopAvatar();
        render();
        A.track('demo', 'Voice library: showed ' + b.firstChild.textContent.trim());
      });
      caption = document.createElement('div');
      caption.className = 'voice-caption';
      caption.setAttribute('aria-live', 'polite');
      wrap.parentNode.insertBefore(caption, wrap.nextSibling);
    }
    function captionIdle() {
      if (!caption) return;
      caption.classList.add('idle');
      caption.innerHTML = '<p class="vc-hint">The words show up here as the voice speaks, with an English translation for every other language.</p>';
      words = [];
    }
    function captionFor(a) {
      if (!caption || !a.show) return;
      caption.classList.remove('idle');
      caption.innerHTML = '<div class="vc-who"><span class="vc-emoji">' + a.emoji + '</span><b>' + esc(a.name) + '</b><span>' + esc(a.label) + ' · ' + esc(a.role) + '</span></div>' +
        '<p class="vc-line" lang="' + a.code + '">' + a.show.split(/(\s+)/).map(function (w) { return /\S/.test(w) ? '<span>' + esc(w) + '</span>' : w; }).join('') + '</p>' +
        (a.tr ? '<p class="vc-tr"><span>In English</span>' + esc(a.tr) + '</p>' : '');
      // highlight the words in step with the clip, by how far through the text each word sits
      var spans = $$('.vc-line span', caption), total = 0;
      words = spans.map(function (s) { total += s.textContent.length + 1; return { el: s, at: total }; });
      words.forEach(function (w) { w.at /= total; });
    }
    function follow() {
      raf = 0;
      if (!avCurrent || !words.length) return;
      var d = avAudio.duration;
      if (d) {
        var p = Math.max(0, Math.min(1, (avAudio.currentTime - 0.15) / Math.max(0.5, d - 0.5)));
        words.forEach(function (w, i) { w.el.classList.toggle('said', (i ? words[i - 1].at : 0) <= p + 0.01); });
      }
      raf = requestAnimationFrame(follow);
    }
    var stopAvatar = registerStopper(function () {
      avAudio.pause();
      $$('.avatar-card.playing').forEach(function (c) { c.classList.remove('playing'); $('.av-progress i', c).style.width = '0'; });
      track.classList.remove('paused');
      avCurrent = null;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      captionIdle();
    });
    function playAvatar(id) {
      if (avCurrent === id) { stopAvatar(); return; }
      claimAudio(stopAvatar); stopAvatar();
      var a = byId(id);
      avCurrent = id;
      avAudio.src = AUDIO + a.src + '.mp3';
      $$('.avatar-card[data-id="' + id + '"]').forEach(function (c) { c.classList.add('playing'); });
      track.classList.add('paused');
      captionFor(a);
      // a newer tap cancels this play() (AbortError); only a real failure stops the card
      avAudio.play().then(function () { if (avCurrent === id && !raf) follow(); }).catch(function (e) { if (avCurrent === id && !isAbort(e)) stopAvatar(); });
      tried('voices');
      A.track('demo', 'Played voice sample: ' + a.name + ' (' + a.label + ')');
    }
    avAudio.addEventListener('timeupdate', function () {
      if (!avCurrent || !avAudio.duration) return;
      var pct = (avAudio.currentTime / avAudio.duration * 100) + '%';
      $$('.avatar-card[data-id="' + avCurrent + '"] .av-progress i').forEach(function (i) { i.style.width = pct; });
    });
    avAudio.addEventListener('ended', function () {
      words.forEach(function (w) { w.el.classList.add('said'); });
      var done = avCurrent;
      // leave the finished line on screen a moment before going back to the hint
      $$('.avatar-card.playing').forEach(function (c) { c.classList.remove('playing'); $('.av-progress i', c).style.width = '0'; });
      track.classList.remove('paused');
      avCurrent = null;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      setTimeout(function () { if (!avCurrent && caption && !caption.classList.contains('idle') && done) captionIdle(); }, 6000);
    });
    track.addEventListener('click', function (e) { var c = e.target.closest('.avatar-card'); if (c) playAvatar(c.dataset.id); });
    track.addEventListener('keydown', function (e) {
      var c = e.target.closest('.avatar-card');
      if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); playAvatar(c.dataset.id); }
    });
    // keyboard users: pause the scrolling strip while a card has focus
    track.addEventListener('focusin', function () { track.classList.add('paused'); });
    track.addEventListener('focusout', function () { if (!avCurrent) track.classList.remove('paused'); });
    render();
    captionIdle();
  }

  /* ═════════ 2. Sample call with synced transcript ═════════ */
  var CALLS = VM.calls && (VM.calls.en || VM.calls.hi) ? VM.calls : { en: [
    { ai: true,  src: 'call-01', text: 'Thanks for calling Prestige Properties. I\'m Aira, how can I help you today?' },
    { ai: false, src: 'call-02', text: 'Hi, I wanted to know about the 2BHK flats in Sector 62.' },
    { ai: true,  src: 'call-03', text: 'Great choice! We have 4 units available starting at ₹68 lakhs. Are you looking to buy or invest?' },
    { ai: false, src: 'call-04', text: 'To buy, for self use. When can I visit?' },
    { ai: true,  src: 'call-05', text: 'I\'d love to set that up! Are you free this Saturday at 11 AM or Sunday at 3 PM?' },
    { ai: false, src: 'call-06', text: 'Saturday at 11 works.' },
    { ai: true,  src: 'call-07', text: 'Perfect. You\'re booked for Saturday at 11 AM. May I have your name for the visit?' },
    { ai: false, src: 'call-08', text: 'It\'s Rohan Mehta.' },
    { ai: true,  src: 'call-09', text: 'Thank you, Rohan. I\'ve sent the location and a confirmation to your WhatsApp. See you on Saturday!' }
  ] };
  // Hindi first for visitors whose browser prefers Hindi; Indian English for everyone else
  var callLang = CALLS.hi && (!CALLS.en || /^hi\b/i.test(navigator.language || '')) ? 'hi' : 'en';
  var CALL = CALLS[callLang];
  var card = $('.voice-demo-card');
  var callApi = null;
  if (card) callApi = (function () {
    var audio = new Audio(); audio.preload = 'auto';
    var tr = $('#transcript'), status = $('.call-status', card), badge = $('.demo-topbar-badge', card), wave = $('#liveWave');
    var playBtn = $('.call-play', card), outcome = $('.call-outcome', card);
    var btn = { mute: $('[data-ctrl="mute"]', card), hold: $('[data-ctrl="hold"]', card), transfer: $('[data-ctrl="transfer"]', card), end: $('[data-ctrl="end"]', card) };
    var bars = [];
    for (var i = 0; i < 28; i++) { var b = document.createElement('div'); b.className = 'lw-bar'; wave.appendChild(b); bars.push(b); }
    var idx = -1, running = false, held = false, startedAt = 0, elapsedBefore = 0, timer = null, token = 0;
    var ctx = null, analyser = null, freq = null, raf = null;

    function setupAnalyser() {
      if (ctx || card.classList.contains('no-analyser')) return;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        var srcNode = ctx.createMediaElementSource(audio);
        analyser = ctx.createAnalyser(); analyser.fftSize = 64;
        srcNode.connect(analyser); analyser.connect(ctx.destination);
        freq = new Uint8Array(analyser.frequencyBinCount);
      } catch (e) { ctx = null; card.classList.add('no-analyser'); }
    }
    function drawWave() {
      raf = requestAnimationFrame(drawWave);
      if (!analyser) return;
      analyser.getByteFrequencyData(freq);
      for (var i = 0; i < bars.length; i++) {
        var v = freq[Math.min(freq.length - 1, Math.floor(i * freq.length / bars.length * 0.7))] / 255;
        bars[i].style.height = (6 + v * 40) + 'px';
      }
    }
    function resetBars() { bars.forEach(function (b) { b.style.height = '6px'; }); }
    function elapsed() { return elapsedBefore + (running && !held ? (Date.now() - startedAt) / 1000 : 0); }
    function tick() { status.textContent = (held ? 'On hold · ' : 'Connected · ') + mmss(elapsed()); }
    function setControls(on) { Object.keys(btn).forEach(function (k) { btn[k].disabled = !on; }); }
    function addLine(l, i) {
      var empty = $('.t-empty', tr); if (empty) empty.remove();
      $$('.transcript-line.current', tr).forEach(function (x) { x.classList.remove('current'); });
      var row = document.createElement('div');
      row.className = 'transcript-line current';
      row.innerHTML = '<span class="t-who' + (l.ai ? ' ai' : '') + '">' + (l.ai ? 'AIRA' : 'CALLER') + '</span><span class="t-text"><span lang="' + callLang + '">' + esc(l.text) + '</span>' +
        (l.tr ? '<small class="t-tr">' + esc(l.tr) + '</small>' : '') + '</span>';
      tr.appendChild(row); tr.scrollTop = tr.scrollHeight;
    }
    function playLine(i, my) {
      if (my !== token) return;
      if (i >= CALL.length) return finish('done');
      idx = i;
      var l = CALL[i];
      addLine(l, i);
      card.classList.toggle('speaking', true);
      audio.src = AUDIO + l.src + '.mp3';
      // pressing Hold while a clip is still loading cancels play() (AbortError): not a failure
      audio.play().catch(function (e) { if (my === token && !held && !isAbort(e)) finish('error'); });
      // preload the next line
      if (CALL[i + 1]) { var n = new Audio(); n.preload = 'auto'; n.src = AUDIO + CALL[i + 1].src + '.mp3'; }
    }
    audio.addEventListener('ended', function () {
      if (!running) return;
      card.classList.remove('speaking'); resetBars();
      var my = token;
      setTimeout(function () { if (running && !held) playLine(idx + 1, my); }, 380);
    });
    function start() {
      claimAudio(stopCall);
      token++;
      tr.innerHTML = '';
      outcome.hidden = true;
      running = true; held = false; idx = -1; elapsedBefore = 0; startedAt = Date.now();
      setupAnalyser();
      if (ctx && ctx.state === 'suspended') ctx.resume();
      if (!raf) drawWave();
      card.classList.add('live');
      badge.textContent = '● LIVE CALL';
      status.classList.remove('idle');
      playBtn.hidden = true;
      btn.hold.setAttribute('aria-pressed', 'false'); btn.mute.setAttribute('aria-pressed', 'false'); audio.muted = false;
      setControls(true);
      clearInterval(timer); timer = setInterval(tick, 250); tick();
      A.track('demo', 'Played the sample call (' + (callLang === 'hi' ? 'Hindi' : 'Indian English') + ')');
      tried('call');
      playLine(0, token);
    }
    function finish(kind) {
      if (!running && kind !== 'reset') return;
      elapsedBefore = elapsed();
      running = false; held = false; token++;
      audio.pause(); clearInterval(timer);
      card.classList.remove('live', 'speaking'); resetBars();
      setControls(false);
      status.classList.add('idle');
      playBtn.hidden = false;
      playBtn.querySelector('span').textContent = kind === 'reset' ? 'Play the call' : 'Play it again';
      $$('.transcript-line.current', tr).forEach(function (x) { x.classList.remove('current'); });
      if (kind === 'done') {
        status.textContent = 'Call ended · ' + mmss(elapsedBefore);
        badge.textContent = '✓ VISIT BOOKED';
        outcome.className = 'call-outcome'; outcome.hidden = false;
        outcome.innerHTML = '✅ Site visit booked for <b>Saturday, 11 AM</b> · Rohan Mehta · details sent to the CRM';
      } else if (kind === 'transfer') {
        status.textContent = 'Transferred · ' + mmss(elapsedBefore);
        badge.textContent = '↗ TRANSFERRED';
        outcome.className = 'call-outcome warn'; outcome.hidden = false;
        outcome.innerHTML = '↗ Handed to your sales team, with the conversation so far attached';
        A.track('demo', 'Sample call: pressed Transfer');
      } else if (kind === 'end') {
        status.textContent = 'Call ended · ' + mmss(elapsedBefore);
        badge.textContent = '■ CALL ENDED';
      } else if (kind === 'error') {
        status.textContent = 'Couldn\'t play audio';
        badge.textContent = '▶ SAMPLE CALL';
      } else {
        status.textContent = 'Sample call · tap play to listen';
        badge.textContent = '▶ SAMPLE CALL';
      }
    }
    var stopCall = registerStopper(function () { if (running) finish('end'); });
    playBtn.addEventListener('click', start);
    btn.mute.addEventListener('click', function () { audio.muted = !audio.muted; btn.mute.setAttribute('aria-pressed', String(audio.muted)); });
    btn.hold.addEventListener('click', function () {
      if (!running) return;
      if (!held) {
        elapsedBefore = elapsed(); held = true; audio.pause();
        card.classList.remove('speaking'); btn.hold.setAttribute('aria-pressed', 'true'); tick();
      } else {
        held = false; startedAt = Date.now(); btn.hold.setAttribute('aria-pressed', 'false');
        // if the line finished just before Hold was pressed, move on to the next one
        if (audio.ended) playLine(idx + 1, token);
        else { card.classList.add('speaking'); audio.play().catch(function () {}); }
        tick();
      }
    });
    btn.transfer.addEventListener('click', function () { finish('transfer'); });
    btn.end.addEventListener('click', function () { finish('end'); });
    function empty() { tr.innerHTML = '<div class="t-empty">The transcript appears here as the call plays' + (callLang === 'hi' ? ', with an English translation' : '') + '.</div>'; }
    // the same call in Indian English or Hindi, when both are recorded
    if (CALLS.en && CALLS.hi) {
      var sw = document.createElement('div');
      sw.className = 'call-lang';
      sw.setAttribute('role', 'group');
      sw.setAttribute('aria-label', 'Language of the sample call');
      sw.innerHTML = '<button type="button" data-lang="en">Indian English</button><button type="button" data-lang="hi" lang="hi">हिंदी</button>';
      $('.call-name', card).insertAdjacentElement('afterend', sw);
      var mark = function () { $$('[data-lang]', sw).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === callLang)); }); };
      mark();
      sw.addEventListener('click', function (e) {
        var b = e.target.closest('[data-lang]'); if (!b || b.dataset.lang === callLang) return;
        var wasRunning = running;
        finish('reset');
        callLang = b.dataset.lang; CALL = CALLS[callLang]; mark();
        if (wasRunning) start(); else empty();
      });
    }
    empty();
    finish('reset');
    return { start: start };
  })();
  // "Try a live demo" in the hero: scroll to the call and start it (the click allows audio).
  $$('[data-play-call]').forEach(function (a) {
    a.addEventListener('click', function () { if (callApi) setTimeout(function () { callApi.start(); }, 450); });
  });

  /* ═════════ 3. Talk to Aira (branching voice call) ═════════ */
  var IVR = {
    greet:    { say: 'Good afternoon, thanks for calling Prestige Properties! I\'m Aira. How can I help you today?', audio: 'ivr-greet',
                options: [['I\'d like to book a site visit', 'visit'], ['What are the prices?', 'price'], ['Can we talk in Hindi?', 'hindi'], ['I\'d like to talk to a person', 'transfer']] },
    visit:    { say: 'Of course! I have slots this Saturday at 10 AM and Sunday at 2 PM. Which works better for you?', audio: 'ivr-visit',
                options: [['Saturday, 10 AM', 'sat'], ['Sunday, 2 PM', 'sun'], ['Neither works for me', 'neither']] },
    sat:      { say: 'Done! You\'re booked for Saturday at 10 AM at our Noida project. I\'ve sent the location to your WhatsApp. Is there anything else I can help with?', audio: 'ivr-sat',
                outcome: 'Site visit booked: Saturday, 10 AM', options: [['What are the prices?', 'price'], ['No, that\'s all', 'bye']] },
    sun:      { say: 'Done! You\'re booked for Sunday at 2 PM at our Noida project. I\'ve sent the location to your WhatsApp. Is there anything else I can help with?', audio: 'ivr-sun',
                outcome: 'Site visit booked: Sunday, 2 PM', options: [['What are the prices?', 'price'], ['No, that\'s all', 'bye']] },
    neither:  { say: 'No problem. Our team also does weekday evenings. I\'ll have someone call you to fix a time that suits you. Is there anything else I can help with?', audio: 'ivr-neither',
                outcome: 'Callback requested to fix a visit time', options: [['What are the prices?', 'price'], ['No, that\'s all', 'bye']] },
    price:    { say: 'Our 2BHK homes start at ₹68 lakh, and 3BHK homes start at ₹92 lakh. Would you like to see them in person?', audio: 'ivr-price',
                options: [['Yes, book a visit', 'visit'], ['Send me the brochure', 'brochure'], ['No, that\'s all', 'bye']] },
    brochure: { say: 'Sure! I\'ve sent the brochure and floor plans to your WhatsApp. Is there anything else I can help with?', audio: 'ivr-brochure',
                outcome: 'Brochure sent on WhatsApp', options: [['Book a site visit', 'visit'], ['No, that\'s all', 'bye']] },
    transfer: { say: 'Of course. I\'m connecting you to our sales team now, and I\'ve shared our conversation with them, so you won\'t have to repeat yourself.', audio: 'ivr-transfer',
                outcome: 'Transferred to the sales team with context', end: 'Transferred to a person' },
    bye:      { say: 'Thanks for calling Prestige Properties. Have a lovely day!', audio: 'ivr-bye', end: 'Call completed' },
    hindi:    { say: 'Of course! Let me switch to Hindi.', audio: 'ivr-hindi', next: 'hiGreet', lang: 'Hindi' },
    hiGreet:  { say: 'जी बिल्कुल! आप साइट विज़िट बुक करना चाहेंगे, या कीमतों के बारे में जानना चाहेंगे?', tr: 'Of course! Would you like to book a site visit, or hear about prices?', audio: 'ivr-hi-greet',
                options: [['साइट विज़िट बुक करनी है', 'hiVisit', 'I want to book a site visit'], ['कीमत बताइए', 'hiPrice', 'Tell me the prices']] },
    hiVisit:  { say: 'ज़रूर! शनिवार सुबह दस बजे, या रविवार दोपहर दो बजे, आपके लिए कौन सा समय ठीक रहेगा?', tr: 'Sure! Saturday at 10 AM or Sunday at 2 PM, which time suits you?', audio: 'ivr-hi-visit',
                options: [['शनिवार, सुबह 10 बजे', 'hiDone', 'Saturday, 10 AM'], ['रविवार, दोपहर 2 बजे', 'hiDone', 'Sunday, 2 PM']] },
    hiDone:   { say: 'बहुत बढ़िया! आपकी विज़िट बुक हो गई है। लोकेशन मैंने आपके व्हाट्सऐप पर भेज दी है। धन्यवाद!', tr: 'Great! Your visit is booked. I\'ve sent the location to your WhatsApp. Thank you!', audio: 'ivr-hi-done',
                outcome: 'Site visit booked (in Hindi)', end: 'Call completed' },
    hiPrice:  { say: 'हमारे 2BHK घर ₹68 लाख से शुरू होते हैं। क्या आप इन्हें देखने आना चाहेंगे?', tr: 'Our 2BHK homes start at ₹68 lakh. Would you like to come and see them?', audio: 'ivr-hi-price',
                options: [['हाँ, विज़िट बुक करें', 'hiVisit', 'Yes, book a visit'], ['अभी नहीं', 'hiBye', 'Not now']] },
    hiBye:    { say: 'कोई बात नहीं! जब चाहें, हमें कॉल करें। धन्यवाद!', tr: 'No problem! Call us whenever you like. Thank you!', audio: 'ivr-hi-bye', end: 'Call completed' }
  };
  var ivr = $('#ivr');
  if (ivr) (function () {
    var log = $('.ivr-log', ivr), choices = $('.ivr-choices', ivr), stateEl = $('.ivr-state', ivr), timerEl = $('.ivr-timer', ivr),
        hint = $('.ivr-hint', ivr), callBtn = $('.ivr-call', ivr);
    var audio = new Audio(); audio.preload = 'auto';
    var on = false, t0 = 0, timer = null, token = 0, outcomes = [], langs = {}, turns = 0;
    var intro = log.innerHTML;
    function setState(s) { stateEl.textContent = s; }
    function line(who, text, trText) {
      var row = document.createElement('div');
      row.className = 'ivr-line ' + (who === 'AIRA' ? 'ai' : 'you');
      row.innerHTML = '<span class="ivr-who">' + who + '</span><span class="ivr-text">' + esc(text) + (trText ? '<span class="ivr-tr">' + esc(trText) + '</span>' : '') + '</span>';
      log.appendChild(row); log.scrollTop = log.scrollHeight;
    }
    function showChoices(opts) {
      choices.innerHTML = '';
      (opts || []).forEach(function (o) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'ivr-choice';
        b.innerHTML = esc(o[0]) + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '');
        b.addEventListener('click', function () { choose(o); });
        choices.appendChild(b);
      });
      hint.hidden = !(opts && opts.length);
    }
    function say(key) {
      var node = IVR[key], my = token;
      if (node.lang) langs[node.lang] = 1;
      if (/^hi/.test(key)) langs.Hindi = 1;
      if (node.outcome) outcomes.push(node.outcome);
      line('AIRA', node.say, node.tr);
      showChoices([]);
      ivr.classList.add('speaking'); setState('Aira is speaking…');
      audio.src = AUDIO + node.audio + '.mp3';
      var after = function () {
        if (my !== token) return;
        ivr.classList.remove('speaking');
        if (node.next) return say(node.next);
        if (node.end) return end(node.end);
        setState('Listening… pick a reply');
        showChoices(node.options);
      };
      audio.onended = after;
      audio.play().catch(function () { setTimeout(after, 1500); });
    }
    function choose(o) {
      if (!on) return;
      turns++;
      line('YOU', o[0], o[2]);
      A.track('demo', 'Talk to Aira: "' + (o[2] || o[0]) + '"');
      showChoices([]);
      setTimeout(function () { if (on) say(o[1]); }, 350);
    }
    function start() {
      tried('ivr');
      claimAudio(stopIvr);
      token++; on = true; outcomes = []; langs = { English: 1 }; turns = 0;
      log.innerHTML = ''; ivr.classList.add('on');
      callBtn.textContent = 'End call'; callBtn.classList.add('end');
      t0 = Date.now(); clearInterval(timer);
      timer = setInterval(function () { timerEl.textContent = mmss((Date.now() - t0) / 1000); }, 250);
      setState('Ringing…');
      A.track('demo', 'Started a call with Aira');
      setTimeout(function () { if (on) say('greet'); }, 900);
    }
    function end(reason) {
      if (!on) return;
      on = false; token++; audio.pause(); clearInterval(timer);
      ivr.classList.remove('on', 'speaking');
      showChoices([]); setState(reason || 'Call ended');
      callBtn.textContent = 'Call Aira again'; callBtn.classList.remove('end');
      var sum = document.createElement('div'); sum.className = 'ivr-summary';
      sum.innerHTML = '<h4>Call summary · sent to your CRM</h4><dl>' +
        '<dt>Duration</dt><dd>' + mmss((Date.now() - t0) / 1000) + '</dd>' +
        '<dt>Language</dt><dd>' + Object.keys(langs).join(' → ') + '</dd>' +
        '<dt>Outcome</dt><dd>' + esc(outcomes.length ? outcomes.join('; ') : (reason || 'Call ended')) + '</dd>' +
        '<dt>Next step</dt><dd>' + (outcomes.some(function (o) { return /booked/i.test(o); }) ? 'Reminder sent the day before the visit' : outcomes.length ? 'Sales team follows up' : 'None') + '</dd></dl>';
      log.appendChild(sum); log.scrollTop = log.scrollHeight;
      A.track('demo', 'Talk to Aira ended: ' + (outcomes.join('; ') || reason || 'no outcome'));
    }
    var stopIvr = registerStopper(function () { if (on) end('Call ended'); });
    callBtn.addEventListener('click', function () {
      if (on) return end('You ended the call');
      if (allowed('Talk to Aira', start)) start();
    });
    showChoices([]);
    log.innerHTML = intro;
  })();

  /* ═════════ 4. Use-case tabs ═════════ */
  window.showTab = function (id, btn) {
    $$('.use-tab').forEach(function (t) { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
    $$('.use-panel').forEach(function (p) { p.classList.remove('active'); });
    btn.classList.add('active'); btn.setAttribute('aria-selected', 'true');
    $('#tab-' + id).classList.add('active');
    A.track('demo', 'Opened use case: ' + btn.textContent.trim());
  };

  /* ═════════ 5. Support chat demo (Zara) ═════════ */
  var ucBody = $('#usecase-chat'), ucInput = $('#uc-chat-input'), ucChips = $('#uc-chips');
  if (ucBody) (function () {
    var await_ = null, lastOrder = '4821', busy = false;
    var DEFAULT_CHIPS = ['Where\'s my order?', 'I want a refund', 'Do you deliver to Pune?', 'Talk to a human'];
    function row(who, html) {
      var r = document.createElement('div');
      r.className = 'chat-row' + (who === 'user' ? ' user' : '');
      r.innerHTML = who === 'user' ? '<div class="ca usr">U</div><div class="cb usr">' + html + '</div>' : '<div class="ca bot">Z</div><div class="cb bot">' + html + '</div>';
      ucBody.appendChild(r); ucBody.scrollTop = ucBody.scrollHeight;
    }
    function chips(list) {
      ucChips.innerHTML = '';
      (list || []).forEach(function (c) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'demo-chip'; b.textContent = c;
        b.addEventListener('click', function () { send(c); });
        ucChips.appendChild(b);
      });
    }
    function reply(html, next) {
      busy = true; chips([]);
      var t = document.createElement('div'); t.className = 'chat-row';
      t.innerHTML = '<div class="ca bot">Z</div><div class="typing-ind"><div class="td"></div><div class="td"></div><div class="td"></div></div>';
      ucBody.appendChild(t); ucBody.scrollTop = ucBody.scrollHeight;
      setTimeout(function () { t.remove(); row('bot', html); chips(next || DEFAULT_CHIPS); busy = false; }, 700 + Math.min(900, html.length * 6));
    }
    function orderNo(text) { var m = text.match(/\d{3,8}/); return m ? m[0] : null; }
    function answer(text) {
      var l = text.toLowerCase();
      if (await_ === 'order') {
        var n = orderNo(text);
        if (!n) return reply('I couldn\'t spot an order number. It\'s the number in your confirmation email, like <b>#4821</b>.', ['#4821']);
        await_ = null; lastOrder = n;
        return reply('📦 Order <b>#' + n + '</b> shipped yesterday and is <b>out for delivery</b>. It should arrive by 6 PM today.', ['Change delivery address', 'Thanks!']);
      }
      if (await_ === 'refund') {
        var r = orderNo(text);
        if (!r) return reply('Which order is the refund for? Share the order number, like <b>#4821</b>.', ['#4821']);
        await_ = null; lastOrder = r;
        return reply('✅ Refund started for order <b>#' + r + '</b>. <b>₹1,499</b> will go back to your original payment method within 5–7 business days. You\'ll get an SMS confirmation.', ['Thanks!', 'Where\'s my order?']);
      }
      if (await_ === 'address') {
        await_ = null;
        return reply('Done! Order <b>#' + lastOrder + '</b> will now be delivered to:<br><b>' + esc(text) + '</b>', ['Thanks!']);
      }
      if (/refund|return|money back|cancel/.test(l)) { await_ = 'refund'; return reply('I can help with that. Refunds go back to your original payment method within 5–7 business days. Which order is it for?', ['#4821']); }
      if (/address|change delivery|deliver to another/.test(l)) { await_ = 'address'; return reply('Sure! Please type the new delivery address.'); }
      if (/order|track|where|delivery status|shipped|arriv/.test(l)) { await_ = 'order'; return reply('Sure! Please share your order number, like <b>#4821</b>.', ['#4821']); }
      if (/deliver|shipping|pincode|pin code|pune|city|cod|cash on/.test(l)) return reply('Yes, we deliver across India, including Pune. Standard delivery takes 2–4 days, and express is next-day in metro cities. Cash on delivery is available too.');
      if (/human|agent|person|someone|call me|executive/.test(l)) return reply('Connecting you to a human agent… 🙋<br><span style="color:var(--ink3);font-size:12px">In the real product, your team gets the full chat, so the customer never repeats themselves.</span>');
      if (/price|cost|plan|aixent/.test(l)) return reply('This is a demo store. For Aixent\'s own plans, they start at ₹15,000/month. <a href="pricing">See pricing</a>.');
      if (/^(hi|hello|hey|namaste)\b/.test(l)) return reply('Hi! I\'m Zara from NovaMart. I can track orders, process refunds and answer delivery questions. What do you need?');
      if (/thank|thanks|great|ok|perfect/.test(l)) return reply('Happy to help! Anything else? 😊');
      return reply('I can help with orders, refunds, returns and delivery. Try asking <b>"Where\'s my order?"</b>');
    }
    function send(text) {
      text = (text || '').trim(); if (!text || busy) return;
      if (!allowed('the support chat', function () { send(text); })) return;
      tried('chat');
      var preset = $$('.demo-chip', ucChips).some(function (b) { return b.textContent === text; });
      row('user', esc(text));
      A.track('demo', 'Support chat demo: ' + (preset ? '"' + text + '"' : '(typed a message)'));
      answer(text);
    }
    window.sendUCChat = function () { var v = ucInput.value; ucInput.value = ''; send(v); };
    chips(DEFAULT_CHIPS);
  })();

  /* ═════════ 6. Outreach sequence generator ═════════ */
  var INDUSTRY = {
    saas:       { label: 'SaaS', people: 'SaaS teams', short: 'support load', pain: 'see support tickets grow faster than the team that answers them', outcome: 'answer routine tickets instantly and hand the tricky ones to your team with full context' },
    ecommerce:  { label: 'e-commerce', people: 'D2C and e-commerce brands', short: 'order queries', pain: 'spend most of their support time on "where is my order?" and returns', outcome: 'handle order tracking, returns and delivery questions on WhatsApp and chat, 24/7' },
    realestate: { label: 'real estate', people: 'developers and brokers', short: 'missed enquiry calls', pain: 'lose site visits because enquiry calls come in after hours', outcome: 'answer every enquiry call, qualify the buyer and book site visits straight into your calendar' },
    finance:    { label: 'financial services', people: 'lending and insurance teams', short: 'lead response time', pain: 'lose leads because callbacks take hours, not minutes', outcome: 'call new leads back in seconds, qualify them and book a slot with your advisors' },
    education:  { label: 'education', people: 'education and coaching businesses', short: 'admission enquiries', pain: 'struggle to follow up on every admission enquiry during peak season', outcome: 'follow up on every enquiry by call, WhatsApp and email, and book counselling sessions' },
    healthcare: { label: 'healthcare', people: 'clinics and hospitals', short: 'appointment calls', pain: 'keep patients on hold just to book or move an appointment', outcome: 'book, move and confirm appointments by phone or WhatsApp, in English and Hindi' }
  };
  var seqForm = $('#seqForm');
  if (seqForm) (function () {
    var out = $('#seqOut'), replyBox = $('#seqReply'), thread = $('#seqThread');
    var cur = null, writing = 0;
    function emails(v) {
      var ind = INDUSTRY[v.industry];
      return [
        { day: 'Day 1 · Intro email', subj: 'Quick question about ' + v.company + '\'s ' + ind.short,
          body: 'Hi ' + v.first + ', most ' + ind.people + ' we talk to ' + ind.pain + '. Aixent\'s AI agents ' + ind.outcome + ', and they go live in about 5 days with no engineering work. Worth a 10-minute look?' },
        { day: 'Day 3 · Follow-up', subj: 'Re: ' + ind.short + ' at ' + v.company,
          body: 'Hi ' + v.first + ', just bumping this up. Happy to show you a 10-minute demo of an agent built for ' + ind.label + ' teams like ' + v.company + '. Would Thursday or Friday work?' },
        { day: 'Day 7 · Breakup', subj: 'Closing the loop',
          body: 'Hi ' + v.first + ', I\'ll stop filling your inbox. If ' + ind.short + ' becomes a priority at ' + v.company + ', I\'m one message away.' }
      ];
    }
    function typeInto(el, text, my) {
      return new Promise(function (resolve) {
        var i = 0;
        (function step() {
          if (my !== writing) return resolve();
          i = Math.min(text.length, i + 3);
          el.textContent = text.slice(0, i);
          if (i < text.length) setTimeout(step, 14); else resolve();
        })();
      });
    }
    seqForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!allowed('the outreach agent', function () { seqForm.requestSubmit ? seqForm.requestSubmit() : seqForm.dispatchEvent(new Event('submit', { cancelable: true })); })) return;
      tried('outreach');
      var fd = new FormData(seqForm);
      cur = { first: (fd.get('first') || '').trim().slice(0, 40) || 'there', company: (fd.get('company') || '').trim().slice(0, 60) || 'your company', industry: fd.get('industry') };
      var my = ++writing, list = emails(cur);
      A.track('demo', 'Generated an outreach sequence (' + INDUSTRY[cur.industry].label + ')');
      out.innerHTML = list.map(function () {
        return '<div class="email-card"><div class="email-day"></div><div class="email-subj"></div><div class="email-prev"></div></div>';
      }).join('');
      replyBox.hidden = true; thread.innerHTML = '';
      var cards = $$('.email-card', out);
      list.reduce(function (p, m, i) {
        return p.then(function () {
          if (my !== writing) return;
          var c = cards[i]; c.classList.add('writing');
          $('.email-day', c).textContent = m.day;
          $('.email-subj', c).textContent = m.subj;
          return typeInto($('.email-prev', c), m.body, my).then(function () { c.classList.remove('writing'); return wait(150); });
        });
      }, Promise.resolve()).then(function () { if (my === writing) replyBox.hidden = false; });
    });
    var REPLIES = {
      yes:   { them: 'Sounds interesting. Tell me more.',
               agent: function (v) { return 'Great to hear, ' + v.first + '! I can walk you through it in 10 minutes. Does Thursday 4 PM or Friday 11 AM work for you?'; },
               action: '📅 Meeting slots offered · lead marked Hot in your CRM' },
      later: { them: 'Not right now. Maybe next quarter.',
               agent: function (v) { return 'Totally understand, ' + v.first + '. I\'ll check back next quarter. Meanwhile, I\'ll send a short example of how ' + INDUSTRY[v.industry].label + ' teams use it, no reply needed.'; },
               action: '⏰ Follow-up scheduled for next quarter · sequence paused' },
      stop:  { them: 'Who is this? Please stop emailing me.',
               agent: function (v) { return 'Sorry for the interruption, ' + v.first + '. I\'ve removed you from our list and you won\'t hear from us again.'; },
               action: '🚫 Unsubscribed · all future emails cancelled' }
    };
    $$('[data-reply]', replyBox).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!cur) return;
        var r = REPLIES[b.getAttribute('data-reply')];
        A.track('demo', 'Outreach demo reply: ' + r.them);
        thread.innerHTML = '<div class="seq-msg them"><b>' + esc(cur.first) + ' replied</b>' + esc(r.them) + '</div>';
        setTimeout(function () {
          thread.insertAdjacentHTML('beforeend', '<div class="seq-msg agent"><b>Vivek (AI) answered in 40 seconds</b>' + esc(r.agent(cur)) + '</div>');
          setTimeout(function () { thread.insertAdjacentHTML('beforeend', '<div class="seq-action">' + r.action + '</div>'); }, 500);
        }, 700);
      });
    });
  })();

  /* ═════════ 7. WhatsApp demo ═════════ */
  var waBody = $('#waBody');
  if (waBody) (function () {
    var quick = $('#waQuick'), form = $('#waForm'), input = $('#waInput'), st = $('#waStatus');
    var await_ = null, busy = false, lastTick = null;
    var START = ['📦 Track my order', '🏠 Change address', '↩️ Return an item', '🙋 Talk to support'];
    function msg(dir, text) {
      var m = document.createElement('div');
      m.className = 'wa-msg ' + dir;
      m.innerHTML = esc(text) + '<div class="wa-time">' + clock() + (dir === 'out' ? ' <span class="wa-tick">✓✓</span>' : '') + '</div>';
      waBody.appendChild(m); waBody.scrollTop = waBody.scrollHeight;
      if (dir === 'out') lastTick = m.querySelector('.wa-tick');
    }
    function buttons(list) {
      quick.innerHTML = '';
      (list || []).forEach(function (q) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'wa-btn'; b.textContent = q;
        b.addEventListener('click', function () { send(q); });
        quick.appendChild(b);
      });
    }
    function bot(text, next) {
      busy = true; buttons([]);
      setTimeout(function () { if (lastTick) lastTick.classList.add('read'); }, 350);
      setTimeout(function () {
        st.textContent = 'typing…';
        var t = document.createElement('div'); t.className = 'wa-typing'; t.innerHTML = '<i></i><i></i><i></i>';
        waBody.appendChild(t); waBody.scrollTop = waBody.scrollHeight;
        setTimeout(function () { t.remove(); st.textContent = 'online'; msg('in', text); buttons(next || START); busy = false; }, 800 + Math.min(900, text.length * 5));
      }, 450);
    }
    function answer(text) {
      var l = text.toLowerCase().replace(/^[^\w#]+/, '');
      if (await_ === 'order') {
        var n = (text.match(/\d{3,8}/) || [])[0];
        if (!n) return bot('Please send the order number from your confirmation message, like #4821.', ['#4821']);
        await_ = null;
        return bot('📦 Order #' + n + ' is out for delivery!\nArriving by 6 PM today.\nTrack it here: track.link/' + n, ['🏠 Change address', 'Thanks 👍']);
      }
      if (await_ === 'address') {
        await_ = null;
        return bot('✅ Done! Your order will now be delivered to:\n' + text.slice(0, 160), ['📦 Track my order', 'Thanks 👍']);
      }
      if (await_ === 'return') {
        await_ = null;
        var item = /earbud|4790/.test(l) ? ['Wireless earbuds', '2,299'] : ['Blue sneakers', '1,499'];
        return bot('✅ Return pickup booked for tomorrow, 10 AM–1 PM, for your ' + item[0] + '.\nYour refund of ₹' + item[1] + ' will be processed within 5–7 days of pickup.', ['📦 Track my order', 'Thanks 👍']);
      }
      if (/track|where|order|status|deliver(y|ed)? (status|update)/.test(l)) { await_ = 'order'; return bot('Sure! Please share your order number.', ['#4821']); }
      if (/address|change|location/.test(l)) { await_ = 'address'; return bot('Sure! Please send the new delivery address.'); }
      if (/return|refund|exchange|replace/.test(l)) { await_ = 'return'; return bot('Which item would you like to return?', ['Blue sneakers (#4821)', 'Wireless earbuds (#4790)']); }
      if (/support|human|agent|person|talk/.test(l)) return bot('Connecting you to our support team 🙋\nAverage wait: 2 minutes. They can see this chat, so no need to repeat anything.');
      if (/thank|ok|great|👍/.test(l)) return bot('Happy to help! 😊 Anything else?');
      if (/^(hi|hello|hey|namaste)/.test(l)) return bot('Hi! 👋 I\'m Kiran from NovaMart. How can I help you today?');
      return bot('I can help with order tracking, address changes and returns. Pick an option below 👇');
    }
    function send(text) {
      text = (text || '').trim(); if (!text || busy) return;
      if (!allowed('the WhatsApp agent', function () { send(text); })) return;
      tried('whatsapp');
      var preset = $$('.wa-btn', quick).some(function (b) { return b.textContent === text; });
      msg('out', text);
      A.track('demo', 'WhatsApp demo: ' + (preset ? '"' + text + '"' : '(typed a message)'));
      answer(text);
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; send(v); });
    msg('in', 'Hi 👋 I\'m Kiran from NovaMart. How can I help you today?');
    buttons(START);
  })();

  /* ═════════ 8. Demo request form ═════════ */
  var demoForm = $('#demoForm');
  if (demoForm) (function () {
    var status = $('#dfStatus');
    $$('a[data-interest],a[data-plan]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (a.dataset.interest) $('#dfInterest').value = a.dataset.interest;
        if (a.dataset.plan) $('#dfPlan').value = a.dataset.plan;
        A.track('click', a.textContent.trim() + (a.dataset.plan ? ' (' + a.dataset.plan + ' plan)' : ''));
      });
    });
    var started = false;
    demoForm.addEventListener('input', function () { if (!started) { started = true; A.track('form', 'Started the demo form'); } });
    demoForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!demoForm.reportValidity()) return;
      var data = Object.fromEntries(new FormData(demoForm));
      if (data._honey) return;
      delete data._honey;
      var btn = $('.df-submit', demoForm), label = $('span', btn);
      btn.disabled = true; label.textContent = 'Sending…';
      status.className = 'df-status'; status.textContent = '';
      var fields = {
        name: data.name, email: data.email, company: data.company, phone: data.phone || '-',
        'Interested in': data.interest, 'Plan clicked': data.plan, 'Message': data.message || '-'
      };
      A.sendLead('New demo request: ' + data.name + ' (' + data.company + ')', fields, {
        autoresponse: 'Thanks for booking a demo with Aixent! We\'ve got your request and will reach out within 24 hours to schedule it.'
      }).then(function (res) {
        if (res.ok) {
          var done = $('#dfDone');
          demoForm.hidden = true; done.hidden = false;
          done.focus({ preventScroll: true });
          $('#cta').scrollLeft = 0;
          A.track('form', 'Submitted the demo form');
          return;
        }
        status.className = 'df-status err';
        status.innerHTML = 'We couldn\'t send your request. <a id="dfMail">Email it to us instead →</a>';
        $('#dfMail').href = A.mailto('Demo request: ' + data.company, fields);
        btn.disabled = false; label.textContent = 'Try again';
      });
    });
  })();

  // For the dashboard: the voice list, and a way to silence every demo when switching views.
  A.voices = avatars;
  A.voiceSummary = summary;
  A.stopDemos = function () { claimAudio(null); };
  A.claimAudio = function (stopper) { if (stopOthers.indexOf(stopper) < 0) registerStopper(stopper); claimAudio(stopper); };

  /* ═════════ 9. Scroll reveal ═════════ */
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
    }, { threshold: 0.08 });
    $$('.reveal').forEach(function (el) { obs.observe(el); });
  } else $$('.reveal').forEach(function (el) { el.classList.add('visible'); });
})();
