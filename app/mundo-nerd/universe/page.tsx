"use client";

import { useCallback, useEffect } from "react";

const NERDORA_UNIVERSE_URL = "https://nerdora-universe.vercel.app/?embed=1";

export default function NerdoraUniverseHost() {
  const goBack = useCallback(() => {
    const stored = sessionStorage.getItem("nerdora:universe-return");
    const returnTo = stored?.startsWith("/") && !stored.startsWith("//")
      ? stored
      : "/feed";
    sessionStorage.removeItem("nerdora:universe-return");
    window.location.replace(returnTo);
  }, []);

  useEffect(() => {
    const baseState = { ...(window.history.state ?? {}), nerdoraUniverseBase: true };
    window.history.replaceState(baseState, "", window.location.href);
    window.history.pushState({ ...baseState, nerdoraUniverseGuard: true }, "", window.location.href);
    const handleMobileBack = () => goBack();
    window.addEventListener("popstate", handleMobileBack);
    return () => window.removeEventListener("popstate", handleMobileBack);
  }, [goBack]);

  return (
    <main style={{ position: "fixed", inset: 0, width: "100%", height: "100%", overflow: "hidden", background: "#02040d", zIndex: 9999 }}>
      <button
        type="button"
        onClick={goBack}
        aria-label="Voltar ao Nerdora"
        style={{ position: "fixed", zIndex: 10001, left: "max(10px, env(safe-area-inset-left))", top: "max(10px, env(safe-area-inset-top))", width: 42, height: 42, borderRadius: 14, border: "1px solid rgba(255,255,255,.18)", background: "rgba(4,7,18,.78)", color: "#fff", fontSize: 22, backdropFilter: "blur(12px)", cursor: "pointer" }}
      >
        ←
      </button>
      <iframe
        src={NERDORA_UNIVERSE_URL}
        title="Nerdora Universe"
        allow="fullscreen; geolocation; accelerometer; gyroscope; autoplay"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        style={{ display: "block", width: "100%", height: "100%", border: 0, background: "#02040d" }}
      />
    </main>
  );
}
