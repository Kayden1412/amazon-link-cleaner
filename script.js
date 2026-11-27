(function () {
  const input = document.getElementById('input');
  const output = document.getElementById('output');
  const resultWrap = document.getElementById('resultWrap');
  const status = document.getElementById('status');
  const cleanBtn = document.getElementById('cleanBtn');
  const copyBtn = document.getElementById('copyBtn');
  const clearBtn = document.getElementById('clearBtn');
  const themeBtn = document.getElementById('themeBtn');

  const THEME_KEY = 'amazon-link-cleaner-theme';
  const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function systemTheme() {
    return media && media.matches ? 'dark' : 'light';
  }

  function savedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (_) {}
    return null;
  }

  function activeTheme() {
    return savedTheme() || systemTheme();
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const nextLabel = theme === 'dark' ? 'Light mode' : 'Dark mode';
    themeBtn.textContent = nextLabel;
    themeBtn.setAttribute('aria-label', 'Switch to ' + nextLabel.toLowerCase());
    themeBtn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
    applyTheme(next);
  }

  function handleSystemChange() {
    if (!savedTheme()) applyTheme(systemTheme());
  }

  if (media) {
    if (typeof media.addEventListener === 'function') media.addEventListener('change', handleSystemChange);
    else if (typeof media.addListener === 'function') media.addListener(handleSystemChange);
  }

  function setStatus(message, type) {
    status.textContent = message;
    status.className = 'status' + (type ? ' ' + type : '');
  }

  function cleanAmazonUrl(raw) {
    const trimmed = raw.trim();
    if (!trimmed) throw new Error('Please paste an Amazon URL.');

    let url;
    try {
      url = new URL(trimmed);
    } catch (_) {
      throw new Error('That does not look like a valid URL.');
    }

    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new Error('URL must start with http:// or https://');
    }

    const host = url.hostname.toLowerCase();
    const isAmazon = host === 'amazon.com' || host === 'www.amazon.com' || /^([a-z0-9-]+\.)*amazon\.[a-z.]+$/.test(host) || /^([a-z0-9-]+\.)*amzn\.[a-z.]+$/.test(host);
    if (!isAmazon) {
      throw new Error('Please enter an Amazon URL.');
    }

    const asinMatch = url.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d|product|ASIN)\/([A-Z0-9]{10})(?:[/?]|$)/i);
    if (!asinMatch) {
      throw new Error('Could not find a product ID (ASIN) in that URL.');
    }

    const asin = asinMatch[1].toUpperCase();
    const cleanHost = host.replace(/^(www\.)?/, 'www.');
    return 'https://' + cleanHost + '/dp/' + asin;
  }

  function setOutput(value) {
    output.textContent = value;
  }

  function handleClean() {
    try {
      const cleaned = cleanAmazonUrl(input.value);
      setOutput(cleaned);
      resultWrap.classList.remove('hidden');
      setStatus('Tracking parameters removed.', 'ok');
    } catch (err) {
      setOutput('');
      resultWrap.classList.remove('hidden');
      setStatus(err.message, 'err');
    }
  }

  function legacyCopy(text) {
    const tmp = document.createElement('textarea');
    tmp.value = text;
    tmp.setAttribute('readonly', '');
    tmp.style.position = 'fixed';
    tmp.style.top = '-1000px';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    tmp.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    document.body.removeChild(tmp);
    return ok;
  }

  async function handleCopy() {
    const text = output.textContent;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied to clipboard.', 'ok');
    } catch (_) {
      if (legacyCopy(text)) setStatus('Copied to clipboard.', 'ok');
      else setStatus('Could not copy automatically. Select the URL and copy it.', 'err');
    }
  }

  function handleClear() {
    input.value = '';
    setOutput('');
    resultWrap.classList.add('hidden');
    setStatus('');
    input.focus();
  }

  cleanBtn.addEventListener('click', handleClean);
  copyBtn.addEventListener('click', handleCopy);
  clearBtn.addEventListener('click', handleClear);
  themeBtn.addEventListener('click', toggleTheme);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleClean();
  });

  applyTheme(activeTheme());

  const params = new URLSearchParams(location.search);
  const prefill = params.get('url');
  if (prefill) {
    input.value = prefill;
    handleClean();
  }
})();
