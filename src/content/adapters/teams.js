// Microsoft Teams (web) adapter. All Teams DOM knowledge lives here; when Microsoft changes the UI, fix only this file.
// Contract: see AGENTS.md ("Adapter contract").
globalThis.MN_ADAPTER = {
  platform: 'teams',
  captionsHint: 'Turn on live captions so notes can be taken: More (…) → Language and speech → Show live captions.',

  inCall: () => !!document.querySelector('#hangup-button, [data-tid="hangup-main-btn"], [data-tid="call-hangup"]'),

  meetingKey: () => globalThis.MN_ADAPTER.title(),

  title() {
    const named = document.querySelector('[data-tid="call-title"], [data-tid="meeting-title"]')?.textContent;
    return (named || document.title.replace(/\s*\|\s*Microsoft Teams.*$/i, '').replace(/^\(\d+\)\s*/, '')).trim();
  },

  captions() {
    return [...document.querySelectorAll('[data-tid="closed-caption-text"]')].map(t => {
      const item = t.closest('.fui-ChatMessageCompact, [data-tid="closed-caption-message"]') || t.parentElement;
      return {
        el: item,
        speaker: item.querySelector('[data-tid="author"]')?.textContent.trim() || '',
        text: t.textContent.trim(),
      };
    });
  },

  // Walks More → Language and speech → Show live captions. Returns 'on' | 'clicked' | 'unknown'.
  // Gives up after 3 menu attempts so a changed UI doesn't keep flashing menus during a screen share.
  async enableCaptions() {
    if (captionsOn()) return 'on';
    if (menuAttempts >= 3) return 'unknown';
    menuAttempts++;
    let item = menuItem(TURN_ON);
    if (!item) {
      const more = document.querySelector('#callingButtons-showMoreBtn, [data-tid="more-button"], button[aria-label="More"], button[aria-label^="More actions" i]');
      if (!more) return 'unknown';
      press(more);
      await wait(600);
      const lang = menuItem(/^language and speech/i);
      if (lang) { press(lang); await wait(500); }
      item = menuItem(TURN_ON);
    }
    if (item) { press(item); return 'clicked'; }
    const on = !!menuItem(TURN_OFF);
    closeMenu();
    return on ? 'on' : 'unknown';
  },
};

const TURN_ON = /^(show|turn on) live captions/i;
const TURN_OFF = /^(hide|turn off) live captions/i;
let menuAttempts = 0;

const wait = ms => new Promise(r => setTimeout(r, ms));
const captionsOn = () =>
  !!document.querySelector('[data-tid="closed-caption-v2-window-wrapper"], [data-tid="closed-captions-renderer"], [data-tid="closed-caption-text"]');

function menuItem(re) {
  return [...document.querySelectorAll('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]')]
    .find(el => re.test((el.getAttribute('aria-label') || el.textContent || '').trim()));
}

function press(el) {
  const opts = { bubbles: true, cancelable: true, view: window };
  el.dispatchEvent(new PointerEvent('pointerdown', opts));
  el.dispatchEvent(new MouseEvent('mousedown', opts));
  el.dispatchEvent(new PointerEvent('pointerup', opts));
  el.dispatchEvent(new MouseEvent('mouseup', opts));
  el.click();
}

function closeMenu() {
  const esc = { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true };
  (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', esc));
}
