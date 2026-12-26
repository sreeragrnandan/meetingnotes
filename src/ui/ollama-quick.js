// "Use a local model with Ollama instead": shown under an error when Gemini isn't available.
// Checks Ollama itself: shows only the steps still missing (install, model), or a Retry button when it's ready.
import { getSettings, setSettings } from '../lib/storage.js';
import { isGeminiError } from '../lib/providers/gemini.js';
import { listModels } from '../lib/providers/ollama.js';
import { ollamaSteps, speedNote } from './ollama-setup.js';
import { h } from './util.js';

const INTRO = {
  missing: "Ollama is a free app that runs AI models on your own computer, so there's no key and no usage limit. You set it up once.",
  nomodel: 'Ollama is running. It just needs an AI model.',
  blocked: 'Ollama is running, but it blocked this extension. The steps below allow it.',
};

let open = true; // stays collapsed across redraws once the user collapses it

/** The guide if this error came from Gemini, else null. onReady() runs once Ollama is the engine (e.g. write the notes again). */
export function ollamaQuickSetup(error, onReady) {
  if (!isGeminiError(error)) return null;
  const body = h('div', { class: 'guide-body' }, h('div', { class: 'status' }, h('span', { class: 'spinner sm' }), 'Checking Ollama…'));
  const el = h('details', { class: 'guide quick', open, ontoggle: e => (open = e.currentTarget.open) },
    h('summary', { text: 'Or use a local model with Ollama (free, runs on your computer)' }),
    body);
  let shown = null; // state on screen: 'missing' | 'nomodel' | 'blocked' | 'ready'

  const showSteps = () => body.replaceChildren(
    h('p', { text: INTRO[shown] }),
    ...ollamaSteps(shown, showSteps),
    privacyHint());

  // Re-checks every 4 s until Ollama is ready, so it notices the install and the model download by itself.
  async function check() {
    const { ollamaUrl, ollamaModel } = await getSettings();
    let next, models = [];
    try {
      models = await listModels(ollamaUrl);
      next = models.length ? 'ready' : 'nomodel';
    } catch (err) {
      next = /403/.test(err.message) ? 'blocked' : 'missing';
    }
    if (next !== 'ready') setTimeout(() => el.isConnected && check(), 4000);
    if (next === shown) return; // redraw only on change, so polling never disturbs the user
    shown = next;
    if (next === 'ready') body.replaceChildren(ready(models, ollamaModel, onReady));
    else showSteps();
  }

  check();
  return el;
}

const privacyHint = () => h('p', { class: 'hint', text: 'With Ollama, transcripts stay on your computer. This makes Ollama your AI engine; you can switch back in Settings.' });

// Ollama is running and has a model: nothing to set up, just switch.
function ready(models, saved, onReady) {
  const select = h('select', { 'aria-label': 'Ollama model' },
    models.map(m => h('option', { value: m, text: m, selected: m === saved })));

  async function retry(e) {
    e.currentTarget.disabled = true;
    await setSettings({ provider: 'ollama', ollamaModel: select.value });
    onReady();
  }

  return h('div', { class: 'guide-body' },
    h('div', { class: 'status' }, h('span', { class: 'dot ok' }), 'Ollama is ready · model', select),
    speedNote(),
    h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', text: 'Retry with Ollama', onclick: retry })),
    privacyHint());
}
