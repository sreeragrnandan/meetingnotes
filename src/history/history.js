// All-notes page: day-grouped list, keyword filter (as you type), AI search (Enter / "Ask AI"),
// note view (copy, edit, download, write/regenerate, rename speakers, delete, contribution review, Q&A).
// Routes: #<noteId>, #ask (ask-view.js), #actions (actions-view.js), #settings (opens the settings dialog).
import { listNotes, getNote, saveNote, deleteNote, getAllNotes } from '../lib/storage.js';
import { previousInSeries, seriesCount, seriesName } from '../lib/series.js';
import { mountSettings, supportLine } from '../ui/settings.js';
import { glanceList } from '../ui/brand.js';
import { mountBackup } from '../ui/backup.js';
import { editor } from '../ui/editor.js';
import { $, h, fmtTime, fmtDate, dayLabel, copyText, downloadText } from '../ui/util.js';
import { noteBody, noteMeta, noteToMarkdown, noteFilename, platformName, regenerate, STATUS, hasContent, copyNote } from '../ui/note.js';
import { runAsk, askView } from './ask-view.js';
import { actionsView, filterActions } from './actions-view.js';
import { mountStats } from './stats.js';
import { coachSection } from './coach-view.js';
import { chatSection } from './note-chat.js';
import { renameSpeakers } from './speakers.js';

let index = [];
let query = '';
let asked = ''; // last question sent to AI search: it doesn't filter the list (a whole question matches no note)
let fullText = null; // { id: lowercased notes + transcript }, loaded on first search
let viewToken = 0;
let editing = null;          // { id, part: 'notes'|'transcript', dirty() } while an editor is open
let showTranscript = false;

const isAsk = () => location.hash === '#ask';
const isActions = () => location.hash === '#actions';
const selected = () => (isAsk() || isActions() ? '' : decodeURIComponent(location.hash.slice(1)) || index[0]?.id || '');

function renderList() {
  const q = query.trim() === asked ? '' : query.trim().toLowerCase();
  const items = q ? index.filter(m => m.title.toLowerCase().includes(q) || fullText?.[m.id]?.includes(q)) : index;
  const current = selected();
  const out = [];
  let lastDay = '';
  for (const m of items) {
    const day = dayLabel(m.startedAt);
    if (day !== lastDay) out.push(h('div', { class: 'day', text: (lastDay = day) }));
    out.push(h('a', { class: 'item' + (m.id === current ? ' active' : ''), href: '#' + m.id },
      h('span', { class: 'item-title', text: m.title }),
      h('span', { class: 'item-meta' }, `${platformName(m)} · ${fmtTime(m.startedAt)}`,
        m.status !== 'done' && h('span', { class: 'badge ' + m.status, text: STATUS[m.status] }))));
  }
  if (!items.length) out.push(h('p', { class: 'muted pad', text: q ? 'No matching notes. Press Enter to ask AI.' : 'No notes yet.' }));
  $('#list').replaceChildren(...out);
}

