/* Aixent workspace (/app): routing, checklist, agent builder, expert booking, plans and account. */
(function () {
  'use strict';
  var A = window.Aixent || {};
  var C = window.AIXENT_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = A.esc || function (s) { return String(s); };
  var inr = function (n) { return '₹' + Math.round(n).toLocaleString('en-IN'); };

  var user = A.auth && A.auth.user();
  if (!user) {
    if (A.skipReport) A.skipReport();
    location.replace('login?next=' + encodeURIComponent('app' + location.hash));
    return;
  }
  var app = $('#app');
  app.hidden = false;

  /* ── user details ── */
  function fillUser() {
    user = A.auth.user() || user;
    var initials = user.name.split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
    $('[data-user-btn]').textContent = initials;
    $$('[data-user-full]').forEach(function (e) { e.textContent = user.name; });
    $$('[data-user-email]').forEach(function (e) { e.textContent = user.email; });
    $$('[data-company]').forEach(function (e) { e.textContent = (user.company || user.name.split(' ')[0] + '\'s') + ' workspace'; });
    $$('[data-plan-label]').forEach(function (e) { e.textContent = user.plan || 'Free workspace'; });
    var h = new Date().getHours();
    $$('[data-greeting]').forEach(function (e) { e.textContent = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; });
  }
  fillUser();
  A.auth.onChange(function () { fillUser(); renderProgress(); });

  /* ── checklist & progress ── */
  var STEPS = [
    ['call', 'Listen to a sample call', 'Hear Aira book a site visit', '#call'],
    ['ivr', 'Talk to Aira yourself', 'Pick your replies, try Hindi', '#ivr'],
    ['chat', 'Try the support chat', 'Track an order, ask for a refund', '#chat'],
    ['whatsapp', 'Try the WhatsApp agent', 'Change a delivery address', '#whatsapp'],
    ['outreach', 'Write an outreach sequence', 'For any prospect and industry', '#outreach'],
    ['voices', 'Hear the voice library', A.voiceSummary ? A.voiceSummary.n + ' voices in ' + A.voiceSummary.langs + ' languages' : 'Indian English, Hindi and more', '#voices'],
    ['builder', 'Build your draft agent', 'Name, voice, greeting, FAQs', '#builder'],
    ['expert', 'Book a call with an expert', 'Free, 30 minutes', '#expert']
  ];
  var DEMOS = ['call', 'ivr', 'chat', 'whatsapp', 'outreach', 'voices'];
  function renderProgress() {
    var w = A.workspace.get(), d = w.done || {};
    var n = STEPS.filter(function (s) { return d[s[0]]; }).length;
    $('[data-checklist]').innerHTML = STEPS.map(function (s) {
      return '<li class="' + (d[s[0]] ? 'done' : '') + '"><a href="' + s[3] + '"><span class="ck">' + (d[s[0]] ? '✓' : '') + '</span><span><b>' + s[1] + '</b><small>' + s[2] + '</small></span><span class="go">' + (d[s[0]] ? 'Done' : 'Start →') + '</span></a></li>';
    }).join('');
    $('[data-progress]').textContent = n + '/' + STEPS.length;
    $('[data-ring]').style.setProperty('--v', Math.round(n / STEPS.length * 100));
    $('[data-stat="demos"]').textContent = DEMOS.filter(function (k) { return d[k]; }).length + '/6';
    $('[data-stat="drafts"]').textContent = (w.drafts || 0);
    $('[data-stat="plan"]').textContent = (user.plan || 'Free').replace(' workspace', '').replace(/ \(.*\)/, '');
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('done', !!d[a.getAttribute('data-nav')]); });
  }
  renderProgress();

  /* ── routing ── */
  var TITLES = { home: 'Home', call: 'Sample call', ivr: 'Talk to Aira', chat: 'Support chat', whatsapp: 'WhatsApp agent', outreach: 'Outreach agent', voices: 'Voice library', builder: 'Agent builder', expert: 'Talk to an expert', plans: 'Plans & billing', account: 'Account' };
  var current = null;
  function route() {
    var raw = location.hash.slice(1), parts = raw.split('='), view = parts[0] || 'home', arg = decodeURIComponent(parts[1] || '');
    if (!TITLES[view]) view = 'home';
    if (A.stopDemos) A.stopDemos();
    if (window.speechSynthesis) speechSynthesis.cancel();
    $$('[data-view]').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== view; });
    $$('[data-nav]').forEach(function (a) { var on = a.getAttribute('data-nav') === view; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('[data-view-title]').textContent = TITLES[view];
    document.title = TITLES[view] + ' — Aixent workspace';
    app.classList.remove('side-open');
    closeMenu();
    if (view !== current) { window.scrollTo(0, 0); if (A.track) A.track('demo', 'Dashboard: opened ' + TITLES[view]); }
    current = view;
    if (view === 'plans') showPlans(arg);
    if (view === 'expert' && arg) preselectTopic(arg);
    if (view === 'home') renderProgress();
  }
  addEventListener('hashchange', route);

  /* ── chrome: drawer, user menu, logout ── */
  $('[data-side-open]').addEventListener('click', function () { app.classList.add('side-open'); });
  $('[data-side-close]').addEventListener('click', function () { app.classList.remove('side-open'); });
  var ubtn = $('[data-user-btn]'), umenu = $('[data-user-menu]');
  function closeMenu() { umenu.hidden = true; ubtn.setAttribute('aria-expanded', 'false'); }
  ubtn.addEventListener('click', function (e) { e.stopPropagation(); umenu.hidden = !umenu.hidden; ubtn.setAttribute('aria-expanded', String(!umenu.hidden)); });
  document.addEventListener('click', function (e) { if (!e.target.closest('[data-user-menu]')) closeMenu(); });
  $$('[data-logout]').forEach(function (b) { b.addEventListener('click', function () { A.auth.signOut(); if (A.skipReport) A.skipReport(); location.href = './'; }); });

  /* ═════════ Agent builder ═════════ */
  var TEMPLATES = {
    'Real estate': [['What is the price of a 2BHK?', 'Our 2BHK homes start at ₹68 lakhs. Would you like to book a site visit?'], ['Can I visit this weekend?', 'Yes! Saturday and Sunday visits run from 10 AM to 6 PM. Which day suits you?'], ['Do you help with home loans?', 'Yes, we work with leading banks and can connect you with a loan advisor.']],
    'Healthcare & clinics': [['What are your clinic timings?', 'We are open Monday to Saturday, 9 AM to 8 PM.'], ['Can I book an appointment?', 'Of course. Which doctor and which day would you like?'], ['What is the consultation fee?', 'A consultation is ₹500, and follow-ups within 7 days are free.']],
    'Education': [['When do admissions close?', 'Admissions for the next batch close on the 30th. Shall I book a counselling call?'], ['What are the fees?', 'The full course fee is ₹45,000, with easy EMI options.'], ['Is there a free demo class?', 'Yes, free demo classes run every Saturday at 11 AM.']],
    'E-commerce & D2C': [['Where is my order?', 'Share your order number and I will check the latest status.'], ['How do I return an item?', 'Returns are free within 7 days. I can start one for you right now.'], ['Do you offer cash on delivery?', 'Yes, cash on delivery is available on orders up to ₹5,000.']],
    'Financial services': [['What is the interest rate?', 'Personal loan rates start at 11% a year, depending on your profile.'], ['What documents do I need?', 'PAN, Aadhaar, 3 months of salary slips and bank statements.'], ['How fast is approval?', 'Most applications get a decision within 48 hours.']],
    'SaaS & tech': [['Do you have a free trial?', 'Yes, a 14-day free trial with every feature.'], ['Can I get a demo?', 'Sure! Pick a time and our team will show you around.'], ['Do you integrate with HubSpot?', 'Yes, HubSpot and Zoho integrations are built in.']],
    'Other': [['What are your hours?', 'We are open Monday to Saturday, 10 AM to 7 PM.'], ['How do I place an order?', 'I can take your order right here. What would you like?'], ['Can I speak to someone?', 'Of course, I will connect you with our team.']]
  };
  var bf = $('#builderForm');
  var allVoices = A.voices || [{ id: 'aira', emoji: '👩‍💼', name: 'Aira', label: 'EN', src: 'avatar-aira' }];
  var voices = allVoices;
  // with the full voice library, offer the voices that suit the agent's language
  var LANG_GROUPS = { English: ['en-in', 'en-south'], Hindi: ['hi', 'hi-dialect'], Hinglish: ['hi', 'hi-dialect', 'en-in'] };
  function renderVoices(keep) {
    var g = LANG_GROUPS[val('lang')], cur = keep || val('voice');
    voices = g && allVoices[0].group ? allVoices.filter(function (v) { return g.indexOf(v.group) >= 0; }) : allVoices;
    if (!voices.length) voices = allVoices;
    if (!voices.some(function (v) { return v.id === cur; })) cur = voices[0].id;
    $('[data-voices]').innerHTML = voices.map(function (v) {
      return '<label><input type="radio" name="voice" value="' + v.id + '"' + (v.id === cur ? ' checked' : '') + '><span class="vp"><i>' + v.emoji + '</i><b>' + esc(v.name) + '</b><small>' + esc(v.label || v.lang) + '</small></span></label>';
    }).join('');
  }
  renderVoices();
  function faqRows(list) {
    $('[data-faqs]').innerHTML = list.map(function (qa, i) {
      return '<div class="faq-row"><input class="ci" name="q' + i + '" value="' + esc(qa[0]) + '" placeholder="Question" aria-label="Question ' + (i + 1) + '"><input class="ci" name="a' + i + '" value="' + esc(qa[1]) + '" placeholder="Answer" aria-label="Answer ' + (i + 1) + '"></div>';
    }).join('');
  }
  var greetingEdited = false, faqsEdited = false;
  function val(n) { var el = bf.elements.namedItem(n); if (!el) return ''; if (el.length !== undefined && el.tagName !== 'SELECT') { var c = $$('input[name="' + n + '"]:checked', bf)[0]; return c ? c.value : ''; } return el.value.trim(); }
  function voiceObj() { var id = val('voice'); return voices.filter(function (v) { return v.id === id; })[0] || voices[0]; }
  function greetingFor() {
    var a = val('agent') || 'Aira', b = val('business') || 'our company', l = val('lang'), ch = val('channel');
    if (l === 'Hindi') return 'नमस्ते! ' + b + ' में आपका स्वागत है। मैं ' + a + ' हूँ। बताइए, मैं आपकी कैसे मदद करूँ?';
    if (l === 'Hinglish') return 'Hi! ' + b + ' mein aapka swagat hai. Main ' + a + ' hoon, bataiye main aapki kaise help karun?';
    return (ch === 'Voice calls' ? 'Thanks for calling ' : 'Hi, welcome to ') + b + '! I\'m ' + a + '. How can I help you today?';
  }
  function faqs() { var out = []; for (var i = 0; i < 3; i++) { var q = val('q' + i), a = val('a' + i); if (q && a) out.push([q, a]); } return out; }
  function draft() {
    return { agent: val('agent'), business: val('business'), industry: val('industry'), channel: val('channel'), lang: val('lang'), voice: voiceObj().name, voiceId: voiceObj().id, goal: val('goal'), greeting: val('greeting'), faqs: faqs(), handoff: val('handoff') };
  }
  var log = $('[data-p-log]');
  function bubble(who, text) {
    var b = document.createElement('div'); b.className = 'bub ' + (who === 'me' ? 'me' : 'ai');
    b.innerHTML = '<span class="who">' + (who === 'me' ? 'YOU' : esc((val('agent') || 'AGENT').toUpperCase())) + '</span>' + esc(text);
    log.appendChild(b); log.scrollTop = log.scrollHeight;
  }
  function resetChat() { log.innerHTML = ''; bubble('ai', val('greeting') || greetingFor()); }
  function preview() {
    var v = voiceObj();
    $('[data-p-emoji]').textContent = v.emoji;
    $('[data-p-name]').textContent = val('agent') || 'Your agent';
    $('[data-p-biz]').textContent = val('business') || 'Your company';
    $('[data-p-chan]').textContent = ({ 'Voice calls': 'VOICE', 'Website chat': 'CHAT', 'WhatsApp': 'WHATSAPP', 'Sales outreach': 'OUTREACH' })[val('channel')] || 'VOICE';
    if (!greetingEdited) bf.greeting.value = greetingFor();
    var first = $('.bub.ai', log);
    if (first && log.children.length === 1) first.lastChild.textContent = val('greeting');
  }
  var STOP = { the: 1, and: 1, you: 1, your: 1, are: 1, what: 1, how: 1, can: 1, for: 1, with: 1, this: 1, that: 1, have: 1, does: 1, do: 1, is: 1, a: 1, i: 1, my: 1, me: 1, to: 1, of: 1, in: 1, it: 1, be: 1 };
  function toks(s) { return s.toLowerCase().replace(/[^a-z0-9\u0900-\u097f\s]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2 && !STOP[w]; }); }
  function answer(q) {
    var l = val('lang');
    if (/^(hi|hello|hey|namaste|hii)\b/i.test(q)) return l === 'Hindi' ? 'नमस्ते! बताइए, मैं आपकी कैसे मदद करूँ?' : 'Hello! How can I help you today?';
    if (/human|person|someone|agent|manager|call me|baat/i.test(q)) return l === 'Hindi' ? 'ज़रूर, मैं आपको हमारी टीम से जोड़ रही हूँ। वे यह पूरी बातचीत देख सकेंगे।' : 'Sure, I\'ll connect you with the team now. They\'ll see this whole conversation, so you won\'t need to repeat anything.';
    var qt = toks(q), best = null, score = 0;
    faqs().forEach(function (qa) {
      var ft = toks(qa[0] + ' ' + qa[1]), s = 0;
      qt.forEach(function (w) { if (ft.some(function (f) { return f === w || (w.length > 4 && f.indexOf(w.slice(0, 5)) === 0); })) s++; });
      if (s > score) { score = s; best = qa; }
    });
    if (best && score >= 1) return best[1];
    return l === 'Hindi' ? 'अच्छा सवाल है! मैं टीम से पूछकर आपको बताती हूँ। क्या मैं आपका नंबर ले सकती हूँ?' : 'Good question! I\'ll check with the team and get back to you. Can I take your number?';
  }
  $('[data-p-form]').addEventListener('submit', function (e) {
    e.preventDefault();
    var q = this.q.value.trim(); if (!q) return;
    this.q.value = '';
    bubble('me', q);
    var typing = document.createElement('div'); typing.className = 'typing-ind'; typing.innerHTML = '<span class="td"></span><span class="td"></span><span class="td"></span>';
    log.appendChild(typing); log.scrollTop = log.scrollHeight;
    setTimeout(function () { typing.remove(); bubble('ai', answer(q)); }, 650);
    if (A.track) A.track('demo', 'Agent builder: tested the agent');
  });
  $('[data-reset-chat]').addEventListener('click', resetChat);
  var sample = new Audio(); sample.preload = 'none';
  var stopSample = function () { sample.pause(); };
  bf.addEventListener('change', function (e) {
    if (e.target.name === 'industry' && !faqsEdited) faqRows(TEMPLATES[val('industry')] || TEMPLATES.Other);
    if (e.target.name === 'lang') renderVoices();
    if (e.target.name === 'voice') {
      if (A.claimAudio) A.claimAudio(stopSample);
      sample.src = 'assets/audio/' + voiceObj().src + '.mp3'; sample.play().catch(function () { /* blocked or cancelled */ });
    }
    preview();
  });
  bf.addEventListener('input', function (e) {
    if (e.target.name === 'greeting') greetingEdited = true;
    if (/^[qa]\d$/.test(e.target.name)) faqsEdited = true;
    preview();
  });
  $('[data-speak]').addEventListener('click', function () {
    var text = val('greeting') || greetingFor(), l = val('lang');
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { if (A.claimAudio) A.claimAudio(stopSample); sample.src = 'assets/audio/' + voiceObj().src + '.mp3'; sample.play().catch(function () {}); return; }
    if (A.stopDemos) A.stopDemos();
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text), want = l === 'Hindi' ? 'hi' : 'en';
    u.lang = l === 'Hindi' ? 'hi-IN' : 'en-IN'; u.rate = 1;
    var vs = speechSynthesis.getVoices().filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(want) === 0; });
    var pick = vs.filter(function (v) { return /IN/.test(v.lang); })[0] || vs[0];
    if (pick) u.voice = pick;
    speechSynthesis.speak(u);
    if (A.track) A.track('demo', 'Agent builder: heard the greeting');
  });
  function loadDraft() {
    var d = A.workspace.get().draft;
    bf.business.value = (d && d.business) || user.company || '';
    if (d) {
      bf.agent.value = d.agent || 'Aira';
      bf.industry.value = d.industry || 'Real estate';
      [['channel', d.channel], ['lang', d.lang]].forEach(function (p) { var r = $('input[name="' + p[0] + '"][value="' + p[1] + '"]', bf); if (r) r.checked = true; });
      renderVoices(d.voiceId);
      bf.goal.value = d.goal || bf.goal.value;
      bf.handoff.value = d.handoff || '';
      faqRows(d.faqs && d.faqs.length ? d.faqs.concat([['', ''], ['', '']]).slice(0, 3) : TEMPLATES[bf.industry.value]);
      if (d.greeting) { bf.greeting.value = d.greeting; greetingEdited = d.greeting !== greetingFor(); }
      faqsEdited = true;
    } else faqRows(TEMPLATES['Real estate']);
    preview(); resetChat();
  }
  loadDraft();
  var bStatus = $('[data-b-status]');
  $('[data-save]').addEventListener('click', function () {
    A.workspace.set({ draft: draft(), drafts: Math.max(1, A.workspace.get().drafts || 0) });
    A.workspace.done('builder');
    bStatus.className = 'df-status'; bStatus.textContent = '✓ Draft saved to your workspace.';
    if (A.track) A.track('demo', 'Agent builder: saved a draft');
  });
  bf.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!bf.reportValidity()) return;
    var d = draft(), btn = $('button[type=submit]', bf), label = $('span', btn), was = label.textContent;
    btn.disabled = true; label.textContent = 'Sending…';
    A.workspace.set({ draft: d, drafts: (A.workspace.get().drafts || 0) + 1 });
    var fields = {
      name: user.name, email: user.email, 'Company': user.company || '-', 'Phone': user.phone || '-',
      'Agent name': d.agent, 'Business': d.business, 'Industry': d.industry, 'Channel': d.channel, 'Agent language': d.lang, 'Voice': d.voice,
      'Main goal': d.goal, 'Greeting': d.greeting, 'FAQs': d.faqs.map(function (qa) { return 'Q: ' + qa[0] + '\nA: ' + qa[1]; }).join('\n\n') || '-', 'Hand over when': d.handoff || '-'
    };
    A.sendLead('🛠️ Agent build request: ' + d.business + ' · ' + d.channel + ' (' + user.name + ')', fields, {
      autoresponse: 'Thanks, ' + user.name.split(' ')[0] + '! We\'ve received your draft for ' + d.agent + ', the ' + d.channel.toLowerCase() + ' agent for ' + d.business + '. An Aixent expert will reach out within 24 hours to walk through it and plan your launch.'
    }).then(function (res) {
      btn.disabled = false; label.textContent = was;
      A.workspace.done('builder');
      if (res.ok) {
        bf.parentNode.hidden = true; $('[data-b-done]').hidden = false; $('[data-b-done]').focus({ preventScroll: true });
        if (A.celebrate) A.celebrate();
        return;
      }
      bStatus.className = 'df-status err';
      bStatus.innerHTML = 'We couldn\'t send it. <a href="' + A.mailto('Agent build request: ' + d.business, fields) + '">Email it to us instead →</a>';
    });
  });
  $('[data-b-again]').addEventListener('click', function () { $('[data-b-done]').hidden = true; bf.parentNode.hidden = false; });

  /* ═════════ Talk to an expert ═════════ */
  var ef = $('#expertForm'), pick = { day: null, time: null };
  var SLOTS = ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  function istNow() { var d = new Date(); return new Date(d.getTime() + d.getTimezoneOffset() * 60000 + 330 * 60000); }
  function days() {
    var out = [], d = istNow(), cutoff = d.getHours() >= 17;
    if (cutoff) d.setDate(d.getDate() + 1);
    while (out.length < 6) { if (d.getDay() !== 0) out.push(new Date(d.getFullYear(), d.getMonth(), d.getDate())); d.setDate(d.getDate() + 1); }
    return out;
  }
  var DAYS = days();
  var fmtDay = function (d) { return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }); };
  $('[data-days]').innerHTML = DAYS.map(function (d, i) {
    return '<button type="button" data-day="' + i + '" aria-pressed="false"><small>' + d.toLocaleDateString('en-IN', { weekday: 'short' }) + '</small><b>' + d.getDate() + '</b><small>' + d.toLocaleDateString('en-IN', { month: 'short' }) + '</small></button>';
  }).join('');
  function renderSlots() {
    var now = istNow(), d = pick.day != null ? DAYS[pick.day] : null;
    var today = d && d.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate()).toDateString();
    $('[data-slots]').innerHTML = SLOTS.map(function (t) {
      var h = +t.split(':')[0], past = today && h <= now.getHours() + 1;
      var label = (h > 12 ? h - 12 : h) + ':00 ' + (h >= 12 ? 'PM' : 'AM');
      return '<button type="button" data-time="' + t + '" aria-pressed="' + (pick.time === t && !past) + '"' + (past || !d ? ' disabled' : '') + '>' + label + '</button>';
    }).join('');
    if (today && pick.time && +pick.time.split(':')[0] <= now.getHours() + 1) pick.time = null;
  }
  $('[data-days]').addEventListener('click', function (e) {
    var b = e.target.closest('[data-day]'); if (!b) return;
    pick.day = +b.getAttribute('data-day');
    $$('[data-day]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    renderSlots();
  });
  $('[data-slots]').addEventListener('click', function (e) {
    var b = e.target.closest('[data-time]'); if (!b || b.disabled) return;
    pick.time = b.getAttribute('data-time');
    $$('[data-time]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
  });
  $('[data-day="0"]').click();
  ef.phone.value = user.phone || '';
  function preselectTopic(t) { $$('input[name=topic]', ef).forEach(function (c) { if (c.value === t) c.checked = true; }); }
  if (C.bookingUrl) { $('[data-booking-link]').hidden = false; $('[data-booking-a]').href = C.bookingUrl; }
  $$('[data-contact-email-link]').forEach(function (a) { if (C.contactEmail) { a.href = 'mailto:' + C.contactEmail; a.textContent = C.contactEmail; } });
  function ics(d, time, how, topics) {
    var p = function (n) { return String(n).padStart(2, '0'); };
    var h = +time.split(':')[0];
    var start = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), h, 0) - 330 * 60000), end = new Date(start.getTime() + 30 * 60000);
    var f = function (x) { return x.getUTCFullYear() + p(x.getUTCMonth() + 1) + p(x.getUTCDate()) + 'T' + p(x.getUTCHours()) + p(x.getUTCMinutes()) + '00Z'; };
    var body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Aixent//Expert call//EN', 'BEGIN:VEVENT', 'UID:' + Date.now() + '@aixent.io', 'DTSTAMP:' + f(new Date()),
      'DTSTART:' + f(start), 'DTEND:' + f(end), 'SUMMARY:Aixent expert call (requested)',
      'DESCRIPTION:' + ('Requested via ' + how + '. Topics: ' + (topics || 'general') + '. We will confirm this time by email.').replace(/[,;]/g, '\\$&'),
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(body);
  }
  ef.addEventListener('submit', function (e) {
    e.preventDefault();
    var st = $('[data-e-status]'); st.className = 'df-status err';
    if (pick.day == null || !pick.time) { st.textContent = 'Please pick a day and a time.'; return; }
    if (!ef.phone.value.trim()) { st.textContent = 'Please add a phone number so we can reach you.'; ef.phone.focus(); return; }
    st.textContent = '';
    var topics = $$('input[name=topic]:checked', ef).map(function (c) { return c.value; }).join(', ');
    var d = DAYS[pick.day], h = +pick.time.split(':')[0], when = fmtDay(d) + ', ' + (h > 12 ? h - 12 : h) + ':00 ' + (h >= 12 ? 'PM' : 'AM') + ' IST';
    var btn = $('button[type=submit]', ef), label = $('span', btn), was = label.textContent;
    btn.disabled = true; label.textContent = 'Sending…';
    var fields = { name: user.name, email: user.email, 'Company': user.company || '-', 'Phone': ef.phone.value.trim(), 'Preferred time': when, 'Meet via': ef.how.value, 'Topics': topics || '-', 'Notes': ef.notes.value.trim() || '-' };
    A.sendLead('📞 Expert call request: ' + user.name + ' · ' + when, fields, {
      autoresponse: 'Thanks, ' + user.name.split(' ')[0] + '! You asked for an Aixent expert call on ' + when + ' (' + ef.how.value + '). We\'ll confirm the time by email. If it doesn\'t suit us, we\'ll suggest the nearest slot.'
    }).then(function (res) {
      btn.disabled = false; label.textContent = was;
      if (!res.ok) { st.innerHTML = 'We couldn\'t send it. <a href="' + A.mailto('Expert call request: ' + when, fields) + '">Email it to us instead →</a>'; return; }
      A.workspace.done('expert');
      if (!user.phone) A.auth.updateProfile({ phone: ef.phone.value.trim() });
      ef.parentNode.hidden = true;
      var done = $('[data-e-done]'); done.hidden = false; done.focus({ preventScroll: true });
      $('[data-e-when]').textContent = 'You asked for ' + when + ' by ' + ef.how.value.toLowerCase() + '. We\'ll confirm by email at ' + user.email + ' shortly.';
      $('[data-ics]').href = ics(d, pick.time, ef.how.value, topics);
      if (A.celebrate) A.celebrate();
    });
  });

  /* ═════════ Plans & billing ═════════ */
  var PRICES = { Starter: 15000, Growth: 35000 };
  var co = $('#checkoutForm'), coPlan = null;
  function showPlans(arg) {
    var plan = arg && PRICES[arg] !== undefined ? arg : (arg === 'Scale' ? 'Scale' : null);
    $$('.price-card[data-plan]').forEach(function (c) {
      var on = c.getAttribute('data-plan') === plan;
      c.classList.toggle('picked', on);
      var tag = $('.picked-tag', c);
      if (on && !tag) { tag = document.createElement('span'); tag.className = 'picked-tag'; tag.textContent = 'YOUR PICK'; c.appendChild(tag); }
      if (!on && tag) tag.remove();
    });
    var p = user.plan || 'Free workspace';
    $('[data-plan-note]').textContent = /Free/.test(p) ? 'You\'re on the free workspace: every demo, the agent builder and expert calls.' : 'Your onboarding is being set up. Our team will be in touch about billing and launch.';
    if (plan === 'Scale') { location.hash = 'expert=' + encodeURIComponent('Pricing and plans'); return; }
    if (plan) openCheckout(plan);
  }
  function openCheckout(plan) {
    coPlan = plan;
    var link = C.paymentLinks && C.paymentLinks[plan];
    if (link) {
      window.open(link, '_blank', 'noopener');
      A.sendLead('💳 Checkout opened: ' + plan + ' · ' + user.name, { name: user.name, email: user.email, 'Company': user.company || '-', 'Plan': plan, 'Phone': user.phone || '-' });
      A.toast('Opened secure checkout for ' + plan + ' in a new tab.', '#expert', 'Questions? Talk to us');
      return;
    }
    $$('[data-co-plan]', co).forEach(function (e) { e.textContent = plan; });
    $('[data-co-price]', co).textContent = inr(PRICES[plan]) + '/mo';
    co.billing.value = co.billing.value || user.company || user.name;
    co.bemail.value = co.bemail.value || user.email;
    co.bphone.value = co.bphone.value || user.phone || '';
    co.hidden = false; $('[data-co-done]').hidden = true;
    setTimeout(function () { co.scrollIntoView({ behavior: 'smooth', block: 'center' }); co.billing.focus({ preventScroll: true }); }, 60);
    if (A.track) A.track('form', 'Opened checkout: ' + plan);
  }
  $$('[data-buy]').forEach(function (b) { b.addEventListener('click', function () { openCheckout(b.getAttribute('data-buy')); }); });
  $('[data-scale]').addEventListener('click', function (e) { e.preventDefault(); location.hash = 'expert=' + encodeURIComponent('Pricing and plans'); });
  $('[data-co-cancel]').addEventListener('click', function () { co.hidden = true; });
  co.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!co.reportValidity()) return;
    var st = $('[data-co-status]'), btn = $('button[type=submit]', co), label = $('span', btn), was = label.textContent;
    btn.disabled = true; label.textContent = 'Sending…'; st.textContent = '';
    var fields = { name: user.name, email: co.bemail.value.trim(), 'Account email': user.email, 'Plan': coPlan + ' (' + inr(PRICES[coPlan]) + '/month)', 'Billing name': co.billing.value.trim(), 'GSTIN': co.gstin.value.trim() || '-', 'Phone': co.bphone.value.trim(), 'Go live': co.start.value };
    A.sendLead('💰 Plan purchase request: ' + coPlan + ' · ' + co.billing.value.trim(), fields, {
      autoresponse: 'Thank you for choosing Aixent ' + coPlan + '! We\'ve reserved your onboarding. Within 24 hours our team will send your invoice and a secure payment link, and book your 30-minute discovery call. Most agents go live within 5 days of that call.'
    }).then(function (res) {
      btn.disabled = false; label.textContent = was;
      if (!res.ok) { st.className = 'df-status err'; st.innerHTML = 'We couldn\'t send it. <a href="' + A.mailto('Plan purchase request: ' + coPlan, fields) + '">Email it to us instead →</a>'; return; }
      A.auth.updateProfile({ plan: coPlan + ' (setting up)', phone: user.phone || co.bphone.value.trim() });
      co.hidden = true;
      var done = $('[data-co-done]'); done.hidden = false; done.focus({ preventScroll: true });
      $('[data-co-msg]').textContent = 'We\'ve reserved your ' + coPlan + ' onboarding. Within 24 hours you\'ll get an invoice and a secure payment link at ' + fields.email + ', plus a time for your discovery call.';
      if (A.celebrate) A.celebrate();
      renderProgress();
    });
  });

  /* ═════════ Account ═════════ */
  var pf = $('#profileForm');
  function fillProfile() { ['name', 'company', 'phone', 'role', 'email'].forEach(function (k) { pf.elements.namedItem(k).value = user[k] || ''; }); }
  fillProfile();
  pf.addEventListener('submit', function (e) {
    e.preventDefault();
    var st = $('[data-pf-status]');
    A.auth.updateProfile({ name: pf.elements.namedItem('name').value.trim() || user.name, company: pf.company.value.trim(), phone: pf.phone.value.trim(), role: pf.role.value.trim() })
      .then(function () { st.className = 'df-status'; st.textContent = '✓ Saved.'; })
      .catch(function (err) { st.className = 'df-status err'; st.textContent = String(err.message || err); });
  });
  $('[data-provider-note]').textContent = A.auth.provider === 'supabase'
    ? 'You sign in with ' + user.email + '. Your account works on any device.'
    : 'You sign in with ' + user.email + ' on this device. Your workspace is saved in this browser.';
  $('[data-delete]').addEventListener('click', function () {
    if (!confirm('Delete your Aixent workspace? This signs you out and asks our team to delete your details.')) return;
    A.auth.deleteAccount();
    if (A.skipReport) A.skipReport();
    location.href = './';
  });

  route();
})();
