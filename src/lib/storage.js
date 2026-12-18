// All persistence. Everything lives in chrome.storage.local (never synced).
// Keys: settings, geminiKey, claudeKey, notesIndex (list metadata), note:<id> (full note), live ({tabId: session}).
// Exception: pending ask-mode questions live in chrome.storage.session (see getAsks).
const local = chrome.storage.local;

export const DEFAULTS = {
  mode: 'always',                    // 'always' | 'ask' | 'off'
  provider: 'ollama',                // 'ollama' | 'gemini' | 'claude'
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: '',                   // '' = first installed model
  geminiModel: 'gemini-flash-latest',
  claudeModel: 'claude-opus-5-5',
  autoNotes: true,                   // false = save transcript only; AI notes on demand ("Write notes")
  style: 'general',                  // note style, see STYLES in prompt.js
  instructions: '',                  // extra instructions for every note
  glossary: '',                      // names/terms captions get wrong
  myNames: '',                       // comma list: how the user appears in transcripts (besides "You")
  skipWords: '',                     // comma list: never capture meetings whose name contains one
  transcriptDays: 0,                 // delete raw transcripts (keep notes) after N days; 0 = never
};

// Serialize read-modify-write cycles inside one context (the service worker does most writes).
let queue = Promise.resolve();
function locked(fn) {
  const run = queue.then(fn);
  queue = run.catch(() => {});
  return run;
}

/* ---------- settings ---------- */
export async function getSettings() {
  const { settings } = await local.get('settings');
  const s = { ...DEFAULTS, ...settings };
  if (!['gemini', 'claude'].includes(s.provider)) s.provider = 'ollama'; // also maps the removed 'chrome' engine
  return s;
}
export async function setSettings(patch) {
  const next = { ...(await getSettings()), ...patch };
  await local.set({ settings: next });
  return next;
}
export const getGeminiKey = async () => (await local.get('geminiKey')).geminiKey || '';
export const setGeminiKey = key => (key ? local.set({ geminiKey: key }) : local.remove('geminiKey'));
export const getClaudeKey = async () => (await local.get('claudeKey')).claudeKey || '';
export const setClaudeKey = key => (key ? local.set({ claudeKey: key }) : local.remove('claudeKey'));

/* ---------- notes ---------- */
// note: { id, title, meetingName, platform, url, startedAt, endedAt, participants[], transcript, transcriptPurged,
//         notes (markdown), status: 'transcript'|'pending'|'done'|'error', error, provider, updatedAt,
//         coaching: { status: 'pending'|'done'|'error', text, stats, error, startedAt, at } }
// title: meeting name until AI notes exist, then the AI's title for what was discussed.
// meetingName: calendar name at capture time (groups recurring meetings, see lib/series.js).
const META = ['id', 'title', 'meetingName', 'platform', 'startedAt', 'endedAt', 'status', 'updatedAt'];
const pick = note => Object.fromEntries(META.map(k => [k, note[k]]));

export const listNotes = async () => (await local.get('notesIndex')).notesIndex || [];
export const getNote = async id => (await local.get('note:' + id))['note:' + id] || null;

export async function getAllNotes() {
  const all = await local.get(null);
  return Object.keys(all).filter(k => k.startsWith('note:')).map(k => all[k]);
}

export function saveNote(note) {
  return locked(async () => {
    note.updatedAt = Date.now();
    const index = (await listNotes()).filter(n => n.id !== note.id);
    index.push(pick(note));
    index.sort((a, b) => b.startedAt - a.startedAt);
    await local.set({ ['note:' + note.id]: note, notesIndex: index });
  });
}

/** Bulk save (backup import). */
export function saveNotes(notes) {
  return locked(async () => {
    const ids = new Set(notes.map(n => n.id));
    const index = (await listNotes()).filter(n => !ids.has(n.id));
    const writes = {};
    for (const n of notes) { writes['note:' + n.id] = n; index.push(pick(n)); }
    index.sort((a, b) => b.startedAt - a.startedAt);
    await local.set({ ...writes, notesIndex: index });
  });
}

/** Delete raw transcripts older than `days` from notes that have AI notes. Runs at most every 6 hours. */
export function purgeTranscripts(days) {
  return locked(async () => {
    const { lastPurge = 0 } = await local.get('lastPurge');
    if (!days || Date.now() - lastPurge < 6 * 3600e3) return;
    const cutoff = Date.now() - days * 864e5;
    const writes = { lastPurge: Date.now() };
    for (const n of await getAllNotes()) {
      if (n.transcript && n.notes && n.endedAt < cutoff) writes['note:' + n.id] = { ...n, transcript: '', transcriptPurged: true };
    }
    await local.set(writes);
  });
}

export function deleteNote(id) {
  return locked(async () => {
    const index = (await listNotes()).filter(n => n.id !== id);
    await local.remove('note:' + id);
    await local.set({ notesIndex: index });
  });
}

/* ---------- live capture sessions (crash/close recovery) ---------- */
// session: { meeting: { key, platform, title, url, startedAt }, lines: [{ s, t, at }],
//            captions: 'waiting'|'ok'|'missing', hint, tabId, updatedAt }
export const getLiveAll = async () => (await local.get('live')).live || {};
export const getLive = async tabId => (await getLiveAll())[tabId] || null;

function editLive(fn) {
  return locked(async () => {
    const live = await getLiveAll();
    const result = fn(live);
    await local.set({ live });
    return result;
  });
}
export const putLive = (tabId, session) =>
  editLive(live => { live[tabId] = { ...session, tabId, updatedAt: Date.now() }; });
export const takeLive = tabId =>
  editLive(live => { const s = live[tabId] || null; delete live[tabId]; return s; });
/* ---------- pending "take notes?" questions (ask mode) ---------- */
// chrome.storage.session (memory only, cleared when the browser closes). asks: { [tabId]: { ...meeting, tabId } }
export const getAsks = async () => (await chrome.storage.session.get('asks')).asks || {};
export const setAsk = (tabId, meeting) =>
  locked(async () => {
    const asks = await getAsks();
    if (meeting) asks[tabId] = { ...meeting, tabId };
    else delete asks[tabId];
    await chrome.storage.session.set({ asks });
  });

export const takeLiveWhere = pred =>
  editLive(live => {
    const taken = [];
    for (const [k, s] of Object.entries(live)) if (pred(s)) { taken.push(s); delete live[k]; }
    return taken;
  });
