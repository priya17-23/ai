# 🌸 Ankitha Beauty Zone — Complete Website

**ABZ USHA · Beauty services only for Females · Bhogadi, Mysuru, Karnataka 570009**

---

## 🚀 Quick Start (3 Steps)

### Step 1 — Install Node.js
Download from https://nodejs.org (version 18 or higher)

### Step 2 — Install & Start
```bash
cd ankitha-beauty-zone
npm install
node backend/server.js
```

### Step 3 — Open Browser
- **Website:** http://localhost:3000
- **Admin Panel:** http://localhost:3000/admin.html
- **Login:** `admin` / `abz@2025`

---

## 📁 Project Structure

```
ankitha-beauty-zone/
├── frontend/
│   ├── index.html          ← Homepage
│   ├── services.html       ← Services page
│   ├── gallery.html        ← Photo gallery
│   ├── booking.html        ← Appointment booking
│   ├── contact.html        ← Contact & map
│   ├── admin.html          ← Admin dashboard
│   ├── css/
│   │   └── style.css       ← Complete design system
│   └── js/
│       ├── api.js          ← API client
│       └── app.js          ← Main application logic
├── backend/
│   ├── server.js           ← Express server (main entry)
│   ├── db.js               ← SQLite database + seed data
│   ├── middleware/
│   │   └── auth.js         ← JWT authentication
│   └── routes/
│       ├── auth.js         ← Login/password routes
│       ├── bookings.js     ← Booking system
│       ├── gallery.js      ← Image upload/delete
│       ├── services.js     ← Service management
│       └── offers.js       ← Coupons & offers
├── uploads/
│   ├── bridal/             ← Bridal photos
│   ├── makeup/             ← Makeup photos
│   ├── mehandi/            ← Mehendi photos
│   ├── hair/               ← Hair photos
│   ├── skin/               ← Skin photos
│   └── payments/           ← Payment screenshots
├── data/
│   └── abz.db              ← SQLite database (auto-created)
├── package.json
├── start.sh                ← One-click start (Linux/Mac)
└── README.md
```

---

## 🌟 Features

### Public Website
| Page | Features |
|------|---------|
| **Home** | Hero, services preview, before/after slider, offers, testimonials, Instagram feed |
| **Services** | Dynamic listing from DB, category filter, price display, book button |
| **Gallery** | Photo grid loaded from uploads/, category filter, lightbox |
| **Booking** | Calendar, time slots, service selection, coupon codes, UPI QR |
| **Contact** | Map embed, contact form via WhatsApp, Google Reviews buttons |

### Admin Panel (`/admin.html`)
| Section | Capabilities |
|---------|-------------|
| **Dashboard** | Bookings count, revenue, pending count, today's count, bar chart, popular services |
| **Bookings** | View all, search/filter, update payment & booking status, WhatsApp notify, export CSV |
| **Gallery** | Upload images (drag & drop), delete, categorize (bridal/party/mehendi/hair/skin) |
| **Services** | Add/edit/delete/toggle — changes appear on website immediately |
| **Offers** | Create coupons, set discount, expiry, max uses — customers can apply at booking |
| **Settings** | Change admin password, quick links |

### Chatbot (Floating)
Smart buttons that perform real actions:
- Book Appointment → `/booking.html`
- View Services → `/services.html`
- Show Location → Google Maps
- Open Instagram → `@Ankitha_beauty_zone`
- Call Now → `tel:+916360645238`
- Give Review → Google Reviews

---

## 🔑 API Endpoints

### Public (no auth needed)
```
GET  /api/config             ← Salon info
GET  /api/services           ← Active services
GET  /api/gallery            ← Active gallery photos
GET  /api/offers             ← Active offers
POST /api/offers/validate    ← Validate coupon code
GET  /api/bookings/slots     ← Available time slots
POST /api/bookings           ← Create a booking
```

### Admin (JWT required in header)
```
POST /api/auth/login                         ← Login
GET  /api/bookings                           ← All bookings
PUT  /api/bookings/:id/status               ← Update status
POST /api/gallery/upload                     ← Upload images
DELETE /api/gallery/:id                      ← Delete image
POST /api/services                           ← Add service
PUT  /api/services/:id                       ← Edit service
DELETE /api/services/:id                     ← Delete service
POST /api/offers                             ← Add offer
GET  /api/bookings/analytics/summary         ← Dashboard stats
```

---

## 💳 UPI Payment Details
- **UPI ID:** `6360645238@ybl`
- **QR Code:** Auto-generated on booking page using qrcode.js
- **Payment Flow:** Customer books → QR shown → Customer pays → Uploads screenshot → Admin verifies → Status updated

---

## 📱 WhatsApp Integration
All booking confirmations include a pre-filled WhatsApp message link:
```
https://wa.me/916360645238?text=<booking_details>
```

---

## 🔐 Admin Credentials
```
URL:      http://localhost:3000/admin.html
Username: admin
Password: abz@2025
```
**Change your password** immediately after first login via Settings tab.

---

## 🚀 Deployment (Free Options)

### Option 1: Railway.app (Recommended)
```bash
# Install Railway CLI
npm install -g @railway/cli
railway login
railway new
railway up
```

### Option 2: Render.com
1. Create account at render.com
2. New → Web Service → Connect GitHub repo
3. Build: `npm install`
4. Start: `node backend/server.js`

### Option 3: VPS/DigitalOcean
```bash
# Install PM2 for production
npm install -g pm2
pm2 start backend/server.js --name "ankitha-abz"
pm2 startup
pm2 save
```

---

## 🛠️ Customization

### Change Admin Password
Login → Settings → Change Password

### Add New Service
Admin → Services → Add Service → Fill form → Save

### Upload Gallery Photos
Admin → Gallery → Select Category → Upload Photos (drag & drop)

### Add New Offer/Coupon
Admin → Offers & Coupons → Add Offer → Set code, discount, expiry

### Update Business Info
Edit `backend/server.js` → `/api/config` route → Update values

---

## 📞 Business Info
- **Name:** Ankitha Beauty Zone
- **Short:** ABZ USHA
- **Phone:** +91 6360645238
- **Location:** Bhogadi, Mysuru, Karnataka 570009
- **Maps:** https://maps.app.goo.gl/eb2vGmS8sYadvdwc8
- **Instagram:** @Ankitha_beauty_zone
- **UPI:** 6360645238@ybl

---

*Built with Node.js + Express + SQLite + Vanilla JS · © 2025 Ankitha Beauty Zone*
