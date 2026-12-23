# Bella Seven — Languages & Tech Stack Overview

Yeh project **Vanilla HTML, CSS, aur JavaScript (Frontend)** + **Node.js / Express.js (Backend)** + **MongoDB (Database)** mein bana hua hai.

> **Short Summary:**
> Koi heavy frontend framework (jaise React, Next.js, Vue, Angular, Tailwind) ya doosri backend language (Python, PHP, Java) use **nahi** hui hai. Poora codebase pure **HTML5 + CSS3 + JavaScript** stack par built hai.

---

## 1. Core Languages Used

| Layer | Language / Technology | Purpose |
| --- | --- | --- |
| **Frontend Structure** | **HTML5** (47 files) | Storefront, customer pages, aur admin panel pages |
| **Frontend Styling** | **CSS3** (45 files) | Custom responsive luxury UI (emerald + gold theme), Flexbox/Grid, animations |
| **Frontend Logic** | **Vanilla JavaScript (ES6+)** | DOM manipulation, Fetch API, `localStorage` cart/wishlist/auth, search, maps, modals |
| **Backend Runtime** | **Node.js (CommonJS)** | Server-side JavaScript (`server.js` + `routes/`, `models/`, `controllers/`, `services/`, `middleware/`, `utils/`) |
| **Database** | **MongoDB** (via Mongoose ODM) | Products, Orders, Users, Categories, Coupons, Blogs, Reviews, FAQs, Reels, Banners, etc. |
| **Config / Docs** | **JSON**, **`.env`**, **Markdown** | `package.json`, environment variables, documentation |

---

## 2. Frontend Libraries & Tools (CDN)

- **Google Fonts**: `Playfair Display`, `Poppins`, `Cormorant Garamond`
- **Font Awesome**: `6.5.0` / `6.7.2` (icons)
- **Swiper.js**: `11` (hero/banner sliders & carousels)
- **Leaflet.js**: `1.9.4` + OpenStreetMap (checkout delivery location pin map)
- **Razorpay Checkout SDK**: `checkout.razorpay.com/v1/checkout.js` (online payments)
- **Chart.js**: Admin dashboard analytics charts
- **jsPDF**: `2.5.1` (invoice PDF generation)
- **QRCode.js**: `1.0.0` (order/invoice QR codes)

---

## 3. Backend Framework & npm Packages (`package.json`)

| Package | Version | Role |
| --- | --- | --- |
| `express` | `^5.2.1` | REST API server aur static file serving (`public/`) |
| `mongoose` | `^9.1.5` | MongoDB database ODM & schemas |
| `jsonwebtoken` | `^9.0.3` | JWT authentication (Customer & Admin) |
| `bcrypt` / `bcryptjs` | `^6.0.0` / `^3.0.3` | Password hashing |
| `express-rate-limit` | `^8.7.1` | Admin login brute-force protection |
| `cors` | `^2.8.6` | Cross-Origin Resource Sharing |
| `dotenv` | `^17.4.2` | `.env` environment configuration |
| `multer` | `^2.1.1` | Multipart file/image uploads |
| `cloudinary` | `^2.9.0` | Cloud image/media storage |
| `razorpay` | `^2.9.6` | Payment order creation & verification |
| `nodemailer` | `^8.0.7` | OTP & transactional email sending |
| `qrcode` | `^1.5.4` | Server-side QR code generation |

---

## 4. External Services & Integrations

- **MongoDB** (Local replica set ya **MongoDB Atlas** via `MONGODB_URI` / `MONGO_URI`)
- **Cloudinary** (product/media uploads)
- **Razorpay** (online payments — UPI, Cards, Net Banking, Wallets)
- **SMTP / Gmail via Nodemailer** (signup OTP & forgot-password emails)
- **AI Chat Support** (configured via optional `GEMINI_API_KEY` / `OPENAI_API_KEY` env variables)
- **OpenStreetMap + Leaflet** (map pinning on checkout)
- **PIN Code Verification API** (`/api/pincode`)

---

## 5. Project Structure Snapshot

*(Note: `node_modules/` aur `Bella 7 store - Copy/` backup folder ko count mein include nahi kiya gaya hai.)*

- **`server.js`** — Main Express server entry point (port `3000`)
- **`routes/`** — 22 files (REST API routes)
- **`models/`** — 18 files (Mongoose MongoDB schemas)
- **`services/`** — 3 files (business logic services)
- **`middleware/`** — 2 files (auth/request middleware)
- **`controllers/`** — 1 file
- **`utils/`** — 1 file
- **`public/`** — Static frontend (`index.html`, storefront pages, `pages/`, `admin-pages/`, `css/`, `js/`, `images/`, `sounds/`)

**File counts by extension (excluding `node_modules` & backup copy):**
- `.js`: **78 files** (includes `controllers/`, `middleware/`, `models/`, `routes/`, `services/`, `utils/`, and `public/js/`; plus `server.js` at root)
- `.html`: **47 files**
- `.css`: **45 files**
- `.png`: **14 files**
- `.jpg`: **13 files**
- `.mp4`: **2 files**
- `.wav`: **1 file**
