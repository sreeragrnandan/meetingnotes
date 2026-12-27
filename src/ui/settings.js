// Settings panel, mounted by both the popup and the history page: mountSettings(containerEl).
import { getSettings, setSettings, getGeminiKey, setGeminiKey, getClaudeKey, setClaudeKey } from '../lib/storage.js';
import { listModels } from '../lib/providers/ollama.js';
import { verifyKey as verifyGemini, KEY_URL as GEMINI_KEY_URL } from '../lib/providers/gemini.js';
import { verifyKey as verifyClaude, KEY_URL as CLAUDE_KEY_URL, DEFAULT_MODEL as CLAUDE_MODEL } from '../lib/providers/claude.js';
import { STYLES } from '../lib/prompt.js';
import { askCloud, cloudAllowed, inFirefoxPopup, CLOUD_REFUSED } from '../lib/firefox.js';
import { h, openHistory } from './util.js';
import { ollamaGuide } from './ollama-setup.js';
import { aboutBody } from './brand.js';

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
const AWAIT_KEY = 'mn:awaitKey'; // engine whose key page the user opened; reopening resumes that key dialog
const ENGINES = {
  gemini: ['Gemini', 'Google cloud, fastest, free key'],
  ollama: ['Ollama', 'on your computer, free & private'],
  claude: ['Claude', 'Anthropic cloud, pay-as-you-go key'],
};
// Cloud engines that need an API key: what the key dialog says and how it checks/saves the key.
const KEYS = {
  gemini: {
    name: 'Gemini', url: GEMINI_KEY_URL, site: 'Open Google AI Studio ↗', create: 'Create API key',
    intro: 'Gemini needs a free API key from Google AI Studio. It takes about a minute.',
    privacy: 'Transcripts are sent to Google to write the notes.',
    verify: verifyGemini, save: setGeminiKey,
  },
  claude: {
    name: 'Claude', url: CLAUDE_KEY_URL, site: 'Open the Claude Console ↗', create: 'Create Key',
    intro: "Claude needs an API key from the Claude Console. It's pay-as-you-go: roughly 10–20¢ for an hour-long meeting with the default model.",
    privacy: 'Transcripts are sent to Anthropic to write the notes. Usage is billed to your Anthropic account.',
    verify: verifyClaude, save: setClaudeKey,
  },
};

const dot = kind => h('span', { class: 'dot ' + kind });
const hint = text => h('p', { class: 'hint', text });

/** "Meeting Notes is free. If it saves you time, you can" … ☕ buy me a coffee." as one sentence with an inline link. The popup shows it under its header instead of in settings. */
export const supportLine = (extraClass = '') =>
  h('p', { class: 'support ' + extraClass },
    'Meeting Notes is free. If it saves you time, you can ',
    magnetic(h('a', { class: 'coffee', href: DONATE_URL, target: '_blank', rel: 'noopener' }, h('span', { text: '☕ buy me a coffee' }))));

/** Wraps el in a slightly larger area; while the pointer is inside, el leans toward it and its label a bit further. */
function magnetic(el) {
  const area = h('span', { class: 'magnet' }, el);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return area;
  const move = (x, y) => {
    el.style.transform = x || y ? `translate(${x}px, ${y}px)` : '';
    el.firstChild.style.transform = x || y ? `translate(${x * 0.4}px, ${y * 0.4}px)` : '';
  };
  const clamp = (v, max) => Math.max(-max, Math.min(max, v));
  area.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.classList.add('pulling');
    move(clamp((e.clientX - r.left - r.width / 2) * 0.25, 6), clamp((e.clientY - r.top - r.height / 2) * 0.35, 4));
  });
  area.addEventListener('pointerleave', () => { el.classList.remove('pulling'); move(0, 0); }); // springs back
  return area;
}

