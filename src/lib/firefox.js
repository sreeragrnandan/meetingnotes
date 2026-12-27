// Everything that differs in Firefox. One codebase: Chrome runs the same files, and here isFirefox is just false.
// The Firefox manifest is made by store/package-firefox.ps1 from manifest.json + store/firefox/manifest.json.
export const isFirefox = chrome.runtime.getURL('').startsWith('moz-extension:');

/** What Ollama's OLLAMA_ORIGINS setting must allow for this browser's extensions. */
export const ORIGINS = isFirefox ? 'moz-extension://*' : 'chrome-extension://*';

// Mozilla's rule: personal data may leave the computer only after the user agrees in Firefox's own prompt.
// Only Gemini and Claude send any (transcripts, with speaker names). Same list as in store/firefox/manifest.json.
const CLOUD_DATA = { data_collection: ['personalCommunications', 'websiteContent', 'personallyIdentifyingInfo'] };

/** Has the user agreed to send meeting text to a cloud engine? Always true in Chrome, which has no such prompt. */
export const cloudAllowed = async () => !isFirefox || chrome.permissions.contains(CLOUD_DATA);

/** Shows Firefox's prompt if needed -> true if allowed. Call it first in a click/submit handler: Firefox refuses it after an await. */
export const askCloud = async () => !isFirefox || chrome.permissions.request(CLOUD_DATA);

/** Answering that prompt closes the toolbar popup (and loses a pasted key), so from there cloud setup continues on Your board. */
export const inFirefoxPopup = isFirefox && location.pathname.endsWith('/popup.html');

export const CLOUD_REFUSED = 'Firefox needs your permission to send meeting text to this AI. Allow it, or pick Ollama to keep everything on your computer.';
