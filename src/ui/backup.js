// Backup & restore of all notes as one JSON file (the Gemini key is never exported). mountBackup(containerEl).
import { getAllNotes, getNote, saveNotes } from '../lib/storage.js';
import { h, downloadText } from './util.js';

const STATUSES = ['transcript', 'pending', 'done', 'error'];

export function mountBackup(root) {
  const msg = h('p', { class: 'hint' });
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: e => restore(e.target.files[0]) });

  async function backup() {
    const notes = await getAllNotes();
    const data = { app: 'meeting-notes', version: 1, exportedAt: new Date().toISOString(), notes };
    downloadText(`meeting-notes-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 1), 'application/json');
    msg.textContent = `Exported ${notes.length} meeting${notes.length === 1 ? '' : 's'}.`;
  }

  async function restore(f) {
    file.value = '';
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (data?.app !== 'meeting-notes' || !Array.isArray(data.notes)) throw new Error('This is not a Meeting Notes backup file.');
      const valid = data.notes.map(clean).filter(Boolean);
      const fresh = [];
      for (const n of valid) {
        const existing = await getNote(n.id);
        if (!existing || (n.updatedAt || 0) > (existing.updatedAt || 0)) fresh.push(n);
      }
      await saveNotes(fresh);
      msg.textContent = `Restored ${fresh.length} meeting${fresh.length === 1 ? '' : 's'}` +
        (valid.length - fresh.length ? ` (${valid.length - fresh.length} already up to date).` : '.');
    } catch (e) {
      msg.textContent = `Couldn't restore: ${e.message}`;
    }
  }

  root.replaceChildren(
    h('div', { class: 'field' },
      h('div', { class: 'label', text: 'Backup' }),
      h('p', { class: 'hint', text: 'Notes live only in this browser. Uninstalling the extension deletes them, so keep a backup.' }),
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', text: 'Download backup', onclick: backup }),
        h('button', { class: 'btn', type: 'button', text: 'Restore from file…', onclick: () => file.click() })),
      file,
      msg));
}

// Imported data is untrusted: keep known fields with the right types only.
function clean(n) {
  if (!n || typeof n.id !== 'string' || typeof n.startedAt !== 'number') return null;
  const str = v => (typeof v === 'string' ? v : '');
  const status = STATUSES.includes(n.status) && n.status !== 'pending' ? n.status : n.notes ? 'done' : 'transcript';
  const c = n.coaching && typeof n.coaching.text === 'string' ? { status: 'done', text: n.coaching.text, at: Number(n.coaching.at) || 0 } : undefined;
  return {
    id: n.id.slice(0, 64),
    title: str(n.title) || 'Untitled meeting',
    meetingName: str(n.meetingName),
    platform: ['meet', 'teams', 'zoom'].includes(n.platform) ? n.platform : '',
    url: str(n.url).startsWith('https://') ? n.url : '',
    startedAt: n.startedAt,
    endedAt: typeof n.endedAt === 'number' ? n.endedAt : n.startedAt,
    participants: Array.isArray(n.participants) ? n.participants.filter(p => typeof p === 'string') : [],
    transcript: str(n.transcript),
    transcriptPurged: !!n.transcriptPurged,
    notes: str(n.notes),
    status: status === 'error' ? (n.notes ? 'done' : 'transcript') : status,
    error: '',
    provider: str(n.provider),
    coaching: c,
    updatedAt: Number(n.updatedAt) || 0,
  };
}
