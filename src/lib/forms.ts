/**
 * Progressive enhancement for forms that POST to Formspree-style endpoints.
 * Without JS the browser submits normally; with JS we submit in the background and show
 * the success / error message inline (announced to screen readers via aria-live).
 */
export function enhanceForms(selector = 'form[data-ajax-form]') {
  document.querySelectorAll<HTMLFormElement>(selector).forEach((form) => {
    if (form.dataset.enhanced) return;
    form.dataset.enhanced = 'true';
    const status = form.querySelector<HTMLElement>('[data-form-status]');
    const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      button?.setAttribute('aria-disabled', 'true');
      if (button) button.disabled = true;
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        if (status) { status.dataset.state = 'success'; status.textContent = form.dataset.success ?? ''; }
      } catch {
        if (status) { status.dataset.state = 'error'; status.textContent = form.dataset.error ?? ''; }
      } finally {
        if (button) button.disabled = false;
        button?.removeAttribute('aria-disabled');
      }
    });
  });
}
