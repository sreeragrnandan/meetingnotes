// "Gemini is busy. Trying again in 30 seconds…" with a countdown, shown while lib/retry.js waits.
import { h } from './util.js';

/** until: when the next try starts (ms). onStop() ends the waiting, so the error and its setup guide show up. */
export function waitState(until, onStop) {
  const text = h('span');
  const stop = h('button', { class: 'btn', type: 'button', text: 'Stop waiting', onclick: () => { stop.disabled = true; onStop(); } });
  const tick = () => {
    const s = Math.ceil((until - Date.now()) / 1000);
    text.textContent = s > 0 ? `Gemini is busy. Trying again in ${s} second${s === 1 ? '' : 's'}…` : 'Trying Gemini again…';
    stop.hidden = s <= 0; // nothing to stop once the next try is running
    if (s > 0) setTimeout(() => text.isConnected && tick(), 1000);
  };
  tick();
  return h('div', { class: 'state waiting' }, h('span', { class: 'spinner' }), text, stop);
}
