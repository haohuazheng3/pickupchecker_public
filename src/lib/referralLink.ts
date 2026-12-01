/**
 * The parts of the referral feature a browser needs (no database, no Node APIs): the cookie's name and life and
 * what a code looks like. The rules live in lib/referral.ts, which re-exports these.
 */
export const REFERRAL_COOKIE = "pc_ref";
export const REFERRAL_COOKIE_DAYS = 30;
/** A code as it may arrive in a URL or cookie, or null. */
export function cleanRefCodeClient(v: string | null | undefined): string | null {
  const s = (v ?? "").trim().toLowerCase();
  return /^[a-z0-9]{6,16}$/.test(s) ? s : null;
}
/**
 * The link a member shares: the home page in the member's own language ("tr-tr" → /tr-tr?ref=…; English: /?ref=…).
 * The code is read on any page (RefCapture), so a member may also add ?ref=<code> to any other link.
 */
export const referralLink = (site: string, code: string, nativeId = ""): string =>
  `${site.replace(/\/$/, "")}/${/^[a-z]{2}-[a-z]{2}$/.test(nativeId) ? nativeId : ""}?ref=${code}`;

/**
 * The referral box's words (dict/<lang>/account.tsx `referral`), plain strings: `{name}` placeholders are filled in
 * the browser (format.fill). Amounts arrive formatted in US dollars ("$2.50"), dates in the reader's language.
 */
export interface ReferralStrings {
  /** The label on the dashboard that opens the box. */
  chip: string;
  /** After the label when money has cleared: "{amount} ready". */
  chipReady: string;
  title: string;
  /** {plus} {pro} {max}: half of each plan's monthly price. */
  lead: string;
  linkLabel: string;
  copy: string;
  copied: string;
  share: string;
  /** The sentence a shared link goes with (the link follows it). */
  shareText: string;
  stats: { signups: string; paying: string; pending: string; available: string; paidOut: string };
  /** {days}: how long after a payment its reward clears. */
  pendingNote: string;
  payout: {
    title: string;
    /** {min} {amount}: not enough has cleared yet. */
    below: string;
    method: string;
    /** What to type for each way of being paid. */
    paypalHint: string;
    venmoHint: string;
    cashappHint: string;
    usOnly: string;
    /** {amount}. */
    request: string;
    sending: string;
    /** {amount} {date} {method} {handle}: a request is open. */
    requested: string;
    /** {method}. */
    errHandle: string;
    /** {min}. */
    errMinimum: string;
    errOpen: string;
    errGeneric: string;
  };
  rulesTitle: string;
  rules: string[];
  terms: string;
  history: string;
  /** A reward's state; `pending` takes {date}. */
  state: { pending: string; available: string; requested: string; paid: string; void: string };
  close: string;
}

