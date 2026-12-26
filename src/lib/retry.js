// Waits and tries again when an AI provider is busy. A provider marks such an error with
// err.busy = true and, if the server said how long to wait, err.retryAfter (seconds).
const WAITS = [30, 60, 90]; // seconds before the 2nd, 3rd and 4th try
const MAX_WAIT = 120;       // told to wait longer than this: give up and show the error

/** Result of run(). onWait(time) is told when the next try starts; signal ends the waiting with the provider's error. */
export async function withRetry(run, { onWait, signal } = {}) {
  for (let i = 0; ; i++) {
    try {
      return await run();
    } catch (err) {
      const seconds = Math.max(WAITS[i] && err.retryAfter ? Math.ceil(err.retryAfter) + 1 : WAITS[i], 5);
      if (!err.busy || !WAITS[i] || seconds > MAX_WAIT || signal?.aborted) throw err;
      await onWait?.(Date.now() + seconds * 1000);
      if (!(await sleep(seconds * 1000, signal))) throw err;
    }
  }
}

/** true after ms, false as soon as signal aborts. */
function sleep(ms, signal) {
  return new Promise(resolve => {
    if (signal?.aborted) return resolve(false);
    const stop = () => { clearTimeout(timer); resolve(false); };
    const timer = setTimeout(() => { signal?.removeEventListener('abort', stop); resolve(true); }, ms);
    signal?.addEventListener('abort', stop, { once: true });
  });
}
