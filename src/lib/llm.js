// Provider dispatch. Long transcripts are summarized in chunks, then merged (keeps small local models accurate).
import * as ollama from './providers/ollama.js';
import * as gemini from './providers/gemini.js';
import * as claude from './providers/claude.js';
import { withRetry } from './retry.js';
import { cloudAllowed, CLOUD_REFUSED } from './firefox.js';
import { SYSTEM, notesPrompt, chunkPrompt, mergePrompt } from './prompt.js';

// A provider exports: MAX_CHARS (transcript chars per request) and complete({ system, prompt, settings }) -> string.
export const PROVIDERS = { ollama, gemini, claude };
export const providerFor = settings => PROVIDERS[settings.provider] || ollama;

/** One request to the picked engine; waits and retries while it is busy. wait = { onWait(time), signal } (lib/retry.js). */
export const complete = (request, wait) => withRetry(async () => {
  const provider = providerFor(request.settings);
  if (provider !== ollama && !(await cloudAllowed())) throw new Error(CLOUD_REFUSED); // Firefox only
  return provider.complete(request);
}, wait);

/** Markdown notes for a note record. previous = notes of the last meeting in the same series ('' if none). */
export async function generateNotes(note, settings, previous = '', wait = {}) {
  const provider = providerFor(settings);
  const ask = prompt => complete({ system: SYSTEM, prompt, settings }, wait);

  if (note.transcript.length <= provider.MAX_CHARS) return ask(notesPrompt(note, note.transcript, settings, previous));

  const parts = chunk(note.transcript, provider.MAX_CHARS);
  const partials = [];
  for (let i = 0; i < parts.length; i++) partials.push(await ask(chunkPrompt(parts[i], i, parts.length, settings)));
  return ask(mergePrompt(note, partials, settings, previous));
}

function chunk(text, max) {
  const lines = text.split('\n').flatMap(l => l.match(new RegExp(`[\\s\\S]{1,${max}}`, 'g')) || []);
  const parts = [];
  let cur = '';
  for (const line of lines) {
    if (cur && cur.length + line.length + 1 > max) { parts.push(cur); cur = ''; }
    cur += (cur ? '\n' : '') + line;
  }
  if (cur) parts.push(cur);
  return parts;
}
