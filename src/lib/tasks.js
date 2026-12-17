// Action items are Markdown task lines in a note: "- [ ] **Owner** — task". Line numbers match renderMarkdown's.
const TASK = /^(\s*(?:[-*+]|\d+[.)])\s+)\[([ xX])\](\s+)(.*)$/;

/** -> [{ line, done, text }] */
export function extractTasks(md = '') {
  return md.split('\n').flatMap((l, line) => {
    const m = l.match(TASK);
    return m ? [{ line, done: m[2] !== ' ', text: m[4] }] : [];
  });
}

export function setTaskDone(md, line, done) {
  const lines = md.split('\n');
  if (lines[line] != null) lines[line] = lines[line].replace(TASK, (_, a, __, b, rest) => `${a}[${done ? 'x' : ' '}]${b}${rest}`);
  return lines.join('\n');
}

export const openTaskCount = notes =>
  notes.reduce((n, note) => n + extractTasks(note.notes).filter(t => !t.done).length, 0);
