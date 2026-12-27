// "Quick setup: use Gemini instead": shown under an error when Ollama isn't usable. Saves the key, switches the engine, retries.
import { getGeminiKey, setGeminiKey, setSettings } from '../lib/storage.js';
import { verifyKey, KEY_URL } from '../lib/providers/gemini.js';
import { isSetupError } from '../lib/providers/ollama.js';
import { askCloud, cloudAllowed, inFirefoxPopup, CLOUD_REFUSED } from '../lib/firefox.js';
import { h, openHistory } from './util.js';

let open = true; // stays collapsed across redraws once the user collapses it

const b = text => h('strong', { text });

/** The guide if this error means Ollama isn't usable, else null. onReady() runs once Gemini is on (e.g. write the notes again). */
export function geminiQuickSetup(error, onReady) {
  if (!isSetupError(error)) return null;
  const body = h('div', { class: 'guide-body' }, keyForm(onReady));
  getGeminiKey().then(async key => {
    if (inFirefoxPopup && !(await cloudAllowed())) body.replaceChildren(onBoard());
    else if (key) body.replaceChildren(savedKey(onReady));
  });
  return h('details', { class: 'guide quick', open, ontoggle: e => (open = e.currentTarget.open) },
    h('summary', { text: 'Quick setup: use a free Gemini key instead (about a minute)' }),
    body);
}

const privacyHint = () => h('p', { class: 'hint', text: 'Gemini runs in Google\'s cloud: transcripts are sent to Google, and on the free tier Google may use them to improve its products. To keep everything on your computer, set up Ollama in Settings → AI engine.' });

async function switchToGemini(onReady) {
  await setSettings({ provider: 'gemini' });
  onReady();
}

// Firefox popup: the same guide on Your board, which stays open while Firefox asks for permission.
const onBoard = () => h('div', { class: 'guide-body' },
  h('div', { class: 'row' },
    h('button', { class: 'btn primary', type: 'button', text: 'Set up Gemini on your board →', onclick: () => openHistory().then(() => close()) })),
  privacyHint());

// A key was added earlier: nothing to set up, just switch.
function savedKey(onReady) {
  const err = h('p', { class: 'err' });
  async function retry(e) {
    const btn = e.currentTarget;
    if (!(await askCloud())) return (err.textContent = CLOUD_REFUSED);
    btn.disabled = true;
    switchToGemini(onReady);
  }
  return h('div', { class: 'guide-body' },
    h('p', { text: 'You already have a Gemini key saved.' }),
    h('div', { class: 'row' },
      h('button', { class: 'btn primary', type: 'button', text: 'Retry with Gemini', onclick: retry })),
    err,
    privacyHint());
}

function keyForm(onReady) {
  const input = h('input', { class: 'input', type: 'password', placeholder: 'Paste your API key', 'aria-label': 'Gemini API key', autocomplete: 'off', spellcheck: false });
  const err = h('p', { class: 'err' });
  const save = h('button', { class: 'btn primary', type: 'submit', text: 'Save and retry' });

  async function submit(e) {
    e.preventDefault();
    const key = input.value.trim();
    if (!key) return (err.textContent = 'Paste your API key first.');
    if (!(await askCloud())) return (err.textContent = CLOUD_REFUSED);
    save.disabled = true;
    save.textContent = 'Checking…';
    err.textContent = '';
    if (await verifyKey(key).catch(() => false)) {
      await setGeminiKey(key);
      return switchToGemini(onReady);
    }
    save.disabled = false;
    save.textContent = 'Save and retry';
    err.textContent = "That key didn't work. Make sure you copied all of it and that you're online.";
  }

  return h('form', { class: 'guide-body', onsubmit: submit },
    h('ol', { class: 'steps-sm' },
      h('li', {}, h('a', { href: KEY_URL, target: '_blank', rel: 'noopener', text: 'Open Google AI Studio ↗' }), ' and sign in with your Google account.'),
      h('li', {}, 'First time there? Google may show its own short setup. Click ', b('Skip'), ' if you see it. Otherwise read their notice, tick the box to acknowledge it, and click ', b('Next'), '.'),
      h('li', {}, 'Click ', b('Create API key'), '. Any name is fine. Under project, pick ', b('Default Gemini Project'), ', or choose ', b('Create project'), ' to make a new one. Then create the key.'),
      h('li', { text: 'Copy the key and paste it here:' })),
    h('div', { class: 'key-row' }, input, save),
    err,
    h('p', { class: 'hint', text: '🔒 The key is stored only in this browser.' }),
    privacyHint());
}
