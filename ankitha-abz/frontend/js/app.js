// frontend/js/app.js — Ankitha Beauty Zone Main Application
'use strict';

// ════ GLOBALS ════
let SALON = {};
let ALL_SERVICES = [];
let CAL_YEAR, CAL_MONTH;
let SEL_DATE = null, SEL_TIME = null;
let CUR_COUPON = null;
let GAL_ITEMS = [], GAL_FILTER = 'all', GAL_IDX = 0;

// ════ DOM READY ════
document.addEventListener('DOMContentLoaded', async () => {
  initCursor();
  initNav();
  initReveal();
  await loadConfig();
  initLoader();
  loadCurrentPage();
});

// ════ CONFIG ════
async function loadConfig() {
  try {
    SALON = await ABZ_API.config();
    // Update dynamic elements
    document.querySelectorAll('[data-salon-name]').forEach(el => el.textContent = SALON.name);
    document.querySelectorAll('[data-salon-phone]').forEach(el => el.textContent = SALON.phone);
    document.querySelectorAll('[data-salon-address]').forEach(el => el.textContent = SALON.address);
    document.querySelectorAll('[data-wa-href]').forEach(el => {
      el.href = `https://wa.me/${SALON.whatsapp}?text=${encodeURIComponent('Hi Ankitha Beauty Zone! I want to book a service.')}`;
    });
    document.querySelectorAll('[data-call-href]').forEach(el => el.href = `tel:${SALON.phone}`);
    document.querySelectorAll('[data-maps-href]').forEach(el => el.href = SALON.maps_link);
    document.querySelectorAll('[data-ig-href]').forEach(el => el.href = `https://instagram.com/${SALON.instagram}`);
  } catch (e) {
    console.warn('Config load failed, using defaults');
    SALON = { name:'Ankitha Beauty Zone', phone:'+91 6360645238', whatsapp:'916360645238',
      address:'Bhogadi, Mysuru, Karnataka 570009', maps_link:'https://maps.app.goo.gl/eb2vGmS8sYadvdwc8',
      instagram:'Ankitha_beauty_zone', upi_id:'6360645238@ybl', upi_name:'Ankitha Beauty Zone',
      google_reviews:'https://g.co/kgs/32Saib1' };
  }
}

// ════ PAGE DETECTION ════
function loadCurrentPage() {
  const page = document.body.dataset.page;
  if (page === 'home') initHomePage();
  if (page === 'services') initServicesPage();
  if (page === 'gallery') initGalleryPage();
  if (page === 'booking') initBookingPage();
  if (page === 'contact') initContactPage();
}

// ════ LOADER ════
function initLoader() {
  const loader = document.getElementById('abz-loader');
  if (!loader) return;
  setTimeout(() => loader.classList.add('out'), 1800);
}

// ════ CURSOR ════
function initCursor() {
  const dot = document.getElementById('abz-cursor-dot');
  const ring = document.getElementById('abz-cursor-ring');
  if (!dot || !ring) return;
  let mx = 0, my = 0, rx = 0, ry = 0;
  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
  (function anim() {
    dot.style.left = mx + 'px'; dot.style.top = my + 'px';
    rx += (mx - rx) * .13; ry += (my - ry) * .13;
    ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
    requestAnimationFrame(anim);
  })();
  document.querySelectorAll('a,button,.srv-card,.testi-card,.gal-cell,.slot').forEach(el => {
    el.addEventListener('mouseenter', () => ring.classList.add('big'));
    el.addEventListener('mouseleave', () => ring.classList.remove('big'));
  });
}

// ════ NAVBAR ════
function initNav() {
  const nav = document.getElementById('nav');
  if (!nav) return;
  nav.classList.add('stuck'); // always stuck
  window.addEventListener('scroll', () => nav.classList.toggle('stuck', window.scrollY > 40));

  const ham = document.getElementById('nav-ham');
  const mob = document.getElementById('mob-menu');
  if (ham && mob) {
    ham.addEventListener('click', () => {
      ham.classList.toggle('x');
      mob.classList.toggle('open');
    });
  }

  // Highlight active nav link based on current page
  const page = document.body.dataset.page;
  document.querySelectorAll('.nav-link').forEach(a => {
    if (a.dataset.page === page) a.classList.add('active');
  });
}

