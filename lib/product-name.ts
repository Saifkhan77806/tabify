/**
 * Key used to match a product across reports: uppercase, with all whitespace
 * (including &nbsp; from HTML reports) collapsed to single spaces.
 * "Azee  500", "AZEE 500" and "AZEE&nbsp;500" all map to "AZEE 500".
 * Safe to use on both client and server.
 */
export function normalizeProductName(name: string): string {
  return name.replace(/\s+/g, " ").trim().toUpperCase();
}
