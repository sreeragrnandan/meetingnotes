// Chrome built-in AI: Gemini Nano runs on this computer via the Prompt API (LanguageModel, Chrome 138+).
// Free, private, no setup beyond a one-time model download that Chrome manages.
export const MAX_CHARS = 10000; // small context window: long meetings are chunked by llm.js
// Chrome reports download progress as a fraction, not bytes, and the size changes between model versions.
export const APPROX_BYTES = 4e9;

// The model officially supports these languages. availability() and create() must get the same options.
const LANGS = ['en', 'es', 'ja', 'de', 'fr'];
const OPTS = {
  expectedInputs: [{ type: 'text', languages: LANGS }],
  expectedOutputs: [{ type: 'text', languages: LANGS }],
};
const LM = () => globalThis.LanguageModel;

/** 'missing' (Chrome too old) | 'unavailable' (device can't run it) | 'downloadable' | 'downloading' | 'available' */
export async function status() {
  if (!LM()) return 'missing';
  try { return await LM().availability(OPTS); } catch { return 'unavailable'; }
}

/** Starts (or joins) the one-time model download. Call from a click.
 *  onProgress(fraction 0..1, bytes) where bytes = { loaded, total } if Chrome reports real sizes, else null. */
export async function download(onProgress = () => {}) {
  const session = await LM().create({
    ...OPTS,
    monitor: m => m.addEventListener('downloadprogress', e => {
      const bytes = e.total > 1 ? { loaded: e.loaded, total: e.total } : null;
      onProgress(bytes ? e.loaded / e.total : e.loaded, bytes);
    }),
  });
  session.destroy();
}

export async function complete({ system, prompt }) {
  const state = await status();
  if (state === 'missing') throw new Error("This Chrome has no built-in AI. Update Chrome, or use Ollama or Cloud in settings.");
  if (state === 'unavailable') throw new Error("This computer can't run Chrome's built-in AI. Use Ollama or Cloud in settings.");
  if (state !== 'available') throw new Error("Chrome's AI model isn't downloaded yet. Open settings to download it, then click Retry.");

  // Extensions must set temperature and topK together.
  const p = LM().params ? await LM().params().catch(() => null) : null;
  const session = await LM().create({
    ...OPTS,
    initialPrompts: [{ role: 'system', content: system }],
    ...(p?.defaultTopK ? { temperature: 0.2, topK: p.defaultTopK } : {}),
  });
  try {
    return (await session.prompt(prompt)).trim();
  } catch (err) {
    if (err?.name === 'QuotaExceededError') throw new Error("Too long for Chrome's built-in AI. Pick Cloud in settings, then click Retry.");
    throw new Error(`Chrome AI: ${err?.message || err}`);
  } finally {
    session.destroy();
  }
}
