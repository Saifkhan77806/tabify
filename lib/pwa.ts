/** App identity and brand colour, shared by the manifest, metadata and install UI. */
export const APP_NAME = "Tabify — Sales Report Manager";
export const APP_SHORT_NAME = "Tabify";
export const APP_DESCRIPTION = "Upload, manage HSN codes, and export your sales data";
/** Brand colour (emerald, matches the app icon). Change here to rebrand the install UI. */
export const BRAND_COLOR = "#047857";
export const BACKGROUND_COLOR = "#ffffff";

/**
 * Inline script for <head>: catches the browser's install event
 * (`beforeinstallprompt`) even if it fires before any app JavaScript loads.
 * hooks/use-pwa-install.ts picks it up from window.__installPrompt.
 * Kept in a plain module so the server layout can import it as a string.
 */
export const captureInstallPromptScript = `
window.__installPrompt = null;
window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault();
  window.__installPrompt = e;
});`;
