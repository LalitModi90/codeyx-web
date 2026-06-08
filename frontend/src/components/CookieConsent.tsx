"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Cookie, Check, X } from "lucide-react";

type ConsentState = "accepted" | "declined" | null;

export const CONSENT_KEY = "codeyx_cookie_consent";

/** Returns the persisted consent state, checking localStorage then cookie, or null if not yet decided. */
export function getConsentState(): ConsentState {
  if (typeof window === "undefined") return null;
  try {
    const ls = localStorage.getItem(CONSENT_KEY) as ConsentState;
    if (ls) return ls;
    // Fallback: parse from document.cookie
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${CONSENT_KEY}=([^;]+)`));
    return (match?.[1] as ConsentState) ?? null;
  } catch {
    return null;
  }
}

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Only show the banner if the user has never made a choice
    if (!getConsentState()) {
      // Small delay so it doesn't flash on first paint
      const t = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(t);
    }
  }, []);

  const handleAccept = () => {
    try {
      localStorage.setItem(CONSENT_KEY, "accepted");
      // Also write a first-party cookie so the Server Component in layout.tsx can read it
      document.cookie = `${CONSENT_KEY}=accepted; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    } catch {}
    setVisible(false);
    // Reload so layout.tsx picks up the consent cookie and injects AdSense
    window.location.reload();
  };

  const handleDecline = () => {
    try {
      localStorage.setItem(CONSENT_KEY, "declined");
      document.cookie = `${CONSENT_KEY}=declined; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    } catch {}
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-[9999]"
          role="dialog"
          aria-modal="true"
          aria-label="Cookie consent"
        >
          <div className="bg-[#111216] border border-white/10 rounded-2xl p-5 shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur-md relative overflow-hidden">
            {/* Accent glow */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#FF8A00]/60 to-transparent" />

            <div className="flex items-start gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-[#FF8A00]/10 border border-[#FF8A00]/20 flex items-center justify-center shrink-0 mt-0.5">
                <Cookie size={17} className="text-[#FF8A00]" />
              </div>
              <div>
                <h2 className="text-sm font-black text-white mb-1">We use cookies</h2>
                <p className="text-xs text-gray-400 leading-relaxed">
                  We use third-party services including{" "}
                  <strong className="text-gray-300">Google AdSense</strong> and{" "}
                  <strong className="text-gray-300">Vercel Analytics</strong> that may set cookies
                  to personalise ads and analyse traffic. You can manage your preferences at any time.{" "}
                  <Link href="/privacy" className="text-[#FF8A00] hover:underline font-semibold">
                    Privacy Policy
                  </Link>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="cookie-accept-btn"
                onClick={handleAccept}
                className="flex-1 flex items-center justify-center gap-1.5 bg-[#FF8A00] hover:bg-[#e07900] text-black text-xs font-black py-2.5 px-4 rounded-xl transition-all"
              >
                <Check size={13} strokeWidth={3} />
                Accept All
              </button>
              <button
                id="cookie-decline-btn"
                onClick={handleDecline}
                className="flex-1 flex items-center justify-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 text-xs font-bold py-2.5 px-4 rounded-xl transition-all"
              >
                <X size={13} strokeWidth={3} />
                Decline
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
