(function () {
  const input = document.getElementById('input');
  const output = document.getElementById('output');
  const resultWrap = document.getElementById('resultWrap');
  const status = document.getElementById('status');
  const cleanBtn = document.getElementById('cleanBtn');
  const copyBtn = document.getElementById('copyBtn');
  const clearBtn = document.getElementById('clearBtn');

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

  function handleClean() {
    try {
      const cleaned = cleanAmazonUrl(input.value);
      output.value = cleaned;
      resultWrap.classList.remove('hidden');
      setStatus('Tracking parameters removed.', 'ok');
    } catch (err) {
      output.value = '';
      resultWrap.classList.remove('hidden');
      setStatus(err.message, 'err');
    }
  }

  async function handleCopy() {
    if (!output.value) return;
    try {
      await navigator.clipboard.writeText(output.value);
      setStatus('Copied to clipboard.', 'ok');
    } catch (_) {
      output.select();
      document.execCommand('copy');
      setStatus('Copied to clipboard.', 'ok');
    }
  }

  function handleClear() {
    input.value = '';
    output.value = '';
    resultWrap.classList.add('hidden');
    setStatus('');
    input.focus();
  }

  cleanBtn.addEventListener('click', handleClean);
  copyBtn.addEventListener('click', handleCopy);
  clearBtn.addEventListener('click', handleClear);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleClean();
  });

  // Clean on load if there's a hash/query param for convenience
  const params = new URLSearchParams(location.search);
  const prefill = params.get('url');
  if (prefill) {
    input.value = prefill;
    handleClean();
  }
})();
