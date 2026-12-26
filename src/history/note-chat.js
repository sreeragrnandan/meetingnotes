// "Ask about this meeting": a small Q&A box under one note. Answers come from lib/ask.js limited to that note.
// Conversation is kept in memory only (per note, until the page closes).
import { askNotes } from '../lib/ask.js';
import { getSettings, getNote } from '../lib/storage.js';
import { renderMarkdown } from '../lib/markdown.js';
import { h } from '../ui/util.js';
import { quickSetup } from '../ui/quick-setup.js';
import { waitState } from '../ui/wait.js';

const chats = new Map(); // noteId -> [{ q, status: loading|done|error, answer, error, waitUntil, stop }]
const drafts = new Map(); // noteId -> unsent text

export function chatSection(note, rerender) {
  const turns = chats.get(note.id) || [];
  const input = h('input', {
    class: 'input', placeholder: 'e.g. What did we decide about pricing? Who owns the API work?',
    value: drafts.get(note.id) || '', 'aria-label': 'Ask about this meeting',
    oninput: e => drafts.set(note.id, e.target.value),
  });

  function send(e) {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return input.focus();
    drafts.delete(note.id);
    const turn = { q };
    chats.set(note.id, [...turns, turn]);
    answer(turn);
  }

  async function answer(turn) {
    Object.assign(turn, { status: 'loading', error: '', waitUntil: 0, stop: new AbortController() });
    const onWait = until => { turn.waitUntil = until; rerender(); };
    rerender();
    try {
      const fresh = (await getNote(note.id)) || note;
      const res = await askNotes(turn.q, await getSettings(), [fresh], { onWait, signal: turn.stop.signal });
      Object.assign(turn, { status: 'done', answer: res.answer.replace(/\s*\[1\]/g, '') });
    } catch (err) {
      Object.assign(turn, { status: 'error', error: err?.message || String(err) });
    }
    rerender();
  }

  return h('section', { class: 'section chat' },
    h('div', { class: 'section-head' }, h('h2', { text: 'Ask about this meeting' }),
      turns.length > 0 && h('button', { class: 'btn ghost', text: 'Clear', onclick: () => { turns.forEach(t => t.stop?.abort()); chats.delete(note.id); rerender(); } })),
    turns.map((t, i) => h('div', { class: 'turn' },
      h('p', { class: 'q', text: t.q }),
      t.status === 'loading' && t.waitUntil > 0 && waitState(t.waitUntil, () => t.stop.abort()),
      t.status === 'loading' && !t.waitUntil && h('div', { class: 'state' }, h('span', { class: 'spinner' }), 'Thinking…'),
      t.status === 'error' && h('p', { class: 'err', text: t.error }),
      t.status === 'error' && i === turns.length - 1 && quickSetup(t.error, () => answer(t)),
      t.status === 'done' && h('div', { class: 'md' }, renderMarkdown(t.answer)))),
    h('form', { class: 'chat-form', onsubmit: send },
      input,
      h('button', { class: 'btn', type: 'submit', text: 'Ask' })));
}
