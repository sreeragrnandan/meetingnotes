// "Assess my contribution": coaching on how the user took part in one meeting. Result saved as note.coaching.
import { getSettings, getNote, saveNote } from '../lib/storage.js';
import { providerFor } from '../lib/llm.js';
import { COACH_SYSTEM, coachPrompt } from '../lib/prompt.js';
import { myNames, speakerStats, focusTranscript } from '../lib/transcript.js';
import { notify } from './notes.js';

const running = new Set();

export async function assess(id) {
  if (running.has(id)) return;
  running.add(id);
  const keepAlive = setInterval(() => chrome.runtime.getPlatformInfo(), 20e3);
  try {
    const note = await getNote(id);
    if (!note?.transcript) throw new Error('This meeting has no transcript to assess.');
    await update(id, { status: 'pending', error: '', startedAt: Date.now() });
    const settings = await getSettings();
    const names = myNames(settings);
    const stats = speakerStats(note.transcript, names);
    const provider = providerFor(settings);
    const transcript = focusTranscript(note.transcript, names, Math.max(6000, provider.MAX_CHARS - 6000));
    const text = await provider.complete({ system: COACH_SYSTEM, prompt: coachPrompt(note, stats, transcript, settings), settings });
    await update(id, { status: 'done', text: text.replace(/<think>[\s\S]*?<\/think>/g, '').trim(), stats, at: Date.now() });
    notify('note:' + id, 'Your contribution review is ready', note.title);
  } catch (e) {
    await update(id, { status: 'error', error: e?.message || String(e) });
  } finally {
    clearInterval(keepAlive);
    running.delete(id);
  }
}

async function update(id, coaching) {
  const n = await getNote(id);
  if (n) await saveNote({ ...n, coaching: { ...n.coaching, ...coaching } });
}
