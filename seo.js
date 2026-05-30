/**
 * KSM.store — SEO, Meta Tags & Social Sharing
 * Dynamically updates page title, description and Open Graph tags
 * so every product/category page is indexable by Google
 */

const BASE_URL = import.meta.env.VITE_SITE_URL || "https://ksm.store";
const DEFAULT_IMG = `${BASE_URL}/icon-512.png`;

// ── Dynamic meta tag updater ──────────────────────────────────
export function updateMeta({ title, description, image, url, type = "website" }) {
  const fullTitle = title ? `${title} | KSM.store` : "KSM.store — Kisumu's #1 Marketplace";
  const desc = description || "Buy & sell electronics, fashion, food, beauty and more in Kisumu Kenya. Pay with M-Pesa or Airtel Money. Fast delivery.";
  const img = image || DEFAULT_IMG;
  const canonical = url ? `${BASE_URL}${url}` : BASE_URL;

  // Basic
  document.title = fullTitle;
  setMeta("description", desc);
  setLink("canonical", canonical);

  // Open Graph (Facebook, WhatsApp previews)
  setOG("og:title", fullTitle);
  setOG("og:description", desc);
  setOG("og:image", img);
  setOG("og:url", canonical);
  setOG("og:type", type);
  setOG("og:site_name", "KSM.store");
  setOG("og:locale", "en_KE");

  // Twitter card
  setOG("twitter:card", "summary_large_image");
  setOG("twitter:title", fullTitle);
  setOG("twitter:description", desc);
  setOG("twitter:image", img);

  // WhatsApp-specific (uses og:image)
  setMeta("thumbnail", img);
}

function setMeta(name, content) {
  let el = document.querySelector(`meta[name="${name}"]`);
  if (!el) { el = document.createElement("meta"); el.setAttribute("name", name); document.head.appendChild(el); }
  el.setAttribute("content", content);
}

function setOG(property, content) {
  let el = document.querySelector(`meta[property="${property}"]`);
  if (!el) { el = document.createElement("meta"); el.setAttribute("property", property); document.head.appendChild(el); }
  el.setAttribute("content", content);
}

function setLink(rel, href) {
  let el = document.querySelector(`link[rel="${rel}"]`);
  if (!el) { el = document.createElement("link"); el.setAttribute("rel", rel); document.head.appendChild(el); }
  el.setAttribute("href", href);
}

// ── JSON-LD Structured Data (Google Rich Results) ─────────────
export function setStructuredData(data) {
  let el = document.getElementById("ksm-structured-data");
  if (!el) { el = document.createElement("script"); el.id = "ksm-structured-data"; el.type = "application/ld+json"; document.head.appendChild(el); }
  el.textContent = JSON.stringify(data);
}

export function setProductStructuredData(product) {
  setStructuredData({
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images?.[0] || DEFAULT_IMG,
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "KES",
      availability: "https://schema.org/InStock",
      seller: { "@type": "Organization", name: product.vendor_name || "KSM.store Vendor" },
    },
    aggregateRating: product.reviews > 0 ? {
      "@type": "AggregateRating",
      ratingValue: product.rating,
      reviewCount: product.reviews,
    } : undefined,
  });
}

export function setMarketplaceStructuredData() {
  setStructuredData({
    "@context": "https://schema.org",
    "@type": "Store",
    name: "KSM.store",
    description: "Kisumu's #1 online marketplace. Buy and sell electronics, fashion, food and more.",
    url: BASE_URL,
    telephone: "+254748108189",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Kisumu",
      addressCountry: "KE",
    },
    geo: { "@type": "GeoCoordinates", latitude: -0.1022, longitude: 34.7617 },
    openingHours: "Mo-Sa 07:00-21:00",
    paymentAccepted: "M-Pesa, Airtel Money, Cash",
    currenciesAccepted: "KES",
  });
}

// ── Social share helpers ──────────────────────────────────────
export function shareProduct(product) {
  const url = `${BASE_URL}/?view=shop&product=${product.id}`;
  const text = `Check out ${product.name} on KSM.store — KSh ${Number(product.price).toLocaleString()}! 🛍️`;

  if (navigator.share) {
    navigator.share({ title: product.name, text, url }).catch(() => {});
    return;
  }
  // Fallback: copy to clipboard
  navigator.clipboard?.writeText(`${text}\n${url}`);
  return url;
}

export function shareViaWhatsApp(product) {
  const url = `${BASE_URL}/?view=shop`;
  const text = `🛍️ *${product.name}*\n💰 KSh ${Number(product.price).toLocaleString()}\n📍 KSM.store Kisumu\n\nOrder now: ${url}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
}

export function shareViaFacebook(product) {
  const url = encodeURIComponent(`${BASE_URL}/?view=shop`);
  window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, "_blank", "width=600,height=400");
}

export function shareViaTwitter(product) {
  const text = encodeURIComponent(`Check out ${product.name} on KSM.store — KSh ${Number(product.price).toLocaleString()}! 🛍️ #KisumuShopping #KSMstore`);
  const url = encodeURIComponent(`${BASE_URL}`);
  window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, "_blank");
}

// ── Referral link generator ───────────────────────────────────
export function generateReferralLink(vendorName) {
  const code = btoa(vendorName).replace(/=/g, "").slice(0, 8).toUpperCase();
  return { code, url: `${BASE_URL}/?ref=${code}`, vendorName };
}

export function trackReferral() {
  const params = new URLSearchParams(window.location.search);
  const ref = params.get("ref");
  if (ref) {
    localStorage.setItem("ksm_referral", ref);
    // Clean URL without refreshing
    window.history.replaceState({}, "", window.location.pathname);
  }
  return localStorage.getItem("ksm_referral");
}
