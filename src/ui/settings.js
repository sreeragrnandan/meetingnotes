// Settings panel, mounted by both the popup and the history page: mountSettings(containerEl).
import { getSettings, setSettings, getGeminiKey, setGeminiKey } from '../lib/storage.js';
import { listModels } from '../lib/providers/ollama.js';
import { verifyKey, KEY_URL } from '../lib/providers/gemini.js';
import { status as chromeStatus, download as chromeDownload, APPROX_BYTES } from '../lib/providers/chrome.js';
import { STYLES } from '../lib/prompt.js';
import { h } from './util.js';
import { ollamaGuide } from './ollama-setup.js';

const MODES = [['always', 'Always'], ['ask', 'Ask each time'], ['off', 'Off']];
const MODE_HINT = {
  always: 'Every meeting is captured automatically. Let others know you take AI notes.',
  ask: "You'll get a notification when each meeting starts (or answer from this popup).",
  off: 'Paused. Nothing is captured.',
};
const AUTO_HINT = {
  true: 'When a meeting ends, AI writes notes and a title based on what was discussed.',
  false: 'Only the transcript is saved; nothing is sent to an AI. Click "Write notes" on a meeting whenever you want notes.',
};
const DONATE_URL = 'https://buymeacoffee.com/sreeragrnandan';
const AWAIT_KEY = 'mn:awaitKey'; // set when the user leaves to get a key; reopening resumes the dialog

const WHERE = [['device', 'On device'], ['cloud', 'Cloud']];
const WHERE_HINT = {
  device: 'Free and private. Meetings never leave this computer.',
  cloud: 'Faster, with better notes for long or non-English meetings. Transcripts are sent to Google.',
};
const CHROME_NEEDS = 'It needs Windows 10/11, macOS 13+, Linux or a Chromebook Plus, 22 GB of free disk space, ' +
  'and a graphics card with more than 4 GB of memory (or 16 GB of RAM).';
const CHROME_LANGS = 'Works offline. Best for meetings in English, Spanish, Japanese, German or French; ' +
  'for other languages or very long meetings, Gemini writes better notes.';

const dot = kind => h('span', { class: 'dot ' + kind });
const hint = text => h('p', { class: 'hint', text });
const gb = n => `${+(n / 1e9).toFixed(1)} GB`;

/** "Meeting Notes is free… ☕ Buy me a coffee". The popup shows it under its header instead of in settings. */
export const supportLine = (extraClass = '') =>
  h('p', { class: 'support ' + extraClass }, 'Meeting Notes is free. Enjoying it? ',
    h('a', { href: DONATE_URL, target: '_blank', rel: 'noopener', text: '☕ Buy me a coffee' }));

