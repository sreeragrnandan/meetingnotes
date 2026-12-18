// "#actions" route ("Action items" page of Your board): every action item across all meetings, grouped by meeting, tickable.
import { getAllNotes } from '../lib/storage.js';
import { extractTasks } from '../lib/tasks.js';
import { renderInline } from '../lib/markdown.js';
import { h, fmtDate } from '../ui/util.js';
import { toggleTask } from '../ui/note.js';

let filter = 'open'; // open | done | all

export async function actionsView(rerender) {
  document.title = 'Action items · Meeting Notes';
  const groups = (await getAllNotes())
    .sort((a, b) => b.startedAt - a.startedAt)
    .map(n => ({ n, tasks: extractTasks(n.notes) }))
    .filter(g => g.tasks.length);
  const count = pred => groups.reduce((k, g) => k + g.tasks.filter(pred).length, 0);
  const keep = t => filter === 'all' || (filter === 'done') === t.done;
  const shown = groups.map(g => ({ ...g, tasks: g.tasks.filter(keep) })).filter(g => g.tasks.length);
  const set = f => () => { filter = f; rerender(); };

  return h('div', { class: 'actions-page' },
    h('header', { class: 'note-head' },
      h('div', { class: 'eyebrow', text: '☑ Across all meetings' }),
      h('h1', { text: 'Action items' })),
    h('div', { class: 'seg', role: 'group', 'aria-label': 'Show' },
      [['open', `Open (${count(t => !t.done)})`], ['done', `Done (${count(t => t.done)})`], ['all', 'All']]
        .map(([v, label]) => h('button', { type: 'button', text: label, 'aria-pressed': String(filter === v), onclick: set(v) }))),
    !shown.length && h('p', { class: 'muted pad', text: groups.length ? 'Nothing here. 🎉' : 'Action items from your meeting notes will show up here.' }),
    shown.map(({ n, tasks }) => h('section', { class: 'task-group' },
      h('a', { class: 'task-meeting', href: '#' + n.id }, h('strong', { text: n.title }), h('span', { class: 'muted small', text: fmtDate(n.startedAt) })),
      h('ul', {}, tasks.map(t => h('li', { class: t.done ? 'done' : '' },
        h('label', {},
          h('input', { type: 'checkbox', checked: t.done, onchange: e => toggleTask(n.id, t.line, e.target.checked) }),
          h('span', {}, ...renderInline(t.text)))))))));
}
