// backend/routes/offers.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/offers — public: active offers
router.get('/', (req, res) => {
  const offers = db.prepare(`
    SELECT * FROM offers WHERE is_active = 1
    AND (valid_until IS NULL OR valid_until > datetime('now'))
    AND used_count < max_uses
    ORDER BY created_at DESC
  `).all();
  res.json(offers);
});

// GET /api/offers/all — admin
router.get('/all', auth, (req, res) => {
  const offers = db.prepare('SELECT * FROM offers ORDER BY created_at DESC').all();
  res.json(offers);
});

// POST /api/offers/validate — validate coupon
router.post('/validate', (req, res) => {
  const { coupon_code, service_price } = req.body;
  if (!coupon_code) return res.status(400).json({ error: 'coupon_code required.' });

  const offer = db.prepare(`
    SELECT * FROM offers WHERE coupon_code = ? AND is_active = 1
    AND (valid_until IS NULL OR valid_until > datetime('now'))
    AND used_count < max_uses
  `).get(coupon_code.trim().toUpperCase());

  if (!offer) return res.status(404).json({ error: 'Invalid or expired coupon code.' });

  const price = Number(service_price) || 0;
  if (price < offer.min_amount) {
    return res.status(400).json({ error: `Minimum amount for this coupon is ₹${offer.min_amount}.` });
  }

  let discount = 0;
  if (offer.discount_type === 'percent') {
    discount = Math.round(price * offer.discount_value / 100);
  } else {
    discount = offer.discount_value;
  }

  res.json({
    valid: true,
    offer: { id: offer.id, title: offer.title, description: offer.description,
             discount_type: offer.discount_type, discount_value: offer.discount_value,
             coupon_code: offer.coupon_code },
    original_price: price,
    discount_amount: discount,
    final_price: Math.max(0, price - discount)
  });
});

// POST /api/offers — admin: create
router.post('/', auth, (req, res) => {
  const { title, description, discount_type, discount_value, coupon_code,
          min_amount, max_uses, valid_from, valid_until } = req.body;
  if (!title || !discount_value || !coupon_code) {
    return res.status(400).json({ error: 'title, discount_value, coupon_code required.' });
  }
  const code = coupon_code.trim().toUpperCase();
  const existing = db.prepare('SELECT id FROM offers WHERE coupon_code = ?').get(code);
  if (existing) return res.status(409).json({ error: 'Coupon code already exists.' });

  const result = db.prepare(`
    INSERT INTO offers (title,description,discount_type,discount_value,coupon_code,min_amount,max_uses,valid_from,valid_until)
    VALUES (?,?,?,?,?,?,?,?,?)
  `).run(title, description || '', discount_type || 'percent', Number(discount_value),
         code, Number(min_amount) || 0, Number(max_uses) || 100,
         valid_from || new Date().toISOString(), valid_until || null);

  res.status(201).json(db.prepare('SELECT * FROM offers WHERE id = ?').get(result.lastInsertRowid));
});

// PUT /api/offers/:id — admin: update
router.put('/:id', auth, (req, res) => {
  const { title, description, discount_type, discount_value, min_amount,
          max_uses, valid_until, is_active } = req.body;
  const offer = db.prepare('SELECT id FROM offers WHERE id = ?').get(req.params.id);
  if (!offer) return res.status(404).json({ error: 'Offer not found.' });

  db.prepare(`UPDATE offers SET title=?,description=?,discount_type=?,discount_value=?,
    min_amount=?,max_uses=?,valid_until=?,is_active=? WHERE id=?`
  ).run(title, description, discount_type || 'percent', Number(discount_value),
        Number(min_amount) || 0, Number(max_uses) || 100, valid_until || null,
        is_active !== undefined ? Number(is_active) : 1, req.params.id);

  res.json(db.prepare('SELECT * FROM offers WHERE id = ?').get(req.params.id));
});

// DELETE /api/offers/:id — admin
router.delete('/:id', auth, (req, res) => {
  db.prepare('DELETE FROM offers WHERE id = ?').run(req.params.id);
  res.json({ message: 'Offer deleted.' });
});

module.exports = router;
