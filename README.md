# Hukam Pay

**Pakistan in your pocket** — A tourist-first digital PKR wallet for Pakistan.

Top up with Apple Pay, Google Pay, or any international card. Scan any local QR code (JazzCash, EasyPaisa, Raast) to pay merchants instantly.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Auth | Supabase Auth (Google OAuth) |
| Database | Supabase PostgreSQL + Row Level Security |
| Edge Functions | Supabase Edge Functions (Deno) |
| Storage | Supabase Storage (KYC documents) |
| QR Scanning | html5-qrcode |
| Exchange Rates | Open Exchange Rates API |
| Fonts | Sora + Space Mono (Google Fonts) |

---

## Setup Guide

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.local.example .env.local
```

Fill in the following:

- `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon/public key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (server-only)
- `OPEN_EXCHANGE_RATES_APP_ID` — Get a free key at [openexchangerates.org](https://openexchangerates.org)
- `SUMSUB_API_KEY` / `SUMSUB_SECRET_KEY` — Optional, for production KYC

### 3. Run Database Migrations

Open your Supabase SQL Editor and run the contents of:

```
supabase/migrations/001_schema.sql
```

This creates all tables (profiles, transactions, kyc_documents, platform_ledger, exchange_rates), RLS policies, triggers, and RPC functions.

### 4. Create Storage Bucket

In Supabase Dashboard → Storage:

1. Create a new bucket called `kyc-documents`
2. Set it as **private** (not public)
3. Apply the RLS policies from the bottom of `001_schema.sql`

### 5. Enable Google Auth Provider

In Supabase Dashboard → Authentication → Providers:

1. Enable **Google** provider
2. Add your Google OAuth Client ID and Secret
3. Add `http://localhost:3000/auth/callback` to allowed redirect URLs

### 6. Deploy Edge Functions

```bash
supabase functions deploy process-topup
supabase functions deploy process-payment
```

Set function secrets:

```bash
supabase secrets set OPEN_EXCHANGE_RATES_APP_ID=your_key_here
```

### 7. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 8. Create an Admin User

After signing up, manually update your profile role in SQL:

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'your@email.com';
```

---

## Project Structure

```
hukam-pay/
├── app/                          # Next.js App Router pages
│   ├── layout.tsx                # Root layout (fonts, providers)
│   ├── page.tsx                  # Landing page
│   ├── auth/                     # Google OAuth flow
│   ├── dashboard/                # User-facing app
│   │   ├── page.tsx              # Wallet dashboard
│   │   ├── topup/                # Add money flow
│   │   ├── scan/                 # QR scanner + payment
│   │   ├── kyc/                  # Identity verification
│   │   ├── history/              # Transaction history
│   │   └── profile/              # User profile & settings
│   ├── admin/                    # Admin panel
│   │   ├── page.tsx              # Overview & KYC queue
│   │   ├── users/                # User management
│   │   └── ledger/               # Platform ledger
│   └── api/                      # Server-side API routes
├── components/                   # Reusable UI components
│   ├── ui/                       # Design system primitives
│   ├── layout/                   # Navigation, sidebar
│   ├── dashboard/                # Dashboard-specific
│   └── transactions/             # Transaction components
├── lib/                          # Shared utilities
│   ├── supabase/                 # Supabase clients
│   ├── utils/                    # QR parser, fee calc, etc.
│   └── hooks/                    # React hooks
├── supabase/                     # Supabase config
│   ├── migrations/               # SQL schema
│   └── functions/                # Edge functions (Deno)
├── types/                        # TypeScript definitions
└── middleware.ts                 # Route protection
```

---

## Key Features

- **Google OAuth** — One-tap sign up, no passwords
- **KYC Verification** — Passport + selfie upload to Supabase Storage
- **PKR Wallet** — Real-time balance with Supabase Realtime
- **QR Scanner** — EMVCo TLV parser for Raast, JazzCash, EasyPaisa
- **10% Fee Model** — Transparent fee breakdown before every top-up
- **Admin Panel** — KYC review queue, user management, master ledger
- **Dark Mode** — Full dark mode support across all pages
- **Mobile-First** — Max-width 430px user interface, full-width admin

---

## Mocked Services

The following are mocked with a `Promise.resolve` delay:

- **Card charging** (Wise/Stripe) — 2-second delay in `process-topup`
- **Raast/JazzCash/EasyPaisa payout** — 1.5-second delay in `process-payment`

All other features (auth, database, file storage, exchange rates, QR parsing) are fully functional.

---

## License

Private — All rights reserved.
