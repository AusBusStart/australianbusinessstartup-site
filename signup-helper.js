/*
 * signup-helper.js
 * Australian Business Startup - email typo hints on the native sign-up forms,
 * then a fetch to our own sign-up address so the page can show the result
 * without leaving the form.
 *
 * The address check only sends the domain (the part after @) to Google Public
 * DNS. It fails open if DNS is unreachable. A warning holds the first submit
 * once and offers a one-click fix ("Did you mean name@domain?"). Pressing the
 * button again sends anyway. The server checks the domain again.
 */
(function () {
  'use strict';

  var HOLD_SUBMIT_ON_WARNING = true;
  var DNS_URL = 'https://dns.google/resolve';
  var DNS_TIMEOUT_MS = 3000;

  var DOMAINS = [
    'gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.com.au', 'outlook.com',
    'outlook.com.au', 'live.com', 'live.com.au', 'msn.com', 'yahoo.com',
    'yahoo.com.au', 'ymail.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com',
    'protonmail.com', 'proton.me', 'bigpond.com', 'bigpond.net.au',
    'bigpond.com.au', 'telstra.com', 'optusnet.com.au', 'iinet.net.au',
    'tpg.com.au', 'westnet.com.au', 'internode.on.net', 'dodo.com.au',
    'ozemail.com.au', 'aapt.net.au', 'adam.com.au', 'exetel.com.au',
    'people.net.au', 'netspace.net.au', 'skymesh.com.au', 'zoho.com',
    'fastmail.com', 'gmx.com'
  ];
  var DIRECT = {
    'gmail.com.au': 'gmail.com', 'gmail.co': 'gmail.com', 'gmai.com': 'gmail.com',
    'gamil.com': 'gmail.com', 'gmial.com': 'gmail.com', 'gmal.com': 'gmail.com',
    'gnail.com': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.con.au': 'gmail.com',
    'hotmail.co': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com',
    'hotmail.con': 'hotmail.com', 'hotmail.con.au': 'hotmail.com.au',
    'outlook.co': 'outlook.com', 'outlok.com': 'outlook.com', 'outllok.com': 'outlook.com',
    'outlook.con': 'outlook.com', 'outlook.com.a': 'outlook.com.au',
    'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com', 'yahoo.con.au': 'yahoo.com.au',
    'icloud.co': 'icloud.com', 'icloud.con': 'icloud.com',
    'bigpond.co': 'bigpond.com', 'bigpond.con': 'bigpond.com',
    'bigpond.con.au': 'bigpond.com.au', 'bigpond.net': 'bigpond.net.au'
  };
  var TLD_FIXES = [
    [/\.con$/, '.com'], [/\.cmo$/, '.com'], [/\.ocm$/, '.com'], [/\.vom$/, '.com'],
    [/\.comm$/, '.com'], [/\.om$/, '.com'], [/\.comau$/, '.com.au'],
    [/\.com\.au\.$/, '.com.au'], [/\.com\.u$/, '.com.au'], [/\.com\.a$/, '.com.au'],
    [/\.co\.au$/, '.com.au'], [/\.cm\.au$/, '.com.au'], [/\.con\.au$/, '.com.au'],
    [/\.net\.u$/, '.net.au'], [/\.netau$/, '.net.au'], [/\.ent\.au$/, '.net.au']
  ];

  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    if (Math.abs(m - n) > 2) return 99;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 0; j <= n; j++) { d[0][j] = j; }
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[m][n];
  }

  function suggestDomain(domain) {
    if (DOMAINS.indexOf(domain) !== -1) return null;
    if (DIRECT[domain]) return DIRECT[domain];
    var fixed = domain, k;
    for (k = 0; k < TLD_FIXES.length; k++) fixed = fixed.replace(TLD_FIXES[k][0], TLD_FIXES[k][1]);
    if (fixed !== domain && DIRECT[fixed]) return DIRECT[fixed];
    if (DOMAINS.indexOf(fixed) !== -1) return fixed;
    if (DOMAINS.indexOf(fixed + '.au') !== -1 && !/^(tpg|live|yahoo|hotmail|outlook)\.com$/.test(fixed)) return fixed + '.au';
    var best = null, bestD = 99;
    for (k = 0; k < DOMAINS.length; k++) {
      var dd = lev(fixed, DOMAINS[k]);
      if (dd < bestD) { bestD = dd; best = DOMAINS[k]; }
    }
    var limit = best && best.length >= 10 ? 2 : 1;
    if (best && bestD > 0 && bestD <= limit) return best;
    if (fixed !== domain) return fixed;
    return null;
  }

  var dnsCache = {};
  function dnsQuery(name, type) {
    var url = DNS_URL + '?name=' + encodeURIComponent(name) + '&type=' + type;
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, DNS_TIMEOUT_MS);
    return fetch(url, { signal: ctl ? ctl.signal : undefined, headers: { accept: 'application/dns-json' } })
      .then(function (r) { clearTimeout(t); return r.json(); });
  }
  function checkDomain(domain) {
    if (dnsCache[domain]) return dnsCache[domain];
    var p = dnsQuery(domain, 'MX').then(function (mx) {
      if (mx.Status === 3) return 'nodomain';
      if (mx.Status !== 0) return 'unknown';
      var ans = (mx.Answer || []).filter(function (a) { return a.type === 15; });
      if (ans.length) {
        var nullMx = ans.every(function (a) { return /^\d+\s+\.?$/.test(a.data.trim()); });
        return nullMx ? 'nomail' : 'ok';
      }
      return dnsQuery(domain, 'A').then(function (a) {
        return (a.Status === 0 && (a.Answer || []).length) ? 'ok' : 'nomail';
      });
    }).catch(function () { return 'unknown'; });
    dnsCache[domain] = p;
    return p;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function named(form, name) {
    return form.querySelector('[name="' + name + '"]');
  }

  function attach(form) {
    if (form.__absHelper) return;
    var email = named(form, 'email');
    var status = form.querySelector('.form-status');
    var button = form.querySelector('button[type="submit"]');
    if (!email || !status || !button) return;
    form.__absHelper = true;
    var first = named(form, 'firstname');
    var page = named(form, 'page');
    var fallback = form.getAttribute('data-success') || 'You\'re subscribed.';
    var buttonText = button.textContent;
    var sending = false;

    var style = document.createElement('style');
    style.textContent =
      '.abs-hint{font-size:14px;line-height:1.4;margin:6px 0 0;padding:8px 10px;border-radius:6px}' +
      '.abs-hint.warn{background:#fff4e2;color:#7a4b00;border:1px solid #f0c987}' +
      '.abs-hint.bad{background:#fdecec;color:#8a1c1c;border:1px solid #f2b8b8}' +
      '.abs-hint button,.form-status button{font:inherit;background:none;border:0;padding:0;color:#0b5cad;text-decoration:underline;cursor:pointer}' +
      '.form-status.is-error{color:#8a1c1c}' +
      '.abs-signup [hidden],.abs-signup.is-done .field,.abs-signup.is-done .consent,.abs-signup.is-done .cf-turnstile,.abs-signup.is-done button[type="submit"]{display:none !important}';
    document.head.appendChild(style);

    var hint = document.createElement('div');
    hint.className = 'abs-hint';
    hint.setAttribute('role', 'status');
    hint.style.display = 'none';
    email.insertAdjacentElement('afterend', hint);

    var state = { value: '', level: null, held: false, seq: 0 };

    function show(level, html) {
      state.level = level;
      if (!level) { hint.style.display = 'none'; hint.innerHTML = ''; }
      else { hint.className = 'abs-hint ' + level; hint.innerHTML = html; hint.style.display = 'block'; }
    }

    function evaluate() {
      var v = email.value.trim().toLowerCase();
      if (v === state.value) return;
      state.value = v; state.held = false;
      var seq = ++state.seq;
      var at = v.lastIndexOf('@');
      if (at < 1 || v.indexOf('.', at) === -1) { show(null); return; }
      var local = v.slice(0, at), domain = v.slice(at + 1);
      var sug = suggestDomain(domain);
      if (sug) {
        var full = local + '@' + sug;
        show('warn', 'Did you mean <button type="button" data-fix="' + esc(full) + '">' +
          esc(local) + '@<strong>' + esc(sug) + '</strong></button>?');
      } else {
        show(null);
      }
      checkDomain(domain).then(function (res) {
        if (seq !== state.seq) return;
        if (res === 'nodomain' || res === 'nomail') {
          var msg = res === 'nodomain'
            ? '<strong>' + esc(domain) + '</strong> doesn\'t seem to exist, so we couldn\'t email you there. Please check the spelling.'
            : '<strong>' + esc(domain) + '</strong> doesn\'t seem to accept email. Please check the spelling.';
          if (sug) msg += ' Did you mean <button type="button" data-fix="' + esc(local + '@' + sug) + '">' +
            esc(local) + '@<strong>' + esc(sug) + '</strong></button>?';
          show('bad', msg);
        }
      });
    }

    hint.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-fix]');
      if (!b) return;
      email.value = b.getAttribute('data-fix');
      evaluate();
      email.focus();
    });
    email.addEventListener('blur', evaluate);
    email.addEventListener('change', evaluate);
    email.addEventListener('input', function () {
      if (state.level && email.value.trim().toLowerCase() !== state.value) { state.value = null; show(null); }
    });

    function setBusy(busy) {
      sending = busy;
      button.disabled = busy;
      button.textContent = busy ? 'Sending...' : buttonText;
    }
    function resetTurnstile() {
      var widget = form.querySelector('.cf-turnstile');
      try {
        if (window.turnstile && typeof window.turnstile.reset === 'function') {
          window.turnstile.reset(widget || undefined);
        }
      } catch (err) {
        // A failed reset should not hide the error message.
      }
    }
    function showError(message) {
      resetTurnstile();
      status.hidden = false;
      status.className = 'form-status is-error';
      status.textContent = message;
    }
    function showDone(message) {
      setBusy(false);
      form.classList.add('is-done');
      hint.style.display = 'none';
      status.hidden = false;
      status.className = 'form-status';
      status.textContent = message;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      if (page) page.value = window.location.href;
      var honey = named(form, 'company_website');
      if (honey && honey.value.trim()) {
        showDone(fallback);
        return;
      }
      evaluate();
      if (HOLD_SUBMIT_ON_WARNING && state.level && !state.held) {
        state.held = true;
        hint.insertAdjacentHTML('beforeend',
          '<br><em>If the address is right, press the button again to continue.</em>');
        email.focus();
        return;
      }
      if (!form.reportValidity()) return;
      var widget = form.querySelector('.cf-turnstile');
      var tokenEl = form.querySelector('[name="cf-turnstile-response"]');
      if (!tokenEl) tokenEl = form.querySelector('[name="cf_turnstile_response"]');
      if (widget && (!tokenEl || !tokenEl.value)) {
        showError('Please complete the security check and try again.');
        return;
      }
      setBusy(true);
      status.hidden = true;
      var params = new URLSearchParams(new FormData(form));
      params.set('page_url', window.location.href);
      if (tokenEl) params.set('cf_turnstile_response', tokenEl.value);
      fetch(form.action, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/x-www-form-urlencoded'
        },
        body: params.toString()
      }).then(function (r) {
        return r.json().then(function (data) {
          return { ok: r.ok, data: data || {} };
        });
      }).then(function (result) {
        if (!result.ok || !result.data.success) {
          setBusy(false);
          showError(result.data.message || 'Something went wrong. Please try again in a minute.');
          return;
        }
        showDone(result.data.message || fallback);
      }).catch(function () {
        setBusy(false);
        showError('Something went wrong. Please try again in a minute, or email admin@australianbusinessstartup.com.au.');
      });
    });
  }

  function start() {
    var forms = document.querySelectorAll('form.abs-signup');
    for (var i = 0; i < forms.length; i++) attach(forms[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
