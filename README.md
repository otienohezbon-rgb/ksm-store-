# 🏪 KSM.store — Deployment Guide

> Kisumu's #1 Online Marketplace | Built with React + Vite + Supabase + Vercel

---

## Architecture

```
Browser → Vercel (hosting) → React App
                               ↓ (primary)
                           Supabase (PostgreSQL)
                               ↓ (fallback)
                           Google Sheets (JSON feed)
                               ↓ (last resort)
                           Static sample data
```

---

## 🚀 STEP-BY-STEP DEPLOYMENT

### Step 1 — Set up Supabase (5 minutes)

1. Go to https://supabase.com → **New Project**
2. Name it `ksm-store`, choose a strong password, region: **East Africa (if available) or EU West**
3. Wait ~2 minutes for setup
4. Go to **SQL Editor** → paste the entire contents of `supabase/schema.sql` → click **Run**
5. Go to **Settings → API** and copy:
   - **Project URL** (looks like: `https://abcdefgh.supabase.co`)
   - **anon public** key (long string starting with `eyJ...`)

---

### Step 2 — Configure Environment

Copy the example env file:
```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in your values:
```
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

VITE_GSHEETS_PRODUCTS_URL=https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/gviz/tq?tqx=out:json&sheet=products
VITE_GSHEETS_VENDORS_URL=https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/gviz/tq?tqx=out:json&sheet=vendors
```

See `GOOGLE_SHEETS_SETUP.md` for how to get the Google Sheets URLs.

---

### Step 3 — Test Locally

```bash
npm install
npm run dev
```

Open http://localhost:5173 — you should see the KSM.store with live data from Supabase.

---

### Step 4 — Deploy to Vercel

#### Option A: Vercel CLI (fastest)
```bash
npm install -g vercel
vercel
# Follow prompts — say YES to all defaults
```

Then add environment variables:
```bash
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
vercel env add VITE_GSHEETS_PRODUCTS_URL
vercel env add VITE_GSHEETS_VENDORS_URL
vercel --prod
```

#### Option B: GitHub + Vercel Dashboard
1. Push this folder to a GitHub repo
2. Go to https://vercel.com → **New Project** → Import your repo
3. Framework: **Vite** (auto-detected)
4. Under **Environment Variables**, add all 4 keys from your `.env.local`
5. Click **Deploy**

Your site will be live at: `https://ksm-store.vercel.app` (or your custom domain)

---

### Step 5 — Custom Domain (Optional)

1. Buy a domain (e.g. `ksm.store` or `ksmstore.co.ke`) from GoDaddy, Safaricom, or Truehost Kenya
2. In Vercel Dashboard → your project → **Domains** → Add domain
3. Follow DNS instructions (takes ~10 minutes to go live)

---

## 📦 Managing Products & Vendors

### Via Supabase Dashboard (recommended)
1. Go to https://supabase.com → your project → **Table Editor**
2. Click `products` or `vendors` table
3. Add, edit, or delete rows — changes appear on the website **instantly** (real-time)

### Via Google Sheets (easier for non-technical users)
- See `GOOGLE_SHEETS_SETUP.md`
- Just edit the spreadsheet and save — site refreshes on next page load

---

## 📊 Viewing Orders

All orders are saved to the `orders` table in Supabase:
1. Supabase Dashboard → Table Editor → `orders`
2. You'll see buyer name, phone, delivery location, items, total, and status
3. Update `status` column to: `confirmed`, `delivered`, or `cancelled`

Vendor applications are in the `vendor_applications` table.

---

## 🛠️ Project Structure

```
ksm-store/
├── src/
│   ├── App.jsx              # Main app (all pages)
│   ├── main.jsx             # React entry point
│   └── lib/
│       ├── supabase.js      # Supabase client
│       └── dataService.js   # Data fetching (Supabase → Sheets → fallback)
├── supabase/
│   └── schema.sql           # Run this in Supabase SQL Editor
├── index.html
├── vite.config.js
├── vercel.json
├── .env.example             # Copy to .env.local and fill in
├── GOOGLE_SHEETS_SETUP.md
└── package.json
```

---

## 🆘 Troubleshooting

| Problem | Fix |
|---------|-----|
| "Showing sample data" banner | Fill in `.env.local` with Supabase keys and redeploy |
| Products not loading | Check Supabase RLS policies — run the schema.sql again |
| WhatsApp button not working | Make sure number format is `254748108189` (no + or spaces) |
| Build fails on Vercel | Check all 4 env variables are added in Vercel dashboard |
| Google Sheets not loading | Make sure sheet is published (File → Publish to web) |

---

## 📞 Support
WhatsApp: 0748 108 189
Location: Kisumu, Kenya

---

## 📣 Live Feed Feature

### What it does
- Vendors post **photos and videos** promoting their products
- Feed appears on the home page strip + dedicated Feed page
- Buyers can **like, comment count, share** and add tagged products to cart directly
- New posts appear in **real time** via Supabase realtime subscriptions
- Vendor badge (Promoted / Video / Photo) and price tag overlay on each post

### How vendors post
1. Tap **📣 Post Promotion** on the Feed page or Sell page
2. Upload a photo or video (or use an emoji if no file)
3. Fill in business name, product name, price, caption
4. Submit — notification sent to your WhatsApp for review
5. Approve in **Supabase Dashboard → Table Editor → feed_posts** (set `status` = `approved`)

### Supabase Storage (for real media uploads)
The schema creates a public storage bucket called `ksm-media`.
- Images and videos uploaded by vendors go into this bucket
- Files are auto-named and public URLs are stored in `feed_posts.image_url` / `video_url`
- No extra config needed — it's all in the schema.sql

### Moderation
All posts start with `status = 'pending'`. To approve:
1. Supabase Dashboard → Table Editor → `feed_posts`
2. Find the new row → click the `status` cell → change to `approved`
3. It appears on the live feed instantly (real-time push)

To feature a post as **Promoted**, set `is_promoted = true`.
