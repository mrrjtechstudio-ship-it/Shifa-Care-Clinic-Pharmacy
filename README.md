# Shifa Care Clinic & Pharmacy

Full-stack **Next.js (App Router)** medical clinic and pharmacy platform built for a physician-run clinic and medicine store. Combines the public patient storefront, check-up booking, prescription upload & pharmacist verification, patient portal, in-store POS billing, and Doctor/Admin & Staff operations in one project.

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4
- **Database**: **SQLite** (via Node.js 22 built-in `node:sqlite`) with SQL migrations (`src/db/migrations/0001_initial.sql`) and an idempotent seed script (`src/db/seed.ts`). Runs natively in container/Node hosting with zero external database setup required.
- **Authentication & RBAC**: Server-side `crypto.scrypt` password hashing with per-user salts, HMAC-SHA256 signed Bearer tokens held in memory, and role-based API authorization (`patient`, `staff`, `admin`).

## Features by Role

1. **Patient / Customer (Public + Authenticated)**
   - Clinic landing page, Dr. Tariq Rahman profile, check-up services catalog, working hours, testimonials, FAQ, clinic map link, contact form, and WhatsApp link
   - Medicine store with search, category tabs, brand/price/Rx filters, dosage modal, and cart/checkout (Home Delivery or Store Pickup, COD / bKash)
   - Prescription upload for Rx-only items (verified by pharmacist/doctor before dispatch)
   - Check-up booking with live off-day & conflict-checked time slots, reschedule, and cancellation
   - English / Bangla (`বাংলা`) language toggle and BDT (`৳`) currency formatting
2. **Staff / Pharmacist**
   - Operations Overview, Medicine Inventory CRUD + CSV import/export, Orders & Rx verification, Appointment management, and Counter POS Billing with barcode scan & printable receipt
   - Blocked server-side from private patient clinical notes, staff management, and clinic settings (`403 Forbidden`)
3. **Doctor / Admin**
   - Full access to all Staff tools plus Private Patient Clinical Visit Notes, Sales & Profit Reports (CSV/PDF export), Clinic Settings, Staff Account Creation, and Email/SMS/WhatsApp notification hooks

---

## Install & Run Locally

```bash
npm install
cp .env.example .env
```

### 1. Environment Variables

Configure `.env` (or AI Studio Secrets) using `.env.example`:

| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | Path to SQLite database file (default `./data/shifa-care.db`) |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Optional Doctor/Admin login seeded by `npm run db:seed` |
| `SEED_STAFF_EMAIL` / `SEED_STAFF_PASSWORD` | Optional Pharmacist/Staff login seeded by `npm run db:seed` |
| `SEED_PATIENT_EMAIL` / `SEED_PATIENT_PASSWORD` | Optional sample Patient login seeded by `npm run db:seed` |
| `BKASH_APP_KEY` / `BKASH_APP_SECRET` | bKash merchant API credentials (server-side only) |
| `STRIPE_SECRET_KEY` | Stripe secret key (server-side only) |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` | Outbound SMTP credentials for order & booking emails |
| `WHATSAPP_API_TOKEN` | WhatsApp Business API token for appointment reminders |
| `GEMINI_API_KEY` | Optional Gemini API key |
| `APP_URL` | Hosted application URL |

*(Optional `AUTH_SECRET` can also be set in the environment for persistent token signing across server restarts; if omitted, a secure random 32-byte key is generated in memory at boot.)*

### 2. Database Migration & Seed Commands

```bash
# Apply SQL schema migrations (creates tables & indexes in SQLite)
npm run db:migrate

# Seed 20 medicines, 5 consultation services, sample orders, appointments,
# clinical notes, POS receipts, and any env-configured user accounts
npm run db:seed
```

Note: The Next.js server also lazily initializes the SQLite schema and catalog sample data automatically on the first request if the database file does not exist yet.

### 3. Admin Login & First-Run Demo Setup

- **Option A — Environment-Seeded Admin**: Set `SEED_ADMIN_EMAIL=admin@shifacareclinic.com` and `SEED_ADMIN_PASSWORD=<your-password>` in `.env` (and run `npm run db:seed` or restart the server), then sign in via **Sign In** with that email and password.
- **Option B — Interactive First-Run Admin Claim**: If `SEED_ADMIN_PASSWORD` is left blank on a fresh database, click **Sign In** on the homepage and open the **Setup Admin** tab to choose your Doctor Admin email and password (`min 8 chars`). Once claimed, the setup route locks automatically.
- **Adding Staff & Patients**: Once signed in as Doctor Admin, open **Clinic Portal → Settings → Staff Accounts** to create Pharmacist accounts with hashed passwords. Patients can sign up directly via **Sign In → Patient Register**.

### 4. Start Development, Preview, or Production Server

```bash
# Standard Next.js production build & start (zero dependency on server.ts)
npm install
npm run build
npm run start

# Local Next.js dev server (direct CLI)
npm run dev:next

# AI Studio preview server (custom wrapper accepting --host 0.0.0.0)
npm run preview
```

> **Note for AI Studio Preview vs. Standard Next.js Hosting**: AI Studio's preview supervisor invokes `scripts.dev` with `--port 3000 --host 0.0.0.0`, which `next dev` does not accept (`--hostname` vs `--host`). Therefore `scripts.dev` runs `tsx server.ts` (matching `scripts.preview`) to keep the AI Studio preview live, while `build` (`next build`) and `start` (`next start`) are pure standard Next.js with no runtime or build dependency on `server.ts`.