export async function mountSettings(root, { support = true } = {}) {
  let s = await getSettings();
  let hasKey = !!(await getGeminiKey());
  const openGroups = {};

  const update = async patch => { s = await setSettings(patch); render(); };

  function render() {
    root.classList.add('settings');
    root.replaceChildren(
      ...(support ? [supportLine()] : []),
      h('div', { class: 'field' },
        h('div', { class: 'label', text: 'Take notes' }),
        h('div', { class: 'seg', role: 'group', 'aria-label': 'When to take notes' },
          MODES.map(([value, label]) => h('button', {
            type: 'button', text: label, 'aria-pressed': String(s.mode === value), onclick: () => update({ mode: value }),
          }))),
        h('p', { class: 'hint', text: MODE_HINT[s.mode] }),
        h('div', { class: 'engine' },
          h('label', { class: 'engine-head' },
            h('span', {}, h('strong', { text: 'Always prepare notes' })),
            h('input', {
              type: 'checkbox', class: 'switch', role: 'switch', checked: s.autoNotes,
              onchange: e => update({ autoNotes: e.target.checked }),
            })),
          h('p', { class: 'hint', text: AUTO_HINT[s.autoNotes] }))),
      h('div', { class: 'field' },
        h('div', { class: 'label', text: 'AI engine' }),
        h('div', { class: 'seg', role: 'group', 'aria-label': 'Where AI runs' },
          WHERE.map(([value, label]) => h('button', {
            type: 'button', text: label, 'aria-pressed': String(where() === value),
            onclick: () => pickEngine(value === 'cloud' ? 'gemini' : localEngine()),
          }))),
        hint(WHERE_HINT[where()]),
        s.provider === 'chrome' ? chromeCard() : s.provider === 'gemini' ? geminiCard() : ollamaCard()),
      personalize(),
      privacy(),
      advanced());
  }

  // Two choices in the UI: On device (Chrome AI or Ollama, switchable inside the card) and Cloud (Gemini).
  const where = () => (s.provider === 'gemini' ? 'cloud' : 'device');
  const localEngine = () => s.localEngine || (globalThis.LanguageModel ? 'chrome' : 'ollama');
  const switchTo = (value, label) => h('button', { type: 'button', class: 'link', text: label, onclick: () => pickEngine(value) });

  async function pickEngine(value) {
    if (value === s.provider) return;
    if (value === 'gemini' && !hasKey && !(await askKey())) return;
    update({ provider: value, ...(value === 'gemini' ? {} : { localEngine: value }) });
  }

  // Chrome's on-device model: why it can't run, a one-click download with progress, or ready.
  // Re-checks every 4 s while downloading so it notices completion by itself.
  function chromeCard() {
    const status = h('div', { class: 'status' }, h('span', { class: 'spinner sm' }), 'Checking Chrome AI…');
    const extra = h('div', { class: 'stack' });
    const card = h('div', { class: 'engine active' },
      h('div', { class: 'engine-head' },
        h('span', {}, h('strong', { text: 'Chrome AI' }), h('span', { class: 'muted', text: ' · built into Chrome' })),
        switchTo('ollama', 'Use Ollama instead')),
      status,
      extra);
    // A determinate bar once Chrome reports progress; until then the native indeterminate animation.
    const bar = h('progress', { class: 'bar', max: 100, 'aria-label': 'AI model download' });
    let kind = null;    // see chromeStatus()
    let pct = -1;       // download progress 0–100; -1 = not known yet
    let bytes = null;   // { loaded, total } when Chrome reports real sizes
    let error = '';
    let busy = false;   // this page is attached to the download: ignore stale 'downloadable' answers
    let canJoin = true; // attaching to a download started elsewhere failed once: don't retry
    let timer = 0;

    async function check() {
      clearTimeout(timer);
      const next = await chromeStatus();
      if (next === 'downloadable' || next === 'downloading') timer = setTimeout(() => card.isConnected && check(), 4000);
      // Redraw only on change; while attached to a download, ignore stale 'downloadable' answers.
      if (next !== kind && !(busy && next !== 'available')) { kind = next; draw(); }
      // Draw first: follow() sets busy, which would block the redraw above.
      if (next === 'downloading' && !busy && canJoin) follow(true); // started earlier (or by Chrome): get its progress
    }

    function draw() {
      if (kind === 'missing') {
        status.replaceChildren(dot('err'), 'This Chrome has no built-in AI.');
        extra.replaceChildren(hint('Update Chrome (Menu → Help → About Google Chrome), use Ollama instead, or pick Cloud.'));
      } else if (kind === 'unavailable') {
        status.replaceChildren(dot('err'), "This computer can't run Chrome's built-in AI.");
        extra.replaceChildren(hint(CHROME_NEEDS + ' Use Ollama instead, or pick Cloud.'));
      } else if (kind === 'downloadable') {
        status.replaceChildren(dot('warn'), 'Needs a one-time download.');
        extra.replaceChildren(...[
          h('button', { type: 'button', class: 'btn primary', text: 'Download AI model', onclick: () => follow(false) }),
          hint(`Chrome downloads the model once (about ${gb(APPROX_BYTES)}, best on Wi-Fi). After that it works offline.`),
          error && h('p', { class: 'err', text: error }),
        ].filter(Boolean));
      } else if (kind === 'downloading') {
        const size = bytes ? `${gb(bytes.loaded)} of ${gb(bytes.total)}` : `~${gb(pct / 100 * APPROX_BYTES)} of ~${gb(APPROX_BYTES)}`;
        status.replaceChildren(pct >= 0 ? `Downloading the AI model… ${pct}% · ${size}` : 'Downloading the AI model…');
        if (pct >= 0) bar.value = pct;
        else bar.removeAttribute('value');
        extra.replaceChildren(bar, hint('You can close this. Chrome keeps downloading in the background.'));
      } else {
        status.replaceChildren(dot('ok'), 'Ready · runs on this computer');
        extra.replaceChildren(hint(CHROME_LANGS));
      }
    }

    // Starts the download (button click) or attaches to one already running (join), reporting progress.
    async function follow(join) {
      busy = true;
      if (!join) { kind = 'downloading'; error = ''; pct = 0; draw(); }
      try {
        await chromeDownload((p, b) => {
          pct = Math.min(100, Math.round(p * 100));
          bytes = b;
          if (kind === 'downloading') draw();
        });
      } catch (err) {
        if (join) canJoin = false; // keep the indeterminate bar and the 4 s re-check
        else { error = `The download didn't start (${err?.message || err}). Try again.`; kind = null; }
      }
      busy = false;
      check();
    }

    check();
    return card;
  }

  // Shows status + the install guide until Ollama is ready; re-checks every 4 s so it notices the install by itself.
  function ollamaCard() {
    const status = h('div', { class: 'status' }, h('span', { class: 'spinner sm' }), 'Checking Ollama…');
    const guideSlot = h('div');
    const card = h('div', { class: 'engine active' },
      h('div', { class: 'engine-head' },
        h('span', {}, h('strong', { text: 'Ollama' }), h('span', { class: 'muted', text: ' · free app, more models' })),
        switchTo('chrome', 'Use Chrome AI instead')),
      status,
      guideSlot);
    let kind = null; // '' ready | 'missing' | 'nomodel' | 'blocked'
    let timer = 0;

    const showGuide = () => guideSlot.replaceChildren(...(kind ? [ollamaGuide(kind, {
      open: openGroups.ollamaGuide ?? true,
      onToggle: v => (openGroups.ollamaGuide = v),
      onCheck: btn => { btn.disabled = true; btn.textContent = 'Checking…'; check(true); },
      rerender: showGuide,
    })] : []));

    async function check(force = false) {
      clearTimeout(timer);
      let next, models = [];
      try {
        models = await listModels(s.ollamaUrl);
        next = models.length ? '' : 'nomodel';
      } catch (err) {
        next = /403/.test(err.message) ? 'blocked' : 'missing';
      }
      if (next) timer = setTimeout(() => card.isConnected && check(), 4000);
      if (next === kind && !force) return; // redraw only on change, so polling never disturbs the user
      kind = next;
      if (kind === 'missing') status.replaceChildren(dot('err'), "Ollama isn't installed or isn't running.");
      else if (kind === 'blocked') status.replaceChildren(dot('err'), 'Ollama is running but blocked this extension.');
      else if (kind === 'nomodel') status.replaceChildren(dot('warn'), 'Ollama is running, but has no AI model yet.');
      else {
        const current = models.includes(s.ollamaModel) ? s.ollamaModel : models[0];
        status.replaceChildren(dot('ok'), 'Running · model',
          h('select', { 'aria-label': 'Ollama model', onchange: e => update({ ollamaModel: e.target.value }) },
            models.map(m => h('option', { value: m, text: m, selected: m === current }))));
      }
      showGuide();
    }

    check();
    return card;
  }

  function geminiCard() {
    return h('div', { class: 'engine active' },
      h('div', { class: 'engine-head' },
        h('span', {}, h('strong', { text: 'Gemini' }), h('span', { class: 'muted', text: ' · free key from Google AI Studio' }))),
      h('div', { class: 'status' }, dot('ok'), 'API key saved ·',
        h('button', { type: 'button', class: 'link', text: 'Change', onclick: () => askKey() }), '·',
        h('button', { type: 'button', class: 'link', text: 'Remove', onclick: removeKey })));
  }

  async function askKey() {
    const ok = await keyDialog().open();
    if (ok) { hasKey = true; render(); }
    return ok;
  }

  async function removeKey() {
    await setGeminiKey('');
    hasKey = false;
    await update({ provider: localEngine() });
  }

  // Collapsible groups keep the popup short; open state survives re-renders.
  function group(key, title, ...fields) {
    return h('details', { class: 'advanced', open: !!openGroups[key], ontoggle: e => (openGroups[key] = e.currentTarget.open) },
      h('summary', { text: title }), ...fields);
  }

  // A labelled input/textarea/select saved on change. save(value) may return an error message.
  function field(label, value, { placeholder = '', hint = '', multiline = false, options = null, save }) {
    const err = h('span', { class: 'err' });
    const onchange = e => { err.textContent = save(e.target.value.trim()) || ''; };
    const control = options
      ? h('select', { class: 'input', onchange }, options.map(([v, text]) => h('option', { value: v, text, selected: String(v) === String(value) })))
      : h(multiline ? 'textarea' : 'input', { class: 'input' + (multiline ? ' area' : ''), value, placeholder, spellcheck: false, onchange });
    return h('label', {}, label, control, hint && h('span', { class: 'hint', text: hint }), err);
  }

  function personalize() {
    return group('personal', 'Personalize notes',
      field('Note style', s.style, {
        options: Object.entries(STYLES).map(([k, v]) => [k, v.label]),
        save: v => { update({ style: v }); },
      }),
      field('Your name in meetings', s.myNames, {
        placeholder: 'e.g. Alex Kumar, Alex',
        hint: 'Used by "Assess my contribution". Meet already shows you as "You". Separate several with commas.',
        save: v => { update({ myNames: v }); },
      }),
      field('Glossary', s.glossary, {
        multiline: true,
        placeholder: 'e.g. MinKYB, KYB, onboarding API, Priya',
        hint: 'Names and terms captions get wrong. The AI will use these spellings.',
        save: v => { update({ glossary: v }); },
      }),
      field('Custom instructions', s.instructions, {
        multiline: true,
        placeholder: 'e.g. Always list ticket numbers. Keep it under 200 words.',
        save: v => { update({ instructions: v }); },
      }));
  }

  function privacy() {
    return group('privacy', 'Privacy',
      field('Never capture meetings named', s.skipWords, {
        placeholder: 'e.g. 1:1, HR, Interview',
        hint: 'Comma-separated. Matches anywhere in the meeting name.',
        save: v => { update({ skipWords: v }); },
      }),
      field('Delete transcripts after', s.transcriptDays, {
        options: [[0, 'Never'], [7, '7 days'], [30, '30 days'], [90, '90 days']],
        hint: 'Notes are kept; only the raw transcript is deleted.',
        save: v => { update({ transcriptDays: Number(v) }); },
      }));
  }

  function advanced() {
    return group('advanced', 'Advanced',
      field('Ollama address', s.ollamaUrl, {
        placeholder: 'http://localhost:11434',
        save: v => {
          if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?\/?$/.test(v)) return 'Must be http://localhost:<port> (local only, for privacy).';
          update({ ollamaUrl: v.replace(/\/$/, '') });
        },
      }),
      field('Gemini model', s.geminiModel, {
        placeholder: 'gemini-flash-latest',
        save: v => { update({ geminiModel: v.replace(/^models\//, '') || 'gemini-flash-latest' }); },
      }));
  }

  render();

  // User went to AI Studio for a key and came back: continue where they left off.
  if (!hasKey && localStorage.getItem(AWAIT_KEY)) {
    localStorage.removeItem(AWAIT_KEY);
    if (await askKey()) update({ provider: 'gemini' });
  }
}

/* ---------- Gemini key dialog (one per page) ---------- */
let dialog = null;

function keyDialog() {
  if (dialog) return dialog;
  let resolve = () => {};
  const input = h('input', { class: 'input', type: 'password', placeholder: 'Paste your API key', autocomplete: 'off', spellcheck: false });
  const err = h('p', { class: 'err' });
  const save = h('button', { class: 'btn primary', type: 'submit', text: 'Save key' });
  const el = h('dialog', { class: 'dialog' },
    h('form', { onsubmit: submit },
      h('h2', { text: 'Connect Gemini' }),
      h('p', { class: 'muted', text: 'Gemini needs a free API key from Google AI Studio. It takes about a minute.' }),
      h('ol', {},
        h('li', {},
          h('a', { href: KEY_URL, target: '_blank', rel: 'noopener', text: 'Open Google AI Studio ↗', onclick: () => localStorage.setItem(AWAIT_KEY, '1') }),
          ' and click ', h('strong', { text: 'Create API key' }), '.'),
        h('li', { text: 'Copy the key and paste it here:' })),
      input,
      err,
      h('p', { class: 'hint', text: '🔒 Stored only in this browser. Never synced or shared.' }),
      h('footer', {},
        h('button', { class: 'btn', type: 'button', text: 'Cancel', onclick: () => el.close() }),
        save)));
  el.addEventListener('close', () => {
    if (el.returnValue === 'ok') localStorage.removeItem(AWAIT_KEY);
    resolve(el.returnValue === 'ok');
  });
  document.body.append(el);

  async function submit(e) {
    e.preventDefault();
    const key = input.value.trim();
    if (!key) return (err.textContent = 'Paste your API key first.');
    save.disabled = true;
    save.textContent = 'Checking…';
    err.textContent = '';
    const ok = await verifyKey(key).catch(() => false);
    save.disabled = false;
    save.textContent = 'Save key';
    if (!ok) return (err.textContent = "That key didn't work. Make sure you copied all of it.");
    await setGeminiKey(key);
    el.close('ok');
  }

  return (dialog = {
    open: () => new Promise(r => {
      resolve = r;
      input.value = '';
      err.textContent = '';
      el.returnValue = '';
      el.showModal();
      input.focus();
    }),
  });
}
