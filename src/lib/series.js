// Recurring meetings are grouped by the calendar name captured when the call started (note.meetingName).
const GENERIC = /^([a-z]{3}-[a-z]{4}-[a-z]{3}|google meet|meet|microsoft teams|teams|zoom|zoom meeting|meeting|calls?|chat|untitled meeting)?$/i;

export const seriesName = n => {
  const name = (n?.meetingName || '').trim();
  return GENERIC.test(name) ? '' : name;
};

export const sameSeries = (a, b) => {
  const name = seriesName(a);
  return !!name && name.toLowerCase() === seriesName(b).toLowerCase();
};

/** Most recent earlier meeting of the same series, from a notes index (newest first). */
export const previousInSeries = (index, note) =>
  index.find(m => m.id !== note.id && m.startedAt < note.startedAt && sameSeries(m, note));

export const seriesCount = (index, note) => index.filter(m => sameSeries(m, note)).length;