async function renderView() {
  const token = ++viewToken;
  const view = $('#view');
  if (isAsk()) return view.replaceChildren(askView());
  if (isActions()) {
    const page = await actionsView();
    if (token === viewToken) view.replaceChildren(page);
    return;
  }
  if (!index.length) return view.replaceChildren(welcome());
  const note = await getNote(selected());
  if (token !== viewToken) return;
  if (!note) return view.replaceChildren(h('p', { class: 'muted', text: 'Select a note.' }));
  document.title = `${note.title} · Meeting Notes`;
  const busy = note.status === 'pending';
  const edit = editing?.id === note.id ? editing.part : '';
  view.replaceChildren(...[ // filter: replaceChildren prints false/null as text
    edit !== 'notes' && h('header', { class: 'note-head' },
      h('h1', { text: note.title }),
      h('p', { class: 'muted', text: noteMeta(note) }),
      note.participants?.length && h('p', { class: 'muted small', text: note.participants.join(', ') }),
      seriesLine(note)),
    !edit && h('div', { class: 'toolbar' },
      h('button', { class: 'btn', text: 'Download .md', disabled: !hasContent(note), onclick: () => downloadText(noteFilename(note), noteToMarkdown(note)) }),
      note.status !== 'transcript' && h('button', {
        class: 'btn', text: 'Regenerate', title: 'Write these notes again with the current AI engine',
        disabled: busy, onclick: () => regenerate(note.id),
      }),
      h('button', { class: 'btn', text: 'Rename speakers', disabled: !note.transcript, onclick: () => renameSpeakers(note) }),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn ghost danger', text: 'Delete', onclick: () => remove(note) })),
    edit === 'notes' ? notesEditor(note) : h('section', { class: 'section' },
      sectionHead('Notes',
        h('button', { class: 'btn ghost', text: 'Copy', title: 'Formatted, for email, Slack or Docs', disabled: !note.notes, onclick: e => copyNote(note, e.currentTarget) }),
        h('button', { class: 'btn ghost', text: 'Copy Markdown', disabled: !note.notes, onclick: e => copyText(noteToMarkdown(note), e.currentTarget) }),
        h('button', { class: 'btn ghost', text: 'Edit', disabled: busy || !!edit, onclick: () => startEdit(note.id, 'notes') })),
      noteBody(note)),
    !edit && coachSection(note),
    !edit && note.transcript && chatSection(note, () => editing || renderView()),
    edit === 'transcript' ? transcriptEditor(note) : h('section', { class: 'section transcript' },
      sectionHead('Transcript',
        h('button', { class: 'btn ghost', text: showTranscript ? 'Hide' : 'Show', disabled: !note.transcript, onclick: () => { showTranscript = !showTranscript; renderView(); } }),
        h('button', { class: 'btn ghost', text: 'Copy', disabled: !note.transcript, onclick: e => copyText(note.transcript, e.currentTarget) }),
        h('button', { class: 'btn ghost', text: 'Edit', disabled: !!edit, onclick: () => startEdit(note.id, 'transcript') })),
      note.transcriptPurged && !note.transcript && h('p', { class: 'muted small', text: 'Transcript deleted automatically (Settings → Privacy). Notes are kept.' }),
      showTranscript && note.transcript && h('pre', { text: note.transcript }))].filter(Boolean));
}

// Recurring meeting: link to the previous one in the series.
function seriesLine(note) {
  const name = seriesName(note);
  const prev = name && previousInSeries(index, note);
  if (!prev) return null;
  return h('p', { class: 'series small' },
    `↻ ${name} · meeting ${seriesPosition(note)} of ${seriesCount(index, note)} · previous: `,
    h('a', { href: '#' + prev.id, text: `${prev.title} (${fmtDate(prev.startedAt)})` }));
}
const seriesPosition = note => index.filter(m => seriesName(m).toLowerCase() === seriesName(note).toLowerCase() && m.startedAt <= note.startedAt).length;

const sectionHead = (title, ...actions) => h('div', { class: 'section-head' }, h('h2', { text: title }), ...actions);

/* ---------- editing (one part of one note at a time) ---------- */
function startEdit(id, part) {
  editing = { id, part, dirty: () => false };
  renderView();
}

function stopEdit() {
  editing = null;
  renderView();
}

function cancelEdit() {
  if (editing?.dirty() && !confirm('Discard your changes?')) return;
  stopEdit();
}

function notesEditor(note) {
  const title = h('input', { class: 'input title-input', value: note.title, 'aria-label': 'Title', placeholder: 'Title' });
  const ed = editor({
    value: note.notes,
    onCancel: cancelEdit,
    onSave: async text => {
      const fresh = (await getNote(note.id)) || note;
      await saveNote({ ...fresh, title: title.value.trim() || fresh.title, notes: text, status: 'done', error: '' });
      stopEdit();
    },
  });
  editing.dirty = () => ed.dirty() || title.value.trim() !== note.title;
  return h('section', { class: 'section' }, sectionHead('Editing notes'), title, ed.el);
}

function transcriptEditor(note) {
  const ed = editor({
    value: note.transcript,
    onCancel: cancelEdit,
    onSave: async text => {
      const fresh = (await getNote(note.id)) || note;
      await saveNote({ ...fresh, transcript: text });
      stopEdit();
    },
  });
  editing.dirty = ed.dirty;
  return h('section', { class: 'section' }, sectionHead('Editing transcript'), ed.el);
}

function welcome() {
  const settings = h('div', { class: 'card' });
  mountSettings(settings, { support: false }); // the header already shows it
  return h('div', { class: 'welcome' },
    h('h1', { text: 'Welcome to your board' }),
    glanceList(),
    h('ol', { class: 'steps' },
      h('li', {}, h('strong', { text: 'Pick an AI engine below.' }), ' Ollama is free and fully private. Gemini (free key) and Claude (paid key) run in the cloud.'),
      h('li', {}, h('strong', { text: 'Join a Google Meet, Zoom or Teams call' }), ' in this browser. Captions turn on automatically. Please let the others know you take AI notes.'),
      h('li', {}, h('strong', { text: 'Leave the call.' }), ' Notes are written automatically. Press Alt+Shift+N anytime for the latest one.'),
      h('li', {}, h('strong', { text: 'Ask across meetings.' }), ' Type a question in the search box above and press Enter.')),
    settings);
}

async function remove(note) {
  if (!confirm(`Delete "${note.title}"? This can't be undone.`)) return;
  const i = index.findIndex(m => m.id === note.id);
  const next = index[i + 1] || index[i - 1];
  await deleteNote(note.id);
  // Waiting for a busy engine? Don't send the deleted meeting later. (After deleting, or the worker would save it again.)
  chrome.runtime.sendMessage({ type: 'note:stop-waiting', id: note.id });
  chrome.runtime.sendMessage({ type: 'note:assess-stop-waiting', id: note.id });
  location.hash = next ? next.id : '';
}

async function loadFullText() {
  const all = await getAllNotes();
  fullText = Object.fromEntries(all.map(n => [n.id, `${n.notes}\n${n.transcript}`.toLowerCase()]));
  renderList();
}

/* ---------- events ---------- */
addEventListener('hashchange', e => {
  if (editing) {
    if (editing.dirty() && !confirm('Discard your unsaved changes?')) {
      history.replaceState(null, '', new URL(e.oldURL).hash || location.pathname); // stay on the edited note
      return;
    }
    editing = null;
  }
  renderList();
  renderView();
});
addEventListener('beforeunload', e => { if (editing?.dirty()) e.preventDefault(); });

$('#search').addEventListener('input', e => {
  query = e.target.value;
  if (query && !fullText) loadFullText();
  renderList();
});

function ask() {
  const question = query.trim();
  if (!question) return $('#search').focus();
  asked = question;
  renderList();
  if (!isAsk()) location.hash = 'ask';
  runAsk(question, renderView);
}
$('#search').addEventListener('keydown', e => { if (e.key === 'Enter') ask(); });
$('#ask').addEventListener('click', ask);
addEventListener('keydown', e => {
  if (e.key === '/' && !e.target.closest('input, textarea')) { e.preventDefault(); $('#search').focus(); }
});

const settingsDialog = $('#settings-dialog');
$('#open-settings').addEventListener('click', () => settingsDialog.showModal());
$('#close-settings').addEventListener('click', () => settingsDialog.close());
$('#support').replaceWith(supportLine('inline'));
if (location.hash === '#settings') { // opened from the popup (Firefox): show settings, then behave as if no note was picked
  history.replaceState(null, '', location.pathname);
  settingsDialog.showModal();
}
mountSettings($('#settings'), { support: false });
mountBackup($('#backup'));

const refreshStats = mountStats($('#stats'), filter => {
  filterActions(filter);
  if (isActions()) renderView();
  else location.hash = 'actions';
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.settings || Object.keys(changes).some(k => k.startsWith('note:'))) refreshStats();
  if (changes.notesIndex) {
    const hadNotes = index.length > 0;
    index = changes.notesIndex.newValue || [];
    fullText = null;
    if (query) loadFullText();
    renderList();
    if (editing) return; // never redraw over an open editor
    if (!index.length || !hadNotes || !index.some(m => m.id === selected())) return renderView();
  }
  if (editing) return;
  if (changes['note:' + selected()]) renderView();
  else if (isActions() && Object.keys(changes).some(k => k.startsWith('note:'))) renderView();
});

index = await listNotes();
renderList();
renderView();
