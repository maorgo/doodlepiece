// Prices, the order form and the sticky button on phones.
{
  // Where orders are sent: the URL of a form service or your own server. It receives a multipart POST with
  // the drawing attached, and must allow requests from this site and answer with a 2xx status.
  // While this is empty the page is in demo mode: nothing is sent, and the thank-you message says so.
  const formEndpoint = '';

  const MAX_FILE = 15 * 1024 * 1024;
  const $ = id => document.getElementById(id);
  const form = $('order-form');

  /* ---------- Prices (they live only in data-price and data-currency in the HTML) ---------- */
  const currency = form.querySelector('[data-currency]').dataset.currency;
  const money = amount => new Intl.NumberFormat(document.documentElement.lang === 'he' ? 'he-IL' : 'en-US',
    { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  const sizes = [...form.querySelectorAll('[data-price]')];
  sizes.forEach(size => { size.closest('.size-card').querySelector('.size-price').textContent = money(size.dataset.price); });
  document.querySelectorAll('[data-min-price]').forEach(el => {
    el.textContent = money(Math.min(...sizes.map(size => Number(size.dataset.price))));
  });

  /* ---------- Errors ---------- */
  const setError = (field, message) => {
    const error = $(`${field.id}-error`);
    error.textContent = message;
    error.hidden = !message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  };

  /* ---------- The drawing ---------- */
  const drawing = $('drawing'), preview = $('drawing-preview'), prompt = $('drawing-prompt'), status = $('drawing-status');
  const dropzone = drawing.closest('.dropzone');
  let previewUrl = null;

  const fileProblem = file => {
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) return STRINGS.fileType;
    return file.size > MAX_FILE ? STRINGS.fileSize : '';
  };
  const showDrawing = () => {
    const file = drawing.files[0], problem = file ? fileProblem(file) : '';
    if (problem) drawing.value = '';
    setError(drawing, problem);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    preview.hidden = true;
    const added = Boolean(file) && !problem;
    prompt.hidden = added;
    status.hidden = !added;
    if (!added) return;
    status.textContent = STRINGS.fileAdded(file.name);
    previewUrl = URL.createObjectURL(file);
    preview.src = previewUrl;                        // stays hidden if the browser can't show it (HEIC)
  };
  preview.addEventListener('load', () => { preview.hidden = !previewUrl; });
  preview.addEventListener('error', () => { preview.hidden = true; });
  drawing.addEventListener('change', showDrawing);

  dropzone.addEventListener('dragover', event => { event.preventDefault(); dropzone.style.borderColor = 'rgb(var(--ink))'; });
  dropzone.addEventListener('dragleave', () => { dropzone.style.borderColor = ''; });
  dropzone.addEventListener('drop', event => {
    event.preventDefault();
    dropzone.style.borderColor = '';
    if (!event.dataTransfer.files.length) return;
    const one = new DataTransfer();
    one.items.add(event.dataTransfer.files[0]);
    drawing.files = one.files;
    showDrawing();
  });

  /* ---------- "Ask the parents": the phone's share sheet, or copy the message ---------- */
  const ask = $('ask-parent'), asked = document.createElement('span');
  asked.setAttribute('role', 'status');
  asked.className = 'block mt-2 font-semibold';
  ask.after(asked);
  ask.addEventListener('click', async () => {
    asked.textContent = '';
    const message = { title: STRINGS.askTitle, text: STRINGS.askMessage };
    if (navigator.share) {
      try { await navigator.share(message); return; } catch (error) { if (error.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(STRINGS.askMessage);
      asked.textContent = STRINGS.askCopied;
    } catch {
      asked.textContent = STRINGS.askMessage;        // no clipboard: show it, so it can be copied by hand
    }
  });

  /* ---------- Gift note ---------- */
  const gift = $('is-gift'), note = $('gift-note');
  const toggleGift = () => { $('gift-note-wrap').hidden = !gift.checked; note.disabled = !gift.checked; };
  gift.addEventListener('change', toggleGift);
  toggleGift();                                      // browsers can restore a ticked box after a reload

  /* ---------- Sending ---------- */
  const required = [drawing, $('buyer-name'), $('buyer-email')];
  const missing = field => (field.type !== 'file' && !field.value.trim()) || !field.checkValidity();
  required.slice(1).forEach(field => field.addEventListener('input', () => {
    if (field.hasAttribute('aria-invalid') && !missing(field)) setError(field, '');
  }));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const formError = $('form-error'), button = form.querySelector('[type=submit]');
    formError.hidden = true;
    required.forEach(field => setError(field, missing(field) ? field.dataset.error : ''));
    const first = required.find(missing);
    if (first) { first.focus(); return; }

    if (formEndpoint) {
      const label = button.innerHTML, data = new FormData(form), size = form.querySelector('[name=size]:checked');
      data.append('price', size.dataset.price);
      data.append('currency', currency);
      data.append('language', document.documentElement.lang);
      button.disabled = true;
      button.textContent = STRINGS.sending;
      try {
        const response = await fetch(formEndpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error(`Order form: HTTP ${response.status}`);
      } catch (error) {
        console.error(error);
        formError.textContent = STRINGS.sendFailed;
        formError.hidden = false;
        return;
      } finally {
        button.disabled = false;
        button.innerHTML = label;
      }
    }
    $('demo-note').hidden = Boolean(formEndpoint);
    form.hidden = true;
    const success = $('order-success');
    success.hidden = false;
    success.focus();
  });

  /* ---------- Sticky button on phones: hidden while the form or another copy of the button is on screen ---------- */
  const sticky = $('sticky-cta'), visible = new Set();
  const watcher = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target));
    sticky.classList.toggle('is-hidden', visible.size > 0);
  });
  [$('order'), ...document.querySelectorAll('main a.btn[href="#order"]')].forEach(el => watcher.observe(el));
}
