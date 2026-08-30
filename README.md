# Hukam Pay (Frontend UI MVP)

[![Platform](https://img.shields.io/badge/platform-Next.js%2014-black.svg)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/language-TypeScript-blue.svg)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/style-TailwindCSS-38bdf8.svg)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

> **IMPORTANT DISCLAIMER**: This project is a **Frontend UI MVP & Prototype**. It demonstrates the user experience, onboarding flows, wallet interfaces, and admin dashboards. It does **not** process real financial transactions or interface with live banking backends.

---

## Overview

**Pakistan in your pocket** — A tourist-first digital PKR wallet concept designed for seamless international visitor payments across Pakistan.

Conceptually allows visitors to top up using international payment methods and scan local EMVCo QR codes (Raast, JazzCash, EasyPaisa) for instant digital payments.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 14 (App Router), React 18 |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS, PostCSS |
| **Auth & Database (Simulated/Backend)** | Supabase Auth, PostgreSQL + RLS |
| **QR Engine** | `html5-qrcode` & EMVCo TLV Parser |
| **Exchange Rate API** | Open Exchange Rates API |
| **Design System** | Sora + Space Mono typography, Dark-mode first UI |

---

## Key UI Modules & Features

- **Tourist-First Onboarding**: One-tap authentication and KYC verification simulation (passport & selfie capture).
- **Interactive PKR Wallet Dashboard**: Real-time balance display, currency exchange preview, and top-up fee calculation breakdown.
- **Merchant QR Scanner**: Client-side camera QR code scanner with EMVCo parsing for Pakistani payment standards (Raast, JazzCash, EasyPaisa).
- **Comprehensive Admin Panel**: KYC review queue, user account management, and platform transaction ledger.
- **Mobile-First Responsive Design**: Optimized for modern mobile viewport standards with full desktop admin responsiveness.

---

## Local Setup & Development

### 1. Prerequisites
- Node.js 18.x or 20.x+
- npm or yarn

### 2. Installation

```bash
# Clone repository
git clone https://github.com/hellohukam/hukam-pay.git
cd hukam-pay

# Install dependencies
npm install
```

### 3. Environment Setup

```bash
cp .env.example .env.local
```

Configure your local credentials in `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_key
OPEN_EXCHANGE_RATES_APP_ID=your_api_id
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Project Structure

```
hukam-pay/
├── app/                          # Next.js App Router pages
│   ├── layout.tsx                # Root layout & providers
│   ├── page.tsx                  # Landing page
│   ├── auth/                     # Authentication routes
│   ├── dashboard/                # User wallet dashboard & sub-routes
│   │   ├── topup/                # Add funds interface
│   │   ├── scan/                 # Merchant QR scanner
│   │   ├── kyc/                  # KYC upload flow
│   │   ├── history/              # Transaction history
│   │   └── profile/              # User settings
│   ├── admin/                    # Admin portal
│   └── api/                      # Edge / Serverless API routes
├── components/                   # UI Design system & widgets
├── lib/                          # Helpers, QR parsers, Supabase clients
├── supabase/                     # SQL migrations & Edge functions
└── types/                        # TypeScript types
```

---

## License & Author

Maintained by [hellohukam](https://github.com/hellohukam). Released under the MIT License.
