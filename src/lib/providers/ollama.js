// Ollama (local, free). The background worker rewrites the Origin header so no OLLAMA_ORIGINS setup is needed.
import { ORIGINS } from '../firefox.js';

export const MAX_CHARS = 12000; // ~3k tokens per request

const base = url => (url || 'http://localhost:11434').replace(/\/+$/, '');

/** True for errors that mean Ollama isn't usable yet: not reachable (also the pre-1.0.2 wording saved on old notes), blocked, or no model. */
export const isSetupError = msg => /^(Either Ollama isn't set up|Can't reach Ollama|Ollama blocked|No Ollama model)/.test(msg || '');

async function call(url, path, init) {
  let res;
  try {
    res = await fetch(base(url) + path, init);
  } catch {
    throw new Error(`Either Ollama isn't set up yet, or we can't reach it at ${base(url)}. If it's installed, start it and retry.`);
  }
  if (res.status === 403) {
    throw new Error(`Ollama blocked the request (403). Set the environment variable OLLAMA_ORIGINS=${ORIGINS} and restart Ollama.`);
  }
  if (!res.ok) throw new Error(`Ollama error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

export async function listModels(url) {
  const data = await call(url, '/api/tags');
  return (data.models || []).map(m => m.name);
}

export async function complete({ system, prompt, settings }) {
  const model = settings.ollamaModel || (await listModels(settings.ollamaUrl))[0];
  if (!model) throw new Error('No Ollama model installed. Run: ollama pull llama3.2');
  const data = await call(settings.ollamaUrl, '/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
      options: { temperature: 0.2, num_ctx: 8192 },
    }),
  });
  return (data.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}
