import type { AuthMode, RoleCredentials } from "@config/types";

/** Read a required env var, throwing an actionable error if missing/empty. */
export function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

/** Read an optional env var, returning undefined if unset/empty. */
export function optional(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : undefined;
}

/** The active environment name (ENV_NAME/ENV), defaulting to "qa". */
export function envName(): string {
  return process.env.ENV_NAME || process.env.ENV || "qa";
}

/** The default auth mode for roles that don't declare their own. */
export function defaultAuthMode(): AuthMode {
  return (process.env.AUTH_MODE as AuthMode) || "basic";
}

/**
 * Read a role's secret credentials from env. Secrets are stored with the role
 * key as a prefix, e.g. ADMIN_USERNAME / ADMIN_PASSWORD / ADMIN_TOTP_SEED. The
 * TOTP seed is required only for mfa roles.
 */
export function roleCredentials(roleKey: string, authMode: AuthMode): RoleCredentials {
  const creds: RoleCredentials = {
    username: required(`${roleKey}_USERNAME`),
    password: required(`${roleKey}_PASSWORD`),
  };
  if (authMode === "mfa") {
    creds.totpSeed = required(`${roleKey}_TOTP_SEED`);
  }
  return creds;
}

// --- Application URLs --------------------------------------------------------

export function loginUrl(): string {
  return required("LOGIN_URL");
}

export function afterLoginUrl(): string {
  return required("AFTER_LOGIN_URL");
}

export function afterLogoutUrl(): string {
  return optional("AFTER_LOGOUT_URL") ?? loginUrl();
}

/**
 * Optional HTTP OTP endpoint. When set, otpService POSTs the role's seed here
 * and expects the current OTP back as plain text. When unset, the OTP is
 * generated locally from the seed via otplib.
 */
export function otpEndpoint(): string | undefined {
  return optional("OTP_ENDPOINT");
}
