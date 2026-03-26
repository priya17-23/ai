// backend/server.js — Ankitha Beauty Zone Main Server
const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── MIDDLEWARE ───
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting on auth
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { error: 'Too many login attempts.' } });

// Serve static files
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ─── API ROUTES ───
app.use('/api/auth',     authLimiter, require('./routes/auth'));
app.use('/api/services', require('./routes/services'));
app.use('/api/gallery',  require('./routes/gallery'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/offers',   require('./routes/offers'));

// ─── HEALTH CHECK ───
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', salon: 'Ankitha Beauty Zone', time: new Date().toISOString() });
});

// ─── SALON CONFIG (public) ───
app.get('/api/config', (req, res) => {
  res.json({
    name: 'Ankitha Beauty Zone',
    short_name: 'ABZ USHA',
    tagline: 'Beauty services only for Females',
    phone: '+91 6360645238',
    whatsapp: '916360645238',
    address: 'Bhogadi, Mysuru, Karnataka 570009',
    maps_link: 'https://maps.app.goo.gl/eb2vGmS8sYadvdwc8',
    instagram: 'Ankitha_beauty_zone',
    upi_id: '6360645238@ybl',
    upi_name: 'Ankitha Beauty Zone',
    google_reviews: 'https://g.co/kgs/32Saib1',
    hours: 'Monday – Sunday: 9:00 AM – 8:00 PM',
    category: 'Beauty, Cosmetic & Personal Care'
  });
});

// ─── SPA FALLBACK (serve index.html for all non-API routes) ───
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ─── ERROR HANDLER ───
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: err.message || 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`\n🌸 Ankitha Beauty Zone Server Running`);
  console.log(`   Local:   http://localhost:${PORT}`);
  console.log(`   Admin:   http://localhost:${PORT}/admin.html`);
  console.log(`   API:     http://localhost:${PORT}/api/health\n`);
});

module.exports = app;
