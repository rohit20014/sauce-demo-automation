import path from "path";
import fs from "fs";
import * as env from "@utilities/env";

export const ARTIFACTS_DIR = path.resolve(__dirname, "../artifacts");

function ensureDir(): void {
  fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
}

/** Path for a login-failure screenshot for a role in the active env. */
export function loginFailureShotPath(roleKey: string): string {
  ensureDir();
  return path.join(ARTIFACTS_DIR, `${env.envName()}-${roleKey}-login-failure.png`);
}

/** Path for a login-failure error text file for a role in the active env. */
export function loginFailureErrorPath(roleKey: string): string {
  ensureDir();
  return path.join(ARTIFACTS_DIR, `${env.envName()}-${roleKey}-login-failure.txt`);
}
