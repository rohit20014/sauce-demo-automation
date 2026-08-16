import rolesData from "@config/roles.json";
import { roleCredentials, defaultAuthMode } from "@utilities/env";
import type { Role, ResolvedRole } from "@config/types";

const ROLES: Role[] = (rolesData as { roles: Role[] }).roles;

/** All declared roles (metadata only, no secrets). */
export function allRoles(): Role[] {
  return ROLES;
}

/** Look up a role's metadata by key. Throws if unknown. */
export function getRole(key: string): Role {
  const role = ROLES.find((r) => r.key === key);
  if (!role) {
    const known = ROLES.map((r) => r.key).join(", ");
    throw new Error(`Unknown role "${key}". Known roles: ${known}`);
  }
  return role;
}

/**
 * Resolve a role to its effective auth mode + secret credentials from env.
 * The role's own authMode wins; otherwise the env AUTH_MODE default is used.
 */
export function resolveRole(key: string): ResolvedRole {
  const role = getRole(key);
  const authMode = role.authMode ?? defaultAuthMode();
  return { ...role, authMode, credentials: roleCredentials(role.key, authMode) };
}

/**
 * Which roles should this run authenticate? Restrict with the ROLES env var
 * (comma-separated keys); otherwise all declared roles are used.
 */
export function activeRoleKeys(): string[] {
  const filter = process.env.ROLES?.trim();
  if (!filter) return ROLES.map((r) => r.key);
  const requested = filter.split(",").map((s) => s.trim().toUpperCase());
  return ROLES.map((r) => r.key).filter((k) => requested.includes(k.toUpperCase()));
}
