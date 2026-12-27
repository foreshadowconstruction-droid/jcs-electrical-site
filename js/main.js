/* ==========================================================================
   JCS ELECTRICAL - MAIN INTERACTIVE JAVASCRIPT
   Lead Modal, Mobile Menu, Accordion & GHL Lead Ingestion
   ========================================================================== */

// Site root, worked out from this script's own address, so page links work on any host or folder.
var JCS_SITE_ROOT = (function () {
  try { return new URL('..', document.currentScript.src).href; } catch (e) { return '/'; }
})();

// Who a page is for. Each landing page says so on its <body> tag:
// data-lead-kind="residential" or data-lead-kind="commercial".
// Shared pages (the quote page) leave it off and get wording that is true for both.
function jcsLeadKind() {
  var kind = document.body ? (document.body.getAttribute('data-lead-kind') || '') : '';
  return (kind === 'residential' || kind === 'commercial') ? kind : '';
}

// The reply promise: one business day for homeowners, 24 hours for commercial clients.
function jcsReplyPromise() {
  var kind = jcsLeadKind();
  if (kind === 'commercial') return 'within 24 hours';
  if (kind === 'residential') return 'within one business day';
  return 'within one business day, or within 24 hours for commercial jobs';
}

// ---------------------------------------------------------------------------
// LEADS: the one place that sends every form on the site.
// JCS_LEAD_URL is the JCS GoHighLevel inbound webhook address (workflow
// "Inbound Leads - New Website"). If it is ever empty or GoHighLevel rejects a
// lead, the form shows the "call or text us" message instead of the thank-you
// page, so a lead is never lost silently.
// Never put an API key or token here: this file is public.
// ---------------------------------------------------------------------------
var JCS_LEAD_URL = 'https://services.leadconnectorhq.com/hooks/BAYbN90etyZgMq6YR6Ki/webhook-trigger/42e5542e-8f1b-4007-993e-6e3adb92d1e1';