// ════ SCROLL REVEAL ════
function initReveal() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
  }, { threshold: .1, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
}

// ════ TOAST ════
function toast(msg, type = 'info', duration = 4500) {
  const wrap = document.getElementById('abz-toast-wrap');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = `abz-toast ${type}`;
  const icons = { info: '🔔', success: '✅', error: '❌', warning: '⚠️' };
  el.innerHTML = `<span>${icons[type] || '🔔'}</span><span>${msg}</span>`;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; el.style.transition = '.4s'; setTimeout(() => el.remove(), 400); }, duration);
}

// ════ HERO COUNTERS ════
function initCounters() {
  setTimeout(() => {
    document.querySelectorAll('[data-count]').forEach(el => {
      const target = parseInt(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      let v = 0, step = target / 55;
      const id = setInterval(() => {
        v += step;
        if (v >= target) { el.textContent = target + suffix; clearInterval(id); }
        else el.textContent = Math.floor(v) + suffix;
      }, 22);
    });
  }, 2200);
}

// ════ HOME PAGE ════
async function initHomePage() {
  initCounters();
  initBeforeAfterSlider();
  await loadHomeServices();
  await loadOffers();
  await loadGalleryPreview();
  toast('Welcome to Ankitha Beauty Zone! 🌸 Use code <b>FIRST15</b> for 15% off.', 'info', 6000);
}

async function loadHomeServices() {
  try {
    const services = await ABZ_API.getServices();
    ALL_SERVICES = services;
    const grid = document.getElementById('home-srv-grid');
    if (!grid) return;
    // Show first 4
    grid.innerHTML = services.slice(0, 4).map(s => serviceCardHTML(s)).join('');
    addRevealObserver(grid.querySelectorAll('.srv-card'));
  } catch (e) { console.error('Services load error:', e); }
}

async function loadOffers() {
  try {
    const offers = await ABZ_API.getOffers();
    const grid = document.getElementById('offers-grid');
    if (!grid || offers.length === 0) return;
    grid.innerHTML = offers.slice(0, 3).map(o => `
      <div class="offer-card">
        <span class="offer-badge">${o.valid_until ? 'Limited Time' : 'Ongoing'}</span>
        <div class="offer-pct">${o.discount_value}${o.discount_type === 'percent' ? '%' : '₹'}</div>
        <div class="offer-name">${escHtml(o.title)}</div>
        <div class="offer-desc">${escHtml(o.description || '')}</div>
        ${o.coupon_code ? `<span class="offer-code" onclick="copyCode('${o.coupon_code}')">Code: ${o.coupon_code} 📋</span>` : ''}
      </div>`).join('');
  } catch (e) { console.error('Offers load error:', e); }
}

async function loadGalleryPreview() {
  try {
    const items = await ABZ_API.getGallery();
    const grid = document.getElementById('ig-grid');
    if (!grid) return;
    if (items.length === 0) return; // keep CSS gradient fallbacks
    grid.innerHTML = items.slice(0, 6).map(item => `
      <div class="ig-cell">
        <img src="${item.url}" alt="${escHtml(item.caption || item.category)}" loading="lazy" onerror="this.style.display='none'">
        <div class="ig-ov"><i class="fa-solid fa-heart" style="color:white;font-size:22px"></i></div>
      </div>`).join('');
  } catch (e) { /* keep gradient fallbacks */ }
}

// ════ BEFORE/AFTER SLIDER ════
function initBeforeAfterSlider() {
  const wrap = document.getElementById('sl-wrap');
  const before = document.getElementById('sl-before');
  const line = document.getElementById('sl-line');
  if (!wrap) return;
  let drag = false;
  const move = x => {
    const r = wrap.getBoundingClientRect();
    let p = Math.max(4, Math.min(96, ((x - r.left) / r.width) * 100));
    before.style.clipPath = `inset(0 ${100 - p}% 0 0)`;
    line.style.left = p + '%';
  };
  wrap.addEventListener('mousedown', e => { drag = true; move(e.clientX); });
  wrap.addEventListener('touchstart', e => { drag = true; move(e.touches[0].clientX); }, { passive: true });
  window.addEventListener('mousemove', e => { if (drag) move(e.clientX); });
  window.addEventListener('touchmove', e => { if (drag) move(e.touches[0].clientX); }, { passive: true });
  window.addEventListener('mouseup', () => drag = false);
  window.addEventListener('touchend', () => drag = false);
}

// ════ SERVICES PAGE ════
async function initServicesPage() {
  try {
    const services = await ABZ_API.getServices();
    ALL_SERVICES = services;
    renderServicesGrid(services);
  } catch (e) { toast('Could not load services.', 'error'); }
}

function renderServicesGrid(services) {
  const grid = document.getElementById('srv-full-grid');
  if (!grid) return;
  if (services.length === 0) {
    grid.innerHTML = '<p style="text-align:center;color:var(--dust);padding:40px">No services found.</p>';
    return;
  }
  grid.innerHTML = services.map(s => serviceCardHTML(s)).join('');
  addRevealObserver(grid.querySelectorAll('.srv-card'));
}

function filterServices(cat, btn) {
  document.querySelectorAll('.sf-btn').forEach(b => b.classList.remove('on'));
  btn.classList.add('on');
  if (cat === 'all') renderServicesGrid(ALL_SERVICES);
  else renderServicesGrid(ALL_SERVICES.filter(s => s.category === cat));
}

function serviceCardHTML(s) {
  const bgClass = `sbg-${s.category}`;
  const price = s.price_to ? `₹${s.price_from.toLocaleString('en-IN')} – ₹${s.price_to.toLocaleString('en-IN')}` : `₹${s.price_from.toLocaleString('en-IN')}`;
  return `
  <div class="srv-card reveal">
    <div class="srv-card-img">
      <div class="srv-card-img-bg ${bgClass}"></div>
      <span class="srv-cat-badge">${catLabel(s.category)}</span>
    </div>
    <div class="srv-body">
      <div class="srv-name">${escHtml(s.name)}</div>
      <div class="srv-desc">${escHtml(s.description || '')}</div>
      <div class="srv-foot">
        <div><span class="srv-from">Starting from</span><div class="srv-price">${price}</div></div>
        <a href="/booking.html?service=${s.id}" class="btn btn-gold btn-sm"><span>Book</span></a>
      </div>
    </div>
  </div>`;
}

// ════ GALLERY PAGE ════
async function initGalleryPage() {
  try {
    GAL_ITEMS = await ABZ_API.getGallery();
    renderGallery(GAL_ITEMS);
  } catch (e) { toast('Could not load gallery.', 'error'); }
}

function filterGallery(cat, btn) {
  document.querySelectorAll('.gal-filter .sf-btn').forEach(b => b.classList.remove('on'));
  btn.classList.add('on');
  GAL_FILTER = cat;
  const filtered = cat === 'all' ? GAL_ITEMS : GAL_ITEMS.filter(g => g.category === cat);
  renderGallery(filtered);
}

function renderGallery(items) {
  const grid = document.getElementById('gal-grid');
  if (!grid) return;
  if (items.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--dust)">
      <i class="fa-regular fa-image" style="font-size:48px;margin-bottom:16px;display:block;color:var(--gold)"></i>
      No photos in this category yet.<br>
      <a href="/contact.html" style="color:var(--gold)">Follow us on Instagram</a> for updates!
    </div>`;
    return;
  }
  grid.innerHTML = items.map((item, idx) => {
    const cls = idx % 7 === 0 ? 'wide' : idx % 9 === 3 ? 'tall' : '';
    return `<div class="gal-cell ${cls}" data-idx="${idx}" onclick="openLightbox(${idx})">
      <img class="gal-img" src="${item.url}" alt="${escHtml(item.caption || item.category)}" loading="lazy"
        onerror="this.parentNode.style.background='linear-gradient(160deg,#C4957A,#EECEC4)';this.remove()">
      <div class="gal-ov">
        <i class="fa-solid fa-magnifying-glass gal-ov-icon"></i>
        <span class="gal-ov-lbl">${catLabel(item.category)}</span>
      </div>
    </div>`;
  }).join('');
  // store filtered for lightbox
  window._galFiltered = items;
  addRevealObserver(grid.querySelectorAll('.gal-cell'));
}

// ── LIGHTBOX ──
function openLightbox(idx) {
  const items = window._galFiltered || GAL_ITEMS;
  GAL_IDX = idx;
  const item = items[idx];
  if (!item) return;
  const lb = document.getElementById('lightbox');
  document.getElementById('lb-img').src = item.url;
  document.getElementById('lb-cap').textContent = item.caption || catLabel(item.category);
  document.getElementById('lb-counter').textContent = `${idx + 1} / ${items.length}`;
  const tags = document.getElementById('lb-tags');
  if (tags) tags.innerHTML = [catLabel(item.category)].map(t => `<span class="lb-tag">${t}</span>`).join('');
  lb.classList.add('open');
}
function lbNav(dir) {
  const items = window._galFiltered || GAL_ITEMS;
  let n = GAL_IDX + dir;
  if (n < 0) n = items.length - 1;
  if (n >= items.length) n = 0;
  openLightbox(n);
}
function closeLb() { document.getElementById('lightbox').classList.remove('open'); }
document.addEventListener('keydown', e => {
  if (document.getElementById('lightbox')?.classList.contains('open')) {
    if (e.key === 'ArrowRight') lbNav(1);
    if (e.key === 'ArrowLeft') lbNav(-1);
    if (e.key === 'Escape') closeLb();
  }
});

// ════ BOOKING PAGE ════
async function initBookingPage() {
  // Pre-fill service from URL param
  const params = new URLSearchParams(window.location.search);
  const svcId = params.get('service');

  try {
    const services = await ABZ_API.getServices();
    ALL_SERVICES = services;
    const sel = document.getElementById('bk-service');
    if (sel) {
      const cats = [...new Set(services.map(s => s.category))];
      sel.innerHTML = '<option value="">— Choose a service —</option>';
      cats.forEach(cat => {
        const grp = document.createElement('optgroup');
        grp.label = catLabel(cat);
        services.filter(s => s.category === cat).forEach(s => {
          const opt = document.createElement('option');
          opt.value = `${s.id}|${s.name}|${s.price_from}`;
          opt.textContent = `${s.name} — from ₹${s.price_from.toLocaleString('en-IN')}`;
          if (svcId && String(s.id) === String(svcId)) opt.selected = true;
          grp.appendChild(opt);
        });
        sel.appendChild(grp);
      });
      sel.addEventListener('change', onServiceChange);
      if (svcId) sel.dispatchEvent(new Event('change'));
    }
  } catch (e) { toast('Could not load services.', 'error'); }

  // Calendar
  const now = new Date();
  CAL_YEAR = now.getFullYear();
  CAL_MONTH = now.getMonth();
  renderCalendar();
  initQR();
}

function onServiceChange() {
  const val = document.getElementById('bk-service').value;
  if (!val) { document.getElementById('price-preview').style.display = 'none'; return; }
  const [, name, price] = val.split('|');
  document.getElementById('pp-name').textContent = name;
  document.getElementById('pp-price').textContent = '₹' + Number(price).toLocaleString('en-IN');
  document.getElementById('pp-discount').style.display = 'none';
  document.getElementById('pp-final').style.display = 'none';
  document.getElementById('price-preview').style.display = 'block';
  CUR_COUPON = null;
  document.getElementById('coupon-res').textContent = '';
  updateWABtn();
}

async function selectDate(dateStr, el) {
  SEL_DATE = dateStr;
  SEL_TIME = null;
  document.querySelectorAll('.cal-day').forEach(d => d.classList.remove('sel'));
  el.classList.add('sel');
  await loadSlots(dateStr);
  updateWABtn();
}

async function loadSlots(date) {
  const grid = document.getElementById('slots-grid');
  const warn = document.getElementById('slot-warn');
  if (!grid) return;
  grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:12px;color:var(--dust);font-size:12px">Loading slots...</div>';
  try {
    const data = await ABZ_API.getSlots(date);
    if (warn) {
      if (data.available_count <= 2 && data.available_count > 0) {
        warn.style.display = 'block';
        warn.textContent = `⚡ Only ${data.available_count} slot${data.available_count > 1 ? 's' : ''} left! Book quickly.`;
      } else warn.style.display = 'none';
    }
    grid.innerHTML = data.slots.map(s => {
      const cls = !s.available ? 'taken' : '';
      return `<div class="slot ${cls}" onclick="selectSlot('${s.time}',this)" title="${s.booked ? 'Already booked' : s.past ? 'Past' : 'Available'}">${s.time}</div>`;
    }).join('');
  } catch (e) { grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:12px;color:var(--rose);font-size:12px">Could not load slots.</div>'; }
}

function selectSlot(time, el) {
  if (el.classList.contains('taken')) return;
  SEL_TIME = time;
  document.querySelectorAll('.slot').forEach(s => s.classList.remove('picked'));
  el.classList.add('picked');
  updateWABtn();
}

function renderCalendar() {
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  document.getElementById('cal-month').textContent = `${months[CAL_MONTH]} ${CAL_YEAR}`;
  const grid = document.getElementById('cal-days');
  grid.innerHTML = '';
  const first = new Date(CAL_YEAR, CAL_MONTH, 1).getDay();
  const days = new Date(CAL_YEAR, CAL_MONTH + 1, 0).getDate();
  const today = new Date(); today.setHours(0,0,0,0);
  for (let i = 0; i < first; i++) { const d = document.createElement('div'); d.className = 'cal-day empty'; grid.appendChild(d); }
  for (let d = 1; d <= days; d++) {
    const el = document.createElement('div');
    el.className = 'cal-day';
    el.textContent = d;
    const date = new Date(CAL_YEAR, CAL_MONTH, d);
    const dateStr = `${CAL_YEAR}-${String(CAL_MONTH+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    if (date < today) el.classList.add('disabled');
    else {
      if (date.getTime() === today.getTime()) el.classList.add('today');
      if (dateStr === SEL_DATE) el.classList.add('sel');
      el.addEventListener('click', () => selectDate(dateStr, el));
    }
    grid.appendChild(el);
  }
}
window.calPrev = () => { if (CAL_MONTH === 0) { CAL_MONTH = 11; CAL_YEAR--; } else CAL_MONTH--; renderCalendar(); };
window.calNext = () => { if (CAL_MONTH === 11) { CAL_MONTH = 0; CAL_YEAR++; } else CAL_MONTH++; renderCalendar(); };

async function applyCoupon() {
  const code = document.getElementById('coupon-inp').value.trim();
  const svcVal = document.getElementById('bk-service').value;
  const res = document.getElementById('coupon-res');
  if (!code) { res.textContent = 'Enter a coupon code.'; res.style.color = 'var(--rose)'; return; }
  if (!svcVal) { res.textContent = 'Select a service first.'; res.style.color = 'var(--rose)'; return; }
  const price = Number(svcVal.split('|')[2]);
  try {
    const data = await ABZ_API.validateCoupon(code, price);
    CUR_COUPON = data;
    res.textContent = `✓ ${data.offer.title} — Saving ₹${data.discount_amount.toLocaleString('en-IN')}!`;
    res.style.color = '#3CA064';
    document.getElementById('pp-discount').style.display = 'block';
    document.getElementById('pp-discount').textContent = `− ₹${data.discount_amount.toLocaleString('en-IN')} (${data.offer.discount_value}${data.offer.discount_type === 'percent' ? '%' : '₹'} off)`;
    document.getElementById('pp-final').style.display = 'block';
    document.getElementById('pp-final').textContent = `Total: ₹${data.final_price.toLocaleString('en-IN')}`;
  } catch (e) {
    CUR_COUPON = null;
    res.textContent = `✗ ${e.message}`;
    res.style.color = 'var(--rose)';
  }
}

async function submitBooking() {
  const name = document.getElementById('bk-name').value.trim();
  const phone = document.getElementById('bk-phone').value.trim();
  const svcVal = document.getElementById('bk-service').value;
  if (!name || !phone || !svcVal || !SEL_DATE || !SEL_TIME) {
    toast('Please fill all required fields, select a date and time.', 'error'); return;
  }
  const [svcId, svcName, svcPrice] = svcVal.split('|');
  const btn = document.getElementById('book-btn');
  btn.disabled = true; btn.querySelector('span').textContent = 'Booking...';
  try {
    const result = await ABZ_API.createBooking({
      client_name: name, client_phone: phone,
      service_id: svcId, service_name: svcName, service_price: Number(svcPrice),
      booking_date: SEL_DATE, booking_time: SEL_TIME,
      event_type: document.getElementById('quiz-event')?.value || null,
      skin_type: document.getElementById('quiz-skin')?.value || null,
      notes: document.getElementById('bk-notes')?.value || null,
      coupon_code: CUR_COUPON?.offer?.coupon_code || null,
      discount_amount: CUR_COUPON?.discount_amount || 0,
      final_amount: CUR_COUPON ? CUR_COUPON.final_price : Number(svcPrice)
    });
    // Show confirm modal
    document.getElementById('cm-ref').textContent = `Booking Ref: ${result.booking.ref_no} · ${SEL_DATE} at ${SEL_TIME}`;
    document.getElementById('cm-wa').href = result.wa_link;
    document.getElementById('cm-booking-id').value = result.booking.id;
    document.getElementById('confirm-modal').classList.add('open');
    // Reload slots
    await loadSlots(SEL_DATE);
  } catch (e) {
    toast(e.message, 'error');
  } finally {
    btn.disabled = false; btn.querySelector('span').textContent = 'Confirm Appointment';
  }
}

async function uploadScreenshot() {
  const bookingId = document.getElementById('cm-booking-id').value;
  const file = document.getElementById('ss-file').files[0];
  if (!file || !bookingId) return;
  const fd = new FormData();
  fd.append('screenshot', file);
  try {
    await ABZ_API.uploadPaymentScreenshot(bookingId, fd);
    document.getElementById('ss-confirm').style.display = 'block';
    toast('Payment screenshot uploaded! Admin will verify shortly.', 'success');
  } catch (e) { toast('Upload failed: ' + e.message, 'error'); }
}

function updateWABtn() {
  const svcVal = document.getElementById('bk-service')?.value || '';
  const [, svcName] = svcVal.split('|');
  const name = document.getElementById('bk-name')?.value || '[Name]';
  const msg = `Hi Ankitha Beauty Zone! 🌸 I want to book an appointment.\n\nService: ${svcName || '[Service]'}\nDate: ${SEL_DATE || '[Date]'}\nTime: ${SEL_TIME || '[Time]'}\nName: ${name}`;
  const waBtn = document.getElementById('wa-book-btn');
  if (waBtn) waBtn.href = `https://wa.me/916360645238?text=${encodeURIComponent(msg)}`;
}

// ════ QR CODE ════
function initQR() {
  const wrap = document.getElementById('upi-qr-canvas');
  if (!wrap || wrap.dataset.done) return;
  wrap.dataset.done = '1';
  generateQR('');
}
function generateQR(amount) {
  const wrap = document.getElementById('upi-qr-canvas');
  if (!wrap) return;
  const upiStr = `upi://pay?pa=${SALON.upi_id || '6360645238@ybl'}&pn=${encodeURIComponent(SALON.upi_name || 'Ankitha Beauty Zone')}&cu=INR${amount ? `&am=${amount}` : ''}&tn=BookingPayment`;
  wrap.innerHTML = '';
  if (typeof QRCode !== 'undefined') {
    try { new QRCode(wrap, { text: upiStr, width: 160, height: 160, colorDark: '#1C1410', colorLight: '#FFFFFF', correctLevel: QRCode.CorrectLevel.H }); }
    catch (e) { wrap.innerHTML = `<div style="width:160px;height:160px;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:12px"><i class="fa-solid fa-qrcode" style="font-size:36px;color:#1C1410"></i><div style="font-size:9px;letter-spacing:1.5px;text-align:center;color:#1C1410">Scan & Pay<br>${SALON.upi_id}</div></div>`; }
  }
}
window.updateQR = () => {
  const amt = document.getElementById('upi-amount')?.value || '';
  generateQR(amt);
};

// ════ CONTACT PAGE ════
async function initContactPage() {
  const form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const name = document.getElementById('cf-name').value.trim();
      const phone = document.getElementById('cf-phone').value.trim();
      const msg = document.getElementById('cf-msg').value.trim();
      if (!name || !phone || !msg) { toast('Please fill all fields.', 'error'); return; }
      // Redirect to WhatsApp
      const waMsg = `Hi Ankitha Beauty Zone!\n\nName: ${name}\nPhone: ${phone}\nMessage: ${msg}`;
      window.open(`https://wa.me/916360645238?text=${encodeURIComponent(waMsg)}`, '_blank');
      document.getElementById('cf-success').style.display = 'block';
      form.reset();
    });
  }
}

