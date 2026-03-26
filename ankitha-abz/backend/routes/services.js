// backend/routes/services.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/services — public, returns active services
router.get('/', (req, res) => {
  const { category } = req.query;
  let query = 'SELECT * FROM services WHERE is_active = 1';
  const params = [];
  if (category && category !== 'all') {
    query += ' AND category = ?';
    params.push(category);
  }
  query += ' ORDER BY sort_order ASC, id ASC';
  const services = db.prepare(query).all(...params);
  res.json(services);
});

// GET /api/services/all — admin: all including inactive
router.get('/all', auth, (req, res) => {
  const services = db.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all();
  res.json(services);
});

// GET /api/services/:id
router.get('/:id', (req, res) => {
  const service = db.prepare('SELECT * FROM services WHERE id = ? AND is_active = 1').get(req.params.id);
  if (!service) return res.status(404).json({ error: 'Service not found.' });
  res.json(service);
});

// POST /api/services — admin: create
router.post('/', auth, (req, res) => {
  const { name, category, description, price_from, price_to, duration_min, sort_order } = req.body;
  if (!name || !category || !price_from) {
    return res.status(400).json({ error: 'name, category, price_from are required.' });
  }
  const result = db.prepare(
    'INSERT INTO services (name,category,description,price_from,price_to,duration_min,sort_order) VALUES (?,?,?,?,?,?,?)'
  ).run(name, category, description || '', Number(price_from), price_to ? Number(price_to) : null,
        Number(duration_min) || 60, Number(sort_order) || 0);
  const service = db.prepare('SELECT * FROM services WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(service);
});

// PUT /api/services/:id — admin: update
router.put('/:id', auth, (req, res) => {
  const { name, category, description, price_from, price_to, duration_min, sort_order, is_active } = req.body;
  const svc = db.prepare('SELECT id FROM services WHERE id = ?').get(req.params.id);
  if (!svc) return res.status(404).json({ error: 'Service not found.' });

  db.prepare(`UPDATE services SET name=?, category=?, description=?, price_from=?, price_to=?,
    duration_min=?, sort_order=?, is_active=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`
  ).run(name, category, description, Number(price_from), price_to ? Number(price_to) : null,
        Number(duration_min) || 60, Number(sort_order) || 0,
        is_active !== undefined ? Number(is_active) : 1, req.params.id);

  res.json(db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id));
});

// DELETE /api/services/:id — admin: soft delete
router.delete('/:id', auth, (req, res) => {
  db.prepare('UPDATE services SET is_active = 0 WHERE id = ?').run(req.params.id);
  res.json({ message: 'Service deactivated.' });
});

// DELETE /api/services/:id/hard — admin: permanent delete
router.delete('/:id/hard', auth, (req, res) => {
  db.prepare('DELETE FROM services WHERE id = ?').run(req.params.id);
  res.json({ message: 'Service permanently deleted.' });
});

module.exports = router;