var JCSLead = (function () {
  var KEY = 'jcs_first_touch';

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }

  // Where this visitor came from, worked out once on the first page they see.
  function detect() {
    var q = new URLSearchParams(window.location.search);
    var ref = document.referrer ? hostOf(document.referrer) : '';
    if (ref === window.location.hostname.replace(/^www\./, '')) ref = '';
    var us = (q.get('utm_source') || '').toLowerCase();
    var um = (q.get('utm_medium') || '').toLowerCase();
    var paid = /cpc|ppc|paid/.test(um);
    var src = 'Website';

    if (q.get('gclid') || q.get('gbraid') || q.get('wbraid')) src = 'Google Ads';
    else if (q.get('msclkid')) src = 'Bing Ads';
    else if (us) {
      if (/google|gbp/.test(us)) src = paid ? 'Google Ads' : 'Google Business Profile';
      else if (/bing|microsoft/.test(us)) src = paid ? 'Bing Ads' : 'Bing Places';
      else if (/facebook|meta|^fb$/.test(us)) src = 'Facebook';
      else if (/instagram|^ig$/.test(us)) src = 'Instagram';
      else if (/tiktok/.test(us)) src = 'TikTok';
      else if (/chatgpt|openai/.test(us)) src = paid ? 'ChatGPT Ads' : 'ChatGPT';
      else if (/perplexity/.test(us)) src = 'Perplexity';
      else if (/copilot/.test(us)) src = 'Copilot';
      else if (/craigslist/.test(us)) src = 'Craigslist';
      else if (/sign|truck|van|yard/.test(us)) src = 'Sign or direct';
      else src = us;
    }
    else if (/(^|\.)(chatgpt\.com|openai\.com)$/.test(ref)) src = 'ChatGPT';
    else if (/(^|\.)perplexity\.ai$/.test(ref)) src = 'Perplexity';
    else if (/^copilot\.microsoft\.com$/.test(ref)) src = 'Copilot';
    else if (/^gemini\.google\.com$/.test(ref)) src = 'Gemini';
    else if (/(^|\.)google\.[a-z.]+$/.test(ref)) src = 'Google Search';
    else if (/(^|\.)bing\.com$/.test(ref)) src = 'Bing Search';
    else if (/(^|\.)tiktok\.com$/.test(ref)) src = 'TikTok';
    else if (/(^|\.)instagram\.com$/.test(ref)) src = 'Instagram';
    else if (/(^|\.)facebook\.com$/.test(ref)) src = 'Facebook';
    else if (ref) src = 'Referral ' + ref;
    else if (/\/quote\/?$/.test(window.location.pathname)) src = 'Sign or direct';

    return {
      leadSource: src,
      landingPage: window.location.pathname,
      referrer: ref,
      gclid: q.get('gclid') || '',
      msclkid: q.get('msclkid') || '',
      utmSource: us,
      utmMedium: um,
      utmCampaign: q.get('utm_campaign') || ''
    };
  }

  function firstTouch() {
    try {
      var saved = window.sessionStorage.getItem(KEY);
      if (saved) return JSON.parse(saved);
      var touch = detect();
      window.sessionStorage.setItem(KEY, JSON.stringify(touch));
      return touch;
    } catch (e) {
      return detect();
    }
  }

  var touch = firstTouch();

  // A phone number we can call back: at least 10 digits.
  function validPhone(phone) {
    return String(phone || '').replace(/\D/g, '').length >= 10;
  }

  // A second tap while a lead is still sending is ignored (it gets a promise
  // that never settles), so one request never becomes two leads.
  var inFlight = null;

  // Sends one lead. Resolves true only when GoHighLevel accepted it.
  function send(fields) {
    if (inFlight) return new Promise(function () {});
    // Safety net. Each form checks the number first and asks for a fix.
    if (!validPhone(fields.phone)) return Promise.resolve(false);
    var name = (fields.name || '').trim();
    var parts = name.split(/\s+/);
    var payload = {
      firstName: parts[0] || '',
      lastName: parts.slice(1).join(' '),
      name: name,
      phone: (fields.phone || '').trim(),
      email: (fields.email || '').trim(),
      service: fields.service || '',
      timeline: fields.timeline || '',
      notes: fields.notes || '',
      form: fields.form || 'Website form',
      page: window.location.pathname,
      leadType: jcsLeadKind(),
      leadSource: touch.leadSource,
      landingPage: touch.landingPage,
      referrer: touch.referrer,
      gclid: touch.gclid,
      msclkid: touch.msclkid,
      utmSource: touch.utmSource,
      utmMedium: touch.utmMedium,
      utmCampaign: touch.utmCampaign,
      tags: ['Website-Lead', touch.leadSource.replace(/[^A-Za-z0-9]+/g, '-') + '-Lead']
    };
    // The thank-you page reads this to show the right reply promise.
    try { window.sessionStorage.setItem('jcs_lead_kind', jcsLeadKind()); } catch (e) {}
    if (!JCS_LEAD_URL) return Promise.resolve(false);
    inFlight = fetch(JCS_LEAD_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      // Mark a real, accepted lead. The thank-you page counts a Google Ads
      // conversion only when this mark is there, so bots, refreshes and
      // direct visits to that page are not counted as leads.
      if (res.ok) { try { window.sessionStorage.setItem('jcs_lead_sent', '1'); } catch (e) {} }
      return !!res.ok;
    }).catch(function () { return false; }).then(function (ok) { inFlight = null; return ok; });
    return inFlight;
  }

  // Shown under a form when a lead could not be sent.
  function failed(formEl) {
    if (!formEl) return;
    var btn = formEl.querySelector('button[type="submit"]');
    if (btn) btn.disabled = false;
    if (formEl.querySelector('.jcs-lead-error')) return;
    var box = document.createElement('p');
    box.className = 'jcs-lead-error';
    box.setAttribute('role', 'alert');
    box.innerHTML = 'That did not send. Please call or text <a href="tel:+14255521502">(425) 552-1502</a>.';
    formEl.appendChild(box);
  }

  return { send: send, failed: failed, validPhone: validPhone, source: touch };
})();

