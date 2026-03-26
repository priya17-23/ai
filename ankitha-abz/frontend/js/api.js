// frontend/js/api.js — Centralized API client for Ankitha Beauty Zone
const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? `http://${window.location.host}/api`
  : '/api';

const ABZ_API = {
  base: API_BASE,

  // Auth token
  getToken: () => localStorage.getItem('abz_admin_token'),
  setToken: (t) => localStorage.setItem('abz_admin_token', t),
  clearToken: () => localStorage.removeItem('abz_admin_token'),

  // Generic fetch
  async req(method, endpoint, body = null, isFormData = false) {
    const opts = {
      method,
      headers: { 'Authorization': `Bearer ${this.getToken() || ''}` }
    };
    if (body && !isFormData) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    } else if (isFormData) {
      opts.body = body;
    }
    const res = await fetch(`${this.base}${endpoint}`, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  },

  // Auth
  login: (u, p) => ABZ_API.req('POST', '/auth/login', { username: u, password: p }),
  changePassword: (cur, nw) => ABZ_API.req('POST', '/auth/change-password', { currentPassword: cur, newPassword: nw }),

  // Config
  config: () => ABZ_API.req('GET', '/config'),

  // Services
  getServices: (cat) => ABZ_API.req('GET', `/services${cat && cat !== 'all' ? `?category=${cat}` : ''}`),
  getAllServices: () => ABZ_API.req('GET', '/services/all'),
  createService: (d) => ABZ_API.req('POST', '/services', d),
  updateService: (id, d) => ABZ_API.req('PUT', `/services/${id}`, d),
  deleteService: (id) => ABZ_API.req('DELETE', `/services/${id}`),

  // Gallery
  getGallery: (cat) => ABZ_API.req('GET', `/gallery${cat && cat !== 'all' ? `?category=${cat}` : ''}`),
  getAllGallery: () => ABZ_API.req('GET', '/gallery/all'),
  uploadImages: (formData, cat) => ABZ_API.req('POST', `/gallery/upload?category=${cat}`, formData, true),
  updateGalleryItem: (id, d) => ABZ_API.req('PUT', `/gallery/${id}`, d),
  deleteGalleryItem: (id) => ABZ_API.req('DELETE', `/gallery/${id}`),

  // Bookings
  getSlots: (date) => ABZ_API.req('GET', `/bookings/slots?date=${date}`),
  createBooking: (d) => ABZ_API.req('POST', '/bookings', d),
  getBookings: (params = '') => ABZ_API.req('GET', `/bookings${params}`),
  updateBookingStatus: (id, d) => ABZ_API.req('PUT', `/bookings/${id}/status`, d),
  cancelBooking: (id) => ABZ_API.req('PUT', `/bookings/${id}/cancel`, {}),
  uploadPaymentScreenshot: (id, formData) => ABZ_API.req('POST', `/bookings/${id}/payment-screenshot`, formData, true),
  getAnalytics: () => ABZ_API.req('GET', '/bookings/analytics/summary'),
  getBookingByRef: (ref) => ABZ_API.req('GET', `/bookings/ref/${ref}`),

  // Offers
  getOffers: () => ABZ_API.req('GET', '/offers'),
  getAllOffers: () => ABZ_API.req('GET', '/offers/all'),
  validateCoupon: (code, price) => ABZ_API.req('POST', '/offers/validate', { coupon_code: code, service_price: price }),
  createOffer: (d) => ABZ_API.req('POST', '/offers', d),
  updateOffer: (id, d) => ABZ_API.req('PUT', `/offers/${id}`, d),
  deleteOffer: (id) => ABZ_API.req('DELETE', `/offers/${id}`),
};

window.ABZ_API = ABZ_API;
