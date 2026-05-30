# KSM.store — Google Sheets Backup Setup

## Step 1: Create your Google Sheet

Open https://sheets.google.com and create a new spreadsheet.

Name the file: **KSM Store Data**

---

## Sheet 1: "products" (tab name must be exactly: products)

Create these column headers in Row 1:

| name | price | category | description | image | badge | rating | reviews | vendor_name |
|------|-------|----------|-------------|-------|-------|--------|---------|-------------|

### Column values guide:
- **name**: Product name (e.g. Samsung Galaxy A55)
- **price**: Number only, no KSh symbol (e.g. 42000)
- **category**: Must match one of: Electronics, Fashion, Food & Groceries, Home & Living, Beauty, Sports, Motors, Services
- **description**: Short product description
- **image**: Single emoji (e.g. 📱 👗 🐟)
- **badge**: Leave blank OR use: HOT, NEW, FRESH, ORGANIC, SAVE, BESTSELLER, SAFETY, VERIFIED
- **rating**: Number 1-5 (e.g. 4.7)
- **reviews**: Number (e.g. 38)
- **vendor_name**: Vendor's business name

---

## Sheet 2: "vendors" (tab name must be exactly: vendors)

| name | category | icon | whatsapp | product_count | rating | verified |
|------|----------|------|----------|---------------|--------|----------|

### Column values guide:
- **name**: Business name
- **category**: Business category
- **icon**: Single emoji (e.g. 💻 👗 🐟)
- **whatsapp**: Phone number with country code, no + (e.g. 254712345678)
- **product_count**: Number of products
- **rating**: 1-5
- **verified**: TRUE or FALSE

---

## Step 2: Publish the sheet

1. File → Share → **Anyone with the link** (set to Viewer)
2. File → **Publish to web** → Link → select "Entire Document" → Publish

---

## Step 3: Get the Sheet ID

From the URL: https://docs.google.com/spreadsheets/d/**THIS_IS_YOUR_SHEET_ID**/edit

Copy that ID.

---

## Step 4: Add to .env.local

```
VITE_GSHEETS_PRODUCTS_URL=https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/gviz/tq?tqx=out:json&sheet=products
VITE_GSHEETS_VENDORS_URL=https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/gviz/tq?tqx=out:json&sheet=vendors
```

Replace YOUR_SHEET_ID with the ID you copied.

---

## ✅ That's it!

Now whenever you update the Google Sheet, the website will show the new data automatically.
**Supabase takes priority** — if Supabase is connected and working, Google Sheets acts as a fallback only.
