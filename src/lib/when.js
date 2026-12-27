// Finds a time period in a question ("last week", "on Monday", "24 Dec", "since yesterday") for AI search. English only;
// for anything else the AI still gets today's date and the date of every meeting.
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const NUMBERS = { a: 1, one: 1, couple: 2, two: 2, few: 3, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10 };
const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DAY = '(sunday|monday|tuesday|wednesday|thursday|friday|saturday)';
const DAY_SHORT = '(sun|mon|tues?|wed|thu(?:rs?)?|fri|sat)';
const COUNT = `(\\d{1,3}|${Object.keys(NUMBERS).join('|')})(?: of)?`;

const at = (d, days = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
const count = s => Number(s) || NUMBERS[s];
const oneDay = d => [d, at(d, 1)];

// Without a year: the latest one that is not in the future.
function dayOf(now, day, month, year) {
  const m = MONTHS.indexOf(month.slice(0, 3));
  const make = y => new Date(y, m, Number(day));
  const d = year ? make(Number(year)) : make(now.getFullYear()) > now ? make(now.getFullYear() - 1) : make(now.getFullYear());
  return d.getMonth() === m ? oneDay(d) : null; // "31 Feb"
}

function weekday(now, prefix, name) {
  const back = (now.getDay() - DAYS.indexOf(name.slice(0, 3)) + 7) % 7;
  return oneDay(at(now, -(back || (prefix === 'last' ? 7 : 0))));
}

function calendar(now, which, unit, firstDay) {
  const back = which === 'this' ? 0 : 1;
  const y = now.getFullYear();
  if (unit === 'year') return [new Date(y - back, 0, 1), new Date(y - back + 1, 0, 1)];
  if (unit === 'month') return [new Date(y, now.getMonth() - back, 1), new Date(y, now.getMonth() - back + 1, 1)];
  const start = at(now, -((now.getDay() - firstDay + 7) % 7) - 7 * back);
  return [start, at(start, 7)];
}

function lastUnits(now, n, unit) {
  const start = unit === 'day' ? at(now, 1 - n) : unit === 'week' ? at(now, 1 - 7 * n) : new Date(now.getFullYear(), now.getMonth() - n, now.getDate());
  return [start, at(now, 1)];
}

function ago(now, n, unit) {
  if (unit === 'day') return oneDay(at(now, -n));
  if (unit === 'week') return [at(now, -7 * n - 3), at(now, -7 * n + 4)]; // around that day
  return [new Date(now.getFullYear(), now.getMonth() - n, 1), new Date(now.getFullYear(), now.getMonth() - n + 1, 1)];
}

function monthOf(now, name, year) {
  const m = MONTHS.indexOf(name.slice(0, 3));
  const y = Number(year) || now.getFullYear() - (m > now.getMonth() ? 1 : 0);
  return [new Date(y, m, 1), new Date(y, m + 1, 1)];
}

// First match wins, so the more specific patterns come first.
const PATTERNS = [
  ['(\\d{4})-(\\d{2})-(\\d{2})', (now, [y, m, d]) => (MONTHS[m - 1] ? dayOf(now, d, MONTHS[m - 1], y) : null)],
  [`(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MONTH}(?:,? (\\d{4}))?`, (now, [d, m, y]) => dayOf(now, d, m, y)],
  [`${MONTH} (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?`, (now, [m, d, y]) => dayOf(now, d, m, y)],
  ['day before yesterday', now => oneDay(at(now, -2))],
  ['yesterday', now => oneDay(at(now, -1))],
  ['today|this (?:morning|afternoon|evening)', now => oneDay(at(now))],
  [`(?:last|past|previous) ${COUNT} (day|week|month)s?`, (now, [n, unit]) => lastUnits(now, count(n), unit)],
  [`${COUNT} (day|week|month)s? ago`, (now, [n, unit]) => ago(now, count(n), unit)],
  ['(this|last|past|previous) (week|month|year)', (now, [which, unit], firstDay) => calendar(now, which, unit, firstDay)],
  [`(?:(last|this|on) )?${DAY}`, (now, [prefix, name]) => weekday(now, prefix, name)],
  [`(last|this|on|since) ${DAY_SHORT}`, (now, [prefix, name]) => weekday(now, prefix, name)],
  [`(?:in|during|from|of|for|last|this|since) ${MONTH}(?: (\\d{4}))?`, (now, [m, y]) => monthOf(now, m, y)],
].map(([source, period]) => [new RegExp(`(?<![\\p{L}\\p{N}])(?:(?:in|over|during|within) )?(?:the )?(?:${source})(?![\\p{L}\\p{N}])`, 'iu'), period]);

/** First day of the week where the user is (0 = Sunday); Monday if the browser can't tell. */
function firstWeekday() {
  try {
    const locale = new Intl.Locale(navigator.language);
    return (locale.getWeekInfo?.() || locale.weekInfo).firstDay % 7;
  } catch {
    return 1;
  }
}

/** -> { start, end, phrase } (timestamps, end not included) or null if the question names no period. */
export function periodIn(question, now = new Date(), firstDay = firstWeekday()) {
  const q = question.replace(/\s+/g, ' ');
  for (const [pattern, period] of PATTERNS) {
    const m = q.match(pattern);
    const found = m && period(now, m.slice(1).map(x => x?.toLowerCase()), firstDay);
    if (!found) continue;
    const since = /\bsince (the )?$/i.test(q.slice(0, m.index)) || /^since /i.test(m[0]);
    return { start: found[0].getTime(), end: (since ? at(now, 1) : found[1]).getTime(), phrase: m[0].trim() };
  }
  return null;
}

/** A date that can't be misread (12/11 can), like "Thu, 24 Dec 2026". */
export const plainDate = ts => new Date(ts).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