export async function mountSettings(root, { support = true } = {}) {
  let s = await getSettings();
  const hasKey = { gemini: !!(await getGeminiKey()), claude: !!(await getClaudeKey()) };
  let allowed = await cloudAllowed(); // Firefox: has the user agreed to send meeting text to a cloud engine?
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
        h('div', { class: 'engines', role: 'radiogroup', 'aria-label': 'AI engine' },
          Object.keys(ENGINES).map(v => v !== s.provider ? pickCard(v) : v === 'ollama' ? ollamaCard() : cloudCard(v)))),
      personalize(),
      privacy(),
      advanced(),
      group('about', 'About', aboutBody()));
  }

  // Both engines stay visible: the picked one is a full card, the other a one-line choice.
  const engineHead = (value, on) => h('div', { class: 'engine-head' },
    h('span', { class: 'pick-title' }, h('span', { class: 'radio' + (on ? ' on' : '') }),
      h('strong', { text: ENGINES[value][0] }), h('span', { class: 'muted', text: ' · ' + ENGINES[value][1] })));
  const pickCard = value => h('button', {
    type: 'button', class: 'engine pick', role: 'radio', 'aria-checked': 'false', onclick: () => pickEngine(value),
  }, engineHead(value, false));

  async function pickEngine(value) {
    if (value === s.provider) return;
    if (KEYS[value] && !allowed && inFirefoxPopup) return continueOnBoard(value);
    if (KEYS[value] && !(hasKey[value] ? await allow() : await askKey(value))) return;
    update({ provider: value });
  }

  // Shows status + the install guide until Ollama is ready; re-checks every 4 s so it notices the install by itself.
  function ollamaCard() {
    const status = h('div', { class: 'status' }, h('span', { class: 'spinner sm' }), 'Checking Ollama…');
    const guideSlot = h('div');
    const card = h('div', { class: 'engine active' },
      engineHead('ollama', true),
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

  // Firefox's own consent prompt (Chrome has none). Must run first in a click handler.
  async function allow() {
    if (inFirefoxPopup && !allowed) return continueOnBoard(s.provider);
    allowed = await askCloud();
    render();
    return allowed;
  }

  // Opens the board's settings; without a key, its key dialog opens too (see AWAIT_KEY below).
  async function continueOnBoard(value) {
    if (!hasKey[value]) localStorage.setItem(AWAIT_KEY, value);
    await openHistory('settings');
    close();
  }

  // Gemini or Claude: key status with Change / Remove.
  function cloudCard(value) {
    return h('div', { class: 'engine active' },
      engineHead(value, true),
      h('div', { class: 'status' }, dot('ok'), 'API key saved ·',
        h('button', { type: 'button', class: 'link', text: 'Change', onclick: () => askKey(value) }), '·',
        h('button', { type: 'button', class: 'link', text: 'Remove', onclick: () => removeKey(value) })),
      !allowed && h('p', { class: 'err', text: CLOUD_REFUSED }),
      !allowed && h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', text: 'Allow', onclick: allow })),
      hint(KEYS[value].privacy));
  }

  async function askKey(value) {
    const ok = await keyDialog(value).open();
    if (ok) { hasKey[value] = true; allowed = true; render(); }
    return ok;
  }

  async function removeKey(value) {
    await KEYS[value].save('');
    hasKey[value] = false;
    if (s.provider === value) await update({ provider: 'ollama' });
    else render();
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
      }),
      field('Claude model', s.claudeModel, {
        placeholder: CLAUDE_MODEL,
        hint: 'e.g. claude-sonnet-5-5 or claude-haiku-5-5 cost less per meeting.',
        save: v => { update({ claudeModel: v || CLAUDE_MODEL }); },
      }));
  }

  render();

  // Engine or key changed elsewhere (Gemini quick setup under an error, another window): show it here too.
  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area !== 'local' || !root.isConnected || !(changes.settings || changes.geminiKey || changes.claudeKey)) return;
    const next = await getSettings();
    const gemini = !!(await getGeminiKey()), claude = !!(await getClaudeKey());
    if (next.provider === s.provider && gemini === hasKey.gemini && claude === hasKey.claude) return;
    s = next;
    Object.assign(hasKey, { gemini, claude });
    allowed = await cloudAllowed();
    render();
  });

  // User went to get a key and came back: continue where they left off ('1' = older builds, Gemini).
  const waiting = { 1: 'gemini' }[localStorage.getItem(AWAIT_KEY)] || localStorage.getItem(AWAIT_KEY);
  if (KEYS[waiting] && !hasKey[waiting]) {
    localStorage.removeItem(AWAIT_KEY);
    if (await askKey(waiting)) update({ provider: waiting });
  }
}

/* ---------- API key dialog (one per engine per page) ---------- */
const dialogs = {};

function keyDialog(kind) {
  if (dialogs[kind]) return dialogs[kind];
  const k = KEYS[kind];
  let resolve = () => {};
  const input = h('input', { class: 'input', type: 'password', placeholder: 'Paste your API key', autocomplete: 'off', spellcheck: false });
  const err = h('p', { class: 'err' });
  const save = h('button', { class: 'btn primary', type: 'submit', text: 'Save key' });
  const el = h('dialog', { class: 'dialog' },
    h('form', { onsubmit: submit },
      h('h2', { text: 'Connect ' + k.name }),
      h('p', { class: 'muted', text: k.intro }),
      h('ol', {},
        h('li', {},
          h('a', { href: k.url, target: '_blank', rel: 'noopener', text: k.site, onclick: () => localStorage.setItem(AWAIT_KEY, kind) }),
          ' and click ', h('strong', { text: k.create }), '.'),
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
    if (!(await askCloud())) return (err.textContent = CLOUD_REFUSED);
    save.disabled = true;
    save.textContent = 'Checking…';
    err.textContent = '';
    const ok = await k.verify(key).catch(() => false);
    save.disabled = false;
    save.textContent = 'Save key';
    if (!ok) return (err.textContent = "That key didn't work. Make sure you copied all of it.");
    await k.save(key);
    el.close('ok');
  }

  return (dialogs[kind] = {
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
