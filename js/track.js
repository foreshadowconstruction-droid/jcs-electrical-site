/*
  JCS site behaviour tracking.
  Sends Google Analytics events only. It never sends what a visitor types:
  only which button, link, form or step they used.

  Events:
    cta_click            a button was tapped (text, where on the page, where it goes)
    internal_link_click  a link to another page on this site was tapped
    contact_click        a "text us" or "email us" link was tapped (calls are click_to_call)
    quote_popup_open     the pop-up form opened
    quote_popup_close    the pop-up form was closed without sending
    lead_form_start      first keystroke in a form
    lead_form_submit     the Send button was pressed
    lead_form_error      the send failed
    lead_form_abandon    left the page with a started form that was never sent
    tool_step            a step of a price tool was reached
    tool_error           a price tool showed an error on a step
    tool_abandon         left a price tool before the last step
    faq_open             a question was opened
    scroll_depth         25, 50 and 75 percent of the page (Analytics does 90 itself)

  Details use a small set of names so Analytics needs only four custom
  dimensions: form_name, last_field, step and link_location. Button text,
  link address and scroll percent use names Analytics already knows
  (link_text, link_url, percent_scrolled). The page address tells which
  price tool an event came from.
*/
(function () {
  'use strict';
  var GA = 'G-195N7PRDMW';

  function send(name, params) {
    try {
      if (typeof window.gtag !== 'function') return;
      var p = { send_to: GA, transport_type: 'beacon' };
      for (var k in (params || {})) {
        if (params[k] !== undefined && params[k] !== null && params[k] !== '') p[k] = params[k];
      }
      window.gtag('event', name, p);
    } catch (e) {}
  }

  function clean(s, n) {
    return String(s || '').replace(/\s+/g, ' ').trim().slice(0, n || 80);
  }

  // Path on this site, or the host name for another site. Never the query string.
  function target(href) {
    try {
      var u = new URL(href, window.location.href);
      return u.origin === window.location.origin ? (u.pathname + u.hash) : u.hostname;
    } catch (e) { return ''; }
  }

  // Which part of the page an element sits in.
  function where(el) {
    if (!el || !el.closest) return 'page';
    if (el.closest('#leadModal')) return 'popup';
    if (el.closest('[class*="sticky"]')) return 'sticky_bar';
    if (el.closest('header, .announcement-bar, [class*="topbar"]')) return 'header';
    if (el.closest('#mobileNavDrawer, nav')) return 'menu';
    if (el.closest('footer')) return 'footer';
    var step = el.closest('[data-step]');
    if (step) return 'step_' + step.getAttribute('data-step');
    var sec = el.closest('section[id], div[id]');
    if (sec && sec.id) return clean(sec.id, 40);
    var any = el.closest('section');
    if (any && any.className) return clean(String(any.className).split(' ')[0], 40);
    return 'page';
  }

  var lastCta = '';

  // ---- Clicks -------------------------------------------------------------
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var faq = t.closest('.faq-question');
    if (faq) {
      var item = faq.closest('.faq-item');
      if (!item || !item.classList.contains('is-open')) {
        send('faq_open', { link_text: clean(faq.textContent, 100).replace(/\s*[+\-]$/, '') });
      }
      return;
    }

    var el = t.closest('a, button');
    if (!el) return;
    if (el.id === 'modalCloseBtn' || el.id === 'nextBtn' || el.id === 'backBtn') return;
    if (el.tagName === 'BUTTON' && el.type === 'submit') return;

    var href = el.getAttribute('href') || '';
    if (/^tel:/i.test(href)) return; // counted as click_to_call in the page head
    if (/^sms:/i.test(href)) { send('contact_click', { method: 'text', link_location: where(el) }); return; }
    if (/^mailto:/i.test(href)) { send('contact_click', { method: 'email', link_location: where(el) }); return; }

    var isCta = el.tagName === 'BUTTON' ||
      el.matches('.btn-primary, .btn-secondary, .open-quote-modal, a[href="#contact"], a[href="#quote"], [class*="btn"], [class*="cta"], [class*="chip"], [class*="pill"]');

    if (isCta) {
      lastCta = clean(el.textContent, 60) || clean(el.getAttribute('aria-label'), 60);
      send('cta_click', { link_text: lastCta, link_location: where(el), link_url: href ? target(href) : '' });
      return;
    }

    if (el.tagName === 'A' && href && href.charAt(0) !== '#') {
      var u;
      try { u = new URL(href, window.location.href); } catch (err) { return; }
      if (u.origin !== window.location.origin) return; // Analytics counts links to other sites itself
      send('internal_link_click', { link_text: clean(el.textContent, 60), link_url: u.pathname + u.hash, link_location: where(el) });
    }
  }, true);

  // ---- Forms --------------------------------------------------------------
  var forms = []; // { el, name, started, sent, last, touched }

  function formName(f) {
    return clean(f.getAttribute('data-form') || f.id || 'form', 60);
  }
  function fieldName(i) {
    return clean(i.getAttribute('name') || i.id || i.getAttribute('placeholder') || i.type || i.tagName, 40).toLowerCase();
  }
  function stateOf(f) {
    for (var i = 0; i < forms.length; i++) if (forms[i].el === f) return forms[i];
    var s = { el: f, name: formName(f), started: false, sent: false, last: '', touched: {} };
    forms.push(s);
    return s;
  }
  function count(o) { var n = 0; for (var k in o) n++; return n; }

  document.addEventListener('input', function (e) {
    var i = e.target;
    if (!i || !i.form || i.name === 'company' || i.type === 'hidden') return; // "company" is the bot trap
    var s = stateOf(i.form);
    s.last = fieldName(i);
    s.touched[s.last] = 1;
    if (!s.started) {
      s.started = true;
      send('lead_form_start', { form_name: s.name, last_field: s.last, link_location: where(i.form) });
    }
  }, true);

  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || f.tagName !== 'FORM') return;
    var s = stateOf(f);
    s.sent = true;
    send('lead_form_submit', { form_name: s.name, fields_filled: count(s.touched) });
  }, true);

  // The site's own "that did not send" handler.
  try {
    if (window.JCSLead && typeof window.JCSLead.failed === 'function') {
      var oldFailed = window.JCSLead.failed;
      window.JCSLead.failed = function (f) {
        try {
          var s = f ? stateOf(f) : null;
          if (s) s.sent = false;
          send('lead_form_error', { form_name: s ? s.name : 'form' });
        } catch (err) {}
        return oldFailed.apply(this, arguments);
      };
    }
  } catch (e) {}

  // ---- Pop-up form --------------------------------------------------------
  function watchPopup() {
    var m = document.getElementById('leadModal');
    if (!m || !window.MutationObserver) return;
    var open = m.classList.contains('is-active');
    new MutationObserver(function () {
      var now = m.classList.contains('is-active');
      if (now === open) return;
      open = now;
      if (now) { send('quote_popup_open', { link_text: lastCta }); return; }
      var f = m.querySelector('form');
      var s = f ? stateOf(f) : null;
      if (s && s.sent) return;
      send('quote_popup_close', { form_started: s && s.started ? 'yes' : 'no', last_field: s ? s.last : '' });
    }).observe(m, { attributes: true, attributeFilter: ['class'] });
  }

  // ---- Price tools (pages built from <section data-step="...">) -----------
  var tool = null;

  function watchTool() {
    var steps = Array.prototype.slice.call(document.querySelectorAll('section[data-step]'));
    if (!steps.length || !window.MutationObserver) return;
    var seg = window.location.pathname.replace(/\/+$/, '').split('/').pop() || 'home';
    tool = { name: clean(seg, 40), seen: {}, last: '', order: 0 };

    function visible() {
      for (var i = 0; i < steps.length; i++) if (!steps[i].hidden) return steps[i].getAttribute('data-step');
      return '';
    }
    function mark() {
      var id = visible();
      if (!id || tool.seen[id]) { if (id) tool.last = id; return; }
      tool.seen[id] = 1;
      tool.last = id;
      tool.order++;
      send('tool_step', { step: id, step_number: tool.order });
    }
    mark();
    var o = new MutationObserver(mark);
    steps.forEach(function (s) { o.observe(s, { attributes: true, attributeFilter: ['hidden'] }); });

    var err = document.getElementById('err');
    if (err) {
      new MutationObserver(function () {
        if (!err.hidden && clean(err.textContent)) {
          send('tool_error', { step: tool.last, link_text: clean(err.textContent, 90) });
        }
      }).observe(err, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  // ---- Scroll -------------------------------------------------------------
  var marks = [25, 50, 75], hit = {}, ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      var d = document.documentElement;
      var full = d.scrollHeight - window.innerHeight;
      if (full < 200) return; // short page: nothing to measure
      var pct = (window.pageYOffset || d.scrollTop) / full * 100;
      for (var i = 0; i < marks.length; i++) {
        if (pct >= marks[i] && !hit[marks[i]]) {
          hit[marks[i]] = 1;
          send('scroll_depth', { percent_scrolled: marks[i] });
        }
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  // ---- Leaving the page ---------------------------------------------------
  var left = false;
  function leaving() {
    if (left) return;
    left = true;
    for (var i = 0; i < forms.length; i++) {
      var s = forms[i];
      if (s.started && !s.sent) {
        send('lead_form_abandon', { form_name: s.name, last_field: s.last, fields_filled: count(s.touched) });
      }
    }
    if (tool && tool.last && tool.last !== 'done' && tool.order > 1) {
      send('tool_abandon', { step: tool.last, step_number: tool.order });
    }
  }
  window.addEventListener('pagehide', leaving);
  // A page restored from the back/forward cache can be left a second time.
  window.addEventListener('pageshow', function (e) { if (e.persisted) left = false; });

  // Wait for the page's own scripts to finish (they build the pop-up form).
  function start() { watchPopup(); watchTool(); }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();
