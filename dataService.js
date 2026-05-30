/**
 * KSM.store Data Service
 * Priority: Supabase → Google Sheets → Static fallback data
 */

import { supabase } from './supabase.js'

// ─── Static fallback data ─────────────────────────────────────────────────────
const FALLBACK_PRODUCTS = [
  { id: 1, name: "Samsung Galaxy A55", price: 42000, category: "Electronics", vendor_name: "TechHub Kisumu", rating: 4.7, reviews: 38, badge: "HOT", image: "📱", description: "6.6\" AMOLED, 50MP camera, 5000mAh battery" },
  { id: 2, name: "Men's Linen Suit", price: 3800, category: "Fashion", vendor_name: "Kisumu Threads", rating: 4.5, reviews: 21, badge: "NEW", image: "👔", description: "Premium linen blend, perfect for formal & casual" },
  { id: 3, name: "Fresh Tilapia (1kg)", price: 480, category: "Food & Groceries", vendor_name: "Lake Fresh Vendors", rating: 4.9, reviews: 104, badge: "FRESH", image: "🐟", description: "Straight from Lake Victoria, cleaned & ready" },
  { id: 4, name: "Ankara Print Sofa Set", price: 28500, category: "Home & Living", vendor_name: "Mama Furniture", rating: 4.6, reviews: 15, badge: "", image: "🛋️", description: "3+2+1 seater, bold Ankara fabric, solid wood frame" },
  { id: 5, name: "Natural Shea Butter", price: 650, category: "Beauty", vendor_name: "Afro Naturals KE", rating: 4.8, reviews: 63, badge: "ORGANIC", image: "🧴", description: "100% pure, unrefined, for skin & hair" },
  { id: 6, name: "Football Boots (Nike)", price: 4200, category: "Sports", vendor_name: "SportZone KSM", rating: 4.4, reviews: 29, badge: "", image: "⚽", description: "Firm ground boots, sizes 38–46 available" },
  { id: 7, name: "Solar Home Kit 200W", price: 18500, category: "Electronics", vendor_name: "GreenPower Kisumu", rating: 4.7, reviews: 44, badge: "SAVE", image: "☀️", description: "Lights 4 rooms + charges phones, comes with battery" },
  { id: 8, name: "Kitenge Dress", price: 1800, category: "Fashion", vendor_name: "Kisumu Threads", rating: 4.8, reviews: 57, badge: "BESTSELLER", image: "👗", description: "Hand-tailored, available in all sizes & custom colors" },
  { id: 9, name: "Maize Flour 2kg (Jogoo)", price: 210, category: "Food & Groceries", vendor_name: "Mama Mboga Store", rating: 4.6, reviews: 88, badge: "", image: "🌽", description: "Sifted, fine grade, direct from miller" },
  { id: 10, name: "Boda Boda Helmet", price: 1200, category: "Motors", vendor_name: "Road King Spares", rating: 4.3, reviews: 19, badge: "SAFETY", image: "🪖", description: "DOT approved, full-face, multiple colors" },
  { id: 11, name: "Plumbing Services", price: 800, category: "Services", vendor_name: "Fundi Express KSM", rating: 4.9, reviews: 72, badge: "VERIFIED", image: "🔧", description: "Same-day service, leaks, installations & more" },
  { id: 12, name: "Bluetooth Speaker JBL", price: 3500, category: "Electronics", vendor_name: "TechHub Kisumu", rating: 4.5, reviews: 33, badge: "", image: "🔊", description: "Waterproof, 12hr battery, deep bass" },
]

const FALLBACK_VENDORS = [
  { id: 1, name: "TechHub Kisumu", category: "Electronics", product_count: 34, rating: 4.7, icon: "💻", verified: true, whatsapp: "" },
  { id: 2, name: "Lake Fresh Vendors", category: "Food & Fish", product_count: 18, rating: 4.9, icon: "🐟", verified: true, whatsapp: "" },
  { id: 3, name: "Kisumu Threads", category: "Fashion", product_count: 62, rating: 4.6, icon: "👗", verified: true, whatsapp: "" },
  { id: 4, name: "Afro Naturals KE", category: "Beauty", product_count: 27, rating: 4.8, icon: "🌿", verified: true, whatsapp: "" },
  { id: 5, name: "GreenPower Kisumu", category: "Electronics", product_count: 11, rating: 4.7, icon: "☀️", verified: false, whatsapp: "" },
  { id: 6, name: "Mama Furniture", category: "Home & Living", product_count: 23, rating: 4.6, icon: "🛋️", verified: true, whatsapp: "" },
]

