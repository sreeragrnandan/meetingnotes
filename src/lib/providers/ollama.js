// Ollama (local, free). The background worker rewrites the Origin header so no OLLAMA_ORIGINS setup is needed.
import { ORIGINS } from '../firefox.js';

export const MAX_CHARS = 12000; // ~3k tokens per request

const base = url => (url || 'http://localhost:11434').replace(/\/+$/, '');

/** True for errors that mean Ollama isn't usable yet: not reachable (also the pre-1.0.2 wording saved on old notes), blocked, or no model. */
export const isSetupError = msg => /^(Either Ollama isn't set up|Can't reach Ollama|Ollama blocked|No Ollama model)/.test(msg || '');

const CUT = 'The connection to Ollama was cut off before it finished. Please retry.';
const MAX_TRIES = 8;
const cutError = () => Object.assign(new Error(CUT), { cut: true });

async function call(url, path, init) {
  let res;
  try {
    res = await fetch(base(url) + path, init);
  } catch {
    throw Object.assign(new Error(`Either Ollama isn't set up yet, or we can't reach it at ${base(url)}. If it's installed, start it and retry.`), { cut: true });
  }
  if (res.status === 403) {
    throw new Error(`Ollama blocked the request (403). Set the environment variable OLLAMA_ORIGINS=${ORIGINS} and restart Ollama.`);
  }
  if (!res.ok) throw new Error(`Ollama error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res;
}

export async function listModels(url) {
  const data = await (await call(url, '/api/tags')).json();
  return (data.models || []).map(m => m.name);
}

export async function complete({ system, prompt, settings }) {
  const model = settings.ollamaModel || (await listModels(settings.ollamaUrl))[0];
  if (!model) throw new Error('No Ollama model installed. Run: ollama pull llama3.2');
  const body = JSON.stringify({
    model,
    stream: true,
    messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
    options: { temperature: 0.2, num_ctx: 8192 },
  });
  // When the computer's network changes (Wi-Fi, VPN, virtual adapters), Firefox drops connections that are silent for 5 s,
  // even to localhost. Streaming keeps the answer from being silent; while Ollama still reads the prompt it can be cut,
  // so ask again: Ollama remembers what it has already read.
  for (let tries = 1; ; tries++) {
    try {
      const text = await readStream(await call(settings.ollamaUrl, '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }));
      return text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    } catch (e) {
      if (!e.cut) throw e;
      await listModels(settings.ollamaUrl); // Ollama really gone? Then this throws the "isn't set up" error.
      if (tries === MAX_TRIES) throw cutError();
    }
  }
}

/** Ollama streams one JSON object per line: { message: { content }, done } or { error }. -> the whole answer */
async function readStream(res) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let rest = '';
  for (;;) {
    const { value, done } = await reader.read().catch(() => { throw cutError(); });
    const lines = (rest + decoder.decode(value, { stream: !done })).split('\n');
    rest = done ? '' : lines.pop();
    for (const line of lines.filter(l => l.trim())) {
      let part;
      try { part = JSON.parse(line); } catch { throw cutError(); }
      if (part.error) throw new Error(`Ollama error: ${String(part.error).slice(0, 200)}`);
      text += part.message?.content || '';
      if (part.done) return text;
    }
    if (done) throw cutError(); // ended without the final "done" line
  }
}
