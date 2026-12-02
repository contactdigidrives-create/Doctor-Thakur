function cleanText(value: string, maxLen: number): string {
  return value.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
}

const form = document.getElementById('quick-contact-form') as HTMLFormElement | null;
const errorEl = document.getElementById('contact-form-error');
const successEl = document.getElementById('contact-success-msg');
const sendAnotherBtn = document.getElementById('btn-send-another');

if (sendAnotherBtn && form && successEl) {
  sendAnotherBtn.addEventListener('click', () => {
    form.reset();
    successEl.style.display = 'none';
    form.style.display = 'block';
    if (errorEl) {
      errorEl.style.display = 'none';
      errorEl.textContent = '';
    }
  });
}

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (errorEl) {
      errorEl.style.display = 'none';
      errorEl.textContent = '';
    }

    let valid = true;
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[required]').forEach((field) => {
      if (!field.value.trim()) {
        field.style.borderColor = '#cc0000';
        valid = false;
      } else {
        field.style.borderColor = '';
      }
    });

    const name = cleanText(
      (form.querySelector('[name="name"]') as HTMLInputElement | null)?.value || '',
      120
    );
    const phone = cleanText(
      (form.querySelector('[name="phone"]') as HTMLInputElement | null)?.value || '',
      30
    );
    const email = cleanText(
      (form.querySelector('[name="email"]') as HTMLInputElement | null)?.value || '',
      160
    );
    const message = cleanText(
      (form.querySelector('[name="message"]') as HTMLTextAreaElement | null)?.value || '',
      3000
    );

    const phoneDigits = phone.replace(/[^0-9]/g, '');
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

    if (!valid || !name || !message) {
      if (errorEl) {
        errorEl.textContent = 'Please complete all required fields.';
        errorEl.style.display = 'block';
      }
      return;
    }
    if (phoneDigits.length < 7 || phoneDigits.length > 15 || phone.length < 5) {
      const phoneEl = form.querySelector<HTMLInputElement>('[name="phone"]');
      if (phoneEl) phoneEl.style.borderColor = '#cc0000';
      if (errorEl) {
        errorEl.textContent = 'Please enter a valid 10-digit mobile number.';
        errorEl.style.display = 'block';
      }
      return;
    }
    if (!emailValid || email.length < 5) {
      const emailEl = form.querySelector<HTMLInputElement>('[name="email"]');
      if (emailEl) emailEl.style.borderColor = '#cc0000';
      if (errorEl) {
        errorEl.textContent = 'Please enter a valid email address.';
        errorEl.style.display = 'block';
      }
      return;
    }

    const submitBtn = form.querySelector<HTMLButtonElement>('[type="submit"]');
    const prevBtnHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
    }

    try {
      let saved: Record<string, unknown> | null = null;
      try {
        const res = await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, phone, email, message }),
        });

        const contentType = res.headers.get('content-type') || '';
        const payload = contentType.includes('application/json')
          ? ((await res.json()) as {
              ok?: boolean;
              error?: string;
              message?: Record<string, unknown>;
            })
          : null;

        if (res.status >= 400 && res.status < 500 && payload?.error && res.status !== 404 && res.status !== 405) {
          throw new Error(payload.error);
        }

        if (res.ok && payload?.ok && payload.message) {
          saved = payload.message;
        }
      } catch (innerErr) {
        if (innerErr instanceof Error && !(innerErr instanceof TypeError)) {
          throw innerErr;
        }
      }

      if (!saved) {
        saved = {
          id: `MSG-${Math.floor(1000 + Math.random() * 9000)}`,
          name,
          phone,
          email,
          message,
          status: 'unread',
          createdAt: new Date().toISOString(),
        };
      }

      try {
        const key = 'st_clinic_messages_v1';
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        const list = Array.isArray(existing)
          ? existing.filter((m: { id?: string }) => m && m.id !== saved!.id)
          : [];
        list.unshift(saved);
        localStorage.setItem(key, JSON.stringify(list));
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel('dr_thakur_clinic_sync');
          ch.postMessage({ kind: 'messages', ts: Date.now() });
          ch.close();
        }
      } catch {
        // local cache is optional
      }

      if (successEl) {
        const nameSpan = successEl.querySelector('.patient-name-target');
        if (nameSpan) nameSpan.textContent = name || 'Friend';
        successEl.style.display = 'block';
      }
      form.style.display = 'none';
    } catch (err) {
      if (errorEl) {
        errorEl.textContent =
          err instanceof Error && err.message
            ? err.message
            : 'Could not send your message right now. Please try again or call +91-7602894527.';
        errorEl.style.display = 'block';
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = prevBtnHtml;
      }
    }
  });
}