// ════ CHATBOT ════
const botDB = {
  'book': `You can <a href="/booking.html" style="color:var(--gold)">book here</a> or WhatsApp us at +91 6360645238! Available Mon–Sun, 9 AM–8 PM. 📅`,
  'service': `We offer Bridal Makeup (₹8,000+), Party Makeup (₹1,500+), Mehendi (₹800+), Hair Styling (₹300+), Facials (₹600+) & more! <a href="/services.html" style="color:var(--gold)">See all services →</a>`,
  'price': `Our prices start from ₹100 (threading) to ₹18,000 (airbrush bridal). DM on Instagram for custom packages!`,
  'hour': `We are open Monday – Sunday, 9:00 AM to 8:00 PM. Walk-ins welcome! 🕘`,
  'location': `We are at Bhogadi, Mysuru, Karnataka 570009. <a href="https://maps.app.goo.gl/eb2vGmS8sYadvdwc8" target="_blank" style="color:var(--gold)">Open Maps →</a> 📍`,
  'offer': `Current offers: 🎉 <b>BRIDE20</b> – 20% bridal | 🌟 <b>FIRST15</b> – 15% first visit | 💆 <b>GLOW25</b> – 25% hair+facial`,
  'review': `We'd love your review! <a href="https://g.co/kgs/32Saib1" target="_blank" style="color:var(--gold)">Click here to review →</a> ⭐`,
  'instagram': `Follow us on Instagram for latest work! <a href="https://instagram.com/Ankitha_beauty_zone" target="_blank" style="color:var(--gold)">@Ankitha_beauty_zone →</a> 📷`,
};

