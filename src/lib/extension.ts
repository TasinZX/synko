/**
 * Where users download the Synko browser extension.
 *
 * Default serves the packaged extension from our own site (public/synko-extension.zip).
 * To host on Google Drive instead, set NEXT_PUBLIC_EXTENSION_URL to a direct-download
 * Drive link, e.g. https://drive.google.com/uc?export=download&id=FILE_ID
 */
export const EXTENSION_DOWNLOAD_URL =
  process.env.NEXT_PUBLIC_EXTENSION_URL || "/synko-extension.zip";

// Current packaged extension version. Keep in sync with extension/manifest.json.
export const EXTENSION_VERSION = "5.0.0";

// Steps shown to users for manually loading the unpacked extension in Chrome.
export const EXTENSION_INSTALL_STEPS = [
  "Download the extension and unzip the folder",
  "Open chrome://extensions in Chrome",
  "Enable Developer mode (top-right toggle)",
  "Click Load unpacked and select the unzipped folder",
  "Open the Synko extension and sign in with this account",
];