const FALLBACK_FEED = [
  { id: 1, vendor_name: "TechHub Kisumu", vendor_icon: "💻", media_type: "image", media_emoji: "📱", caption: "🔥 Just arrived! Samsung Galaxy A55 — 50MP camera, AMOLED display. Only KSh 42,000. DM to order! #TechKisumu #Samsung", category: "Electronics", price: 42000, product_name: "Samsung Galaxy A55", likes: 47, comments: 12, shares: 8, is_promoted: true, status: "approved", created_at: new Date(Date.now() - 3600000).toISOString(), color1: "#1A1A2E", color2: "#16213E" },
  { id: 2, vendor_name: "Kisumu Threads", vendor_icon: "👗", media_type: "image", media_emoji: "👗", caption: "✨ New Kitenge collection just dropped! Hand-tailored, all sizes available. Starting KSh 1,800. Visit us at Mega Plaza! #KitengeKisumu #AfricanFashion", category: "Fashion", price: 1800, product_name: "Kitenge Dress", likes: 93, comments: 31, shares: 22, is_promoted: false, status: "approved", created_at: new Date(Date.now() - 7200000).toISOString(), color1: "#7B2D8B", color2: "#C2185B" },
  { id: 3, vendor_name: "Lake Fresh Vendors", vendor_icon: "🐟", media_type: "video", media_emoji: "🐟", caption: "🌊 Freshest tilapia straight from Lake Victoria! Cleaned and ready. KSh 480/kg. Order via WhatsApp now! #LakeVictoria #FreshFish", category: "Food & Groceries", price: 480, product_name: "Fresh Tilapia 1kg", likes: 128, comments: 45, shares: 37, is_promoted: true, status: "approved", created_at: new Date(Date.now() - 10800000).toISOString(), color1: "#006994", color2: "#0097A7" },
  { id: 4, vendor_name: "Afro Naturals KE", vendor_icon: "🌿", media_type: "image", media_emoji: "🧴", caption: "🌿 100% pure unrefined Shea Butter — perfect for skin & hair. KSh 650 only! #NaturalBeauty #OrganicKE", category: "Beauty", price: 650, product_name: "Natural Shea Butter", likes: 74, comments: 18, shares: 14, is_promoted: false, status: "approved", created_at: new Date(Date.now() - 14400000).toISOString(), color1: "#2E7D32", color2: "#558B2F" },
  { id: 5, vendor_name: "GreenPower Kisumu", vendor_icon: "☀️", media_type: "video", media_emoji: "☀️", caption: "⚡ Solar Home Kit 200W — lights 4 rooms + charges phones! KSh 18,500 with installation. #SolarKisumu #GreenEnergy", category: "Electronics", price: 18500, product_name: "Solar Home Kit 200W", likes: 212, comments: 67, shares: 89, is_promoted: true, status: "approved", created_at: new Date(Date.now() - 18000000).toISOString(), color1: "#E65100", color2: "#F57C00" },
  { id: 6, vendor_name: "Mama Furniture", vendor_icon: "🛋️", media_type: "image", media_emoji: "🛋️", caption: "🏠 Ankara print sofa sets — bold, beautiful & durable. 3+2+1 seater KSh 28,500. Custom orders welcome! #KisumuFurniture", category: "Home & Living", price: 28500, product_name: "Ankara Sofa Set", likes: 56, comments: 9, shares: 11, is_promoted: false, status: "approved", created_at: new Date(Date.now() - 21600000).toISOString(), color1: "#4E342E", color2: "#6D4C41" },
]

// ─── Google Sheets parser ─────────────────────────────────────────────────────
function parseGSheetsResponse(text) {
  try {
    const json = JSON.parse(text.replace(/^[^(]+\(/, '').replace(/\);?\s*$/, ''))
    const cols = json.table.cols.map(c => c.label.toLowerCase().replace(/\s+/g, '_'))
    return json.table.rows.map(row => {
      const obj = {}
      row.c.forEach((cell, i) => { obj[cols[i]] = cell ? cell.v : '' })
      return obj
    })
  } catch { return null }
}

async function fetchFromGSheets(url) {
  if (!url || url.includes('YOUR_SHEET_ID')) return null
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) })
    const text = await res.text()
    return parseGSheetsResponse(text)
  } catch { return null }
}

