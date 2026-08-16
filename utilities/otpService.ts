import { authenticator } from "otplib";
import * as env from "@utilities/env";

/**
 * Produce a login OTP (TOTP) for an MFA role from its `seed`.
 *
 * Two strategies, chosen by whether OTP_ENDPOINT is configured:
 *   1. LOCAL (default): generate the 6-digit code from the seed with otplib.
 *      The seed is a standard base32 authenticator secret — the same value you
 *      would scan into Google Authenticator / Authy / 1Password.
 *   2. REMOTE: if OTP_ENDPOINT is set, POST the seed to it and use the plain-text
 *      OTP it returns. Useful when a token-broker service owns the seeds.
 *
 * Node's global `fetch` is used on purpose (not Playwright's request API) so the
 * call is not coupled to any test's storageState.
 */
export async function fetchOtpCode(seed: string | undefined): Promise<string> {
  if (!seed) throw new Error("fetchOtpCode requires a TOTP seed for an MFA role");

  const endpoint = env.otpEndpoint();
  if (!endpoint) {
    // Local generation — normalise the secret (strip spaces, upper-case).
    const secret = seed.replace(/\s+/g, "").toUpperCase();
    return authenticator.generate(secret);
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: seed,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`OTP endpoint failed: ${res.status} ${res.statusText} :: ${body}`);
  }
  return (await res.text()).trim();
}