function toggleChat() { document.getElementById('chat-panel').classList.toggle('open'); }
function chatAction(key) {
  const actions = {
    book: () => window.location.href = '/booking.html',
    services: () => window.location.href = '/services.html',
    location: () => window.open('https://maps.app.goo.gl/eb2vGmS8sYadvdwc8', '_blank'),
    instagram: () => window.open('https://instagram.com/Ankitha_beauty_zone', '_blank'),
    call: () => window.open('tel:+916360645238'),
    review: () => window.open('https://g.co/kgs/32Saib1', '_blank'),
    whatsapp: () => window.open('https://wa.me/916360645238?text=Hi!', '_blank'),
  };
  if (actions[key]) actions[key]();
}
function chatSend() {
  const inp = document.getElementById('cp-input');
  const v = inp.value.trim();
  if (!v) return;
  addChatMsg(v, 'usr');
  inp.value = '';
  setTimeout(() => {
    const k = v.toLowerCase();
    let resp = null;
    for (const key in botDB) { if (k.includes(key)) { resp = botDB[key]; break; } }
    if (!resp) resp = `Thank you! 🌸 For quick answers, WhatsApp us at <a href="https://wa.me/916360645238" target="_blank" style="color:var(--gold)">+91 6360645238</a> or DM on Instagram @Ankitha_beauty_zone.`;
    addChatMsg(resp, 'bot');
  }, 650);
}
function addChatMsg(txt, type) {
  const msgs = document.getElementById('cp-msgs');
  const d = document.createElement('div');
  d.className = `cp-msg ${type}`;
  d.innerHTML = txt;
  msgs.appendChild(d);
  msgs.scrollTop = msgs.scrollHeight;
}
document.getElementById('cp-input')?.addEventListener('keypress', e => { if (e.key === 'Enter') chatSend(); });

// ════ UTILS ════
function catLabel(cat) {
  const labels = { bridal:'Bridal', party:'Party', mehendi:'Mehendi', hair:'Hair', skin:'Skin & Glow', makeup:'Makeup' };
  return labels[cat] || cat;
}
function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function copyCode(code) {
  navigator.clipboard.writeText(code).then(() => toast(`Coupon code <b>${code}</b> copied!`, 'success'));
}
function addRevealObserver(els) {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
  }, { threshold: .1 });
  els.forEach(el => { el.classList.add('reveal'); obs.observe(el); });
}

// ════ EXPOSE GLOBALS ════
window.filterServices = filterServices;
window.filterGallery = filterGallery;
window.openLightbox = openLightbox;
window.lbNav = lbNav;
window.closeLb = closeLb;
window.applyCoupon = applyCoupon;
window.submitBooking = submitBooking;
window.uploadScreenshot = uploadScreenshot;
window.toggleChat = toggleChat;
window.chatAction = chatAction;
window.chatSend = chatSend;
window.copyCode = copyCode;
window.initQR = initQR;
