// Platform-agnostic capture: detect call -> (ask) -> capture captions -> sync to background. Needs globalThis.MN_ADAPTER.
// No visible UI during the call (nothing shows when you share your screen): status lives in the toolbar badge
// and popup, Ask mode uses a notification. Only after you leave does a short "✓ saved" capsule appear (toast.css).
// Never touches storage or API keys; only messages the background worker.
(() => {
  const A = globalThis.MN_ADAPTER;
  if (!A || globalThis.__MN_RUNNING) return;
  globalThis.__MN_RUNNING = true;

  const TICK_MS = 1000;
  const SYNC_MS = 5000;        // checkpoint to background (crash recovery + live preview in the popup)
  const HINT_AFTER_MS = 20000; // report "captions missing" if nothing captured by then
  const CC_RETRY_MS = 4000;    // retry turning captions on (toolbar may render late)
  const CC_TRIES = 8;
  const MIN_WORDS = 25;        // keep in sync with background/notes.js

  let state = 'idle';          // idle | joining | asking | capturing | declined
  let session = null;          // { meeting, lines: [{ s, t, at }], captions: waiting|ok|missing, hint }
  let pending = null;          // meeting waiting for the user's answer (ask mode)
  let autoNotes = true;        // from settings: AI notes on leave, or transcript only
  let lineFor = new WeakMap(); // caption element -> line
  let startedAt = 0, lastRead = 0, lastSync = 0, ccTries = 0, lastCcTry = 0, ccBusy = false;

  // Mutations aren't throttled in background tabs the way timers are, so read on caption changes too.
  const observer = new MutationObserver(() => {
    if (state === 'capturing' && Date.now() - lastRead > 250) read();
  });
  const timer = setInterval(tick, TICK_MS);

  async function send(type, data) {
    if (!chrome.runtime?.id) { clearInterval(timer); observer.disconnect(); return null; } // extension reloaded
    try { return await chrome.runtime.sendMessage({ type, ...data }); } catch (e) { console.debug('[MN]', e); return null; }
  }

  function tick() {
    const inCall = A.inCall();
    if (inCall && state === 'idle') return join();
    if (!inCall && state !== 'idle' && state !== 'joining') return leave();
    if (state !== 'capturing') return;
    read();
    if (session.captions === 'ok') return;
    const now = Date.now();
    if (ccTries < CC_TRIES && !ccBusy && now - lastCcTry > CC_RETRY_MS) {
      ccTries++;
      ccBusy = true; // enableCaptions may be async (Meet/Teams/Zoom open menus)
      Promise.resolve()
        .then(() => A.enableCaptions?.())
        .then(r => { if (r === 'on') ccTries = CC_TRIES; }, () => {})
        .finally(() => { ccBusy = false; lastCcTry = Date.now(); });
    }
    if (session.captions === 'waiting' && now - startedAt > HINT_AFTER_MS) {
      session.captions = 'missing';
      session.hint = A.captionsHint;
      sync();
    }
  }

  async function join() {
    state = 'joining';
    const meeting = { key: A.meetingKey(), platform: A.platform, title: A.title(), url: location.href };
    const res = await send('meeting:join', { meeting });
    if (state !== 'joining') return;
    autoNotes = res?.autoNotes !== false;
    if (res?.resume) return start(res.resume);
    if (res?.mode === 'always') return start(newSession(meeting));
    if (res?.mode === 'ask') { state = 'asking'; pending = meeting; return; } // answer arrives as a message
    state = 'declined';
  }

  const newSession = meeting => ({ meeting: { ...meeting, startedAt: Date.now() }, lines: [] });

  function start(s) {
    session = { meeting: s.meeting, lines: s.lines || [], captions: 'waiting', hint: '' };
    state = 'capturing';
    lineFor = new WeakMap();
    startedAt = Date.now();
    ccTries = lastCcTry = 0;
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    sync();
  }

  // Ends capture and hands the session to the background, which saves it. Returns words captured.
  function finish() {
    if (!session) return 0;
    read();
    observer.disconnect();
    const words = session.lines.reduce((n, l) => n + l.t.split(/\s+/).filter(Boolean).length, 0);
    send('capture:end', { session });
    session = null;
    return words;
  }

  function leave() {
    if (state === 'asking') send('ask:done');
    if (state === 'capturing' && finish() >= MIN_WORDS) toast(autoNotes ? 'Meeting saved · writing notes' : 'Transcript saved');
    state = 'idle';
  }

  function toast(text) {
    const el = document.createElement('div');
    el.className = 'mn-toast';
    el.setAttribute('role', 'status');
    const tick = document.createElement('span');
    tick.className = 'mn-tick';
    tick.textContent = '✓';
    el.append(tick, text);
    document.documentElement.append(el);
    setTimeout(() => el.classList.add('mn-out'), 3500);
    setTimeout(() => el.remove(), 4000);
  }

  function sync() {
    lastSync = Date.now();
    send('capture:update', { session });
  }

  function read() {
    if (!session) return;
    lastRead = Date.now();
    let items = [];
    try { items = A.captions(); } catch (e) { console.debug('[MN] captions', e); }
    let got = false;
    for (const { el, speaker, text } of items) {
      if (!el || !text) continue;
      got = true;
      let line = lineFor.get(el);
      if (!line) {
        // Re-rendered element with the same caption? Reuse the recent line instead of duplicating it.
        line = session.lines.slice(-3).find(l => l.s === speaker && (l.t.startsWith(text) || text.startsWith(l.t)));
        if (!line) session.lines.push((line = { s: speaker, t: '', at: Date.now() }));
        lineFor.set(el, line);
      }
      line.t = merge(line.t, text);
      if (speaker) line.s = speaker;
    }
    const title = A.title();
    if (title) session.meeting.title = title;
    if (got && session.captions !== 'ok') {
      session.captions = 'ok';
      session.hint = '';
      sync();
    } else if (Date.now() - lastSync > SYNC_MS) sync();
  }

  // Captions are revised and trimmed from the front while people talk; keep the fullest faithful version.
  function merge(prev, next) {
    if (!prev) return next;
    let cp = 0;
    while (cp < prev.length && prev[cp] === next[cp]) cp++;
    if (cp >= Math.min(prev.length, next.length) / 2 && next.length >= prev.length * 0.7) return next; // grew or revised
    if (prev.includes(next)) return prev;                                                           // stale render
    const head = next.slice(0, 40);
    const at = head.length >= 12 ? prev.lastIndexOf(head) : -1;
    return at >= 0 ? prev.slice(0, at) + next : prev + ' ' + next;                                  // front trimmed
  }

  // For MN_ADAPTER.diagnose() (DevTools console, "Meeting Notes" context). Counts only, no caption text.
  globalThis.MN_STATUS = () => ({ state, lines: session?.lines.length || 0, captions: session?.captions || '', ccTries });

  // From the background (ask notification) or the popup.
  chrome.runtime.onMessage.addListener(msg => {
    if (msg?.type === 'capture:start' && state === 'asking') start(newSession(pending));
    else if (msg?.type === 'capture:decline' && state === 'asking') { state = 'declined'; send('ask:done'); }
    else if (msg?.type === 'capture:stop' && state === 'capturing') { finish(); state = 'declined'; }
  });
  addEventListener('pagehide', () => { if (state === 'capturing') finish(); });
})();
