// Ollama (local, free). The background worker rewrites the Origin header so no OLLAMA_ORIGINS setup is needed.
export const MAX_CHARS = 12000; // ~3k tokens per request

const base = url => (url || 'http://localhost:11434').replace(/\/+$/, '');

async function call(url, path, init) {
  let res;
  try {
    res = await fetch(base(url) + path, init);
  } catch {
    throw new Error(`Can't reach Ollama at ${base(url)}. Start Ollama, or switch to Gemini.`);
  }
  if (res.status === 403) {
    throw new Error('Ollama blocked the request (403). Set the environment variable OLLAMA_ORIGINS=chrome-extension://* and restart Ollama.');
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
