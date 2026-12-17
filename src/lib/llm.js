// Provider dispatch. Long transcripts are summarized in chunks, then merged (keeps small local models accurate).
import * as ollama from './providers/ollama.js';
import * as gemini from './providers/gemini.js';
import * as chromeAI from './providers/chrome.js'; // not "chrome": that would shadow the chrome.* API
import { SYSTEM, notesPrompt, chunkPrompt, mergePrompt } from './prompt.js';

// A provider exports: MAX_CHARS (transcript chars per request) and complete({ system, prompt, settings }) -> string.
export const PROVIDERS = { chrome: chromeAI, ollama, gemini };
export const providerFor = settings => PROVIDERS[settings.provider] || ollama;

/** Markdown notes for a note record. previous = notes of the last meeting in the same series ('' if none). */
export async function generateNotes(note, settings, previous = '') {
  const provider = providerFor(settings);
  const ask = prompt => provider.complete({ system: SYSTEM, prompt, settings });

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
