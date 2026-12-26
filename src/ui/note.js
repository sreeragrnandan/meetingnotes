// Note presentation + small note actions shared by popup and history.
import { h, fmtDate, fmtDuration, copyRich } from './util.js';
import { renderMarkdown } from '../lib/markdown.js';
import { getNote, saveNote } from '../lib/storage.js';
import { setTaskDone } from '../lib/tasks.js';
import { quickSetup } from './quick-setup.js';
import { waitState } from './wait.js';

export const PLATFORM = { meet: 'Google Meet', teams: 'Teams', zoom: 'Zoom' };
export const STATUS = { transcript: 'Transcript', pending: 'Writing…', error: 'Failed', done: 'Ready' };

/** Copy/download are possible once there are notes, or a transcript-only record. */
export const hasContent = n => n.status === 'done' || n.status === 'transcript';

export const platformName = n => PLATFORM[n.platform] || n.platform || '';

export const noteMeta = n =>
  [platformName(n), fmtDate(n.startedAt), fmtDuration(n.endedAt - n.startedAt)].filter(Boolean).join(' · ');

export const regenerate = id => chrome.runtime.sendMessage({ type: 'note:regenerate', id });
export const assess = id => chrome.runtime.sendMessage({ type: 'note:assess', id });

/** Tick/untick an action item (line number in note.notes) and save. */
export async function toggleTask(id, line, done) {
  const n = await getNote(id);
  if (n?.notes) await saveNote({ ...n, notes: setTaskDone(n.notes, line, done) });
}

/** Copy the note as formatted text (headings and bullets survive pasting into email, Slack or Docs). */
export const copyNote = (n, button) => copyRich(noteToMarkdown(n), button);

/** Body for any status: transcript-only, spinner while writing, error + Retry (+ setup guide for the other engine if Ollama or Gemini isn't usable), or rendered notes. */
export function noteBody(n) {
  if (n.status === 'transcript') {
    return h('div', { class: 'state transcript' },
      h('p', { text: 'Transcript saved. AI notes were off for this meeting.' }),
      h('button', { class: 'btn primary', text: '✦ Write notes', onclick: e => { e.currentTarget.disabled = true; regenerate(n.id); } }));
  }
  if (n.status === 'pending' && n.waitUntil) {
    return waitState(n.waitUntil, () => chrome.runtime.sendMessage({ type: 'note:stop-waiting', id: n.id }));
  }
  if (n.status === 'pending') {
    return h('div', { class: 'state' }, h('span', { class: 'spinner' }), 'Writing notes…');
  }
  if (n.status === 'error') {
    return h('div', { class: 'state error' },
      h('p', { text: n.error || 'Something went wrong.' }),
      h('button', { class: 'btn', text: 'Retry', onclick: e => { e.currentTarget.disabled = true; regenerate(n.id); } }),
      quickSetup(n.error, () => regenerate(n.id)));
  }
  return h('div', { class: 'md' }, renderMarkdown(n.notes, { onTask: (line, done) => toggleTask(n.id, line, done) }));
}

export function noteToMarkdown(n) {
  const people = n.participants?.length ? `\nParticipants: ${n.participants.join(', ')}` : '';
  const body = n.notes || `## Transcript\n${n.transcript}`;
  return `# ${n.title}\n${noteMeta(n)}${people}\n\n${body}\n`;
}

export const noteFilename = n =>
  `${new Date(n.startedAt).toISOString().slice(0, 10)}-${
    n.title.replace(/[^\p{L}\p{N} -]+/gu, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'meeting'
  }.md`;
