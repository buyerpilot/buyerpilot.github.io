(() => {
  const query = new URLSearchParams(location.search);
  const status = (query.get('status') || '').toLowerCase();
  const key = (query.get('license_key') || '').split(',')[0].trim();
  try { history.replaceState({}, document.title, location.pathname); } catch (_) {}
  const select = name => document.querySelector('[data-' + name + ']');
  const unsuccessful = ['failed','cancelled','canceled','declined','expired'].includes(status);
  const success = ['succeeded','active','success'].includes(status);
  const show = !!key && (!status || success);
  const section = select('license-section');
  const button = select('copy');
  section.hidden = !show;
  button.disabled = !show;
  // The receipt and backend are authoritative. Never grant access or log a sale here.
  if (unsuccessful) {
    select('title').textContent = 'Checkout was not completed';
    select('message').textContent = 'If you see a charge, check with support before placing another order.';
  } else if (success || show) {
    select('title').textContent = 'Check your BuyerPilot licence';
    select('message').textContent = 'Check your Dodo receipt for payment confirmation and plan details.';
  }
  if (!show) {
    select('status').textContent = unsuccessful ? 'You can return to the plans below.' : 'If you paid, look for a licence in your Dodo email or customer portal. Check spam and contact support if it is missing.';
    return;
  }
  select('license-key').textContent = key;
  select('status').textContent = 'Save this key before you close or refresh this page.';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(key);
      button.textContent = 'Copied';
      setTimeout(() => { button.textContent = 'Copy license key'; }, 1800);
    } catch (_) { select('status').textContent = 'Select the licence key above and copy it manually.'; }
  });
})();
