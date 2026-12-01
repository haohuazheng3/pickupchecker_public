"use client";
/**
 * A referral link (/?ref=<code>, on any page) leaves its code in a first-party cookie for 30 days; the account
 * created in this browser within that time is credited to the member whose code it is (lib/referral.ts,
 * auth.ensureUser). First link wins: a later link does not replace an earlier one. Only the code is stored.
 */
import { useEffect } from "react";
import { REFERRAL_COOKIE, REFERRAL_COOKIE_DAYS, cleanRefCodeClient } from "@/lib/referralLink";

export function RefCapture() {
  useEffect(() => {
    try {
      const code = cleanRefCodeClient(new URLSearchParams(window.location.search).get("ref"));
      if (!code) return;
      if (document.cookie.split("; ").some((c) => c.startsWith(`${REFERRAL_COOKIE}=`))) return;
      document.cookie = `${REFERRAL_COOKIE}=${code}; Max-Age=${REFERRAL_COOKIE_DAYS * 86400}; Path=/; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
    } catch { /* cookies blocked: the link simply credits nobody */ }
  }, []);
  return null;
}