// ─── Supabase media upload helper ────────────────────────────────────────────
async function uploadMedia(file) {
  if (!supabase || !file) return null
  try {
    const ext = file.name.split('.').pop()
    const path = `feed/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
    const { error } = await supabase.storage.from('ksm-media').upload(path, file, { cacheControl: '3600', upsert: false })
    if (error) return null
    const { data } = supabase.storage.from('ksm-media').getPublicUrl(path)
    return data.publicUrl
  } catch { return null }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function fetchProducts() {
  if (supabase) {
    const { data, error } = await supabase
      .from('products')
      .select('*, vendors(name)')
      .eq('active', true)
      .order('created_at', { ascending: false })
    if (!error && data?.length)
      return data.map(p => ({ ...p, vendor_name: p.vendors?.name || p.vendor_name || '' }))
  }
  const sheetsUrl = import.meta.env.VITE_GSHEETS_PRODUCTS_URL
  const sheetsData = await fetchFromGSheets(sheetsUrl)
  if (sheetsData?.length) {
    return sheetsData.map((p, i) => ({
      id: i + 1, name: p.name || '', price: Number(p.price) || 0,
      category: p.category || 'General', vendor_name: p.vendor_name || p.vendor || '',
      rating: Number(p.rating) || 4.5, reviews: Number(p.reviews) || 0,
      badge: p.badge || '', image: p.image || '🛍️', description: p.description || p.desc || '',
    }))
  }
  return FALLBACK_PRODUCTS
}

export async function fetchVendors() {
  if (supabase) {
    const { data, error } = await supabase.from('vendors').select('*').eq('active', true).order('rating', { ascending: false })
    if (!error && data?.length) return data
  }
  const sheetsUrl = import.meta.env.VITE_GSHEETS_VENDORS_URL
  const sheetsData = await fetchFromGSheets(sheetsUrl)
  if (sheetsData?.length) {
    return sheetsData.map((v, i) => ({
      id: i + 1, name: v.name || '', category: v.category || '',
      product_count: Number(v.product_count || v.products) || 0,
      rating: Number(v.rating) || 4.5, icon: v.icon || '🏪',
      verified: v.verified === 'TRUE' || v.verified === true, whatsapp: v.whatsapp || '',
    }))
  }
  return FALLBACK_VENDORS
}

export async function fetchFeedPosts() {
  if (supabase) {
    const { data, error } = await supabase
      .from('feed_posts')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(50)
    if (!error && data?.length) return data
  }
  return FALLBACK_FEED
}

export async function submitFeedPost(formData) {
  // Try to upload media file to Supabase Storage
  let image_url = formData.image_url || null
  let video_url = formData.video_url || null

  if (supabase && formData._file) {
    const uploadedUrl = await uploadMedia(formData._file)
    if (uploadedUrl) {
      if (formData.media_type === 'video') video_url = uploadedUrl
      else image_url = uploadedUrl
    }
  }

  const payload = {
    vendor_name: formData.vendor_name,
    vendor_icon: formData.vendor_icon || '🏪',
    product_name: formData.product_name || '',
    caption: formData.caption,
    category: formData.category || 'General',
    price: Number(formData.price) || 0,
    media_type: formData.media_type || 'image',
    media_emoji: formData.media_emoji || '🛍️',
    image_url,
    video_url,
    color1: formData.color1 || '#1A1A1A',
    color2: formData.color2 || '#3D2B1F',
    likes: 0,
    comments: 0,
    shares: 0,
    is_promoted: false,
    status: 'pending', // admin must approve
  }

  if (supabase) {
    const { error } = await supabase.from('feed_posts').insert([payload])
    if (error) console.warn('Feed post save failed:', error.message)
  }

  // Also notify via WhatsApp
  const msg = encodeURIComponent(
    `📣 New Feed Post Submission — KSM.store\n\n` +
    `Vendor: ${formData.vendor_name}\n` +
    `Product: ${formData.product_name}\n` +
    `Category: ${formData.category}\n` +
    `Caption: ${formData.caption?.slice(0, 100)}...\n\n` +
    `Please review and approve in Supabase dashboard.`
  )
  window.open(`https://wa.me/254748108189?text=${msg}`, '_blank')

  return payload
}

export async function submitVendorApplication(formData) {
  const msg = encodeURIComponent(
    `🏪 New Vendor Application — KSM.store\n\n` +
    `Name: ${formData.name}\nPhone: ${formData.phone}\n` +
    `Category: ${formData.category}\nDescription: ${formData.description}\n\nPlease review and confirm.`
  )
  window.open(`https://wa.me/254748108189?text=${msg}`, '_blank')
  if (supabase) {
    const { error } = await supabase.from('vendor_applications').insert([{
      business_name: formData.name, phone: formData.phone,
      category: formData.category, description: formData.description, status: 'pending',
    }])
    if (error) console.warn('Vendor application save failed:', error.message)
  }
  return true
}

export async function submitOrder(cartItems, buyerInfo = {}) {
  const total = cartItems.reduce((s, i) => s + i.price * i.qty, 0)
  const itemLines = cartItems.map(i => `  • ${i.qty}x ${i.name} — KSh ${(i.price * i.qty).toLocaleString()}`).join('\n')
  const msg = encodeURIComponent(
    `🛒 New Order — KSM.store\n\n${itemLines}\n\nTotal: KSh ${total.toLocaleString()}\n` +
    (buyerInfo.name ? `Buyer: ${buyerInfo.name}\n` : '') +
    (buyerInfo.phone ? `Phone: ${buyerInfo.phone}\n` : '') +
    (buyerInfo.location ? `Delivery: ${buyerInfo.location}\n` : '') +
    `\nPlease confirm availability & delivery details.`
  )
  window.open(`https://wa.me/254748108189?text=${msg}`, '_blank')
  if (supabase) {
    const { error } = await supabase.from('orders').insert([{
      items: cartItems, total_amount: total,
      buyer_name: buyerInfo.name || null, buyer_phone: buyerInfo.phone || null,
      delivery_location: buyerInfo.location || null, status: 'pending',
    }])
    if (error) console.warn('Order save failed:', error.message)
  }
}
