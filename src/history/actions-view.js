// "#actions" route ("Action items" page of Your board): every action item across all meetings, grouped by meeting, tickable.
// Filters: open/done, people (owners of the item, several at once) and meeting date. They last until the page is closed.
import { getAllNotes, getSettings } from '../lib/storage.js';
import { ownedTasks } from '../lib/tasks.js';
import { myNames } from '../lib/transcript.js';
import { renderInline } from '../lib/markdown.js';
import { periodIn } from '../lib/when.js';
import { h, fmtDate } from '../ui/util.js';
import { toggleTask } from '../ui/note.js';

const NO_OWNER = '-';
const DATES = [['', 'Any date'], ['1', 'Today'], ['week', 'This week'], ['month', 'This month'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['custom', 'Custom dates…']];
const state = { show: 'open', people: new Set(), date: '', from: '', to: '' }; // show: open | done | all; people: lowercased names, empty = everyone

/** Picks the filters for the next actionsView(): open items of a period (a DATES value), only the user's or everyone's. */
export const filterActions = ({ date, mine }) => Object.assign(state, { show: 'open', people: new Set(mine ? ['you'] : []), date, from: '', to: '' });

export async function actionsView() {
  document.title = 'Action items · Meeting Notes';
  const [notes, settings] = await Promise.all([getAllNotes(), getSettings()]);
  const me = myNames(settings);
  const people = new Map(); // key -> name as shown
  const ownerKeys = names => {
    names.forEach(n => people.has(n.toLowerCase()) || people.set(n.toLowerCase(), n));
    return names.length ? names.map(n => n.toLowerCase()) : [NO_OWNER];
  };
  const groups = notes
    .sort((a, b) => b.startedAt - a.startedAt)
    .map(n => ({ n, tasks: ownedTasks(n, me).map(t => ({ ...t, owners: ownerKeys(t.owners) })) }))
    .filter(g => g.tasks.length);
  const unowned = groups.some(g => g.tasks.some(t => t.owners.includes(NO_OWNER)));
  const options = [...people].sort(([a, x], [b, y]) => (b === 'you') - (a === 'you') || x.localeCompare(y));
  if (unowned) options.push([NO_OWNER, 'No owner']);
  state.people = new Set(options.map(([key]) => key).filter(key => state.people.has(key))); // drop renamed or deleted ones

  const tabs = ['open', 'done', 'all'].map(v => h('button', { type: 'button', value: v, onclick: () => set({ show: v }) }));
  const person = peoplePicker(options, () => set({}));
  const date = select('Meeting date', state.date, DATES, v => set({ date: v }));
  const day = (key, label) => h('input', { class: 'input', type: 'date', value: state[key], 'aria-label': label, title: label, onchange: e => set({ [key]: e.target.value }) });
  const from = day('from', 'From');
  const to = day('to', 'To');
  const custom = h('span', { class: 'range' }, from, '–', to);
  const clear = h('button', {
    class: 'link', type: 'button', text: 'Clear filters',
    onclick: () => { state.people.clear(); person.sync(); date.value = from.value = to.value = ''; set({ date: '', from: '', to: '' }); },
  });
  const results = h('div', { class: 'actions-page' });

  // Only the results are redrawn, so the filters keep keyboard focus while they are used.
  function set(change) {
    Object.assign(state, change);
    const [start, end] = dateRange();
    const inFilter = groups
      .filter(g => g.n.startedAt >= start && g.n.startedAt < end)
      .map(g => ({ ...g, tasks: g.tasks.filter(t => !state.people.size || t.owners.some(o => state.people.has(o))) }));
    const count = done => inFilter.reduce((k, g) => k + g.tasks.filter(t => t.done === done).length, 0);
    const labels = { open: `Open (${count(false)})`, done: `Done (${count(true)})`, all: 'All' };
    for (const b of tabs) {
      b.textContent = labels[b.value];
      b.setAttribute('aria-pressed', String(state.show === b.value));
    }
    custom.hidden = state.date !== 'custom';
    const filtered = !!(state.people.size || state.date);
    clear.hidden = !filtered;
    const shown = inFilter
      .map(g => ({ ...g, tasks: g.tasks.filter(t => state.show === 'all' || (state.show === 'done') === t.done) }))
      .filter(g => g.tasks.length);
    const empty = !groups.length ? 'Action items from your meeting notes will show up here.'
      : filtered ? 'No action items match these filters.' : 'Nothing here. 🎉';
    results.replaceChildren(...(shown.length ? shown.map(taskGroup) : [h('p', { class: 'muted pad', text: empty })]));
  }
  set({});

  return h('div', { class: 'actions-page' },
    h('header', { class: 'note-head' },
      h('div', { class: 'eyebrow', text: '☑ Across all meetings' }),
      h('h1', { text: 'Action items' })),
    h('div', { class: 'filters' },
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Show' }, tabs),
      person.el, date, custom, clear),
    results);
}

const taskGroup = ({ n, tasks }) => h('section', { class: 'task-group' },
  h('a', { class: 'task-meeting', href: '#' + n.id }, h('strong', { text: n.title }), h('span', { class: 'muted small', text: fmtDate(n.startedAt) })),
  h('ul', {}, tasks.map(t => h('li', { class: t.done ? 'done' : '' },
    h('label', {},
      h('input', { type: 'checkbox', checked: t.done, onchange: e => toggleTask(n.id, t.line, e.target.checked) }),
      h('span', {}, ...renderInline(t.text)))))));

const select = (label, value, options, onpick) =>
  h('select', { class: 'input', 'aria-label': label, title: label, onchange: e => onpick(e.target.value) },
    options.map(([v, text]) => h('option', { value: v, text, selected: v === value })));

/** Dropdown with a checkbox per person; stays open while picking. -> { el, sync() } (sync: redraw after state.people changed) */
function peoplePicker(options, onchange) {
  const label = h('span', { class: 'picker-label' });
  const box = (checked, text, toggle) => {
    const input = h('input', { type: 'checkbox', onchange: () => { toggle(input.checked); sync(); onchange(); } });
    return { el: h('label', {}, input, h('span', { text })), sync: () => (input.checked = checked()) };
  };
  const boxes = [
    box(() => !state.people.size, 'Everyone', () => state.people.clear()),
    ...options.map(([key, name]) => box(() => state.people.has(key), name, on => state.people[on ? 'add' : 'delete'](key))),
  ];
  const summary = h('summary', { class: 'input', title: 'People' }, label);
  const el = h('details', {
    class: 'picker',
    onfocusout: e => { if (!el.contains(e.relatedTarget)) el.open = false; }, // clicked or tabbed elsewhere
    onkeydown: e => { if (e.key === 'Escape' && el.open) { el.open = false; summary.focus(); } },
  }, summary, h('div', { class: 'picker-menu', role: 'group', 'aria-label': 'People', tabIndex: -1 }, boxes.map(b => b.el)));
  function sync() {
    boxes.forEach(b => b.sync());
    const names = options.filter(([key]) => state.people.has(key)).map(([, name]) => name);
    label.textContent = !names.length ? 'Everyone' : names.length < 3 ? names.join(', ') : `${names.length} people`;
  }
  sync();
  return { el, sync };
}

/** The picked dates as [start, end) timestamps, in local time. */
function dateRange() {
  const midnight = (d, plus = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + plus).getTime();
  if (!state.date) return [-Infinity, Infinity];
  if (['week', 'month'].includes(state.date)) {
    const { start, end } = periodIn('this ' + state.date);
    return [start, end];
  }
  if (state.date !== 'custom') return [midnight(new Date(), 1 - Number(state.date)), Infinity];
  let { from, to } = state;
  if (from && to && from > to) [from, to] = [to, from];
  return [from ? midnight(new Date(from + 'T00:00')) : -Infinity, to ? midnight(new Date(to + 'T00:00'), 1) : Infinity];
}
