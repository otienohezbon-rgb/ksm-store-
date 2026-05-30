/**
 * KSM.store — M-Pesa Integration
 * Mode: simulation (test) by default.
 * To go live, set VITE_MPESA_MODE=live and fill in Daraja credentials in .env.local
 *
 * Daraja STK Push flow:
 *  1. Client calls initiateStkPush(phone, amount, orderId)
 *  2. Safaricom sends a push notification to the buyer's phone
 *  3. Buyer enters their M-Pesa PIN
 *  4. Safaricom calls our callback URL (needs a backend/Edge Function)
 *  5. We poll checkPaymentStatus(checkoutRequestId)
 */

const IS_LIVE = import.meta.env.VITE_MPESA_MODE === "live";
const CONSUMER_KEY    = import.meta.env.VITE_MPESA_CONSUMER_KEY    || "";
const CONSUMER_SECRET = import.meta.env.VITE_MPESA_CONSUMER_SECRET || "";
const SHORTCODE       = import.meta.env.VITE_MPESA_SHORTCODE        || "174379"; // Daraja sandbox
const PASSKEY         = import.meta.env.VITE_MPESA_PASSKEY          || "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919";
const CALLBACK_URL    = import.meta.env.VITE_MPESA_CALLBACK_URL     || "https://ksm.store/api/mpesa/callback";

// ── Simulated M-Pesa responses (test mode) ───────────────────────────────────
const SIMULATE_DELAY = (ms) => new Promise(r => setTimeout(r, ms));

let _simulatedPayments = {}; // checkoutRequestId → status

async function simulateStkPush(phone, amount, orderId) {
  await SIMULATE_DELAY(1500); // mimic network latency
  const checkoutRequestId = `ws_CO_TEST_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
  // Simulate: 90% success after 8 seconds
  setTimeout(() => {
    _simulatedPayments[checkoutRequestId] = Math.random() > 0.1 ? "success" : "failed";
  }, 8000);
  _simulatedPayments[checkoutRequestId] = "pending";
  return {
    MerchantRequestID: `TEST-${Date.now()}`,
    CheckoutRequestID: checkoutRequestId,
    ResponseCode: "0",
    ResponseDescription: "Success. Request accepted for processing",
    CustomerMessage: "Success. Request accepted for processing",
  };
}

async function simulateCheckStatus(checkoutRequestId) {
  await SIMULATE_DELAY(500);
  const status = _simulatedPayments[checkoutRequestId] || "pending";
  return {
    ResultCode: status === "success" ? "0" : status === "failed" ? "1" : null,
    ResultDesc: status === "success" ? "The service request is processed successfully."
      : status === "failed" ? "The transaction has been cancelled by the user."
      : null, // still pending
    status,
  };
}

// ── Live Daraja helpers ───────────────────────────────────────────────────────
async function getDarajaToken() {
  const credentials = btoa(`${CONSUMER_KEY}:${CONSUMER_SECRET}`);
  const res = await fetch(
    "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
    { headers: { Authorization: `Basic ${credentials}` } }
  );
  const data = await res.json();
  return data.access_token;
}

function getTimestamp() {
  return new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14);
}

function getPassword(timestamp) {
  return btoa(`${SHORTCODE}${PASSKEY}${timestamp}`);
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Initiate M-Pesa STK Push
 * @param {string} phone  - buyer phone e.g. "0712345678" or "254712345678"
 * @param {number} amount - amount in KES
 * @param {string} orderId - your internal order reference
 * @returns {{ CheckoutRequestID, MerchantRequestID, ... }}
 */
export async function initiateStkPush(phone, amount, orderId) {
  // Normalise phone to 254XXXXXXXXX
  const normalised = phone.replace(/^0/, "254").replace(/^\+/, "").replace(/\s/g, "");

  if (!IS_LIVE) {
    return simulateStkPush(normalised, amount, orderId);
  }

  const token = await getDarajaToken();
  const timestamp = getTimestamp();
  const password = getPassword(timestamp);

  const body = {
    BusinessShortCode: SHORTCODE,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: Math.ceil(amount),
    PartyA: normalised,
    PartyB: SHORTCODE,
    PhoneNumber: normalised,
    CallBackURL: CALLBACK_URL,
    AccountReference: `KSM-${orderId}`,
    TransactionDesc: `KSM.store Order #${orderId}`,
  };

  const res = await fetch("https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  return await res.json();
}

/**
 * Poll payment status
 * @param {string} checkoutRequestId - from initiateStkPush response
 * @returns {{ status: 'pending'|'success'|'failed', ResultDesc }}
 */
export async function checkPaymentStatus(checkoutRequestId) {
  if (!IS_LIVE) {
    return simulateCheckStatus(checkoutRequestId);
  }

  const token = await getDarajaToken();
  const timestamp = getTimestamp();
  const password = getPassword(timestamp);

  const res = await fetch("https://sandbox.safaricom.co.ke/mpesa/stkpushquery/v1/query", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
  });

  const data = await res.json();
  const status = data.ResultCode === "0" ? "success"
    : data.ResultCode != null ? "failed"
    : "pending";
  return { ...data, status };
}

/**
 * Format phone for display
 */
export function formatPhone(phone) {
  const n = phone.replace(/^0/, "254").replace(/^\+/, "").replace(/\s/g, "");
  return `+${n.slice(0,3)} ${n.slice(3,6)} ${n.slice(6,9)} ${n.slice(9)}`;
}
