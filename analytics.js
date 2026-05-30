/**
 * KSM.store — Analytics & Event Tracking
 * Integrates Google Analytics 4 + custom internal tracking
 * All events are also logged to Supabase for your own dashboard
 */

import { supabase } from "./supabase.js";

const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || "";
let gaLoaded = false;

// ── Load Google Analytics ─────────────────────────────────────
export function initAnalytics() {
  if (!GA_ID || gaLoaded) return;

  // Inject GA4 script
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function() { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, {
    page_title: "KSM.store",
    page_location: window.location.href,
    custom_map: { dimension1: "kisumu_category", dimension2: "vendor_name" },
  });

  gaLoaded = true;
}

// ── Track page views ──────────────────────────────────────────
export function trackPageView(pageName, extra = {}) {
  if (window.gtag) {
    window.gtag("event", "page_view", {
      page_title: `KSM.store — ${pageName}`,
      page_location: window.location.href,
      ...extra,
    });
  }
  logEvent("page_view", { page: pageName, ...extra });
}

// ── Track product events ──────────────────────────────────────
export function trackProductView(product) {
  if (window.gtag) {
    window.gtag("event", "view_item", {
      currency: "KES",
      value: product.price,
      items: [{ item_id: String(product.id), item_name: product.name, item_category: product.category, price: product.price }],
    });
  }
  logEvent("product_view", { product_id: product.id, product_name: product.name, category: product.category, price: product.price });
}

export function trackAddToCart(product) {
  if (window.gtag) {
    window.gtag("event", "add_to_cart", {
      currency: "KES",
      value: product.price,
      items: [{ item_id: String(product.id), item_name: product.name, item_category: product.category, price: product.price }],
    });
  }
  logEvent("add_to_cart", { product_id: product.id, product_name: product.name, price: product.price });
}

export function trackPurchase(cart, total, paymentMethod) {
  const orderId = `KSM${Date.now()}`;
  if (window.gtag) {
    window.gtag("event", "purchase", {
      transaction_id: orderId,
      value: total,
      currency: "KES",
      payment_type: paymentMethod,
      items: cart.map(i => ({ item_id: String(i.id), item_name: i.name, item_category: i.category, price: i.price, quantity: i.qty })),
    });
  }
  logEvent("purchase", { order_id: orderId, total, payment_method: paymentMethod, item_count: cart.length });
}

export function trackSearch(searchTerm, resultsCount) {
  if (window.gtag) window.gtag("event", "search", { search_term: searchTerm, results_count: resultsCount });
  logEvent("search", { query: searchTerm, results: resultsCount });
}

export function trackShare(product, platform) {
  if (window.gtag) window.gtag("event", "share", { method: platform, content_type: "product", item_id: String(product.id) });
  logEvent("share", { product_id: product.id, product_name: product.name, platform });
}

export function trackVendorApplication() {
  if (window.gtag) window.gtag("event", "generate_lead", { currency: "KES", value: 0 });
  logEvent("vendor_application", {});
}

export function trackFeedView(postId, vendorName) {
  logEvent("feed_view", { post_id: postId, vendor: vendorName });
}

// ── Internal event logger (to Supabase) ──────────────────────
async function logEvent(eventName, data) {
  if (!supabase) return;
  try {
    await supabase.from("analytics_events").insert([{
      event_name: eventName,
      event_data: data,
      session_id: getSessionId(),
      referral_code: localStorage.getItem("ksm_referral") || null,
      user_agent: navigator.userAgent.slice(0, 200),
      created_at: new Date().toISOString(),
    }]);
  } catch { /* non-fatal */ }
}

function getSessionId() {
  let sid = sessionStorage.getItem("ksm_session");
  if (!sid) { sid = `S${Date.now()}${Math.random().toString(36).slice(2, 6)}`; sessionStorage.setItem("ksm_session", sid); }
  return sid;
}
