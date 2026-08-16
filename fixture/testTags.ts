/**
 * Test tags. Tag a test/describe with these in its title and filter runs with
 * `playwright test --grep @smoke`. Keep this list as the single source of truth.
 */
export const TAGS = {
  smoke: "@smoke",
  regression: "@regression",
  login: "@login",
  mfa: "@mfa",
} as const;

export type Tag = (typeof TAGS)[keyof typeof TAGS];
