/**
 * Shared helpers for all scenarios. k6 imports follow ES module syntax.
 * Each scenario reads BASE_URL + API_KEY from `__ENV` (set via `-e`).
 */
export const BASE = __ENV.BASE_URL || "http://localhost:3000/v1";
export const API_KEY = __ENV.API_KEY || "dev-only-api-key";

export const HEADERS = {
  "content-type": "application/json",
  authorization: `Bearer ${API_KEY}`,
};

export function tagged(name, extra = {}) {
  return { tags: { name, ...extra } };
}
