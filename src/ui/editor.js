// Plain-text editor: find (Ctrl+F), find & replace (Ctrl+H), match case / whole word, undo / redo,
// copy / paste, word count, save (Ctrl+S). Matches are painted on a mirror layer behind a transparent textarea.
// editor({ value, onSave(text), onCancel() }) -> { el, dirty() }
import { h, copyText } from './util.js';

export function editor({ value = '', onSave, onCancel }) {
  const initial = value;
  let matches = []; // [[start, end], ...]
  let cur = -1;

  const text = h('textarea', { class: 'ed-text', value, spellcheck: true, 'aria-label': 'Text', oninput: changed });
  const mirror = h('div', { class: 'ed-hl', 'aria-hidden': 'true' });
  const status = h('span', { class: 'ed-status' });
  const findIn = h('input', { class: 'input', type: 'search', placeholder: 'Find', 'aria-label': 'Find', oninput: () => search(), onkeydown: findKeys });
  const replIn = h('input', { class: 'input', placeholder: 'Replace with', 'aria-label': 'Replace with', onkeydown: replaceKeys });
  const count = h('span', { class: 'ed-count' });
  const matchCase = toggle('Aa', 'Match case');
  const wholeWord = toggle('ab', 'Whole word');
  const findBar = h('div', { class: 'ed-find', hidden: true },
    h('div', { class: 'ed-row' }, findIn, count,
      btn('↑', 'Previous match (Shift+Enter)', () => step(-1), 'icon'),
      btn('↓', 'Next match (Enter)', () => step(1), 'icon'),
      matchCase, wholeWord,
      btn('✕', 'Close (Esc)', closeFind, 'icon')),
    h('div', { class: 'ed-row' }, replIn,
      btn('Replace', 'Replace this match (Enter)', replaceOne),
      btn('Replace all', 'Replace every match (Ctrl+Enter)', replaceAll)));

  const el = h('div', { class: 'editor', onkeydown: editorKeys },
    h('div', { class: 'ed-bar' },
      btn('Find', 'Find (Ctrl+F)', () => openFind(false)),
      btn('Replace', 'Find and replace (Ctrl+H)', () => openFind(true)),
      h('span', { class: 'ed-sep' }),
      btn('↶', 'Undo (Ctrl+Z)', () => command('undo'), 'icon'),
      btn('↷', 'Redo (Ctrl+Y)', () => command('redo'), 'icon'),
      h('span', { class: 'ed-sep' }),
      btn('Copy', 'Copy the selection, or everything', e => copyText(selection() || text.value, e.currentTarget)),
      btn('Paste', 'Paste from clipboard (Ctrl+V)', paste),
      h('span', { class: 'spacer' }),
      btn('Cancel', 'Discard changes', () => onCancel?.()),
      h('button', { class: 'btn primary', type: 'button', text: 'Save', title: 'Save (Ctrl+S)', onclick: save })),
    findBar,
    h('div', { class: 'ed-area' }, mirror, text),
    status);

  requestAnimationFrame(() => { autosize(); paint(); text.focus(); text.setSelectionRange(0, 0); });

  /* ---------- helpers ---------- */
  function btn(label, title, onclick, kind = '') {
    return h('button', { class: 'btn' + (kind ? ' ' + kind : ''), type: 'button', text: label, title, 'aria-label': title, onclick });
  }
  function toggle(label, title) {
    const b = btn(label, title, () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); search(); }, 'icon');
    b.setAttribute('aria-pressed', 'false');
    return b;
  }
  const on = b => b.getAttribute('aria-pressed') === 'true';
  const selection = () => text.value.slice(text.selectionStart, text.selectionEnd);

  function autosize() {
    text.style.height = 'auto';
    text.style.height = text.scrollHeight + 'px';
  }

  function changed() {
    autosize();
    if (!findBar.hidden) search(true);
    else paint();
  }

  // Edits go through execCommand so the browser's undo stack (Ctrl+Z) keeps working.
  function replaceRange(start, end, str) {
    text.focus();
    text.setSelectionRange(start, end);
    if (!document.execCommand(str ? 'insertText' : 'delete', false, str)) text.setRangeText(str, start, end, 'end');
    changed();
  }

  function command(name) {
    text.focus();
    document.execCommand(name);
    changed();
  }

  async function paste() {
    try {
      const clip = await navigator.clipboard.readText();
      replaceRange(text.selectionStart, text.selectionEnd, clip);
    } catch {
      status.textContent = 'The browser blocked the Paste button. Press Ctrl+V to paste.';
    }
  }

  function save() {
    onSave?.(text.value);
  }

  /* ---------- find / replace ---------- */
  function openFind(withReplace) {
    findBar.hidden = false;
    const sel = selection();
    if (sel && !sel.includes('\n')) findIn.value = sel;
    search();
    const target = withReplace ? replIn : findIn;
    target.focus();
    target.select();
  }

  function closeFind() {
    findBar.hidden = true;
    matches = [];
    cur = -1;
    paint();
    text.focus();
  }

  function search(keepPosition = false) {
    const q = findIn.value;
    matches = [];
    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const source = on(wholeWord) ? `(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])` : escaped;
      const re = new RegExp(source, on(matchCase) ? 'gu' : 'giu');
      for (const m of text.value.matchAll(re)) if (m[0]) matches.push([m.index, m.index + m[0].length]);
    }
    if (!matches.length) cur = -1;
    else if (keepPosition && cur >= 0) cur = Math.min(cur, matches.length - 1);
    else {
      const from = text.selectionStart;
      cur = Math.max(0, matches.findIndex(([s]) => s >= from));
    }
    paint(true);
  }

  function step(dir) {
    if (!matches.length) return;
    cur = (cur + dir + matches.length) % matches.length;
    text.setSelectionRange(...matches[cur]);
    paint(true);
  }

  function replaceOne() {
    if (cur < 0) return;
    const [s, e] = matches[cur];
    replaceRange(s, e, replIn.value);
    search(true);
    replIn.focus();
  }

  function replaceAll() {
    if (!matches.length) return;
    let out = text.value;
    for (let i = matches.length - 1; i >= 0; i--) out = out.slice(0, matches[i][0]) + replIn.value + out.slice(matches[i][1]);
    const n = matches.length;
    replaceRange(0, text.value.length, out); // one undo step
    search();
    count.textContent = `Replaced ${n}`;
    replIn.focus();
  }

  // Mirror the text with <mark>s behind the textarea, and refresh the counters.
  function paint(scroll = false) {
    const parts = [];
    let last = 0;
    matches.forEach(([s, e], i) => {
      parts.push(text.value.slice(last, s), h('mark', { class: i === cur ? 'cur' : '', text: text.value.slice(s, e) }));
      last = e;
    });
    parts.push(text.value.slice(last), ' ');
    mirror.replaceChildren(...parts);
    count.textContent = findIn.value ? (matches.length ? `${cur + 1} of ${matches.length}` : 'No results') : '';
    if (scroll && cur >= 0) mirror.querySelector('mark.cur')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const words = (text.value.match(/\S+/g) || []).length;
    status.textContent = `${words.toLocaleString()} words · ${text.value.length.toLocaleString()} characters` +
      (text.value !== initial ? ' · unsaved changes' : '');
  }

  /* ---------- keyboard ---------- */
  function editorKeys(e) {
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (mod && key === 'f') { e.preventDefault(); openFind(false); }
    else if (mod && key === 'h') { e.preventDefault(); openFind(true); }
    else if (mod && key === 's') { e.preventDefault(); save(); }
    else if (e.key === 'F3') { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
    else if (e.key === 'Escape' && !findBar.hidden) { e.preventDefault(); closeFind(); }
  }
  function findKeys(e) {
    if (e.key === 'Enter') { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
  }
  function replaceKeys(e) {
    if (e.key === 'Enter') { e.preventDefault(); e.ctrlKey || e.metaKey ? replaceAll() : replaceOne(); }
  }

  return { el, dirty: () => text.value !== initial };
}
