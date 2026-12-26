// Google Gemini (cloud, free API key from AI Studio). The key is read here only, never by content scripts.
import { getGeminiKey } from '../storage.js';

const API = 'https://generativelanguage.googleapis.com/v1beta';
export const KEY_URL = 'https://aistudio.google.com/app/apikey';
export const MAX_CHARS = 400000; // large context: one request for almost any meeting

/** True for errors that mean Gemini isn't available: API error (quota, overloaded, bad key), offline, or no key. */
export const isGeminiError = msg => /^(Gemini: |Gemini is busy|Can't reach Gemini|Add a Gemini API key)/.test(msg || '');

export async function complete({ system, prompt, settings }) {
  const key = await getGeminiKey();
  if (!key) throw new Error('Add a Gemini API key in settings, or switch back to Ollama.');
  const model = encodeURIComponent((settings.geminiModel || 'gemini-flash-latest').replace(/^models\//, ''));
  const res = await fetch(`${API}/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2 },
    }),
  }).catch(() => { throw new Error("Can't reach Gemini. Check your internet connection."); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw apiError(res.status, data.error);
  const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
  if (!text) throw new Error(`Gemini returned no text (${data.candidates?.[0]?.finishReason || 'unknown reason'}).`);
  return text;
}

// 5xx = overloaded, 429 = a limit was reached. Both are worth another try (lib/retry.js), except a daily limit:
// that one often comes with a short retryDelay too, so look at which quota was hit first.
function apiError(status, error) {
  const details = Array.isArray(error?.details) ? error.details : [];
  const quotas = details.flatMap(d => d.violations || []).map(v => v.quotaId || '');
  if (status === 429 && quotas.some(q => /PerDay/i.test(q))) {
    return new Error('Gemini: you\'ve reached your daily limit. It resets at midnight Pacific time.');
  }
  const err = new Error(status >= 500 ? 'Gemini is busy right now. Please retry after some time.' : `Gemini: ${error?.message || 'error ' + status}`);
  err.busy = [429, 500, 502, 503, 504].includes(status);
  err.retryAfter = parseFloat(details.find(d => d.retryDelay)?.retryDelay) || 0; // "37s"
  return err;
}

export async function verifyKey(key) {
  const res = await fetch(`${API}/models?pageSize=1`, { headers: { 'x-goog-api-key': key } });
  return res.ok;
}
