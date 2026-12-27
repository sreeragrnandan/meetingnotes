// Step-by-step Ollama install guide: ollamaGuide() in the Ollama card of settings, ollamaSteps() also under Gemini errors (ollama-quick.js).
// kind: 'missing' (not installed / not running) | 'nomodel' (running, no model) | 'blocked' (403, origin not allowed)
import { h, copyText } from './util.js';
import { ORIGINS } from '../lib/firefox.js';

export const PULL = 'ollama pull llama3.2';
const BETTER = 'ollama pull qwen2.5:7b';
const OS_NAMES = { win: 'Windows', mac: 'macOS', linux: 'Linux' };

let os = detectOS(); // the user can switch tabs if detection is wrong

function detectOS() {
  const p = `${navigator.userAgentData?.platform || ''} ${navigator.platform || ''}`;
  return /win/i.test(p) ? 'win' : /mac/i.test(p) ? 'mac' : 'linux';
}

export const cmd = text => h('code', { class: 'cmd', text, title: 'Click to copy', onclick: e => copyText(text, e.currentTarget) });
const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener', text });

const TERMINAL = {
  win: ['Press the ', h('kbd', { text: 'Windows' }), ' key, type ', h('strong', { text: 'PowerShell' }), ' and press Enter.'],
  mac: ['Press ', h('kbd', { text: '⌘ Space' }), ', type ', h('strong', { text: 'Terminal' }), ' and press Enter.'],
  linux: ['Open a terminal.'],
};

const INSTALL = {
  win: () => [
    h('li', {}, link('https://ollama.com/download/windows', 'Download Ollama for Windows ↗'), ', run ', h('strong', { text: 'OllamaSetup.exe' }), ' and click ', h('strong', { text: 'Install' }), '.'),
    h('li', {}, 'Ollama starts by itself: look for the llama icon near the clock. Not there? Open ', h('strong', { text: 'Ollama' }), ' from the Start menu.'),
  ],
  mac: () => [
    h('li', {}, link('https://ollama.com/download/mac', 'Download Ollama for macOS ↗'), ', open the file and drag ', h('strong', { text: 'Ollama' }), ' into ', h('strong', { text: 'Applications' }), '.'),
    h('li', {}, 'Open Ollama from Applications and follow its short setup. A llama icon appears in the menu bar.'),
  ],
  linux: () => [
    h('li', {}, 'In a terminal, run ', cmd('curl -fsSL https://ollama.com/install.sh | sh'), ' (see ', link('https://ollama.com/download/linux', 'ollama.com ↗'), ').'),
    h('li', {}, 'It runs as a service. If it isn\'t running, start it with ', cmd('ollama serve'), '.'),
  ],
};

const ALLOW = {
  win: `setx OLLAMA_ORIGINS "${ORIGINS}"`,
  mac: `launchctl setenv OLLAMA_ORIGINS "${ORIGINS}"`,
  linux: `sudo systemctl edit ollama   # add: Environment="OLLAMA_ORIGINS=${ORIGINS}"`,
};
const RESTART = {
  win: 'Quit Ollama (right-click the llama icon near the clock → Quit) and open it again from the Start menu.',
  mac: 'Quit Ollama from the menu-bar icon and open it again.',
  linux: 'Run: sudo systemctl restart ollama',
};

/** Shown wherever Ollama is suggested, so nobody expects cloud speed from a small laptop. */
export const speedNote = () => h('p', {},
  h('strong', { text: 'Speed and quality depend heavily on your computer' }),
  ', because the AI runs completely offline on it once the model is downloaded. Long meetings are summarised in parts, so they take longer and can miss small details. On a computer with lower specs, we still suggest Gemini.');

/** Speed note, OS tabs, numbered steps and the model tip, as a list of elements. rerender() runs after the user picks another OS. */
export function ollamaSteps(kind, rerender) {
  const steps = [];
  if (kind === 'missing') steps.push(...INSTALL[os]());
  if (kind === 'blocked') {
    steps.push(
      h('li', {}, ...TERMINAL[os]),
      h('li', {}, 'Run ', cmd(ALLOW[os]), '. This lets browser extensions talk to Ollama.'),
      h('li', { text: RESTART[os] }));
  } else {
    steps.push(
      h('li', {}, 'Download an AI model (about 2 GB, one time). ', ...TERMINAL[os], ' Then paste and run ', cmd(PULL), '.'),
      h('li', {}, 'Wait until it says ', h('strong', { text: 'success' }), '. This page notices automatically.'));
  }

  return [
    speedNote(),
    h('div', { class: 'os-tabs', role: 'group', 'aria-label': 'Your computer' },
      Object.entries(OS_NAMES).map(([k, name]) => h('button', {
        type: 'button', class: 'link', text: name, 'aria-pressed': String(os === k), onclick: () => { os = k; rerender(); },
      }))),
    h('ol', { class: 'steps-sm' }, steps),
    kind !== 'blocked' && h('p', { class: 'hint' },
      'Tip: ', h('strong', { text: 'llama3.2' }), ' runs on most laptops (8 GB RAM). With 16 GB+ RAM, ', cmd(BETTER), ' writes better notes; pick it in the model list afterwards.'),
  ].filter(Boolean);
}

/** onCheck(button): re-test now. The settings card also re-checks automatically every few seconds. */
export function ollamaGuide(kind, { open = true, onToggle, onCheck, rerender }) {
  const title = { missing: 'Set up Ollama (free, about 5 minutes)', nomodel: 'One more step: download a model', blocked: 'Allow the extension to use Ollama' }[kind];
  return h('details', { class: 'guide', open, ontoggle: e => onToggle?.(e.currentTarget.open) },
    h('summary', { text: title }),
    h('div', { class: 'guide-body' },
      ollamaSteps(kind, rerender),
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', text: 'Check again', onclick: e => onCheck(e.currentTarget) }),
        h('span', { class: 'hint', text: "Don't want to install anything? Pick Gemini in the list instead." }))));
}
