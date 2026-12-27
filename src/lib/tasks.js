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

const JOIN = String.raw`(?:[,&/+]|and\b)`;
const BOLD_OWNERS = new RegExp(String.raw`^((?:\*\*[^*]+\*\*\s*(?:${JOIN}\s*)*)+)(.?)`);
const NOBODY = /^(owner|unassigned|unknown|none|n\/a|tbd|not specified)$/i;

/** Who a task belongs to: "**Ana** & **Ben** — task" -> ['Ana', 'Ben'], [] if nobody. Plain (not bold) names count only if they are in `known`. */
export function taskOwners(text, known = []) {
  const [, bold, next] = text.match(BOLD_OWNERS) || [];
  const isOwner = bold && (/[—–:-]/.test(next) || /:\*\*\s*$/.test(bold)); // else it's just a bold word in the task
  const head = isOwner ? bold : text.match(/^(.{1,80}?)(?:\s+[—–-]\s|:\s)/)?.[1] || '';
  const names = head.replace(/\*\*|\([^)]*\)/g, '').split(new RegExp(String.raw`\s*(?:[,&/+:]|\band\b)\s*`, 'i'))
    .map(n => n.trim()).filter(n => n && !NOBODY.test(n));
  const ok = new Set(['you', 'team', ...known.map(k => k.toLowerCase())]);
  return isOwner || names.every(n => ok.has(n.toLowerCase())) ? [...new Set(names)] : [];
}

/** A note's tasks with their owners; the user's own names (myNames() in transcript.js) become "You". */
export const ownedTasks = (note, me) => extractTasks(note.notes).map(t => ({
  ...t,
  owners: [...new Set(taskOwners(t.text, note.participants).map(n => (me.includes(n.toLowerCase()) ? 'You' : n)))],
}));
