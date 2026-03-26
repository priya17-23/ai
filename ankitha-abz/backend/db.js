// backend/db.js — SQLite Database Setup & Initialization
const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, '../data/abz.db');

// Ensure data directory exists
const fs = require('fs');
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── CREATE TABLES ───
db.exec(`
  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    price_from INTEGER NOT NULL,
    price_to INTEGER,
    duration_min INTEGER DEFAULT 60,
    is_active INTEGER DEFAULT 1,
    sort_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS gallery (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    original_name TEXT,
    category TEXT NOT NULL DEFAULT 'makeup',
    caption TEXT,
    alt_text TEXT,
    sort_order INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS offers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    discount_type TEXT NOT NULL DEFAULT 'percent',
    discount_value INTEGER NOT NULL,
    coupon_code TEXT UNIQUE,
    min_amount INTEGER DEFAULT 0,
    max_uses INTEGER DEFAULT 100,
    used_count INTEGER DEFAULT 0,
    valid_from DATETIME DEFAULT CURRENT_TIMESTAMP,
    valid_until DATETIME,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ref_no TEXT UNIQUE NOT NULL,
    client_name TEXT NOT NULL,
    client_phone TEXT NOT NULL,
    service_id INTEGER,
    service_name TEXT NOT NULL,
    service_price INTEGER NOT NULL,
    booking_date TEXT NOT NULL,
    booking_time TEXT NOT NULL,
    event_type TEXT,
    skin_type TEXT,
    notes TEXT,
    coupon_code TEXT,
    discount_amount INTEGER DEFAULT 0,
    final_amount INTEGER NOT NULL,
    payment_status TEXT DEFAULT 'pending',
    payment_screenshot TEXT,
    booking_status TEXT DEFAULT 'pending',
    wa_notified INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (service_id) REFERENCES services(id)
  );

  CREATE TABLE IF NOT EXISTS time_slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slot_time TEXT NOT NULL,
    is_active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS blocked_slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_date TEXT NOT NULL,
    slot_time TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ─── SEED DEFAULT DATA ───
const adminExists = db.prepare('SELECT id FROM admin_users WHERE username = ?').get('admin');
if (!adminExists) {
  const hash = bcrypt.hashSync('abz@2025', 10);
  db.prepare('INSERT INTO admin_users (username, password) VALUES (?, ?)').run('admin', hash);
  console.log('✅ Admin user created: admin / abz@2025');
}

// Default time slots
const slotsExist = db.prepare('SELECT id FROM time_slots LIMIT 1').get();
if (!slotsExist) {
  const slots = ['9:00 AM','9:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM',
                 '12:00 PM','12:30 PM','2:00 PM','2:30 PM','3:00 PM','3:30 PM',
                 '4:00 PM','4:30 PM','5:00 PM','5:30 PM','6:00 PM','6:30 PM','7:00 PM'];
  const insertSlot = db.prepare('INSERT INTO time_slots (slot_time) VALUES (?)');
  slots.forEach(s => insertSlot.run(s));
}

// Default services
const servicesExist = db.prepare('SELECT id FROM services LIMIT 1').get();
if (!servicesExist) {
  const insertSvc = db.prepare(
    'INSERT INTO services (name,category,description,price_from,price_to,duration_min,sort_order) VALUES (?,?,?,?,?,?,?)'
  );
  const services = [
    ['Complete Bridal Makeup','bridal','Full bridal look — traditional or contemporary. Includes trial session, dupatta draping & jewellery guidance.',8000,12000,180,1],
    ['HD Bridal Makeup','bridal','Camera-perfect HD bridal makeup. Long-lasting formula for all-day flawless look.',10000,15000,180,2],
    ['Airbrush Bridal','bridal','Lightweight airbrush technique for natural-yet-glam finish. Perfect for outdoor & destination weddings.',12000,18000,210,3],
    ['Party Makeup','party','Stunning party-ready glam for receptions, cocktails & festivals. HD & airbrush available.',1500,3500,90,4],
    ['Saree Draping','party','Expert saree draping in Nivi, Bengali, Gujarati, Kannada Panche & more.',500,1000,45,5],
    ['Mehendi — Bridal Full','mehendi','Full bridal mehendi — both hands and feet with intricate traditional designs.',2000,4000,150,6],
    ['Mehendi — Arabic','mehendi','Beautiful Arabic & floral mehendi patterns for parties and functions.',800,1500,60,7],
    ['Hair Cut & Styling','hair','Precision cuts, blow-dry & styling tailored to your face shape.',300,800,60,8],
    ['Hair Colour','hair','Global, highlights, balayage & ombre using premium ammonia-free colour.',1200,3500,120,9],
    ['Keratin Treatment','hair','Smoothening & keratin to tame frizz, restore shine for months.',3000,6000,180,10],
    ['Gold Facial','skin','Luxurious gold facial for deep hydration, anti-aging & radiant glow.',1800,2500,75,11],
    ['Cleanup & De-tan','skin','Deep pore cleansing, exfoliation & de-tan for fresh even-toned skin.',600,1200,60,12],
    ['Threading & Waxing','skin','Eyebrow shaping, full-face threading & premium waxing services.',100,500,30,13],
  ];
  services.forEach(s => insertSvc.run(...s));
}

// Default offers
const offersExist = db.prepare('SELECT id FROM offers LIMIT 1').get();
if (!offersExist) {
  const insertOffer = db.prepare(
    'INSERT INTO offers (title,description,discount_type,discount_value,coupon_code,min_amount,valid_until) VALUES (?,?,?,?,?,?,?)'
  );
  const expires = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  insertOffer.run('Bridal Package Discount','Book your complete bridal package 30 days ahead.','percent',20,'BRIDE20',5000,expires);
  insertOffer.run('New Client Welcome','First-time clients get 15% off any service above ₹1,000.','percent',15,'FIRST15',1000,expires);
  insertOffer.run('Glow + Style Bundle','Book hair + facial together and save 25%.','percent',25,'GLOW25',2000,expires);
}

module.exports = db;