document.addEventListener('DOMContentLoaded', function () {

  // 0. STICKY MOBILE CALL/QUOTE BAR
  // Injected before setupLeadModal() so its "Get Quote" link (.btn-primary)
  // is picked up by the generic ctaTriggers modal-open binding below.
  function setupStickyMobileCta() {
    const heroSection = document.getElementById('hero');
    if (!heroSection || document.getElementById('stickyMobileCta')) return;

    const bar = document.createElement('div');
    bar.className = 'sticky-mobile-cta';
    bar.id = 'stickyMobileCta';
    // A page can set data-price-href on <body> to send its main button to an
    // online price page instead of the pop-up form.
    const priceHref = document.body.getAttribute('data-price-href');
    bar.innerHTML = priceHref
      ? `
      <a href="tel:+14255521502" class="btn-secondary">Call Now</a>
      <a href="${priceHref}" class="btn-primary" data-no-modal>Get My Price</a>
    `
      : `
      <a href="tel:+14255521502" class="btn-secondary">Call Now</a>
      <a href="#contact" class="btn-primary">Get Quote</a>
    `;
    document.body.appendChild(bar);

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          bar.classList.toggle('is-visible', !entry.isIntersecting);
        });
      });
      observer.observe(heroSection);
    } else {
      bar.classList.add('is-visible');
    }
  }
  setupStickyMobileCta();

  // 1. LEAD FORM MODAL INJECTION & LOGIC
  function setupLeadModal() {
    let modalOverlay = document.getElementById('leadModal');

    // Create Modal HTML if not already statically rendered
    if (!modalOverlay) {
      modalOverlay = document.createElement('div');
      modalOverlay.className = 'lead-modal-overlay';
      modalOverlay.id = 'leadModal';
      modalOverlay.setAttribute('aria-hidden', 'true');
      
      const isEvPage = window.location.pathname.includes('ev-charger-installation');
      const evSelectedAttr = isEvPage ? 'selected' : '';
      const relativePrefix = isEvPage ? '../' : './';
      const isCommercial = jcsLeadKind() === 'commercial';
      const replyPromise = jcsReplyPromise();
      // data-modal="contact" on <body> turns the pop-up into a contact form with
      // a call button, for pages whose quote button goes to an online price page.
      const isContact = !isCommercial && document.body.getAttribute('data-modal') === 'contact';
      const modalTag = isCommercial ? 'COMMERCIAL ELECTRICAL' : (isContact ? 'QUESTIONS FIRST?' : 'FAST UPFRONT ESTIMATE');
      const modalHeading = isCommercial ? 'Request a Bid' : (isContact ? 'Contact Us' : 'Get Your Free Quote');
      const modalButton = isCommercial ? 'Send My Request' : (isContact ? 'Send My Message' : 'Send My Free Quote Request');
      const modalIntro = isContact
        ? 'Call us, or send a message and we will get back to you ' + replyPromise + '.'
        : "Tell us about your project and we'll get back to you " + replyPromise + '.';
      const modalCall = isContact
        ? '<a href="tel:+14255521502" class="btn-secondary" style="width: 100%; justify-content: center; margin-bottom: 16px;">Call (425) 552-1502</a>'
        : '';
      const modalFormName = isContact ? ' data-form="Pop-up contact form"' : '';
      const modalThanks = (isCommercial || isContact)
        ? "Thanks. We'll call you back " + replyPromise + '.'
        : "Thanks. We'll call you back " + replyPromise + ' about your free quote.';

      modalOverlay.innerHTML = `
        <div class="lead-modal-container" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
          <button class="lead-modal-close" id="modalCloseBtn" aria-label="Close modal">&times;</button>
          <div class="lead-modal-header">
            <div class="heading-tag" style="margin-bottom: 8px;">
              <div class="heading-tag-line"></div>
              <span class="heading-tag-text">${modalTag}</span>
            </div>
            <h3 class="section-title" id="modalTitle" style="font-size: clamp(24px, 3.5vw, 32px); margin: 0 0 8px; color: var(--text-main);">${modalHeading}</h3>
            <p style="font-size: 14px; color: var(--text-muted); margin: 0;">${modalIntro}</p>
          </div>
          ${modalCall}
          <form class="contact-form modal-contact-form" id="modalQuoteForm"${modalFormName} style="display: flex; flex-direction: column; gap: 16px;">
            <div class="form-row-2">
              <input type="text" name="name" required placeholder="Full Name" class="form-control">
              <input type="tel" name="phone" required placeholder="Phone Number" class="form-control">
            </div>
            <textarea name="notes" placeholder="What do you need help with?" rows="3" class="form-control"></textarea>
            <input type="text" name="company" class="jcs-trap" tabindex="-1" autocomplete="off" aria-hidden="true">
            <button type="submit" class="btn-primary" style="width: 100%; font-size: 16px; padding: 16px; justify-content: center; cursor: pointer;">${modalButton}</button>
            <p style="font-size: 13px; color: var(--accent-gold); font-weight: 700; margin-top: 4px; text-align: center;">We reply ${replyPromise}</p>
          </form>

          <div class="form-success-card" id="modalFormSuccessCard" style="display: none; padding: 32px; flex-direction: column; align-items: flex-start; gap: 12px;">
            <div class="avatar-initials" style="font-size: 20px; width: 44px; height: 44px; background: var(--accent-gold); color: var(--accent-text-dark); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 900;">✓</div>
            <h3 class="section-title" style="font-size: 24px;">Request Received!</h3>
            <p class="about-paragraph" style="margin: 0; color: var(--text-muted);">${modalThanks}</p>
          </div>
        </div>
      `;
      document.body.appendChild(modalOverlay);
    }

    const modalCloseBtn = document.getElementById('modalCloseBtn');

    function openModal() {
      if (modalOverlay) {
        modalOverlay.classList.add('is-active');
        modalOverlay.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';

        // Pre-select service based on DTR or URL if available
        const urlParams = new URLSearchParams(window.location.search);
        const serviceParam = (urlParams.get('service') || '').toLowerCase();
        const modalSelect = modalOverlay.querySelector('select[name="service"]');
        if (modalSelect) {
          if (window.location.pathname.includes('ev-charger-installation') || serviceParam.includes('ev-charger')) {
            modalSelect.value = 'EV Charger Install';
          } else if (serviceParam.includes('panel')) {
            modalSelect.value = 'Panel Upgrades';
          } else if (serviceParam.includes('emergency')) {
            modalSelect.value = 'Emergency Repairs';
          }
        }

        const nameInput = modalOverlay.querySelector('input[name="name"]');
        if (nameInput) setTimeout(() => nameInput.focus(), 100);
      }
    }

    function closeModal() {
      if (modalOverlay) {
        modalOverlay.classList.remove('is-active');
        modalOverlay.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      }
    }

    // Close button event
    if (modalCloseBtn) {
      modalCloseBtn.addEventListener('click', closeModal);
    }

    // Backdrop click close
    modalOverlay.addEventListener('click', function (e) {
      if (e.target === modalOverlay) {
        closeModal();
      }
    });

    // Escape key close
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modalOverlay.classList.contains('is-active')) {
        closeModal();
      }
    });

    // Intercept CTA Button Clicks to Open Modal
    const ctaTriggers = document.querySelectorAll('.btn-primary, a[href="#contact"], a[href="#quote"], .open-quote-modal');
    ctaTriggers.forEach(function (btn) {
      // Don't intercept if it's a phone link or form submit button
      if (btn.tagName === 'BUTTON' && btn.type === 'submit') return;
      if (btn.getAttribute('href') && btn.getAttribute('href').startsWith('tel:')) return;
      if (btn.hasAttribute('data-no-modal')) return;

      btn.addEventListener('click', function (e) {
        e.preventDefault();
        openModal();
      });
    });

    // Bind form submission for Modal Lead Form
    const modalForm = document.getElementById('modalQuoteForm');
    if (modalForm) {
      bindFormSubmission(modalForm, true);
    }
  }

  // 2. FORM SUBMISSION HANDLER (sends through JCSLead, above)
  function bindFormSubmission(formEl, isModal = false) {
    if (!formEl) return;

    formEl.addEventListener('submit', function (e) {
      e.preventDefault();

      const nameInput = formEl.querySelector('input[placeholder*="Name"], input[name="name"]');
      const emailInput = formEl.querySelector('input[type="email"], input[name="email"]');
      const phoneInput = formEl.querySelector('input[type="tel"], input[name="phone"]');
      const serviceSelect = formEl.querySelector('select');
      const notesTextarea = formEl.querySelector('textarea');

      const fullName = nameInput ? nameInput.value.trim() : '';
      const email = emailInput ? emailInput.value.trim() : '';
      const phone = phoneInput ? phoneInput.value.trim() : '';
      const service = serviceSelect ? serviceSelect.value : '';
      const notes = notesTextarea ? notesTextarea.value.trim() : '';

      // Hidden field real visitors never see. If it is filled, a bot sent this: drop it quietly.
      const trap = formEl.querySelector('input[name="company"]');
      if (trap && trap.value) {
        window.location.href = JCS_SITE_ROOT + 'thank-you/';
        return;
      }

      // Ask for a number we can call back before anything is sent.
      if (phoneInput) {
        if (!JCSLead.validPhone(phone)) {
          phoneInput.setCustomValidity('Please enter a 10 digit phone number.');
          phoneInput.reportValidity();
          phoneInput.addEventListener('input', function () { phoneInput.setCustomValidity(''); }, { once: true });
          return;
        }
        phoneInput.setCustomValidity('');
      }

      const submitBtn = formEl.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      JCSLead.send({
        name: fullName,
        phone: phone,
        email: email,
        service: service,
        notes: notes,
        form: formEl.getAttribute('data-form') || (isModal ? 'Pop-up quote form' : 'Page quote form')
      }).then(function (sent) {
        if (sent) {
          window.location.href = JCS_SITE_ROOT + 'thank-you/';
        } else {
          JCSLead.failed(formEl);
        }
      });
    });
  }

  // Initialize Lead Modal
  setupLeadModal();

  // Bind inline page quote form if present
  const inlineForm = document.getElementById('quoteForm');
  if (inlineForm) {
    bindFormSubmission(inlineForm, false);
  }

  // 3. Mobile Menu Drawer Toggle
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNavDrawer = document.getElementById('mobileNavDrawer');
  
  if (mobileMenuBtn && mobileNavDrawer) {
    mobileMenuBtn.addEventListener('click', function () {
      mobileNavDrawer.classList.toggle('is-open');
      const isExpanded = mobileNavDrawer.classList.contains('is-open');
      mobileMenuBtn.setAttribute('aria-expanded', isExpanded);
    });

    // Close mobile nav when link clicked
    const mobileLinks = mobileNavDrawer.querySelectorAll('a');
    mobileLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNavDrawer.classList.remove('is-open');
      });
    });
  }

  // 4. FAQ Accordion Toggle
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(function (item) {
    const question = item.querySelector('.faq-question');
    if (question) {
      question.addEventListener('click', function () {
        const isOpen = item.classList.contains('is-open');
        
        // Close other open FAQs for clean accordion feel
        faqItems.forEach(function (otherItem) {
          otherItem.classList.remove('is-open');
        });

        if (!isOpen) {
          item.classList.add('is-open');
        }
      });
    }
  });

  // 5. Dynamic Text Replacement (DTR) for Google Ads Traffic (?service=...)
  const urlParams = new URLSearchParams(window.location.search);
  const serviceParam = (urlParams.get('service') || '').toLowerCase();

  const heroBadge = document.querySelector('.hero-section .heading-tag-text');
  const heroHeadline = document.querySelector('.hero-headline');
  const heroDescription = document.querySelector('.hero-description');
  const formTitle = document.querySelector('#contact .section-title');
  const serviceSelect = document.querySelector('#quoteForm select');

  const dtrConfigs = {
    'panel-upgrades': {
      badge: 'UPFRONT-PRICED PANEL REPLACEMENTS',
      headline: 'Stop Tripping Breakers &amp; Safely Power Your Whole Home.',
      description: 'Upgrade your electrical box to cleanly run heavy appliances, AC units, and EV chargers, with the price in writing before any work starts.',
      formTitle: 'Get Your Panel Upgrade Quote',
      selectValue: 'Panel Upgrades'
    },
    'panel-upgrade': {
      badge: 'UPFRONT-PRICED PANEL REPLACEMENTS',
      headline: 'Stop Tripping Breakers &amp; Safely Power Your Whole Home.',
      description: 'Upgrade your electrical box to cleanly run heavy appliances, AC units, and EV chargers, with the price in writing before any work starts.',
      formTitle: 'Get Your Panel Upgrade Quote',
      selectValue: 'Panel Upgrades'
    },
    'ev-charger': {
      badge: 'LICENSED EV CHARGER INSTALLATION',
      headline: 'Charge Your EV 5x Faster Overnight Right at Home.',
      description: 'Skip public charging stations. Get a safe, dedicated Level 2 or Tesla Wall Connector installed professionally with zero hassle.',
      formTitle: 'Get Your EV Charger Quote',
      selectValue: 'EV Charger Install'
    },
    'ev-charger-installation': {
      badge: 'LICENSED EV CHARGER INSTALLATION',
      headline: 'Charge Your EV 5x Faster Overnight Right at Home.',
      description: 'Skip public charging stations. Get a safe, dedicated Level 2 or Tesla Wall Connector installed professionally with zero hassle.',
      formTitle: 'Get Your EV Charger Quote',
      selectValue: 'EV Charger Install'
    },
    'emergency': {
      badge: 'PRIORITY TROUBLESHOOTING',
      headline: 'Get Your Power Restored Fast &amp; Eliminate Fire Hazards.',
      description: 'Sparking outlets, buzzing breaker boxes, or sudden power outage? Our licensed electricians find the fault and make your home safe.',
      formTitle: 'Request Priority Troubleshooting',
      selectValue: 'Emergency Repairs'
    },
    'emergency-electrician': {
      badge: 'PRIORITY TROUBLESHOOTING',
      headline: 'Get Your Power Restored Fast &amp; Eliminate Fire Hazards.',
      description: 'Sparking outlets, buzzing breaker boxes, or sudden power outage? Our licensed electricians find the fault and make your home safe.',
      formTitle: 'Request Priority Troubleshooting',
      selectValue: 'Emergency Repairs'
    },
    'lighting-outlets': {
      badge: 'RECESSED LIGHTING &amp; OUTLETS',
      headline: 'Brighten Your Rooms &amp; Get Outlets Right Where You Need Them.',
      description: 'Transform dim spaces with custom recessed LED lighting and add heavy-duty 240V or USB outlets cleanly without messy wires.',
      formTitle: 'Get Your Lighting &amp; Outlet Quote',
      selectValue: 'Lighting Installation'
    },
    'residential': {
      badge: 'FAMILY-OWNED LICENSED ELECTRICIANS',
      headline: 'Enjoy Safe, Hassle-Free Power With Upfront Pricing.',
      description: 'No surprise fees, no shortcuts. JCS Electrical keeps your family safe and powered across King and Snohomish Counties, with workmanship covered for two years.',
      formTitle: 'Get Your Free Quote',
      selectValue: ''
    }
  };

  if (serviceParam && dtrConfigs[serviceParam]) {
    const config = dtrConfigs[serviceParam];
    if (heroBadge) heroBadge.textContent = config.badge;
    if (heroHeadline) heroHeadline.innerHTML = config.headline;
    if (heroDescription) heroDescription.textContent = config.description;
    if (formTitle) formTitle.textContent = config.formTitle;
    if (serviceSelect && config.selectValue) {
      for (let i = 0; i < serviceSelect.options.length; i++) {
        if (serviceSelect.options[i].text.includes(config.selectValue)) {
          serviceSelect.selectedIndex = i;
          break;
        }
      }
    }
  }

});
