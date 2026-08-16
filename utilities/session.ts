import path from "path";
import fs from "fs";
import * as env from "@utilities/env";

export const STORAGE_DIR = path.resolve(__dirname, "../storageState");

/** Path to a role's saved Playwright session (storageState), namespaced by env + role. */
export function storageStatePath(roleKey: string): string {
  return path.join(STORAGE_DIR, `${env.envName()}-${roleKey}.json`);
}

/** Path to a role's saved post-login landing URL (apps may redirect per user). */
export function landingUrlPath(roleKey: string): string {
  return path.join(STORAGE_DIR, `${env.envName()}-${roleKey}.url`);
}

export function saveLandingUrl(roleKey: string, url: string): void {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
  fs.writeFileSync(landingUrlPath(roleKey), url, "utf8");
}

export function loadLandingUrl(roleKey: string): string | null {
  const p = landingUrlPath(roleKey);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8").trim() : null;
}

/** Does a saved session already exist for this role in the active env? */
export function hasSession(roleKey: string): boolean {
  return fs.existsSync(storageStatePath(roleKey));
}
