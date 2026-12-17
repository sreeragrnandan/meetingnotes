// "Ask about this meeting": a small Q&A box under one note. Answers come from lib/ask.js limited to that note.
// Conversation is kept in memory only (per note, until the page closes).
import { askNotes } from '../lib/ask.js';
import { getSettings, getNote } from '../lib/storage.js';
import { renderMarkdown } from '../lib/markdown.js';
import { h } from '../ui/util.js';

const chats = new Map(); // noteId -> [{ q, status: loading|done|error, answer, error }]
const drafts = new Map(); // noteId -> unsent text

export function chatSection(note, rerender) {
  const turns = chats.get(note.id) || [];
  const input = h('input', {
    class: 'input', placeholder: 'e.g. What did we decide about pricing? Who owns the API work?',
    value: drafts.get(note.id) || '', 'aria-label': 'Ask about this meeting',
    oninput: e => drafts.set(note.id, e.target.value),
  });

  async function send(e) {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return input.focus();
    drafts.delete(note.id);
    const turn = { q, status: 'loading' };
    chats.set(note.id, [...turns, turn]);
    rerender();
    try {
      const fresh = (await getNote(note.id)) || note;
      const { answer } = await askNotes(q, await getSettings(), [fresh]);
      Object.assign(turn, { status: 'done', answer: answer.replace(/\s*\[1\]/g, '') });
    } catch (err) {
      Object.assign(turn, { status: 'error', error: err?.message || String(err) });
    }
    rerender();
  }

  return h('section', { class: 'section chat' },
    h('div', { class: 'section-head' }, h('h2', { text: 'Ask about this meeting' }),
      turns.length > 0 && h('button', { class: 'btn ghost', text: 'Clear', onclick: () => { chats.delete(note.id); rerender(); } })),
    turns.map(t => h('div', { class: 'turn' },
      h('p', { class: 'q', text: t.q }),
      t.status === 'loading' && h('div', { class: 'state' }, h('span', { class: 'spinner' }), 'Thinking…'),
      t.status === 'error' && h('p', { class: 'err', text: t.error }),
      t.status === 'done' && h('div', { class: 'md' }, renderMarkdown(t.answer)))),
    h('form', { class: 'chat-form', onsubmit: send },
      input,
      h('button', { class: 'btn', type: 'submit', text: 'Ask' })));
}
