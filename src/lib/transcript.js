// Transcript helpers. A transcript is one turn per line: "Speaker: text".

/** Caption lines [{ s: speaker, t: text }] -> transcript text (consecutive turns by one speaker merged). */
export function toTranscript(lines = []) {
  const turns = [];
  for (const { s, t } of lines) {
    const text = (t || '').trim();
    if (!text) continue;
    const speaker = s || 'Speaker';
    const last = turns.at(-1);
    if (last?.speaker === speaker) last.text += ' ' + text;
    else turns.push({ speaker, text });
  }
  return turns.map(x => `${x.speaker}: ${x.text}`).join('\n');
}

export const speakers = (lines = []) => [...new Set(lines.map(l => l.s).filter(Boolean))];

export const wordCount = text => (text || '').split(/\s+/).filter(Boolean).length;

const TURN = /^([^:\n]{1,60}):\s?(.*)$/;
const turns = transcript =>
  (transcript || '').split('\n').map(l => l.match(TURN)).filter(Boolean).map(m => ({ speaker: m[1].trim(), text: m[2] }));

/** Lowercased names that mean "the user": Meet's "You" plus the names set in settings. */
export const myNames = settings =>
  ['You', ...(settings.myNames || '').split(',')].map(x => x.trim().toLowerCase()).filter(Boolean);

const isMe = (speaker, names) => names.includes(speaker.toLowerCase());

/** Measured participation of the user. */
export function speakerStats(transcript, names) {
  const all = turns(transcript);
  const mine = all.filter(t => isMe(t.speaker, names));
  const total = all.reduce((n, t) => n + wordCount(t.text), 0);
  const my = mine.reduce((n, t) => n + wordCount(t.text), 0);
  return {
    label: mine[0]?.speaker || '',
    myWords: my,
    totalWords: total,
    share: total ? Math.round((my / total) * 100) : 0,
    myTurns: mine.length,
    totalTurns: all.length,
    speakers: [...new Set(all.map(t => t.speaker))],
    longestTurn: Math.max(0, ...mine.map(t => wordCount(t.text))),
  };
}

/** If too long, keep the user's turns plus one turn of context either side. */
export function focusTranscript(transcript, names, max) {
  if (transcript.length <= max) return transcript;
  const lines = transcript.split('\n');
  const keep = new Set();
  lines.forEach((l, i) => {
    const m = l.match(TURN);
    if (m && isMe(m[1].trim(), names)) [i - 1, i, i + 1].forEach(k => keep.add(k));
  });
  const focused = lines.filter((_, i) => keep.has(i)).join('\n');
  return (focused || transcript).slice(0, max);
}

/** Rename a speaker in a note's transcript, participants and (where unambiguous) notes. */
export function renameSpeaker(note, from, to) {
  const esc = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const transcript = (note.transcript || '').replace(new RegExp(`^${esc}:`, 'gm'), () => `${to}:`);
  let notes = (note.notes || '').replaceAll(`**${from}**`, `**${to}**`);
  if (!/^(you|speaker)$/i.test(from)) {
    notes = notes.replace(new RegExp(`(?<![\\p{L}\\p{N}_])${esc}(?![\\p{L}\\p{N}_])`, 'gu'), () => to);
  }
  const participants = [...new Set((note.participants || []).map(p => (p === from ? to : p)))];
  return { ...note, transcript, notes, participants };
}
