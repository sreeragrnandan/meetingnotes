// AI search results ("#ask" route of Your board, the history page). Search logic lives in lib/ask.js.
import { askNotes } from '../lib/ask.js';
import { getSettings } from '../lib/storage.js';
import { renderMarkdown } from '../lib/markdown.js';
import { h, fmtDate } from '../ui/util.js';
import { quickSetup } from '../ui/quick-setup.js';
import { waitState } from '../ui/wait.js';

const ENGINE = { ollama: 'Ollama', gemini: 'Gemini', claude: 'Claude' };

let state = null; // { question, status: loading|done|error, answer, sources, error, engine, waitUntil, stop }
let rerender = () => {};

export async function runAsk(question, onChange) {
  rerender = onChange;
  state?.stop?.abort(); // a new question replaces one still waiting for a busy engine
  const settings = await getSettings();
  const mine = (state = { question, status: 'loading', engine: ENGINE[settings.provider] || 'Ollama', stop: new AbortController() });
  const onWait = until => { mine.waitUntil = until; if (state === mine) rerender(); };
  rerender();
  try {
    Object.assign(mine, await askNotes(question, settings, null, { onWait, signal: mine.stop.signal }), { status: 'done' });
  } catch (e) {
    Object.assign(mine, { status: 'error', error: e?.message || String(e) });
  }
  if (state === mine) rerender();
}

export function askView() {
  if (!state) return h('p', { class: 'muted', text: 'Type a question in the search box and press Enter.' });
  const { question, status, answer, sources = [], error, engine, waitUntil, stop } = state;
  document.title = `${question} · Meeting Notes`;
  return h('div', { class: 'ask' },
    h('header', { class: 'note-head' },
      h('div', { class: 'eyebrow', text: '✦ AI search' }),
      h('h1', { text: question })),
    status === 'loading' && waitUntil && waitState(waitUntil, () => stop.abort()),
    status === 'loading' && !waitUntil && h('div', { class: 'state' }, h('span', { class: 'spinner' }), `Reading your meetings with ${engine}…`),
    status === 'error' && h('div', { class: 'state error' },
      h('p', { text: error }),
      h('button', { class: 'btn', text: 'Try again', onclick: () => runAsk(question, rerender) }),
      quickSetup(error, () => runAsk(question, rerender))),
    status === 'done' && h('div', { class: 'md' }, renderMarkdown(answer)),
    status === 'done' && sources.length > 0 && h('div', { class: 'sources' },
      h('div', { class: 'label', text: 'Sources' }),
      sources.map(s => h('a', { class: 'source', href: '#' + s.id },
        h('span', { class: 'ref', text: String(s.ref) }),
        h('span', { class: 'source-title', text: s.title }),
        h('span', { class: 'muted small', text: fmtDate(s.startedAt) })))),
    status === 'done' && h('p', { class: 'hint', text: `Answered by ${engine} from your saved meetings. Open a source to check the details.` }));
}
