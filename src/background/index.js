// Service worker (an event page in Firefox): routes messages, asks (ask mode), toolbar badge, finalizes meetings, recovers after restarts.
import { getSettings, getLive, getLiveAll, putLive, takeLive, takeLiveWhere, getAsks, setAsk, purgeTranscripts } from '../lib/storage.js';
import { finalize, generate, stopWaiting, recoverInterrupted, notify } from './notes.js';
import { assess, stopWaiting as stopAssessWaiting } from './coach.js';
import { openHistory } from '../lib/open.js';
import { isFirefox } from '../lib/firefox.js';

const EXT_ORIGIN = chrome.runtime.getURL('');
const STALE_MS = 10 * 60e3; // a live session not updated for this long has lost its tab

// Messages from meeting tabs (content scripts). Second arg is the sender's tabId.
const fromContent = {
  async 'meeting:join'({ meeting }, tabId) {
    const { mode, autoNotes, skipWords } = await getSettings();
    if (isSkipped(meeting.title, skipWords)) return { mode: 'off' };
    const prev = await getLive(tabId);
    if (prev && prev.meeting.key === meeting.key && Date.now() - prev.updatedAt < STALE_MS) return { resume: prev, autoNotes };
    if (prev) finalize(await takeLive(tabId));
    if (mode === 'ask') askUser(tabId, meeting);
    return { mode, autoNotes };
  },
  async 'capture:update'({ session }, tabId) {
    await putLive(tabId, session);
    if ((await getAsks())[tabId]) clearAsk(tabId);
  },
  async 'capture:end'({ session }, tabId) {
    await takeLive(tabId);
    finalize(session);
  },
  'ask:done': (_, tabId) => clearAsk(tabId),
};

// Messages from extension pages (popup, history).
const fromPages = {
  'note:regenerate': ({ id }) => { generate(id); },
  'note:assess': ({ id }) => { assess(id); },
  'note:stop-waiting': ({ id }) => { stopWaiting(id); },
  'note:assess-stop-waiting': ({ id }) => { stopAssessWaiting(id); },
};

// "Never capture meetings named…": comma list, case-insensitive substring match.
const isSkipped = (title = '', words = '') =>
  words.split(',').map(w => w.trim().toLowerCase()).filter(Boolean).some(w => title.toLowerCase().includes(w));

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const isPage = sender.url?.startsWith(EXT_ORIGIN);
  const handler = (isPage ? fromPages : sender.tab ? fromContent : {})[msg?.type];
  if (!handler) return false;
  Promise.resolve(handler(msg, sender.tab?.id)).then(
    result => reply(result ?? { ok: true }),
    err => reply({ error: String(err?.message || err) }),
  );
  return true;
});

/* ---------- ask mode: a system notification, never anything on the meeting page ---------- */
function askUser(tabId, meeting) {
  setAsk(tabId, meeting);
  const title = meeting.title || 'Meeting';
  // Firefox notifications can't have buttons: a click means yes. "No" is in the popup, or just ignore it.
  if (isFirefox) return notify('ask:' + tabId, 'Take notes for this meeting?', `${title}. Click here to take notes.`);
  notify('ask:' + tabId, 'Take notes for this meeting?', title, {
    buttons: [{ title: 'Take notes' }, { title: 'Not now' }],
    requireInteraction: true,
    silent: true,
  });
}

function clearAsk(tabId) {
  chrome.notifications.clear('ask:' + tabId);
  return setAsk(tabId, null);
}

chrome.notifications.onButtonClicked.addListener((id, button) => {
  if (id.startsWith('ask:')) answerAsk(id, button === 0);
});

function answerAsk(id, yes) {
  const tabId = Number(id.slice(4));
  chrome.tabs.sendMessage(tabId, { type: yes ? 'capture:start' : 'capture:decline' }).catch(() => {});
  clearAsk(tabId);
}

chrome.notifications.onClicked.addListener(id => {
  if (id.startsWith('ask:')) return isFirefox ? answerAsk(id, true) : undefined; // Chrome: answered with the buttons (or from the popup)
  chrome.notifications.clear(id);
  const noteId = id.startsWith('note:') ? id.slice(5) : '';
  openHistory(noteId).catch(console.warn);
});

/* ---------- toolbar badge: ● taking notes, ! captions missing, ? waiting for an answer ---------- */
async function refreshBadge() {
  const live = Object.values(await getLiveAll());
  const asking = Object.keys(await getAsks()).length > 0;
  const [text, color] =
    live.some(s => s.captions === 'missing') ? ['!', '#d97706']
    : live.length ? ['●', '#e5484d']
    : asking ? ['?', '#4f46e5']
    : ['', '#4f46e5'];
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });
  chrome.action.setBadgeTextColor({ color: '#ffffff' });
}

chrome.storage.onChanged.addListener(changes => {
  if (changes.live || changes.asks) refreshBadge();
});

/* ---------- lifecycle ---------- */
chrome.tabs.onRemoved.addListener(async tabId => {
  if ((await getAsks())[tabId]) clearAsk(tabId);
  const session = await takeLive(tabId);
  if (session) finalize(session);
});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  allowOllamaOrigin();
  if (reason === 'install') openHistory().catch(console.warn);
});

// Browser restarted: every session that was live is over.
chrome.runtime.onStartup.addListener(async () => {
  (await takeLiveWhere(() => true)).forEach(finalize);
});

// Ollama rejects Origin chrome-extension://… (and moz-extension://…) by default. Rewrite it for this extension's own
// requests to localhost, so Ollama works without setting OLLAMA_ORIGINS.
function allowOllamaOrigin() {
  return chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [1],
    addRules: [{
      id: 1,
      priority: 1,
      action: { type: 'modifyHeaders', requestHeaders: [{ header: 'origin', operation: 'set', value: 'http://localhost' }] },
      condition: {
        requestDomains: ['localhost', '127.0.0.1'],
        initiatorDomains: [new URL(EXT_ORIGIN).hostname], // Chrome: the extension id; Firefox: a per-install UUID
        resourceTypes: ['xmlhttprequest', 'other'],
      },
    }],
  });
}

// Every wake-up: finish sessions whose tab vanished, fail notes a dead worker left pending, sync the badge.
takeLiveWhere(s => Date.now() - s.updatedAt > STALE_MS).then(list => list.forEach(finalize));
recoverInterrupted();
refreshBadge();
getSettings().then(s => purgeTranscripts(s.transcriptDays));
