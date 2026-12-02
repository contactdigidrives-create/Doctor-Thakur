function cleanText(value: string, maxLen: number): string {
  return value.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
}

const form = document.querySelector<HTMLFormElement>('form');
const errorEl = document.getElementById('booking-form-error');
const successEl = document.getElementById('booking-success-msg');

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (errorEl) {
      errorEl.style.display = 'none';
      errorEl.textContent = '';
    }

    let valid = true;
    form
      .querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[required]')
      .forEach((field) => {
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
    const age = cleanText(
      (form.querySelector('[name="age"]') as HTMLInputElement | null)?.value || '',
      10
    );
    const gender =
      cleanText(
        (form.querySelector('[name="gender"]:checked') as HTMLInputElement | null)?.value ||
          'Male',
        20
      ) || 'Male';
    const rawConsult =
      (form.querySelector('[name="consultation_type"]:checked') as HTMLInputElement | null)
        ?.value || 'In-Clinic';
    const consultationType = rawConsult === 'Online Video' ? 'Online Video' : 'In-Clinic';
    const service =
      cleanText(
        (form.querySelector('[name="service"]') as HTMLSelectElement | null)?.value ||
          'General Diabetology Checkup',
        120
      ) || 'General Diabetology Checkup';
    const preferredDate =
      cleanText(
        (form.querySelector('[name="preferred_date"]') as HTMLInputElement | null)?.value || '',
        20
      ) || new Date().toISOString().split('T')[0];
    const preferredTime =
      cleanText(
        (form.querySelector('[name="preferred_time"]') as HTMLSelectElement | null)?.value ||
          '10:00 AM',
        24
      ) || '10:00 AM';
    const rawPatientType =
      (form.querySelector('[name="patient_type"]:checked') as HTMLInputElement | null)?.value ||
      'New Patient';
    const patientType =
      rawPatientType === 'Returning Patient' ? 'Returning Patient' : 'New Patient';

    const referringDoctor = cleanText(
      (form.querySelector('[name="referring_doctor"]') as HTMLInputElement | null)?.value || '',
      160
    );
    const medications = cleanText(
      (form.querySelector('[name="medications"]') as HTMLTextAreaElement | null)?.value || '',
      1000
    );
    const notes = cleanText(
      (form.querySelector('[name="notes"]') as HTMLTextAreaElement | null)?.value || '',
      2000
    );
    const reportInput = form.querySelector('[name="reports"]') as HTMLInputElement | null;
    const reportName =
      reportInput?.files && reportInput.files[0]
        ? cleanText(reportInput.files[0].name, 200)
        : '';

    if (!valid || !name || !age || !preferredDate || !preferredTime) {
      if (errorEl) {
        errorEl.textContent = 'Please complete all required patient and appointment fields.';
        errorEl.style.display = 'block';
      }
      return;
    }

    const phoneDigits = phone.replace(/[^0-9]/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 15 || phone.length < 5) {
      const phoneEl = form.querySelector<HTMLInputElement>('[name="phone"]');
      if (phoneEl) phoneEl.style.borderColor = '#cc0000';
      if (errorEl) {
        errorEl.textContent = 'Please enter a valid mobile number.';
        errorEl.style.display = 'block';
      }
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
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
      submitBtn.textContent = 'Submitting Request...';
    }

    try {
      let saved: Record<string, unknown> | null = null;
      try {
        const res = await fetch('/api/appointments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            phone,
            email,
            age,
            gender,
            consultationType,
            service,
            preferredDate,
            preferredTime,
            patientType,
            referringDoctor: referringDoctor || undefined,
            medications: medications || undefined,
            reportName: reportName || undefined,
            notes: notes || undefined,
          }),
        });

        const contentType = res.headers.get('content-type') || '';
        const payload = contentType.includes('application/json')
          ? ((await res.json()) as {
              ok?: boolean;
              error?: string;
              appointment?: Record<string, unknown>;
            })
          : null;

        if (res.status >= 400 && res.status < 500 && payload?.error && res.status !== 404 && res.status !== 405) {
          throw new Error(payload.error);
        }

        if (res.ok && payload?.ok && payload.appointment) {
          saved = payload.appointment;
        }
      } catch (innerErr) {
        if (innerErr instanceof Error && !(innerErr instanceof TypeError)) {
          throw innerErr;
        }
      }

      if (!saved) {
        saved = {
          id: `APT-${Math.floor(1000 + Math.random() * 9000)}`,
          name,
          phone,
          email,
          age,
          gender,
          consultationType,
          service,
          preferredDate,
          preferredTime,
          patientType,
          referringDoctor: referringDoctor || undefined,
          medications: medications || undefined,
          reportName: reportName || undefined,
          notes: notes || undefined,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
      }

      try {
        const key = 'st_clinic_appointments_v1';
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        const list = Array.isArray(existing)
          ? existing.filter((a: { id?: string }) => a && a.id !== saved!.id)
          : [];
        list.unshift(saved);
        localStorage.setItem(key, JSON.stringify(list));
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel('dr_thakur_clinic_sync');
          ch.postMessage({ kind: 'appointments', ts: Date.now() });
          ch.close();
        }
      } catch {
        // local cache is optional
      }

      if (successEl) {
        const nameSpan = successEl.querySelector('.patient-name-target');
        if (nameSpan) nameSpan.textContent = name || 'Patient';
        successEl.style.display = 'block';
      }
      form.style.display = 'none';
    } catch (err) {
      if (errorEl) {
        errorEl.textContent =
          err instanceof Error && err.message
            ? err.message
            : 'Could not submit booking request right now. Please try again or call +91-7602894527.';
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
