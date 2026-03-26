// backend/routes/bookings.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const auth = require('../middleware/auth');

// Payment screenshot upload
const payStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../../uploads/payments');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `pay_${Date.now()}_${Math.random().toString(36).slice(2,7)}${ext}`);
  }
});
const payUpload = multer({ storage: payStorage, limits: { fileSize: 5 * 1024 * 1024 } });

// Generate unique ref number
function generateRef() {
  const prefix = 'ABZ';
  const ts = Date.now().toString().slice(-6);
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `${prefix}${ts}${rand}`;
}

// ─── GET available slots for a date ───
router.get('/slots', (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: 'date param required (YYYY-MM-DD).' });

  const allSlots = db.prepare('SELECT slot_time FROM time_slots WHERE is_active = 1 ORDER BY id').all().map(r => r.slot_time);
  const booked   = db.prepare(`SELECT booking_time FROM bookings WHERE booking_date = ? AND booking_status != 'cancelled'`).all(date).map(r => r.booking_time);

  const today = new Date().toISOString().split('T')[0];
  const now = new Date();

  const result = allSlots.map(slot => {
    const isBooked = booked.includes(slot);
    let isPast = false;
    if (date === today) {
      const [time, ampm] = slot.split(' ');
      let [hr, min] = time.split(':').map(Number);
      if (ampm === 'PM' && hr !== 12) hr += 12;
      if (ampm === 'AM' && hr === 12) hr = 0;
      const slotDate = new Date();
      slotDate.setHours(hr, min, 0, 0);
      isPast = slotDate <= now;
    }
    return { time: slot, available: !isBooked && !isPast, booked: isBooked, past: isPast };
  });

  const availableCount = result.filter(s => s.available).length;
  res.json({ date, slots: result, available_count: availableCount });
});

// ─── GET all bookings (admin) ───
router.get('/', auth, (req, res) => {
  const { status, date, search } = req.query;
  let query = 'SELECT * FROM bookings WHERE 1=1';
  const params = [];
  if (status) { query += ' AND booking_status = ?'; params.push(status); }
  if (date)   { query += ' AND booking_date = ?'; params.push(date); }
  if (search) { query += ' AND (client_name LIKE ? OR client_phone LIKE ? OR ref_no LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  query += ' ORDER BY booking_date DESC, booking_time ASC';
  const bookings = db.prepare(query).all(...params);
  res.json(bookings);
});

// ─── GET booking by ref (public) ───
router.get('/ref/:ref', (req, res) => {
  const booking = db.prepare('SELECT id,ref_no,client_name,service_name,booking_date,booking_time,booking_status,payment_status,final_amount FROM bookings WHERE ref_no = ?').get(req.params.ref);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  res.json(booking);
});

// ─── POST create booking ───
router.post('/', (req, res) => {
  const { client_name, client_phone, service_id, service_name, service_price,
          booking_date, booking_time, event_type, skin_type, notes,
          coupon_code, discount_amount, final_amount } = req.body;

  if (!client_name || !client_phone || !service_name || !booking_date || !booking_time) {
    return res.status(400).json({ error: 'client_name, client_phone, service_name, booking_date, booking_time required.' });
  }

  // Check slot availability
  const conflictCheck = db.prepare(
    `SELECT id FROM bookings WHERE booking_date = ? AND booking_time = ? AND booking_status != 'cancelled'`
  ).get(booking_date, booking_time);
  if (conflictCheck) {
    return res.status(409).json({ error: 'This time slot is already booked. Please choose another time.' });
  }

  // Validate coupon if provided
  let actualDiscount = discount_amount || 0;
  if (coupon_code) {
    const offer = db.prepare(
      `SELECT * FROM offers WHERE coupon_code = ? AND is_active = 1 AND (valid_until IS NULL OR valid_until > datetime('now')) AND used_count < max_uses`
    ).get(coupon_code.toUpperCase());
    if (!offer) {
      return res.status(400).json({ error: 'Invalid or expired coupon code.' });
    }
    const price = Number(service_price);
    if (price < offer.min_amount) {
      return res.status(400).json({ error: `Minimum amount for this coupon is ₹${offer.min_amount}.` });
    }
    if (offer.discount_type === 'percent') {
      actualDiscount = Math.round(price * offer.discount_value / 100);
    } else {
      actualDiscount = offer.discount_value;
    }
    // Update usage
    db.prepare('UPDATE offers SET used_count = used_count + 1 WHERE id = ?').run(offer.id);
  }

  const ref = generateRef();
  const finalAmt = Math.max(0, Number(service_price) - actualDiscount);

  const result = db.prepare(`
    INSERT INTO bookings (ref_no, client_name, client_phone, service_id, service_name, service_price,
      booking_date, booking_time, event_type, skin_type, notes, coupon_code, discount_amount, final_amount)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(ref, client_name.trim(), client_phone.trim(),
         service_id || null, service_name, Number(service_price),
         booking_date, booking_time, event_type || null, skin_type || null,
         notes || null, coupon_code || null, actualDiscount, finalAmt);

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(result.lastInsertRowid);

  // Build WhatsApp message
  const waMsg = encodeURIComponent(
    `Hi Ankitha Beauty Zone! 🌸\nNew Booking Received:\n\n` +
    `📋 Ref: ${ref}\n👩 Name: ${client_name}\n📞 Phone: ${client_phone}\n` +
    `💄 Service: ${service_name}\n📅 Date: ${booking_date}\n⏰ Time: ${booking_time}\n` +
    `💰 Amount: ₹${finalAmt}${actualDiscount > 0 ? ` (₹${actualDiscount} discount applied)` : ''}`
  );

  res.status(201).json({
    booking,
    wa_link: `https://wa.me/916360645238?text=${waMsg}`,
    message: 'Booking confirmed! Please complete payment to finalize.'
  });
});

