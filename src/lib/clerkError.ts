/**
 * What Clerk said went wrong, read off the error it throws or returns.
 *
 * An API error (ClerkAPIResponseError) names the cause in `errors[0]`: "form_code_incorrect", with its sentence. The
 * object's own `code` is "api_response_error" for every one of them (@clerk/shared 4.43), so it says nothing and is
 * read only when there is no entry. Found in FlowGlance on 2026-12-05: all twelve signin_error events of a day were
 * logged as "api_response_error", and nobody outside English ever saw our translated sentence, because the table of
 * translations (cdict, alerts.signIn.clerk) is looked up by the cause's code. One visitor on the French pages
 * pressed Verify seven times against an English sentence and left.
 */
export interface ClerkErrorLike {
  code?: string; longMessage?: string; message?: string;
  errors?: { code?: string; longMessage?: string; message?: string }[];
}

/** Clerk's code for the cause ("form_code_incorrect", "verification_expired"), where there is one. */
export function clerkCode(e: unknown): string | undefined {
  const err = e as ClerkErrorLike | null | undefined;
  return err?.errors?.[0]?.code || err?.code || undefined;
}

/** Clerk's own sentence (English) for the cause, the long form first. */
export function clerkSentence(e: unknown): string | undefined {
  const err = e as ClerkErrorLike | null | undefined;
  const first = err?.errors?.[0];
  return first?.longMessage || first?.message || err?.longMessage || err?.message || undefined;
}

/** What the form shows: outside English our sentence for the cause where the table has one, otherwise Clerk's, otherwise `fallback`. */
export function clerkMessage(e: unknown, table: Record<string, string>, english: boolean, fallback: string): string {
  const code = clerkCode(e);
  if (!english && code && Object.hasOwn(table, code)) return table[code];
  return clerkSentence(e) ?? fallback;
}

/** Did Clerk answer "no account with this address"? Then the address signs up instead. The sentence is a second sign, for an answer without a code. */
export function isUnknownAddress(e: unknown): boolean {
  const err = e as ClerkErrorLike | null | undefined;
  if (clerkCode(e) === "form_identifier_not_found") return true;
  return /not found|couldn't find|no account/i.test([clerkSentence(e), err?.longMessage, err?.message].filter(Boolean).join(" "));
}

/**
 * Did Clerk answer "this code was already used"? Then the address is verified and pressing Verify again can only say
 * so. Seen in FlowGlance on 2026-12-08 (and 2026-11-29): a sign-up whose first Verify went through Clerk but did not
 * reach "complete" was then answered "verification_already_verified" on every press, eight presses and then
 * "too_many_requests", and the visitor left without an account. The form now reads the attempt's status instead.
 */
export function isAlreadyVerified(e: unknown): boolean {
  return clerkCode(e) === "verification_already_verified";
}
