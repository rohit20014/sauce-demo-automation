/** Authentication strategy for a role. */
export type AuthMode = "basic" | "mfa";

/**
 * A role is a named actor the suite logs in as. Roles are declared in
 * config/roles.json; their SECRETS live in env (never in the JSON), read by
 * prefix — e.g. ADMIN_USERNAME / ADMIN_PASSWORD / ADMIN_TOTP_SEED.
 */
export interface Role {
  /** Env prefix + storage key, e.g. "ADMIN". */
  key: string;
  /** Human-readable label for reports. */
  name: string;
  /** Login flow to use for this role. Defaults to the env AUTH_MODE. */
  authMode?: AuthMode;
  /** Optional free-text description. */
  description?: string;
}

/** Secret credentials for a role, resolved from environment variables. */
export interface RoleCredentials {
  username: string;
  password: string;
  /** TOTP secret/seed. Required only for mfa roles. */
  totpSeed?: string;
}

/** A role plus its resolved credentials and effective auth mode. */
export interface ResolvedRole extends Role {
  authMode: AuthMode;
  credentials: RoleCredentials;
}