// ─── PUT update booking status (admin) ───
router.put('/:id/status', auth, (req, res) => {
  const { booking_status, payment_status } = req.body;
  const booking = db.prepare('SELECT id FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });

  const updates = [];
  const params = [];
  if (booking_status) { updates.push('booking_status = ?'); params.push(booking_status); }
  if (payment_status) { updates.push('payment_status = ?'); params.push(payment_status); }
  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(req.params.id);

  db.prepare(`UPDATE bookings SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  res.json(db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id));
});

// ─── PUT cancel booking ───
router.put('/:id/cancel', auth, (req, res) => {
  db.prepare(`UPDATE bookings SET booking_status='cancelled', updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(req.params.id);
  res.json({ message: 'Booking cancelled.' });
});

// ─── POST upload payment screenshot ───
router.post('/:id/payment-screenshot', payUpload.single('screenshot'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
  const booking = db.prepare('SELECT id FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });

  db.prepare(`UPDATE bookings SET payment_screenshot=?, payment_status='uploaded', updated_at=CURRENT_TIMESTAMP WHERE id=?`
  ).run(req.file.filename, req.params.id);

  res.json({ message: 'Screenshot uploaded. Admin will verify shortly.', filename: req.file.filename });
});

// ─── GET analytics (admin) ───
router.get('/analytics/summary', auth, (req, res) => {
  const total = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE booking_status != 'cancelled'").get();
  const revenue = db.prepare("SELECT COALESCE(SUM(final_amount),0) as total FROM bookings WHERE payment_status = 'paid' OR payment_status = 'confirmed'").get();
  const pending = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE booking_status = 'pending'").get();
  const today = new Date().toISOString().split('T')[0];
  const todayBookings = db.prepare('SELECT COUNT(*) as count FROM bookings WHERE booking_date = ?').get(today);
  const popularSvc = db.prepare(
    "SELECT service_name, COUNT(*) as count FROM bookings WHERE booking_status != 'cancelled' GROUP BY service_name ORDER BY count DESC LIMIT 5"
  ).all();
  const monthly = db.prepare(`
    SELECT strftime('%Y-%m', booking_date) as month, COUNT(*) as count, SUM(final_amount) as revenue
    FROM bookings WHERE booking_status != 'cancelled' GROUP BY month ORDER BY month DESC LIMIT 12
  `).all();

  res.json({ total: total.count, revenue: revenue.total, pending: pending.count,
             today: todayBookings.count, popularServices: popularSvc, monthly });
});

module.exports = router;
