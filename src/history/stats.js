// Stats panel on the right of Your board (wide screens only): meetings, time in calls, open action items. Counted here, no AI.
import { getAllNotes, getSettings } from '../lib/storage.js';
import { ownedTasks } from '../lib/tasks.js';
import { myNames } from '../lib/transcript.js';
import { periodIn } from '../lib/when.js';
import { h, fmtDuration } from '../ui/util.js';

const PERIODS = [['', 'All time'], ['week', 'This week'], ['month', 'This month']]; // same values as the date filter in actions-view.js
const WIDE = matchMedia('(min-width: 1520px)'); // same as in history.css

/** Numbers for the meetings that started in [start, end). */
export function count(notes, me, { start, end } = { start: -Infinity, end: Infinity }) {
  const inPeriod = notes.filter(n => n.startedAt >= start && n.startedAt < end);
  const open = inPeriod.flatMap(n => ownedTasks(n, me)).filter(t => !t.done);
  return {
    meetings: inPeriod.length,
    time: inPeriod.reduce((ms, n) => ms + Math.max(0, (n.endedAt || n.startedAt) - n.startedAt), 0),
    mine: open.filter(t => t.owners.includes('You')).length,
    open: open.length,
  };
}

/** Fills `root`; returns refresh(). openActions({ date, mine }) shows the matching action items. */
export function mountStats(root, openActions) {
  let period = '';
  let token = 0;
  const tabs = PERIODS.map(([value, text]) => h('button', { type: 'button', value, text, onclick: () => { period = value; refresh(); } }));
  const tiles = h('div', { class: 'stat-tiles' });
  root.replaceChildren(h('div', { class: 'seg', role: 'group', 'aria-label': 'Period' }, tabs), tiles);

  async function refresh() {
    if (!WIDE.matches) return; // hidden: don't load every note for nothing
    const mine = ++token;
    const [notes, settings] = await Promise.all([getAllNotes(), getSettings()]);
    if (mine !== token) return;
    root.hidden = !notes.length;
    const shown = period;
    const n = count(notes, myNames(settings), shown ? periodIn('this ' + shown) : undefined);
    tabs.forEach(b => b.setAttribute('aria-pressed', String(b.value === shown)));
    tiles.replaceChildren(
      tile(n.meetings, n.meetings === 1 ? 'Meeting' : 'Meetings'),
      tile(n.time ? fmtDuration(n.time) : '0 min', 'In calls'),
      tile(n.mine, 'Your open items', n.mine && (() => openActions({ date: shown, mine: true }))),
      tile(n.open, 'All open items', n.open && (() => openActions({ date: shown, mine: false }))));
  }
  WIDE.addEventListener('change', refresh);
  refresh();
  return refresh;
}

const tile = (value, label, onclick) =>
  h(onclick ? 'button' : 'div', { class: 'stat-tile', type: onclick ? 'button' : null, title: onclick ? 'Show in Action items' : null, onclick: onclick || null },
    h('strong', { text: String(value) }), h('span', { text: label }));
