// "Rename speakers" dialog: replace "Speaker"/"You"/garbled names with real ones across transcript and notes.
import { getNote, saveNote } from '../lib/storage.js';
import { renameSpeaker } from '../lib/transcript.js';
import { h } from '../ui/util.js';

export function renameSpeakers(note) {
  const names = [...new Set([...(note.participants || []), ...speakersIn(note.transcript)])];
  if (!names.length) return alert('No speakers found in this meeting.');
  const inputs = names.map(name => h('input', { class: 'input', value: name, 'aria-label': `New name for ${name}`, spellcheck: false }));

  const el = h('dialog', { class: 'dialog' },
    h('form', { method: 'dialog', onsubmit: save },
      h('h2', { text: 'Rename speakers' }),
      h('p', { class: 'muted', text: 'Changes the names in the transcript, participants and notes of this meeting.' }),
      h('div', { class: 'rename-grid' }, names.map((name, i) => [h('span', { class: 'from', text: name }), h('span', { text: '→' }), inputs[i]])),
      h('footer', {},
        h('button', { class: 'btn', type: 'button', text: 'Cancel', onclick: () => el.close() }),
        h('button', { class: 'btn primary', type: 'submit', text: 'Rename' }))));
  el.addEventListener('close', () => el.remove());
  document.body.append(el);
  el.showModal();

  async function save(e) {
    e.preventDefault();
    let fresh = (await getNote(note.id)) || note;
    names.forEach((from, i) => {
      const to = inputs[i].value.trim().replace(/:/g, '');
      if (to && to !== from) fresh = renameSpeaker(fresh, from, to);
    });
    await saveNote(fresh);
    el.close();
  }
}

const speakersIn = (t = '') => [...new Set(t.split('\n').map(l => l.match(/^([^:\n]{1,60}):/)?.[1].trim()).filter(Boolean))];
