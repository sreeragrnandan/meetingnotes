// Google Gemini (cloud, free API key from AI Studio). The key is read here only, never by content scripts.
import { getGeminiKey } from '../storage.js';

const API = 'https://generativelanguage.googleapis.com/v1beta';
export const KEY_URL = 'https://aistudio.google.com/app/apikey';
export const MAX_CHARS = 400000; // large context: one request for almost any meeting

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
  if (!res.ok) throw new Error(`Gemini: ${data.error?.message || 'error ' + res.status}`);
  const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
  if (!text) throw new Error(`Gemini returned no text (${data.candidates?.[0]?.finishReason || 'unknown reason'}).`);
  return text;
}

export async function verifyKey(key) {
  const res = await fetch(`${API}/models?pageSize=1`, { headers: { 'x-goog-api-key': key } });
  return res.ok;
}
