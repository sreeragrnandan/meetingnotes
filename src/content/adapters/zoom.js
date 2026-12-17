// Zoom web client adapter (app.zoom.us/wc/…, "Join from your browser"). All Zoom DOM knowledge lives here.
// Contract: see AGENTS.md ("Adapter contract"). Not for the Zoom desktop app.
// Runs in all frames (the meeting UI may sit in an iframe); only the frame that shows the call captures.
// Zoom shows captions two ways:
//   - "View full transcript" panel: one item per turn WITH speaker names (preferred when open)
//   - subtitles over the video: text only, no speaker names
globalThis.MN_ADAPTER = {
  platform: 'zoom',
  captionsHint: 'Turn on captions so notes can be taken: click Captions (CC) in the Zoom toolbar → Show captions. ' +
    'For speaker names, also open "View full transcript". If captions are missing, the host must enable them.',

  inCall: () => !!document.querySelector(
    '.footer__leave-btn, .footer__leave-btn-container button, button[aria-label="Leave"], button[aria-label^="Leave meeting" i], button[aria-label="End"]'),

  meetingKey: () => location.pathname.match(/\/wc\/(?:join\/)?(\d+)/)?.[1] || location.pathname,

  title() {
    const topic = document.querySelector('.meeting-info-container__topic, [class*="meeting-topic" i], [class*="meeting-info"] [class*="topic" i]')?.textContent;
    const t = (topic || document.title).trim();
    return /^zoom( meeting| workplace)?$/i.test(t) ? '' : t;
  },

  captions() {
    // 1. Full transcript panel: stable element per turn, with names.
    const items = document.querySelectorAll('.lt-full-transcript__item, [class*="full-transcript__item"]');
    if (items.length) {
      return [...items].map(el => ({
        el,
        speaker: el.querySelector('[class*="display-name"], [class*="__name"]')?.textContent.trim() || '',
        text: (el.querySelector('[class*="__message"], [class*="__content"]')?.textContent || '').trim(),
      })).filter(c => c.text);
    }
    // 2. Subtitles over the video: text only.
    const subs = document.querySelectorAll('.live-transcription-subtitle__item, #live-transcription-subtitle [class*="item"], [class*="live-transcription-subtitle"] [class*="text"]');
    return [...subs].map(el => ({ el, speaker: '', text: el.textContent.trim() })).filter(c => c.text);
  },

  // 'on' | 'clicked' | 'unknown'. Max 3 menu attempts (menus are briefly visible in a screen share).
  async enableCaptions() {
    if (this.captions().length || find(/^hide (captions|subtitles?)/i)) return 'on';
    if (tries >= 3) return 'unknown';
    tries++;
    const btn = find(/^(show captions|captions|closed caption|cc|show subtitles?|live transcript)/i);
    if (!btn) return 'unknown';
    press(btn);
    await wait(500);
    const item = find(/^show (captions|subtitles?)/i, MENU);
    if (item) { press(item); return 'clicked'; }
    if (btn.getAttribute('aria-expanded') === 'true') closeMenu(); // opened a menu without "Show captions"
    return 'clicked';
  },

  // Troubleshooting (DevTools console, context "Meeting Notes", in the frame showing the call):
  //   copy(MN_ADAPTER.diagnose())  -> counts and class names only, never what anyone said.
  diagnose() {
    const classes = sel => [...new Set([...document.querySelectorAll(sel)].map(e => e.className).filter(c => typeof c === 'string'))].slice(0, 15);
    return JSON.stringify({
      frame: window === top ? 'top' : 'iframe',
      inCall: this.inCall(),
      status: globalThis.MN_STATUS?.() || 'capture.js not running',
      captions: this.captions().map(c => ({ speakerLen: c.speaker.length, textLen: c.text.length })).slice(-5),
      transcriptLike: classes('[class*="transcript" i]'),
      subtitleLike: classes('[class*="subtitle" i], [class*="caption" i]'),
      buttons: [...document.querySelectorAll('button[aria-label]')].map(b => b.getAttribute('aria-label')).filter(l => /caption|subtitle|transcript|leave|end/i.test(l)),
    }, null, 1);
  },
};

let tries = 0;
const MENU = '[role="menuitem"], [role="menuitemcheckbox"], [role="option"], li, button';
const wait = ms => new Promise(r => setTimeout(r, ms));
const labelOf = el => (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
const find = (re, sel = 'button, [role="button"]') => [...document.querySelectorAll(sel)].find(el => re.test(labelOf(el)));

function press(el) {
  const opts = { bubbles: true, cancelable: true, view: window };
  el.dispatchEvent(new PointerEvent('pointerdown', opts));
  el.dispatchEvent(new MouseEvent('mousedown', opts));
  el.dispatchEvent(new PointerEvent('pointerup', opts));
  el.dispatchEvent(new MouseEvent('mouseup', opts));
  el.click();
}

function closeMenu() {
  (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
}
