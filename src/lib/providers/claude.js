// Anthropic Claude (cloud, the user's own pay-as-you-go API key). The key is read here only, never by content scripts.
// Raw HTTP on purpose: the extension has no build step, so the Anthropic SDK can't be bundled.
import { getClaudeKey } from '../storage.js';

const API = 'https://api.anthropic.com/v1';
export const KEY_URL = 'https://platform.claude.com/settings/keys';
export const DEFAULT_MODEL = 'claude-opus-5-5';
export const MAX_CHARS = 400000; // 1M-token context: one request for almost any meeting

// Models that accept server-side refusal fallbacks ("default" routes to a suitable model per refusal category).
const FALLBACK_MODELS = new Set(['claude-fable-5-2', 'claude-fable-5-1', 'claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5']);
// Models that accept output_config.effort (older ones reject it).
const EFFORT_MODELS = /^claude-(fable|mythos|opus-5|sonnet-5|haiku-5|opus-4-[5-8]|sonnet-4-6|opus-4-6)/;

const headers = key => ({
  'Content-Type': 'application/json',
  'x-api-key': key,
  'anthropic-version': '2026-10-21',
  // Extension requests carry an Origin header; the API only accepts those with this opt-in.
  'anthropic-dangerous-direct-browser-access': 'true',
});

export async function complete({ system, prompt, settings }) {
  const key = await getClaudeKey();
  if (!key) throw new Error('Add a Claude API key in settings, or switch to Ollama.');
  const model = (settings.claudeModel || DEFAULT_MODEL).trim();
  const fallback = FALLBACK_MODELS.has(model);
  const res = await fetch(`${API}/messages`, {
    method: 'POST',
    headers: { ...headers(key), ...(fallback ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}) },
    body: JSON.stringify({
      model,
      max_tokens: 16000,
      system,
      messages: [{ role: 'user', content: prompt }],
      ...(EFFORT_MODELS.test(model) ? { output_config: { effort: 'medium' } } : {}), // notes don't need deep reasoning
      ...(fallback ? { fallbacks: 'default' } : {}),
    }),
  }).catch(() => { throw new Error("Can't reach Claude. Check your internet connection."); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Claude: ${data.error?.message || 'error ' + res.status}`);
  if (data.stop_reason === 'refusal') throw new Error('Claude declined to write notes for this meeting. Try Gemini or Ollama.');
  // Thinking blocks come back empty by default; only text blocks are the answer.
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
  if (!text) throw new Error(`Claude returned no text (${data.stop_reason || 'unknown reason'}).`);
  return text;
}

export async function verifyKey(key) {
  const res = await fetch(`${API}/models?limit=1`, { headers: headers(key) });
  return res.ok;
}
