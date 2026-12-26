// "How did I do?" section of a note: Assess my contribution -> coaching saved on note.coaching (background/coach.js).
import { renderMarkdown } from '../lib/markdown.js';
import { h, copyRich, timeAgo } from '../ui/util.js';
import { assess } from '../ui/note.js';
import { quickSetup } from '../ui/quick-setup.js';
import { waitState } from '../ui/wait.js';

const STUCK_MS = 10 * 60e3; // a review still 'pending' after this was interrupted (worker restarted)

export function coachSection(note) {
  const c = note.coaching;
  const stuck = c?.status === 'pending' && Date.now() - (c.startedAt || 0) > STUCK_MS;
  const run = e => { e.currentTarget.disabled = true; assess(note.id); };
  const head = (...actions) => h('div', { class: 'section-head' }, h('h2', { text: 'How did I do?' }), ...actions);

  if (!note.transcript) {
    return h('section', { class: 'section coach' }, head(),
      h('p', { class: 'muted', text: 'A contribution review needs the transcript, which was deleted for this meeting.' }));
  }
  if (!c || stuck) {
    return h('section', { class: 'section coach' }, head(),
      h('div', { class: 'coach-intro' },
        h('p', { text: 'Get private feedback on how you took part: what went well, where you could add more, and how to grow technically and in communication before the next meeting.' }),
        stuck && h('p', { class: 'err', text: 'The last review was interrupted. Try again.' }),
        h('button', { class: 'btn primary', text: '✦ Assess my contribution', onclick: run }),
        h('p', { class: 'hint', text: 'Uses your AI engine. Set "Your name in meetings" in Settings if you appear under your name rather than "You".' })));
  }
  if (c.status === 'pending') {
    return h('section', { class: 'section coach' }, head(),
      c.waitUntil
        ? waitState(c.waitUntil, () => chrome.runtime.sendMessage({ type: 'note:assess-stop-waiting', id: note.id }))
        : h('div', { class: 'state' }, h('span', { class: 'spinner' }), 'Reviewing your contribution…'));
  }
  if (c.status === 'error') {
    return h('section', { class: 'section coach' }, head(),
      h('div', { class: 'state error' }, h('p', { text: c.error || 'Something went wrong.' }),
        h('button', { class: 'btn', text: 'Retry', onclick: run }),
        quickSetup(c.error, () => assess(note.id))));
  }
  const s = c.stats;
  return h('section', { class: 'section coach' },
    head(
      h('button', { class: 'btn ghost', text: 'Copy', onclick: e => copyRich(c.text, e.currentTarget) }),
      h('button', { class: 'btn ghost', text: 'Assess again', title: 'Write a fresh review', onclick: run })),
    s && h('div', { class: 'stats' },
      stat(`${s.share}%`, 'of talk time'),
      stat(`${s.myTurns}`, `of ${s.totalTurns} turns`),
      stat(`${s.myWords}`, 'words spoken'),
      stat(`${s.speakers.length}`, 'speakers')),
    s && !s.label && h('p', { class: 'hint warn-text', text: "You weren't found in the transcript. Add your name in Settings → Personalize notes, then assess again." }),
    h('div', { class: 'md' }, renderMarkdown(c.text)),
    h('p', { class: 'hint', text: `Private to you · ${timeAgo(c.at)}` }));
}

const stat = (value, label) => h('div', { class: 'stat' }, h('strong', { text: value }), h('span', { text: label }));
