// Tiny, safe Markdown -> DOM renderer (builds nodes, never uses innerHTML).
// Supports: headings, bullet/numbered/task lists, paragraphs, hr, **bold**, *italic*, `code`.
// Options: onTask(line, done) makes task checkboxes clickable; plainTasks renders ☐/☑ text (for rich copy).

export function renderMarkdown(md = '', { onTask, plainTasks } = {}) {
  const frag = document.createDocumentFragment();
  let list = null;
  let para = null;

  for (const [i, raw] of md.split('\n').entries()) {
    const line = raw.trimEnd();
    let m;
    if (!line.trim()) { list = para = null; continue; }

    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
      list = para = null;
      frag.append(node('h' + Math.min(6, m[1].length + 1), m[2]));
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      list = para = null;
      frag.append(document.createElement('hr'));
      continue;
    }
    if ((m = line.match(/^(\s*)([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?(.*)$/))) {
      const tag = /\d/.test(m[2]) ? 'OL' : 'UL';
      if (list?.tagName !== tag) frag.append((list = document.createElement(tag)));
      para = null;
      const li = node('li', m[4]);
      if (m[1].length >= 2) li.classList.add('sub');
      if (m[3]) {
        const done = /x/i.test(m[3]);
        li.classList.add('task');
        if (done) li.classList.add('done');
        if (plainTasks) li.prepend(done ? '☑ ' : '☐ ');
        else {
          const box = document.createElement('input');
          box.type = 'checkbox';
          box.checked = done;
          box.disabled = !onTask;
          if (onTask) box.addEventListener('change', () => onTask(i, box.checked));
          li.prepend(box);
        }
      }
      list.append(li);
      continue;
    }
    list = null;
    if (para) para.append(document.createElement('br'), ...renderInline(line.trim()));
    else frag.append((para = node('p', line.trim())));
  }
  return frag;
}

function node(tag, text) {
  const el = document.createElement(tag);
  el.append(...renderInline(text));
  return el;
}

/** Inline Markdown -> array of strings and elements. */
export function renderInline(text) {
  const out = [];
  const re = /\*\*(.+?)\*\*|__(.+?)__|\*(?!\s)(.+?)\*|`([^`]+)`/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const [tag, inner] =
      m[1] != null ? ['strong', m[1]] : m[2] != null ? ['strong', m[2]] : m[3] != null ? ['em', m[3]] : ['code', m[4]];
    const el = document.createElement(tag);
    el.textContent = inner;
    out.push(el);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
