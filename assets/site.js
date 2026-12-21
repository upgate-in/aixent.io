/* Aixent site core: visitor sessions, lead delivery, mobile menu and the help chat widget.
   Loaded on every page after assets/config.js. Exposes window.Aixent for the demos. */
(function () {
  'use strict';

  var CFG = Object.assign({
    leadEmail: 'upgate.in@gmail.com',
    formEndpoint: 'https://formsubmit.co/ajax/upgate.in@gmail.com',
    contactEmail: 'upgate.in@gmail.com',
    sessionReports: 'engaged',
    engagedSeconds: 60,
    chatName: 'Aixent Assistant',
    chatGreetDelaySeconds: 12
  }, window.AIXENT_CONFIG || {});

  /* ───────────── storage helpers ───────────── */
  function store(kind) {
    var s; try { s = window[kind]; s.setItem('__t', '1'); s.removeItem('__t'); } catch (e) { s = null; }
    var mem = {};
    return {
      get: function (k) { try { var v = s ? s.getItem(k) : mem[k]; return v ? JSON.parse(v) : null; } catch (e) { return null; } },
      set: function (k, v) { try { var j = JSON.stringify(v); if (s) s.setItem(k, j); else mem[k] = j; } catch (e) { /* full or blocked */ } }
    };
  }
  var LS = store('localStorage'), SS = store('sessionStorage');

  function uid() { return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mmss(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }

  /* ───────────── visitor + session ───────────── */
  var visitor = LS.get('aixent_visitor');
  var session = SS.get('aixent_session');
  var nowIso = new Date().toISOString();
  if (!visitor) visitor = { id: uid(), firstSeen: nowIso, visits: 0 };
  if (!session) {
    visitor.visits += 1;
    visitor.lastSeen = nowIso;
    var q = new URLSearchParams(location.search), utm = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'].forEach(function (k) { if (q.get(k)) utm[k] = q.get(k); });
    session = {
      id: uid(), start: Date.now(), landing: location.href,
      referrer: document.referrer || '', utm: utm, pages: [], events: [], sections: {},
      activeMs: 0, maxScroll: 0, engaged: false, lead: false, reports: 0, reportedSig: ''
    };
  }
  LS.set('aixent_visitor', visitor);
  session.pages.push({ path: location.pathname.replace(/^.*\//, '/') || '/', title: document.title, at: Date.now() });
  var skipReportOnce = false;
  function saveSession() { SS.set('aixent_session', session); }
  saveSession();

  var ENGAGING = { demo: 1, chat: 1, form: 1, lead: 1 };
  function track(type, detail) {
    var t = Math.round((Date.now() - session.start) / 1000);
    session.events.push({ t: t, type: type, detail: String(detail || '').slice(0, 140) });
    if (session.events.length > 80) session.events.splice(0, session.events.length - 80);
    if (ENGAGING[type]) session.engaged = true;
    saveSession();
  }

  // active (visible) time
  var visibleSince = document.visibilityState === 'visible' ? Date.now() : null;
  function flushActive() { if (visibleSince) { session.activeMs += Date.now() - visibleSince; visibleSince = Date.now(); } }
  // scroll depth
  var scrollTick = null;
  window.addEventListener('scroll', function () {
    if (scrollTick) return;
    scrollTick = setTimeout(function () {
      scrollTick = null;
      var h = document.documentElement.scrollHeight - innerHeight;
      var pct = h > 0 ? Math.round(scrollY / h * 100) : 100;
      if (pct > session.maxScroll) { session.maxScroll = Math.min(100, pct); saveSession(); }
    }, 400);
  }, { passive: true });
  // sections seen
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var id = e.target.id;
        if (e.isIntersecting && id && !session.sections[id]) { session.sections[id] = 1; track('section', id); secObs.unobserve(e.target); }
      });
    }, { threshold: 0.35 });
    document.addEventListener('DOMContentLoaded', function () { document.querySelectorAll('section[id]').forEach(function (s) { secObs.observe(s); }); });
  }

  function parseUA() {
    var ua = navigator.userAgent;
    var device = /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'Mobile' : 'Desktop';
    var os = /Windows/.test(ua) ? 'Windows' : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Android/.test(ua) ? 'Android' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'Other';
    var browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other';
    return { device: device, os: os, browser: browser };
  }

  var EVENT_LABEL = { section: 'Viewed section', demo: 'Demo', chat: 'Chat', form: 'Form', lead: 'Lead sent', click: 'Clicked' };
  function activityLines() {
    return session.events.map(function (e) { return '• ' + mmss(e.t) + '  ' + (EVENT_LABEL[e.type] || e.type) + ': ' + e.detail; });
  }

  // Visitor context attached to every email the site sends.
  function context() {
    flushActive();
    var ua = parseUA(), tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* old browser */ }
    var utm = Object.keys(session.utm).map(function (k) { return k + '=' + session.utm[k]; }).join(', ');
    var pages = session.pages.map(function (p) { return p.path; }).filter(function (p, i, a) { return a.indexOf(p) === i; }).join(', ');
    var acct = window.Aixent && window.Aixent.auth && window.Aixent.auth.user();
    return {
      'Account': acct ? acct.name + ' <' + acct.email + '>' + (acct.company ? ' · ' + acct.company : '') + (acct.plan ? ' · plan: ' + acct.plan : '') : 'Not signed in',
      'Visitor': visitor.visits > 1 ? 'Returning (visit #' + visitor.visits + ', first seen ' + visitor.firstSeen.slice(0, 10) + ')' : 'New visitor',
      'Visitor ID': visitor.id,
      'Session ID': session.id,
      'Came from': session.referrer || 'Direct / unknown',
      'Campaign (UTM)': utm || '-',
      'Landing page': session.landing,
      'Pages viewed': pages,
      'Time on site': mmss(session.activeMs / 1000) + ' active, ' + mmss((Date.now() - session.start) / 1000) + ' total',
      'Scrolled': session.maxScroll + '% of the page',
      'Device': ua.device + ' · ' + ua.os + ' · ' + ua.browser,
      'Screen': screen.width + '×' + screen.height + ' (window ' + innerWidth + '×' + innerHeight + ')',
      'Language': navigator.language || '-',
      'Time zone': tz || '-',
      'Visitor local time': new Date().toString().slice(0, 24),
      'Activity': activityLines().join('\n') || '-'
    };
  }

  /* ───────────── sending leads ───────────── */
  function mailto(subject, fields) {
    var body = Object.keys(fields).map(function (k) { return k + ': ' + fields[k]; }).join('\n');
    return 'mailto:' + CFG.contactEmail + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  // Sends one email through FormSubmit. Resolves to {ok, message}.
  function sendLead(subject, fields, opts) {
    opts = opts || {};
    var payload = Object.assign({ _subject: subject, _template: 'table', _captcha: 'false' }, fields);
    var ctx = context();
    for (var k in ctx) if (!(k in payload)) payload[k] = ctx[k]; // the lead's own fields win over visit context
    if (opts.autoresponse && fields.email) payload._autoresponse = opts.autoresponse;
    return fetch(CFG.formEndpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (out) {
        var ok = res.ok && String(out.success) === 'true';
        if (ok) { session.lead = true; track('lead', subject); }
        return { ok: ok, message: out.message || ('HTTP ' + res.status) };
      });
    }).catch(function (err) { return { ok: false, message: String(err && err.message || err) }; });
  }

  // Fire-and-forget delivery that survives the page closing.
  function beacon(payload) {
    var fd = new FormData();
    Object.keys(payload).forEach(function (k) { fd.append(k, payload[k]); });
    try { if (navigator.sendBeacon && navigator.sendBeacon(CFG.formEndpoint, fd)) return true; } catch (e) { /* fall through */ }
    try { fetch(CFG.formEndpoint, { method: 'POST', body: fd, keepalive: true, mode: 'no-cors' }); return true; } catch (e) { return false; }
  }

  /* ───────────── visitor session reports ───────────── */
  function reportSignature() { return session.events.length + ':' + (chat ? chat.state.msgs.length : 0); }
  // Browsers that send Do Not Track or Global Privacy Control get no session reports.
  var optedOut = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1';
  function shouldReport() {
    if (optedOut || CFG.sessionReports === 'off' || session.reports >= 3) return false;
    if (session.reportedSig === reportSignature()) return false;
    if (CFG.sessionReports === 'all') return true;
    return session.engaged || session.activeMs / 1000 >= CFG.engagedSeconds;
  }
  function sendReport() {
    flushActive();
    if (skipReportOnce) { skipReportOnce = false; saveSession(); return; }
    if (!shouldReport()) { saveSession(); return; }
    var ua = parseUA();
    var transcript = chat ? chat.transcript() : '';
    var tags = [ua.device, mmss(session.activeMs / 1000) + ' on site'];
    if (transcript) tags.push('chatted');
    if (session.events.some(function (e) { return e.type === 'demo'; })) tags.push('tried demos');
    if (session.lead) tags.push('left details');
    var acct = window.Aixent && window.Aixent.auth && window.Aixent.auth.user();
    if (acct) tags.push('signed in: ' + acct.name);
    var payload = Object.assign({ _subject: 'Visitor session: ' + tags.join(' · '), _template: 'table', _captcha: 'false' }, context());
    if (transcript) payload['Chat transcript'] = transcript;
    if (chat && chat.state.contact.email) { payload.email = chat.state.contact.email; payload['Visitor name'] = chat.state.contact.name || '-'; }
    else if (acct) payload.email = acct.email;
    session.reports += 1;
    session.reportedSig = reportSignature();
    saveSession();
    beacon(payload);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') sendReport();
    else visibleSince = Date.now();
  });
  window.addEventListener('pagehide', function () { flushActive(); saveSession(); });
  // Moving between this site's own pages is one visit, so don't report on internal links.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (/^(mailto:|tel:|#)/.test(href)) return;
    try {
      var u = new URL(a.href, location.href);
      if (u.origin === location.origin && u.pathname !== location.pathname && a.target !== '_blank' && !e.ctrlKey && !e.metaKey) {
        skipReportOnce = true;
        setTimeout(function () { skipReportOnce = false; }, 4000);
      }
    } catch (err) { /* ignore */ }
  }, true);

  /* ───────────── mobile menu ───────────── */
  document.addEventListener('DOMContentLoaded', function () {
    var nav = document.querySelector('nav'), btn = document.querySelector('.nav-toggle');
    if (!nav || !btn) return;
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('menu-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.querySelectorAll('.nav-links a').forEach(function (a) {
      a.addEventListener('click', function () { nav.classList.remove('menu-open'); btn.setAttribute('aria-expanded', 'false'); });
    });
  });

  /* ───────────── help chat widget ───────────── */
  var START_CHIPS = ['💰 Pricing', '🎙️ Voice agents', '⏱️ How fast is setup?', '📅 Book a demo', '🙋 Talk to a human'];
  var home = './';
  function KB() {
    var mail = '<a href="mailto:' + CFG.contactEmail + '">' + CFG.contactEmail + '</a>';
    return [
      { id: 'pricing', kw: ['price', 'prices', 'pricing', 'cost', 'costs', 'plan', 'plans', 'charge', 'charges', 'fee', 'fees', 'expensive', 'budget', 'kitna', 'kitne', 'kimat', 'keemat', 'rate', 'rates', 'subscription', 'monthly', 'rupees', 'inr', '₹', 'how much', 'paisa'],
        a: 'Plans are monthly and include setup and ongoing management:<br>• <b>Starter</b>: ₹15,000/month for 1 agent (voice or chat) and 500 conversations<br>• <b>Growth</b>: ₹35,000/month for up to 3 agents, 2,000 conversations, voice + chat + WhatsApp<br>• <b>Scale</b>: custom pricing for unlimited agents, a dedicated manager and SLAs',
        chips: ['Which plan fits me?', 'What counts as a conversation?', '📅 Book a demo'] },
      { id: 'whichplan', kw: ['which plan', 'best plan', 'right plan', 'recommend', 'suggest', 'fits me', 'should i choose', 'should i pick', 'a month', 'per month', 'a day', 'per day', 'volume', 'volumes'],
        a: 'A rough guide: one channel (just calls or just chat) → <b>Starter</b>. WhatsApp, or two or three channels → <b>Growth</b>. High volumes, several teams or on-premise needs → <b>Scale</b>. Want our team to suggest one based on your volumes?',
        chips: ['Yes, contact me', '💰 Pricing'] },
      { id: 'conversation', kw: ['conversation', 'conversations', 'a conversation', 'what counts', 'limit', 'limits', 'exceed', 'overage', 'go over', 'per conversation'],
        a: 'A conversation is one call, chat or WhatsApp thread with one of your customers. If you regularly go past your plan\'s limit, our team will talk you through the options before anything changes.',
        chips: ['💰 Pricing', '🙋 Talk to a human'] },
      { id: 'setup', kw: ['how long', 'setup', 'set up', 'go live', 'golive', 'launch', 'days', 'how fast', 'how quickly', 'timeline', 'onboarding', 'deploy', 'deployment', 'get started'],
        a: 'Most agents go live within <b>5 days</b> of the first call:<br>1. A 30-minute discovery call<br>2. We build the agent, connect your tools and test it<br>3. You try it and approve<br>4. We launch it and tune it every month',
        chips: ['Do I need engineers?', '📅 Book a demo'] },
      { id: 'engineers', kw: ['engineer', 'engineers', 'developer', 'developers', 'coding', 'code', 'technical', 'tech team', 'it team', 'no-code', 'nocode', 'maintain', 'maintenance', 'managed'],
        a: 'No engineers needed. Our team builds, connects and manages everything for you, and keeps tuning it every month. For website chat it\'s one line of code to embed, and we can add it for you.',
        chips: ['⏱️ How fast is setup?', '💰 Pricing'] },
      { id: 'voice', kw: ['voice', 'call', 'calls', 'calling', 'telephony', 'inbound', 'outbound', 'ivr', 'receptionist', 'missed call', 'missed calls', 'phone agent'],
        a: 'Voice agents answer every inbound call 24/7 and can make outbound calls too. They qualify leads, answer FAQs, book meetings into Google Calendar or Calendly, and transfer to your team when needed. Hear one: tap any agent in the <a href="' + home + '#agents">voice gallery</a>, or <a href="' + home + '#usecases">talk to Aira</a>.',
        chips: ['🗣️ Which languages?', '💰 Pricing', '📅 Book a demo'] },
      { id: 'chat', kw: ['chatbot', 'chat agent', 'chat agents', 'website chat', 'widget', 'customer support', 'support chat', 'support agent', 'support team', 'tickets', 'ticket', 'helpdesk', 'faq', 'faqs', 'knowledge base', 'docs', 'pdf', 'pdfs'],
        a: 'Chat agents learn from your docs, FAQs, PDFs and web pages, sit on your website or app with one line of code, and hand off to your team when a question needs a person. They connect to HubSpot, Zoho and Freshdesk.',
        chips: ['🔌 Integrations', '💰 Pricing'] },
      { id: 'whatsapp', kw: ['whatsapp', 'whats app', 'order status', 'delivery', 'deliveries', 'tracking', 'returns'],
        a: 'We build agents on the official WhatsApp Business API. They handle order status, returns, delivery updates, FAQs and lead capture, in English, Hindi or Hinglish. Try the <a href="' + home + '#usecases">WhatsApp demo</a>.',
        chips: ['💰 Pricing', '📅 Book a demo'] },
      { id: 'outreach', kw: ['outreach', 'cold', 'sequence', 'sequences', 'linkedin', 'prospect', 'prospects', 'prospecting', 'lead gen', 'lead generation', 'follow up', 'follow-up', 'followup', 'email campaign', 'emails'],
        a: 'Outreach agents send personalised email and LinkedIn sequences, handle replies and objections, book meetings into your CRM and A/B test messages automatically. Try it: generate a sequence in the <a href="' + home + '#usecases">Sales Outreach demo</a>.',
        chips: ['🔌 Integrations', '📅 Book a demo'] },
      { id: 'languages', boost: 1.5, kw: ['language', 'languages', 'hindi', 'hinglish', 'english', 'regional', 'tamil', 'telugu', 'marathi', 'bengali', 'bangla', 'kannada', 'gujarati', 'punjabi', 'malayalam', 'odia', 'multilingual', 'accent'],
        a: 'Our agents speak English, Hindi and Hinglish, and we support regional languages too. Tell us which languages your customers use and we\'ll confirm them on the discovery call. You can hear Hindi samples from Kiran, Rahul, Priya and Meera in the <a href="' + home + '#agents">voice gallery</a>.',
        chips: ['🎙️ Voice agents', '📅 Book a demo'] },
      { id: 'integrations', kw: ['integrate', 'integration', 'integrations', 'crm', 'hubspot', 'zoho', 'freshdesk', 'salesforce', 'calendar', 'calendly', 'google calendar', 'api', 'connect', 'zapier', 'sheets', 'shopify', 'woocommerce'],
        a: 'Agents connect to tools like HubSpot, Zoho, Freshdesk, Google Calendar and Calendly. Starter includes 1 CRM integration; Growth and Scale include unlimited integrations. Using something else? Ask our team and they\'ll check it for you.',
        chips: ['Yes, contact me', '💰 Pricing'] },
      { id: 'security', kw: ['security', 'secure', 'privacy', 'gdpr', 'dpdp', 'on-premise', 'on premise', 'onprem', 'compliance', 'confidential', 'data safe', 'my data', 'customer data'],
        a: 'Your data is used only to run your agents. The Scale plan offers an on-premise deployment option and SLA guarantees. Our team will go through your company\'s specific security requirements with you. Our <a href="privacy.html">Privacy Policy</a> covers this website.',
        chips: ['🙋 Talk to a human'] },
      { id: 'results', kw: ['results', 'roi', 'save', 'saving', 'savings', 'reduce', 'reduction', 'benefit', 'benefits', 'worth it', 'numbers', 'metrics', 'case study', 'case studies', 'clients', 'customers', 'testimonials', 'reviews'],
        a: 'On average, clients see support costs drop by about 80%, leads answered 3x faster than with human-only teams, and agents working 24/7. Read what clients say in the <a href="' + home + '#results">client results</a> section.',
        chips: ['📅 Book a demo', '💰 Pricing'] },
      { id: 'custom', kw: ['custom', 'customize', 'customise', 'personality', 'persona', 'tone', 'clone', 'brand', 'own voice', 'voices', 'male', 'female', 'male voice', 'female voice', 'choose a voice', 'choose the voice', 'different voice', 'pick a voice'],
        a: 'You choose the agent\'s name, tone, language and voice. There are 12 ready-made voices, and the Growth plan includes custom voices and personas. Hear them in the <a href="' + home + '#agents">voice gallery</a>.',
        chips: ['💰 Pricing', '📅 Book a demo'] },
      { id: 'trial', kw: ['trial', 'free', 'try', 'test', 'pilot', 'proof of concept', 'poc', 'sample'],
        a: 'Yes! <a href="signup">Create a free workspace</a> (20 seconds, no card) to try every live demo, sketch your own agent and book a call with an expert. Your first demo built around your business is free too. Want me to book it?',
        chips: ['📅 Book a demo', '💰 Pricing'] },
      { id: 'account', kw: ['account', 'login', 'log in', 'logged in', 'sign in', 'signin', 'sign up', 'signup', 'register', 'password', 'dashboard', 'workspace', 'my agent', 'forgot'],
        a: 'Your free Aixent workspace has every live demo, an agent builder, expert-call booking and plans. <a href="signup">Create an account</a> or <a href="login">log in</a>. Forgot your password? Use "Forgot password?" on the log-in page and our team will help.',
        chips: ['📅 Book a demo', '💰 Pricing'] },
      { id: 'industries', kw: ['industry', 'industries', 'real estate', 'realestate', 'property', 'ecommerce', 'e-commerce', 'retail', 'saas', 'finance', 'fintech', 'bank', 'banking', 'insurance', 'nbfc', 'healthcare', 'clinic', 'hospital', 'education', 'edtech', 'school', 'coaching', 'hr', 'recruitment', 'hotel', 'travel', 'restaurant', 'd2c', 'logistics', 'automobile', 'dealership'],
        a: 'We build agents for real estate, e-commerce, SaaS, finance, education, HR and more. They suit any business that handles lots of calls, chats or leads. Want a demo built around your business?',
        chips: ['📅 Book a demo', '🙋 Talk to a human'] },
      { id: 'contract', kw: ['cancel', 'cancellation', 'contract', 'lock-in', 'lock in', 'commitment', 'notice period', 'refund', 'agreement', 'invoice', 'gst', 'payment', 'pay'],
        a: 'Contract, billing and cancellation terms are set out in your service agreement, and our team will walk you through them before you sign anything. Want me to put you in touch?',
        chips: ['Yes, contact me'] },
      { id: 'contact', kw: ['contact', 'your email', 'email address', 'phone number', 'your number', 'reach you', 'office', 'located', 'location', 'address', 'where are you'],
        a: 'You can email us at ' + mail + ', or leave your details here and we\'ll reach out within 24 hours.',
        chips: ['Yes, contact me', '📅 Book a demo'] },
      { id: 'about', kw: ['what is aixent', 'who are you', 'about aixent', 'about you', 'what do you do', 'what does aixent', 'your company', 'aixent'],
        a: 'Aixent builds and manages AI voice, chat, WhatsApp and outreach agents for businesses. We set everything up in about 5 days and keep improving it every month, with no engineers needed on your side.',
        chips: ['🎙️ Voice agents', '💰 Pricing', '📅 Book a demo'] },
      { id: 'bot', kw: ['are you a bot', 'are you human', 'are you a human', 'are you real', 'are you a real', 'are you a person', 'is this a bot', 'robot', 'chatgpt', 'gpt', 'llm', 'who am i talking', 'real person'],
        a: 'I\'m Aixent\'s automated assistant. I answer from what our team has written about our services, and when I can\'t help, I pass you to a person.',
        chips: ['🙋 Talk to a human', '💰 Pricing'] },
      { id: 'greet', small: true, kw: ['hi', 'hello', 'hey', 'hii', 'hiii', 'namaste', 'namaskar', 'hola', 'yo', 'good morning', 'good afternoon', 'good evening', 'sup'],
        a: 'Hi there! 👋 I can tell you about our AI agents, pricing and setup, or book you a free demo. What would you like to know?', chips: START_CHIPS },
      { id: 'thanks', small: true, kw: ['thanks', 'thank you', 'thank', 'thx', 'ty', 'great', 'awesome', 'cool', 'ok', 'okay', 'perfect', 'nice', 'dhanyavad', 'shukriya', 'got it'],
        a: 'You\'re welcome! Anything else I can help with?', chips: START_CHIPS },
      { id: 'bye', small: true, kw: ['bye', 'goodbye', 'see you', 'later', 'cya', 'tata'],
        a: 'Thanks for stopping by! If anything else comes up, I\'m right here.' }
    ];
  }
  var FLOW_TRIGGERS = [
    { flow: 'human', kw: ['human', 'talk to a human', 'talk to someone', 'speak to someone', 'real person', 'representative', 'call me', 'callback', 'call back', 'contact me', 'yes, contact me', 'sales team', 'your team', 'someone from', 'talk to sales', 'talk to your team'] },
    { flow: 'demo', kw: ['book a demo', 'book demo', 'demo', 'book', 'schedule', 'meeting', 'appointment', 'buy', 'purchase', 'interested', 'onboard', 'get a quote', 'quote'] }
  ];

  function tokens(text) { return text.toLowerCase().replace(/[^a-z0-9₹\u0900-\u097f\s'-]/g, ' ').split(/\s+/).filter(Boolean); }
  function score(text, kws) {
    var low = ' ' + text.toLowerCase().replace(/[^a-z0-9₹\u0900-\u097f\s'-]/g, ' ').replace(/\s+/g, ' ') + ' ', toks = tokens(text), s = 0;
    kws.forEach(function (k) {
      if (k.indexOf(' ') > -1 || k.indexOf('-') > -1) { if (low.indexOf(' ' + k + ' ') > -1 || low.indexOf(k) > -1 && k.length > 6) s += 2; }
      else if (toks.indexOf(k) > -1) s += 1;
      else if (k.length >= 5 && toks.some(function (t) { return t.length > k.length && t.indexOf(k) === 0; })) s += 0.8;
    });
    return s;
  }
  function classify(text) {
    var kb = KB(), toks = tokens(text), best = null, bestScore = 0;
    FLOW_TRIGGERS.forEach(function (f) {
      var sc = score(text, f.kw) + 0.5;
      if (sc > 0.5 && sc > bestScore) { best = { flow: f.flow }; bestScore = sc; }
    });
    kb.forEach(function (it) {
      if (it.small && toks.length > 5) return;
      var sc = score(text, it.kw);
      if (it.small) sc -= 0.2;
      if (it.boost) sc *= it.boost;
      if (sc > bestScore) { best = it; bestScore = sc; }
    });
    return bestScore >= 0.8 ? best : null;
  }

  var chat = null;
  function buildChat() {
    var saved = SS.get('aixent_chat');
    var state = saved || { open: false, msgs: [], flow: null, contact: {}, teaserShown: false, pending: '' };
    var root = document.createElement('div');
    root.className = 'ax-chat';
    root.innerHTML =
      '<div class="ax-teaser" hidden><button class="ax-teaser-x" aria-label="Dismiss">×</button>' +
        '<div class="ax-teaser-msg"><b>👋 Hi! Have a question?</b><span>Ask me about AI agents, pricing or setup. I reply instantly.</span></div></div>' +
      '<section class="ax-panel" role="dialog" aria-label="Chat with ' + esc(CFG.chatName) + '" hidden>' +
        '<header class="ax-head"><div class="ax-av"><span class="ax-av-mark"></span></div>' +
          '<div class="ax-who"><div class="ax-name">' + esc(CFG.chatName) + '</div><div class="ax-status">Online · replies instantly</div></div>' +
          '<button class="ax-min" aria-label="Minimise chat"><svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/></svg></button></header>' +
        '<div class="ax-msgs" role="log" aria-live="polite"></div>' +
        '<div class="ax-chips"></div>' +
        '<form class="ax-form" autocomplete="off"><input class="ax-in" type="text" maxlength="500" placeholder="Type your message…" aria-label="Message">' +
          '<button class="ax-send" aria-label="Send"><svg viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg></button></form>' +
        '<div class="ax-foot">Automated assistant · chats are shared with our team · <a href="privacy.html">Privacy</a></div>' +
      '</section>' +
      '<button class="ax-launch" aria-label="Open chat" aria-expanded="false">' +
        '<svg class="ax-i-chat" viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>' +
        '<svg class="ax-i-close" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '<span class="ax-badge" hidden>1</span></button>';
    document.body.appendChild(root);

    var $ = function (s) { return root.querySelector(s); };
    var panel = $('.ax-panel'), msgs = $('.ax-msgs'), chipsEl = $('.ax-chips'), form = $('.ax-form'), input = $('.ax-in'),
        launch = $('.ax-launch'), badge = $('.ax-badge'), teaser = $('.ax-teaser');
    var busy = false;

    function save() { SS.set('aixent_chat', state); }
    function t() { return Math.round((Date.now() - session.start) / 1000); }
    function render(m) {
      var row = document.createElement('div');
      row.className = 'ax-row ax-' + m.from;
      row.innerHTML = '<div class="ax-bubble">' + (m.from === 'user' ? esc(m.text) : m.html) + '</div>';
      msgs.appendChild(row);
      msgs.scrollTop = msgs.scrollHeight;
    }
    function setChips(list) {
      chipsEl.innerHTML = '';
      (list || []).forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'ax-chip'; b.textContent = c;
        b.addEventListener('click', function () { userSays(c); });
        chipsEl.appendChild(b);
      });
      state.chips = list || [];
      save();
    }
    function showTyping() {
      var typing = document.createElement('div');
      typing.className = 'ax-row ax-bot ax-typing-row';
      typing.innerHTML = '<div class="ax-bubble ax-typing"><i></i><i></i><i></i></div>';
      msgs.appendChild(typing); msgs.scrollTop = msgs.scrollHeight;
      return typing;
    }
    function bot(html, chips, delay) {
      busy = true;
      var typing = showTyping();
      setChips([]);
      return new Promise(function (resolve) {
        setTimeout(function () {
          typing.remove();
          var m = { from: 'bot', html: html, t: t() };
          state.msgs.push(m); render(m); setChips(chips); busy = false; save();
          if (panel.hidden) { badge.hidden = false; }
          resolve();
        }, delay != null ? delay : Math.min(1400, 450 + html.length * 4));
      });
    }

    function transcript() {
      return state.msgs.filter(function (m) { return m.from !== 'sys'; }).map(function (m) {
        var txt = m.from === 'user' ? m.text : m.html.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
        return '• [' + mmss(m.t || 0) + '] ' + (m.from === 'user' ? 'Visitor' : 'Assistant') + ': ' + txt;
      }).join('\n');
    }

    /* lead capture conversation */
    var EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
    function startFlow(kind) {
      state.flow = { kind: kind, step: null };
      track('chat', kind === 'demo' ? 'Asked to book a demo' : 'Asked for a human');
      nextStep(kind === 'demo' ? 'Great, let\'s book your free demo. ' : 'Sure, I\'ll get someone from our team to help. ');
    }
    function nextStep(prefix) {
      var f = state.flow, c = state.contact;
      prefix = prefix || '';
      if (!c.name) { f.step = 'name'; return bot(prefix + 'What\'s your name?'); }
      if (!c.email) { f.step = 'email'; return bot(prefix + 'Thanks, ' + esc(c.name.split(' ')[0]) + '! What\'s your work email?'); }
      if (c.phone == null) { f.step = 'phone'; return bot(prefix + 'And a phone or WhatsApp number, so we can call you? (optional)', ['Skip']); }
      if (f.kind === 'demo' && c.company == null) { f.step = 'company'; return bot(prefix + 'Which company are you with?', ['Skip']); }
      if (f.kind !== 'demo' && !state.pending) { f.step = 'note'; return bot(prefix + 'What would you like our team to help with?'); }
      return submitLead();
    }
    function handleFlow(text) {
      var f = state.flow, c = state.contact, skip = /^skip$/i.test(text.trim());
      if (/^(cancel|stop|never ?mind|no thanks)$/i.test(text.trim())) { state.flow = null; return bot('No problem. What else can I help with?', START_CHIPS); }
      if (f.step === 'name') { c.name = text.trim().slice(0, 80); return nextStep(); }
      if (f.step === 'email') {
        var m = text.match(EMAIL_RE);
        if (!m) return bot('That doesn\'t look like an email address. Could you check it?');
        c.email = m[0]; return nextStep();
      }
      if (f.step === 'phone') {
        if (skip) { c.phone = ''; return nextStep(); }
        var digits = text.replace(/[^\d+]/g, '');
        if (digits.replace(/\D/g, '').length < 7) return bot('That number looks too short. Try again with the full number, or tap Skip.', ['Skip']);
        c.phone = text.trim().slice(0, 30); return nextStep();
      }
      if (f.step === 'company') { c.company = skip ? '' : text.trim().slice(0, 120); return nextStep(); }
      if (f.step === 'note') { state.pending = text.trim().slice(0, 1000); return nextStep(); }
    }
    function submitLead() {
      var f = state.flow, c = state.contact;
      state.flow = null; save();
      var kind = f.kind === 'demo' ? 'Demo request' : 'Help request';
      var fields = {
        name: c.name, email: c.email, phone: c.phone || '-', company: c.company || '-',
        'Request': kind + ' (from the website chat)',
        'Their question': state.pending || '-',
        'Chat transcript': transcript()
      };
      busy = true;
      var sending = showTyping();
      return sendLead('New lead from chat: ' + c.name + (c.company ? ' (' + c.company + ')' : ''), fields, {
        autoresponse: 'Thanks for reaching out to Aixent! We got your message and will get back to you within 24 hours.'
      }).then(function (res) {
        sending.remove();
        busy = false;
        state.pending = '';
        if (res.ok) {
          state.leadSent = true;
          track('chat', 'Left contact details');
          return bot('Done! ✅ I\'ve passed this to our team. They\'ll reach out to <b>' + esc(c.email) + '</b> within 24 hours. Anything else I can help with?', ['💰 Pricing', '🎙️ Voice agents', 'No, that\'s all']);
        }
        return bot('I couldn\'t send that automatically. Please <a href="' + mailto('Website enquiry from ' + c.name, fields) + '">email it to our team</a> and they\'ll get back to you within 24 hours.', START_CHIPS);
      });
    }

    function respond(text) {
      if (state.flow) return handleFlow(text);
      var em = text.match(EMAIL_RE);
      if (em && !state.contact.email) {
        state.contact.email = em[0];
        state.flow = { kind: 'human', step: null };
        if (!state.pending) state.pending = text;
        return nextStep('Thanks! ');
      }
      if (/^no,? that'?s all$/i.test(text.trim())) return bot('Happy to help! If anything else comes up, I\'m right here. 👋');
      var hit = classify(text);
      if (hit && hit.flow) { if (hit.flow === 'human' && !/^(🙋 )?talk to a human$|^yes, contact me$/i.test(text.trim())) state.pending = state.pending || text; return startFlow(hit.flow); }
      if (hit) { track('chat', 'Asked about ' + hit.id); return bot(hit.a, hit.chips || START_CHIPS); }
      state.pending = text;
      track('chat', 'Unanswered: ' + text);
      return bot('Good question. I don\'t have a reliable answer to that, and I\'d rather not guess. Shall I pass it to our team? They usually reply within 24 hours.', ['Yes, contact me', '📅 Book a demo', '💰 Pricing']);
    }
    function userSays(text) {
      text = String(text || '').trim();
      if (!text || busy) return;
      var m = { from: 'user', text: text.slice(0, 500), t: t() };
      state.msgs.push(m); render(m); setChips([]); save();
      if (state.msgs.filter(function (x) { return x.from === 'user'; }).length === 1) track('chat', 'Started chatting');
      respond(text.replace(/^[^\w\u0900-\u097f]+/, ''));
    }

    function open(prefill) {
      panel.hidden = false; root.classList.add('ax-open');
      launch.setAttribute('aria-expanded', 'true'); launch.setAttribute('aria-label', 'Close chat');
      badge.hidden = true; teaser.hidden = true; state.open = true; state.teaserShown = true; save();
      if (!state.msgs.length && !prefill) {
        track('chat', 'Opened chat');
        bot('Hi! 👋 I\'m the ' + esc(CFG.chatName) + '. I can answer questions about our AI agents, pricing and setup, or book you a free demo. What would you like to know?', START_CHIPS, 500);
      }
      if (prefill) userSays(prefill);
      else if (matchMedia('(min-width: 700px)').matches) setTimeout(function () { input.focus(); }, 50);
    }
    function close() {
      panel.hidden = true; root.classList.remove('ax-open');
      launch.setAttribute('aria-expanded', 'false'); launch.setAttribute('aria-label', 'Open chat');
      state.open = false; save();
    }

    launch.addEventListener('click', function () { panel.hidden ? open() : close(); });
    $('.ax-min').addEventListener('click', close);
    $('.ax-teaser-x').addEventListener('click', function (e) { e.stopPropagation(); teaser.hidden = true; state.teaserShown = true; save(); });
    teaser.addEventListener('click', function () { open(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; userSays(v); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) close(); });
    document.addEventListener('click', function (e) {
      var trig = e.target.closest && e.target.closest('[data-open-chat]');
      if (trig) { e.preventDefault(); open(trig.getAttribute('data-open-chat') || ''); }
    });

    // restore this session's conversation
    state.msgs.forEach(render);
    if (state.chips && state.chips.length) setChips(state.chips);
    if (state.open) open();
    if (!state.teaserShown && !state.msgs.length) {
      setTimeout(function () {
        if (state.open || state.teaserShown) return;
        teaser.hidden = false; badge.hidden = false; state.teaserShown = true; save();
      }, CFG.chatGreetDelaySeconds * 1000);
    }

    return { state: state, open: open, close: close, transcript: transcript, say: userSays };
  }
  document.addEventListener('DOMContentLoaded', function () { chat = buildChat(); window.Aixent.chat = chat; });

  // Call before a script-driven page change (e.g. after signing in) so it isn't reported as the visitor leaving.
  function skipReport() { skipReportOnce = true; setTimeout(function () { skipReportOnce = false; }, 4000); }
  window.Aixent = { config: CFG, track: track, sendLead: sendLead, context: context, mailto: mailto, esc: esc, session: session, chat: null, skipReport: skipReport };
})();
