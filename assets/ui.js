/* Aixent page components: the ROI calculator and lead forms marked data-lead. */
(function () {
  'use strict';
  var A = window.Aixent || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var inr = function (n) { return '₹' + Math.round(n).toLocaleString('en-IN'); };
  var short = function (n) {
    if (n >= 1e7) return '₹' + (n / 1e7).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, '') + ' Cr';
    if (n >= 1e5) return '₹' + (n / 1e5).toFixed(n >= 1e6 ? 0 : 1).replace(/\.0$/, '') + ' L';
    return inr(n);
  };
  var PLANS = [{ name: 'Starter', max: 500, price: 15000 }, { name: 'Growth', max: 2000, price: 35000 }, { name: 'Scale', max: Infinity, price: 0 }];

  /* ── ROI calculator ── */
  var roi = $('[data-roi]');
  if (roi) (function () {
    var f = {
      vol: $('[name=vol]', roi), miss: $('[name=miss]', roi), val: $('[name=val]', roi), conv: $('[name=conv]', roi)
    };
    // deal value slider is logarithmic: ₹1,000 → ₹50,00,000
    var valOf = function (p) { var v = 1000 * Math.pow(5000, p / 100); var mag = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v / mag) * mag; };
    var out = {};
    $$('[data-out]', roi).forEach(function (o) { out[o.getAttribute('data-out')] = o; });
    var touched = false, last = null;
    function calc() {
      var vol = +f.vol.value, miss = +f.miss.value / 100, val = valOf(+f.val.value), conv = +f.conv.value / 100;
      var missed = Math.round(vol * miss), lost = missed * conv * val;
      var plan = PLANS.filter(function (p) { return vol <= p.max; })[0];
      var breakEven = plan.price ? Math.max(1, Math.ceil(plan.price / Math.max(val * 1, 1))) : 0;
      $$('input[type=range]', roi).forEach(function (r) { r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); });
      out.vol.textContent = vol.toLocaleString('en-IN') + ' / month';
      out.miss.textContent = Math.round(miss * 100) + '%';
      out.val.textContent = inr(val);
      out.conv.textContent = Math.round(conv * 100) + '%';
      out.lost.textContent = short(lost);
      out.year.textContent = short(lost * 12) + ' a year';
      out.missed.textContent = missed.toLocaleString('en-IN');
      out.wins.textContent = (missed * conv).toFixed(missed * conv < 10 ? 1 : 0).replace(/\.0$/, '');
      out.plan.innerHTML = plan.price
        ? 'At ' + vol.toLocaleString('en-IN') + ' conversations a month, <b>' + plan.name + '</b> fits (' + inr(plan.price) + '/month). It pays for itself if it wins back <b>' + breakEven + ' customer' + (breakEven > 1 ? 's' : '') + '</b> a month.'
        : 'At ' + vol.toLocaleString('en-IN') + ' conversations a month, you\'re in <b>Scale</b> territory: unlimited agents and conversations, priced for your volume.';
      last = { vol: vol, missPct: Math.round(miss * 100), val: val, convPct: Math.round(conv * 100), missed: missed, wins: out.wins.textContent, lost: lost, plan: plan.name };
    }
    $$('input[type=range]', roi).forEach(function (r) {
      r.addEventListener('input', function () { calc(); if (!touched) { touched = true; if (A.track) A.track('demo', 'Used the ROI calculator'); } });
    });
    calc();
    var form = $('.roi-mail', roi), status = $('.roi-status', roi);
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = form.email.value.trim(), btn = $('button', form);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { status.className = 'roi-status err'; status.textContent = 'Please enter a valid email.'; return; }
      btn.disabled = true; status.className = 'roi-status'; status.textContent = 'Sending…';
      var fields = {
        email: email, 'Enquiries per month': last.vol.toLocaleString('en-IN'), 'Missed or late': last.missPct + '% (' + last.missed.toLocaleString('en-IN') + ' a month)', 'Customers lost': last.wins + ' a month', 'Average customer value': inr(last.val),
        'Conversion rate': last.convPct + '%', 'Revenue at risk': inr(last.lost) + ' a month (' + inr(last.lost * 12) + ' a year)', 'Suggested plan': last.plan
      };
      A.sendLead('ROI estimate: ' + short(last.lost) + '/month at risk · ' + email, fields, {
        autoresponse: 'Your Aixent estimate: with ' + last.vol.toLocaleString('en-IN') + ' enquiries a month and about ' + last.missPct + '% (' + last.missed.toLocaleString('en-IN') + ') missed or answered late, roughly ' + inr(last.lost) + ' a month (' + inr(last.lost * 12) + ' a year) is at risk, based on an average customer value of ' + inr(last.val) + ' and a ' + last.convPct + '% conversion rate. Suggested plan: ' + last.plan + '. Reply to this email and we\'ll walk you through how an Aixent agent would recover it.'
      }).then(function (res) {
        btn.disabled = false;
        if (res.ok) { status.className = 'roi-status'; status.textContent = '✓ Sent. Check your inbox; our team may follow up with ideas.'; form.reset(); return; }
        status.className = 'roi-status err';
        status.innerHTML = 'Couldn\'t send it. <a href="' + A.mailto('ROI estimate', fields) + '">Email it to us instead →</a>';
      });
    });
  })();

  /* ── generic lead forms: <form data-lead="Subject prefix"> ── */
  $$('form[data-lead]').forEach(function (form) {
    var status = $('.df-status', form), done = form.nextElementSibling && form.nextElementSibling.matches('.df-done') ? form.nextElementSibling : null;
    var started = false;
    form.addEventListener('input', function () { if (!started) { started = true; if (A.track) A.track('form', 'Started form: ' + form.getAttribute('data-lead')); } });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var data = Object.fromEntries(new FormData(form));
      if (data._honey) return;
      delete data._honey;
      var btn = $('button[type=submit]', form), label = $('span', btn) || btn, was = label.textContent;
      btn.disabled = true; label.textContent = 'Sending…';
      if (status) { status.className = 'df-status'; status.textContent = ''; }
      var fields = {};
      Object.keys(data).forEach(function (k) { fields[k] = data[k] || '-'; });
      var subject = form.getAttribute('data-lead') + ': ' + (data.name || data.email || '') + (data.company ? ' (' + data.company + ')' : '');
      A.sendLead(subject, fields, { autoresponse: form.getAttribute('data-autoresponse') || 'Thanks for contacting Aixent! We\'ve got your message and will reply within 24 hours.' }).then(function (res) {
        btn.disabled = false; label.textContent = was;
        if (res.ok) {
          if (done) { form.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); }
          else if (status) { status.textContent = '✓ Sent. We\'ll reply within 24 hours.'; form.reset(); }
          if (A.celebrate) A.celebrate();
          return;
        }
        if (status) {
          status.className = 'df-status err';
          status.innerHTML = 'We couldn\'t send it. <a href="' + A.mailto(subject, fields) + '">Email it to us instead →</a>';
        }
      });
    });
  });

  /* ── links that should pre-fill the contact form ── */
  var params = new URLSearchParams(location.search);
  $$('form[data-lead] [name]').forEach(function (el) { if (params.get(el.name)) el.value = params.get(el.name); });
  // signed-in visitors: pre-fill name / email / company
  var u = A.auth && A.auth.user();
  if (u) $$('form[data-lead], #demoForm').forEach(function (form) {
    [['name', u.name], ['email', u.email], ['company', u.company], ['phone', u.phone]].forEach(function (p) {
      var el = form.elements.namedItem(p[0]); if (el && !el.value && p[1]) el.value = p[1];
    });
  });
})();
