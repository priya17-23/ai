// backend/routes/gallery.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const auth = require('../middleware/auth');

// ─── MULTER STORAGE CONFIG ───
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const category = req.body.category || 'makeup';
    const dir = path.join(__dirname, '../../uploads', category);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = `abz_${Date.now()}_${Math.random().toString(36).slice(2,7)}${ext}`;
    cb(null, name);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  if (allowed.includes(path.extname(file.originalname).toLowerCase())) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpg, png, webp, gif)'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 8 * 1024 * 1024 } // 8MB
});

// GET /api/gallery — public
router.get('/', (req, res) => {
  const { category } = req.query;
  let query = 'SELECT * FROM gallery WHERE is_active = 1';
  const params = [];
  if (category && category !== 'all') {
    query += ' AND category = ?';
    params.push(category);
  }
  query += ' ORDER BY sort_order ASC, id DESC';
  const items = db.prepare(query).all(...params);

  // Add full URL path
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const enriched = items.map(item => ({
    ...item,
    url: `${baseUrl}/uploads/${item.category}/${item.filename}`
  }));
  res.json(enriched);
});

// GET /api/gallery/all — admin
router.get('/all', auth, (req, res) => {
  const items = db.prepare('SELECT * FROM gallery ORDER BY id DESC').all();
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  res.json(items.map(item => ({
    ...item,
    url: `${baseUrl}/uploads/${item.category}/${item.filename}`
  })));
});

// POST /api/gallery/upload — admin: upload single or multiple
router.post('/upload', auth, (req, res) => {
  // category comes in form fields, but multer reads body after setting destination
  // We handle it via query param fallback
  const cat = req.query.category || 'makeup';
  req.body = req.body || {};
  req.body.category = cat;

  upload.array('images', 20)(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded.' });
    }

    const category = req.body.category || cat;
    const caption = req.body.caption || '';
    const inserted = [];

    req.files.forEach(file => {
      const result = db.prepare(
        'INSERT INTO gallery (filename, original_name, category, caption, alt_text) VALUES (?,?,?,?,?)'
      ).run(file.filename, file.originalname, category, caption,
            caption || `${category} work by Ankitha Beauty Zone`);
      inserted.push({
        id: result.lastInsertRowid,
        filename: file.filename,
        category,
        url: `${req.protocol}://${req.get('host')}/uploads/${category}/${file.filename}`
      });
    });

    res.status(201).json({ message: `${inserted.length} image(s) uploaded.`, images: inserted });
  });
});

// PUT /api/gallery/:id — admin: update caption/category
router.put('/:id', auth, (req, res) => {
  const { caption, alt_text, category, sort_order } = req.body;
  const item = db.prepare('SELECT * FROM gallery WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Image not found.' });

  // If category changed, move file
  if (category && category !== item.category) {
    const oldPath = path.join(__dirname, '../../uploads', item.category, item.filename);
    const newDir  = path.join(__dirname, '../../uploads', category);
    const newPath = path.join(newDir, item.filename);
    if (!fs.existsSync(newDir)) fs.mkdirSync(newDir, { recursive: true });
    if (fs.existsSync(oldPath)) fs.renameSync(oldPath, newPath);
  }

  db.prepare(
    'UPDATE gallery SET caption=?, alt_text=?, category=?, sort_order=? WHERE id=?'
  ).run(caption || item.caption, alt_text || item.alt_text,
        category || item.category, sort_order !== undefined ? Number(sort_order) : item.sort_order,
        req.params.id);

  res.json(db.prepare('SELECT * FROM gallery WHERE id = ?').get(req.params.id));
});

// DELETE /api/gallery/:id — admin: delete image + file
router.delete('/:id', auth, (req, res) => {
  const item = db.prepare('SELECT * FROM gallery WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Image not found.' });

  const filePath = path.join(__dirname, '../../uploads', item.category, item.filename);
  if (fs.existsSync(filePath)) {
    try { fs.unlinkSync(filePath); } catch (e) { console.error('File delete error:', e); }
  }

  db.prepare('DELETE FROM gallery WHERE id = ?').run(req.params.id);
  res.json({ message: 'Image deleted successfully.' });
});

module.exports = router;
