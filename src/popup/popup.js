// Toolbar popup: live meeting status / ask-mode answer, latest note (quick access), settings.
import { listNotes, getNote, getLiveAll, getAsks } from '../lib/storage.js';
import { previousInSeries } from '../lib/series.js';
import { extractTasks } from '../lib/tasks.js';
import { renderInline } from '../lib/markdown.js';
import { mountSettings, supportLine } from '../ui/settings.js';
import { $, h, timeAgo, copyText, openHistory } from '../ui/util.js';
import { noteBody, noteToMarkdown, platformName, hasContent, copyNote, toggleTask } from '../ui/note.js';

$('#all').addEventListener('click', () => openHistory());

const toTab = (tabId, type) => chrome.tabs.sendMessage(tabId, { type }).catch(() => {});

async function renderLive() {
  const [session] = Object.values(await getLiveAll());
  const [ask] = Object.values(await getAsks());
  const box = $('#live');
  box.hidden = !session && !ask;
  if (session) {
    const title = session.meeting.title || platformName(session.meeting);
    box.className = 'live' + (session.hint ? ' warn' : '');
    box.replaceChildren(...[ // filter: replaceChildren prints null/false as text (h() skips them, this doesn't)
      h('div', { class: 'live-row' },
        h('span', { class: 'dot' }),
        h('span', { class: 'live-title', text: `Taking notes · ${title}` }),
        h('button', { class: 'btn', type: 'button', text: 'Stop', onclick: () => toTab(session.tabId, 'capture:stop') })),
      session.hint && h('p', { class: 'live-hint', text: session.hint }),
      preview(session.lines),
      await lastTime(session.meeting)].filter(Boolean));
  } else if (ask) {
    box.className = 'live ask';
    box.replaceChildren(h('div', { class: 'live-row' },
      h('span', { class: 'live-title', text: `Take notes for ${ask.title || 'this meeting'}?` }),
      h('button', { class: 'btn primary', type: 'button', text: 'Yes', onclick: () => toTab(ask.tabId, 'capture:start') }),
      h('button', { class: 'btn', type: 'button', text: 'No', onclick: () => toTab(ask.tabId, 'capture:decline') })));
  }
}

// Last few caption lines: proof that capture works, without any UI on the meeting page.
function preview(lines = []) {
  const last = lines.slice(-3);
  if (!last.length) return null;
  return h('div', { class: 'live-lines', 'aria-label': 'Latest captions' },
    last.map(l => h('p', {}, h('strong', { text: (l.s || 'Speaker') + ': ' }), l.t)));
}

// Recurring meeting: open action items from last time, tickable right here. Stays open across live redraws.
let lastTimeOpen = false;
async function lastTime(meeting) {
  const prevMeta = previousInSeries(await listNotes(), { id: '', meetingName: meeting.title, startedAt: meeting.startedAt });
  const prev = prevMeta && (await getNote(prevMeta.id));
  const open = prev ? extractTasks(prev.notes).filter(t => !t.done) : [];
  if (!open.length) return null;
  return h('details', { class: 'last-time', open: lastTimeOpen, ontoggle: e => (lastTimeOpen = e.currentTarget.open) },
    h('summary', { text: `${open.length} open item${open.length === 1 ? '' : 's'} from last time · ${timeAgo(prev.endedAt)}` }),
    h('ul', {}, open.map(t => h('li', {},
      h('label', {},
        h('input', { type: 'checkbox', onchange: e => toggleTask(prev.id, t.line, e.target.checked) }),
        h('span', {}, ...renderInline(t.text)))))));
}

async function renderLatest() {
  const box = $('#latest');
  const [meta] = await listNotes();
  const note = meta && (await getNote(meta.id));
  if (!note) {
    return box.replaceChildren(
      h('p', { class: 'empty-title', text: 'No meeting notes yet' }),
      h('p', { class: 'muted', text: 'Join a Google Meet, Zoom or Teams call in this browser with captions on. When it ends, your notes show up here.' }));
  }
  box.replaceChildren(
    h('div', {},
      h('div', { class: 'eyebrow', text: 'Latest meeting' }),
      h('h2', { text: note.title }),
      h('p', { class: 'muted small', text: `${platformName(note)} · ${timeAgo(note.endedAt)}` })),
    noteBody(note),
    h('div', { class: 'actions' },
      h('button', {
        class: note.status === 'transcript' ? 'btn' : 'btn primary',
        text: note.status === 'transcript' ? 'Copy transcript' : 'Copy notes',
        title: 'Copies formatted text for email, Slack or Docs',
        disabled: !hasContent(note),
        onclick: e => (note.notes ? copyNote(note, e.currentTarget) : copyText(noteToMarkdown(note), e.currentTarget)),
      }),
      h('button', { class: 'btn', text: 'Open', onclick: () => openHistory(note.id) })));
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (changes.live || changes.asks) renderLive();
  if (area !== 'local') return;
  if (changes.notesIndex) renderLatest();
});

renderLive();
renderLatest();
$('#support').replaceWith(supportLine('top'));
mountSettings($('#settings'), { support: false });
