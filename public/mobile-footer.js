// Sticky Mobile Footer Menu Script for Dr. Sayanta Thakur Website
(function () {
  'use strict';

  function initMobileFooter() {
    let bar = document.getElementById('mobile-sticky-bar');

    // If already in DOM, ensure it is configured
    if (!bar) {
      bar = document.createElement('nav');
      bar.id = 'mobile-sticky-bar';
      bar.className = 'mobile-sticky-bar';
      bar.setAttribute('aria-label', 'Mobile Quick Navigation');

      bar.innerHTML = `
        <div class="mobile-sticky-inner">
          <!-- 1. Home -->
          <a href="index.html" class="mob-nav-item" id="mob-nav-home" aria-label="Go to Home page">
            <div class="mob-nav-icon">
              <i class="fa-solid fa-house"></i>
            </div>
            <span class="mob-nav-label">Home</span>
          </a>

          <!-- 2. Services -->
          <a href="services.html" class="mob-nav-item" id="mob-nav-services" aria-label="View Clinical Services">
            <div class="mob-nav-icon">
              <i class="fa-solid fa-stethoscope"></i>
            </div>
            <span class="mob-nav-label">Services</span>
          </a>

          <!-- 3. Book Appointment (Center CTA) -->
          <a href="appointments.html" class="mob-nav-item mob-cta" id="mob-nav-book" aria-label="Book an Appointment with Dr. Sayanta Thakur">
            <div class="mob-cta-disc">
              <i class="fa-regular fa-calendar-check"></i>
            </div>
            <span class="mob-nav-label">Book Appt</span>
          </a>

          <!-- 4. Direct Call -->
          <a href="tel:+917602894527" class="mob-nav-item mob-call" id="mob-nav-call" aria-label="Direct Call to Clinic (+91 76028 94527)">
            <div class="mob-nav-icon">
              <i class="fa-solid fa-phone"></i>
            </div>
            <span class="mob-nav-label">Call Us</span>
          </a>

          <!-- 5. WhatsApp Pathways -->
          <a href="javascript:void(0)" class="mob-nav-item mob-whatsapp" id="mob-nav-whatsapp" aria-label="WhatsApp Clinic Triage & Enquiries">
            <div class="mob-nav-icon">
              <i class="fa-brands fa-whatsapp"></i>
            </div>
            <span class="mob-nav-label">WhatsApp</span>
          </a>
        </div>
      `;

      document.body.appendChild(bar);
    }

    // Set active link based on current page
    const currentPath = window.location.pathname.toLowerCase();
    const navHome = document.getElementById('mob-nav-home');
    const navServices = document.getElementById('mob-nav-services');
    const navBook = document.getElementById('mob-nav-book');
    const navCall = document.getElementById('mob-nav-call');

    // Clear all active classes first
    [navHome, navServices, navBook, navCall].forEach(el => {
      if (el) el.classList.remove('active');
    });

    if (currentPath.includes('services.html')) {
      if (navServices) navServices.classList.add('active');
    } else if (currentPath.includes('appointment')) {
      if (navBook) navBook.classList.add('active');
    } else if (currentPath.includes('contact.html')) {
      if (navCall) navCall.classList.add('active');
    } else if (currentPath.endsWith('/') || currentPath.endsWith('index.html') || currentPath === '' || currentPath.endsWith('/index')) {
      if (navHome) navHome.classList.add('active');
    }

    // Attach click handler to WhatsApp button
    const navWhatsApp = document.getElementById('mob-nav-whatsapp');
    if (navWhatsApp) {
      navWhatsApp.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();

        if (typeof window.toggleWhatsAppWidget === 'function') {
          window.toggleWhatsAppWidget(e);
        } else if (typeof window.openWhatsAppWidget === 'function') {
          window.openWhatsAppWidget(e);
        } else {
          // Fallback if widget script is still loading
          window.open(
            'https://wa.me/917602894527?text=Hello%20Dr.%20Sayanta%20Thakur,%20I%20would%20like%20to%20enquire%20about%20a%20consultation.',
            '_blank'
          );
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileFooter);
  } else {
    initMobileFooter();
  }
})();
