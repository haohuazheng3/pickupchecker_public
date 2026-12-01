"use client";
/**
 * For an account that has never paid: "Paid with a different email? Sign out and sign in with that one." Members
 * signed in to the Home Screen app with another address (a fresh, empty account) found no plan and no "Cancel
 * subscription", and wrote in instead (two of 14 cancel emails, 2026-11-16 and 11-19).
 */
import { useClerk } from "@clerk/nextjs";
import { useAppLocale, useT } from "@/components/i18n/LangProvider";
import { fill } from "@/lib/i18n/format";
import { signInHome } from "@/lib/i18n/locales";

export function OtherEmailHint({ email, className = "text-sm text-ink-2" }: { email: string; className?: string }) {
  const { signOut } = useClerk();
  const t = useT();
  const home = signInHome(useAppLocale() ?? undefined);
  return (
    <div className={className}>
      {fill(t.alerts.plan.otherEmail, { email })}{" "}
      <button type="button" className="font-medium text-ink underline decoration-ink-3/50 underline-offset-4" onClick={() => void signOut({ redirectUrl: `${home}?signin=1&next=${encodeURIComponent("/account")}` })}>{t.account.signOut}</button>
    </div>
  );
}
