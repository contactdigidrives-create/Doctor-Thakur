// Floating WhatsApp Contact Widget for Dr. Sayanta Thakur
(function () {
  if (document.getElementById('whatsapp-floating-widget-root')) return;

  // Create Styles
  const style = document.createElement('style');
  style.id = 'whatsapp-widget-styles';
  style.textContent = `
    /* Floating WhatsApp Widget Styles */
    .wa-widget-wrapper {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 99999;
      font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    /* Floating Trigger Button */
    .wa-floating-btn {
      width: 58px;
      height: 58px;
      border-radius: 50%;
      background: #25D366;
      color: #ffffff;
      border: none;
      outline: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 6px 22px rgba(37, 211, 102, 0.45);
      transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.25s ease, background 0.2s ease;
      position: relative;
    }
    .wa-floating-btn:hover {
      transform: scale(1.08);
      box-shadow: 0 10px 28px rgba(37, 211, 102, 0.55);
    }
    .wa-floating-btn:active {
      transform: scale(0.96);
    }
    .wa-floating-btn i, .wa-floating-btn svg {
      font-size: 30px;
      width: 30px;
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.25s ease;
    }
    .wa-floating-btn .wa-icon-whatsapp {
      display: block;
    }
    .wa-floating-btn .wa-icon-close {
      display: none;
      font-size: 24px;
      font-weight: 700;
    }

    /* Pulse effect when closed */
    .wa-floating-btn::before {
      content: '';
      position: absolute;
      width: 100%;
      height: 100%;
      border-radius: 50%;
      background: #25D366;
      opacity: 0.6;
      z-index: -1;
      animation: wa-pulse-glow 2.2s infinite;
    }
    @keyframes wa-pulse-glow {
      0% {
        transform: scale(0.95);
        opacity: 0.7;
      }
      70% {
        transform: scale(1.4);
        opacity: 0;
      }
      100% {
        transform: scale(1.4);
        opacity: 0;
      }
    }

    /* When Widget is Open */
    .wa-widget-wrapper.open .wa-floating-btn::before {
      display: none;
    }
    .wa-widget-wrapper.open .wa-floating-btn {
      background: #22c55e;
      box-shadow: 0 6px 20px rgba(34, 197, 94, 0.4);
    }
    .wa-widget-wrapper.open .wa-icon-whatsapp {
      display: none;
    }
    .wa-widget-wrapper.open .wa-icon-close {
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* Modal / Popup Card */
    .wa-popup-card {
      position: absolute;
      bottom: 74px;
      right: 0;
      width: 360px;
      max-width: calc(100vw - 32px);
      background: #ffffff;
      border-radius: 24px;
      overflow: hidden;
      box-shadow: 0 20px 45px -10px rgba(15, 23, 42, 0.25), 0 0 1px rgba(0, 0, 0, 0.12);
      border: 1px solid rgba(226, 232, 240, 0.8);
      opacity: 0;
      visibility: hidden;
      transform: translateY(14px) scale(0.95);
      transform-origin: bottom right;
      transition: opacity 0.28s cubic-bezier(0.16, 1, 0.3, 1),
                  transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
                  visibility 0.28s;
      pointer-events: none;
    }
    .wa-widget-wrapper.open .wa-popup-card {
      opacity: 1;
      visibility: visible;
      transform: translateY(0) scale(1);
      pointer-events: auto;
    }

    /* Header matching Screenshot */
    .wa-card-header {
      background: linear-gradient(135deg, #a83818 0%, #6b1f14 42%, #221a2c 100%);
      padding: 18px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #ffffff;
    }
    .wa-doctor-profile {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .wa-avatar-box {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.18);
      border: 1.5px solid rgba(255, 255, 255, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 0.88rem;
      letter-spacing: 0.05em;
      color: #ffffff;
      position: relative;
      flex-shrink: 0;
    }
    .wa-online-dot {
      width: 10px;
      height: 10px;
      background: #22c55e;
      border: 2px solid #6b1f14;
      border-radius: 50%;
      position: absolute;
      bottom: -1px;
      right: -1px;
    }
    .wa-header-text {
      display: flex;
      flex-direction: column;
    }
    .wa-doctor-name {
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: #ffffff;
      line-height: 1.2;
    }
    .wa-reply-status {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.62rem;
      font-weight: 600;
      color: #4ade80;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      margin-top: 2px;
    }
    .wa-reply-status span {
      font-size: 7px;
    }
    .wa-close-btn {
      background: rgba(255, 255, 255, 0.12);
      border: none;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      color: #ffffff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.80rem;
      transition: background 0.2s ease, transform 0.2s ease;
      outline: none;
    }
    .wa-close-btn:hover {
      background: rgba(255, 255, 255, 0.24);
      transform: scale(1.06);
    }

    /* Section Label */
    .wa-section-label {
      font-size: 0.62rem;
      font-weight: 600;
      color: #94a3b8;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      padding: 12px 16px 6px 16px;
      background: #ffffff;
    }

    /* Pathways Scrollable Body */
    .wa-pathways-list {
      padding: 0 14px 10px 14px;
      max-height: 330px;
      overflow-y: auto;
      background: #ffffff;
    }
    .wa-pathways-list::-webkit-scrollbar {
      width: 5px;
    }
    .wa-pathways-list::-webkit-scrollbar-thumb {
      background: #e2e8f0;
      border-radius: 10px;
    }

    /* Pathway Card Item */
    .wa-pathway-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: #ffffff;
      border: 1px solid #f1f5f9;
      border-radius: 13px;
      padding: 8px 11px;
      margin-bottom: 7px;
      text-decoration: none;
      color: inherit;
      transition: all 0.2s ease;
      cursor: pointer;
    }
    .wa-pathway-item:hover {
      background: #f8fafc;
      border-color: #cbd5e1;
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
    }
    .wa-pathway-left {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .wa-pathway-icon {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }
    .wa-icon-diabetes {
      background: #fffbeb;
      border: 1px solid #fef3c7;
      color: #d97706;
    }
    .wa-icon-pcos {
      background: #fff1f2;
      border: 1px solid #ffe4e6;
      color: #e11d48;
    }
    .wa-icon-thyroid {
      background: #eef2ff;
      border: 1px solid #e0e7ff;
      color: #6366f1;
    }
    .wa-icon-obesity {
      background: #ecfdf5;
      border: 1px solid #d1fae5;
      color: #059669;
    }
    .wa-icon-reception {
      background: #f0f9ff;
      border: 1px solid #e0f2fe;
      color: #0284c7;
    }

    .wa-pathway-info {
      display: flex;
      flex-direction: column;
    }
    .wa-pathway-title {
      font-family: 'Poppins', sans-serif;
      font-size: 0.78rem;
      font-weight: 600;
      color: #0f172a;
      line-height: 1.25;
    }
    .wa-pathway-sub {
      font-size: 0.67rem;
      color: #64748b;
      margin-top: 1px;
      line-height: 1.25;
    }
    .wa-pathway-arrow {
      color: #cbd5e1;
      font-size: 0.74rem;
      flex-shrink: 0;
      transition: transform 0.2s ease, color 0.2s ease;
    }
    .wa-pathway-item:hover .wa-pathway-arrow {
      transform: translateX(2px);
      color: #94a3b8;
    }

    /* Footer Note */
    .wa-card-footer {
      border-top: 1px solid #f1f5f9;
      background: #ffffff;
      padding: 9px 14px;
      text-align: center;
      font-size: 0.60rem;
      font-weight: 600;
      color: #8c9ba5;
      letter-spacing: 0.07em;
      text-transform: uppercase;
    }

    /* Mobile Adaptations */
    @media (max-width: 992px) {
      .wa-widget-wrapper {
        bottom: calc(72px + env(safe-area-inset-bottom, 0px));
        right: 14px;
      }
      .wa-floating-btn {
        display: none !important;
      }
      .wa-popup-card {
        right: 0;
        width: calc(100vw - 28px);
        max-width: 380px;
        bottom: 0;
        max-height: calc(100vh - 90px);
        display: flex;
        flex-direction: column;
      }
      .wa-pathways-list {
        max-height: calc(100vh - 230px);
        -webkit-overflow-scrolling: touch;
      }
    }
  `;
  document.head.appendChild(style);

  // Create Widget DOM
  const widgetRoot = document.createElement('div');
  widgetRoot.id = 'whatsapp-floating-widget-root';
  widgetRoot.className = 'wa-widget-wrapper';

  const doctorPhone = '917602894527';

  widgetRoot.innerHTML = `
    <!-- Popup Card -->
    <div class="wa-popup-card" id="wa-popup-card" role="dialog" aria-modal="true" aria-label="WhatsApp Speciality Pathways">
      <!-- Header -->
      <div class="wa-card-header">
        <div class="wa-doctor-profile">
          <div class="wa-avatar-box">
            ST
            <div class="wa-online-dot" title="Online"></div>
          </div>
          <div class="wa-header-text">
            <div class="wa-doctor-name">DR. SAYANTA THAKUR</div>
            <div class="wa-reply-status">
              <span>●</span> TYPICAL REPLY: WITHIN MINUTES
            </div>
          </div>
        </div>
        <button class="wa-close-btn" id="wa-close-header-btn" aria-label="Close Chat Window">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- Section Label -->
      <div class="wa-section-label">SELECT A SPECIALITY PATHWAY</div>

      <!-- Pathways -->
      <div class="wa-pathways-list">
        <!-- Diabetes -->
        <a href="https://wa.me/${doctorPhone}?text=Hello%20Dr.%20Sayanta%20Thakur,%20I%20would%20like%20to%20enquire%20about%20Diabetes%20clinical%20management%20and%20HbA1c%20programs." 
           target="_blank" rel="noopener noreferrer" class="wa-pathway-item">
          <div class="wa-pathway-left">
            <div class="wa-pathway-icon wa-icon-diabetes">
              <i class="fa-solid fa-droplet"></i>
            </div>
            <div class="wa-pathway-info">
              <div class="wa-pathway-title">Diabetes Enquiry</div>
              <div class="wa-pathway-sub">Clinical management &amp; HbA1c programs</div>
            </div>
          </div>
          <div class="wa-pathway-arrow"><i class="fa-solid fa-chevron-right"></i></div>
        </a>

        <!-- PCOS -->
        <a href="https://wa.me/${doctorPhone}?text=Hello%20Dr.%20Sayanta%20Thakur,%20I%20would%20like%20to%20consult%20regarding%20PCOS%20hormonal%20profiling%20and%20kinetic%20therapy." 
           target="_blank" rel="noopener noreferrer" class="wa-pathway-item">
          <div class="wa-pathway-left">
            <div class="wa-pathway-icon wa-icon-pcos">
              <i class="fa-regular fa-heart"></i>
            </div>
            <div class="wa-pathway-info">
              <div class="wa-pathway-title">PCOS Consultation</div>
              <div class="wa-pathway-sub">Hormonal profiling &amp; kinetic therapy</div>
            </div>
          </div>
          <div class="wa-pathway-arrow"><i class="fa-solid fa-chevron-right"></i></div>
        </a>

        <!-- Thyroid -->
        <a href="https://wa.me/${doctorPhone}?text=Hello%20Dr.%20Sayanta%20Thakur,%20I%20would%20like%20to%20schedule%20a%20Thyroid%20Evaluation%20and%20TSH%20monitoring." 
           target="_blank" rel="noopener noreferrer" class="wa-pathway-item">
          <div class="wa-pathway-left">
            <div class="wa-pathway-icon wa-icon-thyroid">
              <i class="fa-solid fa-heart-pulse"></i>
            </div>
            <div class="wa-pathway-info">
              <div class="wa-pathway-title">Thyroid Evaluation</div>
              <div class="wa-pathway-sub">Thyroid balance &amp; TSH monitoring</div>
            </div>
          </div>
          <div class="wa-pathway-arrow"><i class="fa-solid fa-chevron-right"></i></div>
        </a>

        <!-- Obesity & Weight Care -->
        <a href="https://wa.me/${doctorPhone}?text=Hello%20Dr.%20Sayanta%20Thakur,%20I%20would%20like%20guidance%20on%20Obesity%20&amp;%20Weight%20Care%20management%20and%20custom%20metabolic%20diets." 
           target="_blank" rel="noopener noreferrer" class="wa-pathway-item">
          <div class="wa-pathway-left">
            <div class="wa-pathway-icon wa-icon-obesity">
              <i class="fa-solid fa-scale-balanced"></i>
            </div>
            <div class="wa-pathway-info">
              <div class="wa-pathway-title">Obesity &amp; Weight Care</div>
              <div class="wa-pathway-sub">Metabolic rate &amp; custom diets</div>
            </div>
          </div>
          <div class="wa-pathway-arrow"><i class="fa-solid fa-chevron-right"></i></div>
        </a>

        <!-- General Desk / Reception -->
        <a href="https://wa.me/${doctorPhone}?text=Hello%20Tree%20Light%20Pharma%20Clinic,%20I%20have%20a%20general%20query%20regarding%20appointments%20and%20clinic%20assistance." 
           target="_blank" rel="noopener noreferrer" class="wa-pathway-item">
          <div class="wa-pathway-left">
            <div class="wa-pathway-icon wa-icon-reception">
              <i class="fa-solid fa-phone"></i>
            </div>
            <div class="wa-pathway-info">
              <div class="wa-pathway-title">General Desk / Reception</div>
              <div class="wa-pathway-sub">Secure query &amp; clinic assistance</div>
            </div>
          </div>
          <div class="wa-pathway-arrow"><i class="fa-solid fa-chevron-right"></i></div>
        </a>
      </div>

      <!-- Footer Note -->
      <div class="wa-card-footer">
        SECURE DIRECT-DIAL TO CLINIC RECEPTIONIST
      </div>
    </div>

    <!-- Floating Trigger Button -->
    <button class="wa-floating-btn" id="wa-trigger-btn" aria-label="Open WhatsApp Speciality Chat" aria-expanded="false">
      <span class="wa-icon-whatsapp"><i class="fa-brands fa-whatsapp"></i></span>
      <span class="wa-icon-close"><i class="fa-solid fa-xmark"></i></span>
    </button>
  `;

  document.body.appendChild(widgetRoot);

  // Interactivity
  const triggerBtn = document.getElementById('wa-trigger-btn');
  const closeHeaderBtn = document.getElementById('wa-close-header-btn');

  function toggleWidget(e) {
    if (e) e.stopPropagation();
    const isOpen = widgetRoot.classList.toggle('open');
    triggerBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  }

  function closeWidget() {
    widgetRoot.classList.remove('open');
    triggerBtn.setAttribute('aria-expanded', 'false');
  }

  triggerBtn.addEventListener('click', toggleWidget);
  if (closeHeaderBtn) {
    closeHeaderBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeWidget();
    });
  }

  // Close when clicking outside
  document.addEventListener('click', (e) => {
    if (!widgetRoot.contains(e.target)) {
      closeWidget();
    }
  });

  // Expose global methods for sticky mobile footer and external triggers
  window.openWhatsAppWidget = function(e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    widgetRoot.classList.add('open');
    triggerBtn.setAttribute('aria-expanded', 'true');
  };
  window.closeWhatsAppWidget = closeWidget;
  window.toggleWhatsAppWidget = toggleWidget;
})();
