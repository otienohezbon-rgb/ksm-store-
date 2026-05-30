import { useState, useEffect } from "react";
import { useLang } from "../context/LangContext.jsx";

/**
 * usePWA — registers the service worker and manages install prompt
 */
export function usePWA() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [swReady, setSwReady] = useState(false);

  useEffect(() => {
    // Register service worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          setSwReady(true);
          console.log("KSM.store SW registered:", reg.scope);
        })
        .catch((err) => console.warn("SW registration failed:", err));
    }

    // Detect if already installed
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    // Capture install prompt
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);

    // Detect app installed
    window.addEventListener("appinstalled", () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    });

    // Online/offline detection
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const triggerInstall = async () => {
    if (!installPrompt) return false;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setInstallPrompt(null);
      setIsInstalled(true);
    }
    return outcome === "accepted";
  };

  return { installPrompt, isInstalled, isOnline, swReady, triggerInstall };
}

/**
 * PWAInstallBanner — shown once to prompt users to install
 */
export function PWAInstallBanner({ onDismiss }) {
  const { t } = useLang();
  const { installPrompt, isInstalled, triggerInstall } = usePWA();
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem("ksm_pwa_dismissed") === "true"
  );

  if (isInstalled || dismissed || !installPrompt) return null;

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem("ksm_pwa_dismissed", "true");
    onDismiss?.();
  };

  const handleInstall = async () => {
    const ok = await triggerInstall();
    if (ok) handleDismiss();
  };

  return (
    <div style={{ position: "fixed", bottom: 90, left: 16, right: 16, zIndex: 500, maxWidth: 460, margin: "0 auto" }}>
      <div style={{ background: "linear-gradient(135deg,#1A1A1A,#3D2B1F)", borderRadius: 18, padding: "16px 18px", display: "flex", alignItems: "center", gap: 14, boxShadow: "0 8px 32px rgba(0,0,0,.35)", fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
        <div style={{ width: 48, height: 48, background: "linear-gradient(135deg,#C9A86C,#8B5E3C)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>🏪</div>
        <div style={{ flex: 1 }}>
          <div style={{ color: "#fff", fontWeight: 700, fontSize: 14 }}>{t("installApp")}</div>
          <div style={{ color: "#C8BFB0", fontSize: 12, marginTop: 2 }}>{t("installDesc")}</div>
        </div>
        <button onClick={handleInstall} style={{ background: "linear-gradient(135deg,#C9A86C,#A67C52)", color: "#fff", border: "none", borderRadius: 10, padding: "8px 16px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>{t("install")}</button>
        <button onClick={handleDismiss} style={{ background: "rgba(255,255,255,.1)", color: "#C8BFB0", border: "none", borderRadius: 8, padding: "8px 10px", cursor: "pointer", fontFamily: "inherit", fontSize: 12, flexShrink: 0 }}>{t("later")}</button>
      </div>
    </div>
  );
}

/**
 * OfflineBanner — shown at top when user loses connection
 */
export function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  const [justCameBack, setJustCameBack] = useState(false);

  useEffect(() => {
    const goOnline = () => { setOnline(true); setJustCameBack(true); setTimeout(() => setJustCameBack(false), 3000); };
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => { window.removeEventListener("online", goOnline); window.removeEventListener("offline", goOffline); };
  }, []);

  if (online && !justCameBack) return null;

  return (
    <div style={{ background: online ? "#4CAF50" : "#FF3B30", color: "#fff", textAlign: "center", padding: "8px 16px", fontSize: 13, fontWeight: 600, fontFamily: "'DM Sans',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
      {online ? "✅ Back online! Refreshing data..." : "📡 No internet connection — showing cached data"}
    </div>
  );
}
