// Small DOM + formatting helpers shared by the popup and history pages.
import { renderMarkdown } from '../lib/markdown.js';

export const $ = (sel, root = document) => root.querySelector(sel);

/** h('button', { class: 'btn', text: 'Hi', onclick }, ...children). Props set as DOM properties when they exist. */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el) el[k] = v;
    else if (v !== false) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter(c => c != null && c !== false));
  return el;
}

export const fmtTime = ts => new Date(ts).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const fmtDate = ts => new Date(ts).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function fmtDuration(ms) {
  const m = Math.max(1, Math.round(ms / 60000));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function timeAgo(ts) {
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return fmtDate(ts);
}

export function dayLabel(ts) {
  const d = new Date(ts);
  const now = new Date();
  const days = Math.round((new Date(now.toDateString()) - new Date(d.toDateString())) / 864e5);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

export async function copyText(text, button) {
  await navigator.clipboard.writeText(text);
  flash(button);
}

/** Copy Markdown as formatted HTML (pastes with headings/bullets into email, Slack, Docs) plus plain text. */
export async function copyRich(md, button) {
  const box = document.createElement('div');
  box.append(renderMarkdown(md, { plainTasks: true }));
  try {
    await navigator.clipboard.write([new ClipboardItem({
      'text/html': new Blob([box.innerHTML], { type: 'text/html' }),
      'text/plain': new Blob([md], { type: 'text/plain' }),
    })]);
  } catch {
    await navigator.clipboard.writeText(md);
  }
  flash(button);
}

function flash(button) {
  if (!button) return;
  const label = button.textContent;
  button.textContent = 'Copied ✓';
  setTimeout(() => (button.textContent = label), 1500);
}

export function downloadText(filename, text, type = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  h('a', { href: url, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export { openHistory } from '../lib/open.js';
