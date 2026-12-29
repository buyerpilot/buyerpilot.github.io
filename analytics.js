/* BuyerPilot consent-first GA4 analytics loader. */
(() => {
  const cfg = window.SOURCEPILOT_CONFIG || {};
  const measurementId = String(cfg.ga4MeasurementId || '').trim();
  const CONSENT_KEY = 'buyerpilot_analytics_consent_v1';
  let loaded = false;
  let listenersAttached = false;

  function getChoice() {
    try { return localStorage.getItem(CONSENT_KEY) || ''; } catch (_) { return ''; }
  }

  function setChoice(value) {
    try { localStorage.setItem(CONSENT_KEY, value); } catch (_) {}
  }

  let consent = false;
  function safePageLocation() {
    return location.origin + location.pathname;
  }
  function send(name, params = {}) {
    if (!loaded || !consent) return;
    try { window.gtag?.('event', name, params); } catch (_) {}
  }
  const actions = new Set([
    'trial_submit', 'trial_email_confirmed', 'trial_error', 'trial_email_unconfirmed',
    'credits_checkout_request', 'credits_checkout_redirect', 'credits_checkout_error',
    'quote_export', 'listing_brief_copy'
  ]);
  window.bpTrack = name => { if (actions.has(name)) send(name); };

  function attachEvents() {
    if (listenersAttached) return;
    listenersAttached = true;
    document.addEventListener('click', event => {
      const link = event.target.closest?.('a');
      if (!link || !consent) return;
      let url;
      try { url = new URL(link.href, location.href); } catch (_) { return; }
      const path = url.pathname.replace(/\.html$/, '');
      const same = url.origin === location.origin;
      if (link.dataset.action === 'extension_checkout_click' &&
          ['starter','pro','lifetime'].includes(link.dataset.plan)) {
        send('extension_checkout_click', {plan: link.dataset.plan});
      } else if (same && path === '/trial') {
        const place = link.dataset.placement;
        send('extension_trial_click', {placement: ['header','hero','extension','footer','pricing'].includes(place) ? place : 'content'});
      } else if (same && path === '/photo-to-product-listing') {
        send(url.hash === '#start' ? 'listing_trial_click' : 'listing_tool_click');
      } else if (same && path === '/supplier-quote-calculator') {
        send('quote_tool_click');
      } else if (url.hostname === 'listing-bot.hellosourcepilot.workers.dev') {
        send('listing_studio_click');
      } else if (url.hostname === 't.me' && path === '/buyerpilotbot') {
        send('listing_bot_click');
      } else if (url.protocol === 'mailto:' || url.hostname === 't.me' || url.hostname === 'wa.me') {
        send('support_contact_click', {channel: url.protocol === 'mailto:' ? 'email' : url.hostname === 't.me' ? 'telegram' : 'whatsapp'});
      } else {
        const store = {'chromewebstore.google.com':'chrome','microsoftedge.microsoft.com':'edge','addons.mozilla.org':'firefox'}[url.hostname];
        if (store) send('extension_store_click', {store});
      }
    }, true);
    document.addEventListener('play', event => {
      if (!(event.target instanceof HTMLVideoElement)) return;
      const listing = (event.target.currentSrc || '').includes('Listing_Studio');
      send('tutorial_video_play', {product: listing ? 'listing' : 'extension'});
    }, true);
  }

  function loadAnalytics() {
    if (location.hostname !== 'buyerpilot.pages.dev') return;
    consent = true;
    window['ga-disable-' + measurementId] = false;
    if (loaded || !/^G-[A-Z0-9]+$/i.test(measurementId)) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      page_location: safePageLocation(),
      page_referrer: (() => { try {return new URL(document.referrer).origin;} catch (_) {return '';} })(),
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(tag);
    attachEvents();
  }

  function removeBanner() {
    document.querySelector('[data-buyerpilot-analytics-banner]')?.remove();
  }

  function showBanner() {
    if (document.querySelector('[data-buyerpilot-analytics-banner]')) return;
    const box = document.createElement('div');
    box.setAttribute('data-buyerpilot-analytics-banner', '');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Analytics privacy choice');
    box.innerHTML = `
      <div style="font-weight:800;margin-bottom:5px">Privacy choice</div>
      <div style="font-size:13px;line-height:1.45;color:#c7d3e8">BuyerPilot uses optional Google Analytics to understand website usage. Essential website features work without it. <a href="/privacy" style="color:#9db6ff">Privacy Policy</a></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:11px">
        <button type="button" data-bp-analytics-allow style="border:0;border-radius:9px;padding:9px 12px;background:#315efb;color:white;font-weight:700;cursor:pointer">Allow analytics</button>
        <button type="button" data-bp-analytics-deny style="border:1px solid #40516c;border-radius:9px;padding:9px 12px;background:#142238;color:white;font-weight:700;cursor:pointer">Essential only</button>
      </div>`;
    Object.assign(box.style, {
      position: 'fixed', left: '16px', bottom: '16px', zIndex: '2147483640',
      boxSizing: 'border-box', maxHeight: '48vh', overflow: 'auto',
      width: 'min(425px, calc(100vw - 32px))', padding: '15px',
      background: '#0d1a2c', color: '#fff', border: '1px solid #2d4161',
      borderRadius: '14px', boxShadow: '0 14px 38px rgba(0,0,0,.34)',
      fontFamily: 'Inter, Arial, sans-serif'
    });
    box.querySelector('[data-bp-analytics-allow]').addEventListener('click', () => {
      setChoice('granted'); removeBanner(); loadAnalytics();
    });
    box.querySelector('[data-bp-analytics-deny]').addEventListener('click', () => {
      setChoice('denied'); removeBanner();
    });
    document.body.appendChild(box);
  }

  function resetChoice(event) {
    event?.preventDefault?.();
    consent = false;
    window['ga-disable-' + measurementId] = true;
    try { localStorage.removeItem(CONSENT_KEY); } catch (_) {}
    removeBanner();
    showBanner();
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== CONSENT_KEY) return;
    if (event.newValue === 'granted') { removeBanner(); loadAnalytics(); }
    else {
      consent = false;
      window['ga-disable-' + measurementId] = true;
      if (event.newValue === 'denied') removeBanner();
      else showBanner();
    }
  });
  window.BuyerPilotPrivacy = Object.assign(window.BuyerPilotPrivacy || {}, { resetAnalyticsChoice: resetChoice });

  const boot = () => {
    document.querySelectorAll('[data-analytics-reset]').forEach((el) => el.addEventListener('click', resetChoice));
    if (location.hostname !== 'buyerpilot.pages.dev') return;
    const choice = getChoice();
    if (choice === 'granted') loadAnalytics();
    else if (choice !== 'denied') showBanner();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
