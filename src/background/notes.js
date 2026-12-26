// Finished capture session -> note record -> (if autoNotes) LLM -> saved note + notification.
import { getSettings, getNote, saveNote, listNotes } from '../lib/storage.js';
import { generateNotes } from '../lib/llm.js';
import { toTranscript, speakers, wordCount } from '../lib/transcript.js';
import { previousInSeries } from '../lib/series.js';

const MIN_WORDS = 25; // keep in sync with content/capture.js
const running = new Map(); // note id -> AbortController that ends waiting for a busy engine

export async function finalize(session) {
  if (!session?.meeting) return;
  const { meeting, lines = [] } = session;
  const transcript = toTranscript(lines);
  const endedAt = Date.now();

  if (wordCount(transcript) < MIN_WORDS) {
    if (endedAt - meeting.startedAt > 3 * 60e3) {
      notify('nocaptions', 'No notes for this meeting', 'No captions were captured. Turn on captions during the call next time.');
    }
    return;
  }

  const { autoNotes } = await getSettings();
  const id = crypto.randomUUID();
  await saveNote({
    id,
    title: meeting.title || 'Untitled meeting', // replaced by the AI's topic title once notes are written
    meetingName: meeting.title || '',
    platform: meeting.platform,
    url: meeting.url,
    startedAt: meeting.startedAt,
    endedAt,
    participants: speakers(lines),
    transcript,
    notes: '',
    status: autoNotes ? 'pending' : 'transcript', // transcript only: nothing is sent to any AI model
  });
  if (autoNotes) return generate(id);
}

export async function generate(id) {
  if (running.has(id)) return;
  const stop = new AbortController();
  running.set(id, stop);
  // Extension API calls keep the service worker alive during long LLM requests.
  const keepAlive = setInterval(() => chrome.runtime.getPlatformInfo(), 20e3);
  const note = await getNote(id);
  let patch = null;
  try {
    if (!note) return;
    await saveNote({ ...note, status: 'pending', error: '', waitUntil: 0 });
    const settings = await getSettings();
    // Recurring meeting? Give the model last time's notes so it can report progress.
    const prevMeta = previousInSeries(await listNotes(), note);
    const previous = prevMeta ? (await getNote(prevMeta.id))?.notes || '' : '';
    const { title, body } = splitTitle(await generateNotes(note, settings, previous, { onWait: until => setWait(id, until), signal: stop.signal }));
    patch = { notes: body, title: title || note.title, status: 'done', error: '', provider: settings.provider };
    notify('note:' + id, 'Meeting notes ready', patch.title);
  } catch (e) {
    patch = { status: 'error', error: e?.message || String(e) };
    if (!stop.signal.aborted) notify('note:' + id, "Couldn't write meeting notes", `${note.title}: ${patch.error}`);
  } finally {
    clearInterval(keepAlive);
    running.delete(id);
    const fresh = await getNote(id); // merge onto the latest copy; skip if the user deleted it meanwhile
    if (patch && fresh) await saveNote({ ...fresh, ...patch, waitUntil: 0 });
  }
}

// The engine is busy: the pages show a countdown to the next try.
async function setWait(id, waitUntil) {
  const n = await getNote(id);
  if (n) await saveNote({ ...n, waitUntil });
}

/** "Stop waiting": fail now with the engine's error, so the user can pick another engine. */
export const stopWaiting = id => running.get(id)?.abort();

// A note left 'pending' by a worker that was shut down can never finish: mark it retryable.
export async function recoverInterrupted() {
  for (const meta of await listNotes()) {
    if (meta.status !== 'pending' || running.has(meta.id) || Date.now() - meta.updatedAt < 2 * 60e3) continue;
    const note = await getNote(meta.id);
    if (note) await saveNote({ ...note, status: 'error', error: 'Interrupted before finishing. Click Retry.' });
  }
}

function splitTitle(md) {
  const m = md.match(/^\s*#\s+(.+)\n?/);
  return m ? { title: m[1].trim(), body: md.slice(m[0].length).trim() } : { title: '', body: md.trim() };
}

export function notify(id, title, message, extra = {}) {
  chrome.notifications.create(id, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title,
    message: message.slice(0, 200),
    ...extra,
  });
}
