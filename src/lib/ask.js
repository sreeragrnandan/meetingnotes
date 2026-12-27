// AI search: rank notes by period ("last week") and keywords -> fit the best into the model's budget -> LLM answers with cited sources.
// Works on transcripts too, so transcript-only meetings are searchable. Runs in the history page.
import { getAllNotes } from './storage.js';
import { providerFor, complete } from './llm.js';
import { ASK_SYSTEM, askPrompt } from './prompt.js';
import { periodIn, plainDate } from './when.js';

const STOP = new Set(('a an and are about all any as at be by can did do does for from get give how i in is it me my ' +
  'note notes of on or show tell that the their them there these this to was we were what when where which who why ' +
  'with you your context file files meeting meetings discuss discussed discussing talk talked find list').split(' '));

export const keywords = q =>
  [...new Set(q.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])].filter(t => t.length > 1 && !STOP.has(t));

/** -> { answer (markdown), sources: [{ ref, id, title, startedAt }] }. Pass `only` to ask about specific notes. wait: see complete() in llm.js. */
export async function askNotes(question, settings, only = null, wait = {}) {
  const provider = providerFor(settings);
  const period = only ? null : periodIn(question);
  const keys = keywords(period ? question.replace(/\s+/g, ' ').replace(period.phrase, ' ') : question);
  const inPeriod = n => !!period && n.startedAt >= period.start && n.startedAt < period.end;
  const ranked = (only || (await getAllNotes()))
    .map(n => ({ n, score: score(n, keys), match: inPeriod(n) }))
    .sort((a, b) => b.match - a.match || b.score - a.score || b.n.startedAt - a.n.startedAt);
  if (!ranked.length) return { answer: 'You have no meeting notes yet.', sources: [] };

  // Small local models get the best-matching excerpts; Gemini's large budget fits nearly everything.
  const budget = provider.MAX_CHARS;
  // A busy week shares the budget between its meetings, so more of them fit.
  const share = Math.max(4, ranked.filter(r => r.match).length);
  const perNote = only?.length === 1 ? budget : Math.max(1500, Math.min(20000, Math.floor(budget / share)));
  const picked = [];
  let used = 0;
  for (const { n } of ranked) {
    const block = context(n, keys, perNote);
    if (picked.length && used + block.length > budget) break;
    picked.push({ ...n, block });
    used += block.length;
  }

  const raw = await complete({
    system: ASK_SYSTEM,
    prompt: askPrompt(question, picked.map((n, i) => `[${i + 1}] ${n.block}`), settings, dates(period, ranked, picked.length)),
    settings,
  }, wait);
  const listed = raw.match(/SOURCES:([^\n]*)\s*$/i)?.[1] || '';
  const cited = [...raw.matchAll(/\[(\d+)\]/g)].map(m => m[1]);
  const refs = [...new Set([...listed.match(/\d+/g) || [], ...cited].map(Number))]
    .filter(r => r >= 1 && r <= picked.length)
    .sort((a, b) => a - b);
  return {
    answer: raw.replace(/\n?SOURCES:[^\n]*\s*$/i, '').trim(),
    sources: refs.map(ref => {
      const { id, title, startedAt } = picked[ref - 1];
      return { ref, id, title, startedAt };
    }),
  };
}

// Today's date, and what the period in the question means, for the prompt.
function dates(period, ranked, shown) {
  const today = `Today is ${plainDate(Date.now())}.`;
  if (!period) return today;
  const range = [...new Set([plainDate(period.start), plainDate(period.end - 1)])].join(' to ');
  const found = ranked.filter(r => r.match).length;
  return `${today} In the question, "${period.phrase}" means ${range}. The user has ${found || 'no'} saved meeting${found === 1 ? '' : 's'} from then${found > shown ? `; only ${shown} fit below, so say the answer may be incomplete` : found ? ', listed first' : ''}.`;
}

function score(n, keys) {
  const title = `${n.title} ${n.meetingName || ''}`.toLowerCase();
  const body = `${n.notes || ''}\n${n.transcript || ''}`.toLowerCase();
  return keys.reduce((s, k) => s + (title.includes(k) ? 5 : 0) + Math.min(body.split(k).length - 1, 10), 0);
}

function context(n, keys, max) {
  const head = `Meeting: ${n.title}\nDate: ${plainDate(n.startedAt)}\n`;
  const notes = n.notes ? `Notes:\n${n.notes}\n` : '';
  const room = max - head.length - notes.length - 25;
  const transcript = room > 300 ? `Transcript excerpt:\n${excerpt(n.transcript || '', keys, room)}` : '';
  return (head + notes + transcript).slice(0, max);
}

// Windows of text around keyword hits (or the start, if none) up to max chars.
function excerpt(text, keys, max) {
  if (text.length <= max) return text;
  const lower = text.toLowerCase();
  const spans = [];
  for (const k of keys) {
    for (let i = lower.indexOf(k), c = 0; i >= 0 && c < 6; i = lower.indexOf(k, i + 1), c++) {
      spans.push([Math.max(0, i - 400), Math.min(text.length, i + 400)]);
    }
  }
  if (!spans.length) return text.slice(0, max);
  spans.sort((a, b) => a[0] - b[0]);
  let out = '';
  let end = -1;
  for (const [s, e] of spans) {
    if (out.length >= max) break;
    if (s > end) out += (out ? ' … ' : '') + text.slice(s, e);
    else if (e > end) out += text.slice(end, e);
    end = Math.max(end, e);
  }
  return out.slice(0, max);
}
