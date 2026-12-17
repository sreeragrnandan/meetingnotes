// Google Meet adapter. All Meet DOM knowledge lives here; when Google changes the UI, fix only this file.
// Contract: see AGENTS.md ("Adapter contract").
globalThis.MN_ADAPTER = {
  platform: 'meet',
  captionsHint: 'Turn on captions so notes can be taken: click the 文A (captions) button → Turn on captions, or press C.',

  inCall: () => !!document.querySelector('button[jsname="CQylAd"], button[aria-label^="Leave call" i]'),

  meetingKey: () => location.pathname.split('/')[1] || location.pathname,

  title() {
    const named = document.querySelector('[data-meeting-title]')?.getAttribute('data-meeting-title');
    return (named || document.title.replace(/^Meet\s*[-–—:]\s*/i, '')).trim();
  },

  captions() {
    const root = captionsRoot();
    if (!root) return [];

    // Known structure (2025): block > (avatar + .NWpY1d speaker) + .ygicle text
    const texts = root.querySelectorAll('.ygicle');
    if (texts.length) {
      return [...texts].map(t => ({
        el: t.parentElement,
        speaker: t.parentElement.querySelector('.NWpY1d, .KcIKyf')?.textContent.trim() || '',
        text: t.textContent.trim(),
      }));
    }

    // Fallback: each caption block's first line is the speaker, the rest is speech.
    // The caption settings bar (language picker, Font size, Font colour, Open caption settings) shares the
    // container: speech blocks never contain controls, so skip any block that does. Icon ligatures are skipped too.
    let list = root;
    while (list.children.length === 1) list = list.children[0];
    return [...list.children]
      .filter(el => !el.matches(UI_PARTS) && !el.matches(CONTROLS) && !el.querySelector(CONTROLS) && !isSettingsBar(el.innerText))
      .map(el => {
        const skip = new Set([...el.querySelectorAll(UI_PARTS)].flatMap(e => e.innerText.split('\n')).map(s => s.trim()));
        let lines = el.innerText.split('\n').map(s => s.trim()).filter(l => l && !skip.has(l));
        if (lines.length > 2 && lines[0].length <= 2) lines = lines.slice(1); // letter avatar ("N") before the name
        const hasName = lines.length > 1;
        return { el, speaker: hasName ? lines[0] : '', text: lines.slice(hasName ? 1 : 0).join(' ') };
      })
      .filter(c => c.text);
  },

  // Troubleshooting, in the meeting tab's DevTools console (context "Meeting Notes"):
  //   copy(MN_ADAPTER.diagnose('a few words currently shown in captions'))  -> paste the result to a developer.
  // Reports page structure (tags, classes, attributes, text lengths) — never what anyone said.
  diagnose(phrase = '') {
    const sk = (el, depth) => {
      const attrs = ['role', 'aria-label', 'jsname', 'tabindex', 'data-participant-id']
        .filter(a => el.hasAttribute(a)).map(a => `${a}="${a === 'aria-label' ? el.getAttribute(a).slice(0, 30) : el.getAttribute(a)}"`);
      const own = [...el.childNodes].filter(n => n.nodeType === 3).reduce((n, t) => n + t.textContent.trim().length, 0);
      const head = `<${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? ` class="${el.className}"` : ''}${attrs.length ? ' ' + attrs.join(' ') : ''}>${own ? ` [text ${own}]` : ''}`;
      if (depth <= 0 || !el.children.length) return head;
      return head + '\n' + [...el.children].slice(0, 6).map(c => sk(c, depth - 1).replace(/^/gm, '  ')).join('\n');
    };
    const root = captionsRoot();
    let anchor = null;
    if (phrase) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode());) if (n.textContent.includes(phrase)) { anchor = n.parentElement; break; }
    }
    let top = anchor;
    for (let i = 0; i < 6 && top?.parentElement; i++) top = top.parentElement;
    const items = (() => { try { return this.captions(); } catch (e) { return String(e); } })();
    return JSON.stringify({
      inCall: this.inCall(),
      status: globalThis.MN_STATUS?.() || 'capture.js not running',
      rootMatched: root ? ROOTS.find(s => root.matches(s)) : null,
      captions: Array.isArray(items) ? items.map(c => ({ speakerLen: c.speaker.length, textLen: c.text.length })).slice(-5) : items,
      ccButton: !!ccButton(), panelButton: !!captionsPanelButton(),
      regions: [...document.querySelectorAll('[role="region"]')].map(r => sk(r, 0)),
      phraseFound: phrase ? !!anchor : 'no phrase given',
      structure: (top || root) ? sk(top || root, 7).slice(0, 6000) : null,
    }, null, 1);
  },

  // Returns 'on' (already on), 'clicked' (tried to turn on) or 'unknown'. Called repeatedly until captions appear.
  // Never presses anything that would turn captions OFF.
  async enableCaptions() {
    if (captionsRoot()) return 'on';

    // 1. Classic layout: a CC button right on the toolbar.
    let btn = ccButton();
    if (btn) return isOn(btn) ? 'on' : (press(btn), 'clicked');

    // 2. 2025+ layout: the 文A "captions & translation" button opens a panel with
    //    "Turn on captions" / "Translate speech". Open it, press, close. Max 3 tries (the panel is briefly visible).
    const panelBtn = captionsPanelButton();
    if (panelBtn && panelTries < 3) {
      panelTries++;
      press(panelBtn);
      await wait(600);
      btn = ccButton();
      if (btn && !isOn(btn)) {
        press(btn);
        await wait(300);
        closePanel(panelBtn);
        return 'clicked';
      }
      closePanel(panelBtn);
      if (btn) return 'on';
    }

    // 3. Last resort: Meet's "c" shortcut, once (it toggles, so never repeat it).
    if (!triedShortcut) {
      triedShortcut = true;
      for (const type of ['keydown', 'keyup']) {
        document.body.dispatchEvent(new KeyboardEvent(type, { key: 'c', code: 'KeyC', keyCode: 67, which: 67, bubbles: true }));
      }
    }
    return 'unknown';
  },
};

let triedShortcut = false;
let panelTries = 0;
const UI_PARTS = 'button, [role="button"], i, [class*="icon" i], [class*="symbol" i]';
const CONTROLS = 'button, [role="button"], [role="combobox"], [role="listbox"], [role="menu"], [role="tooltip"], [aria-haspopup], select, input';
// Backup for English UI: needs both labels, so speech that merely mentions "font size" is still kept.
const isSettingsBar = text => /font size/i.test(text) && /font colou?r/i.test(text);
const wait = ms => new Promise(r => setTimeout(r, ms));
const BUTTONS = 'button, [role="button"], [role="menuitem"], [role="switch"], [role="menuitemcheckbox"]';
const labelOf = el => `${el.getAttribute('aria-label') || ''} ${el.textContent || ''}`.replace(/\s+/g, ' ').trim();

// Most specific first. The last one is a structural guess for layouts without a labelled captions region.
const ROOTS = ['[role="region"][aria-label*="aption" i]', '[jsname="dsyhDe"]', '.a4cQT', 'div[role="region"][tabindex="0"]'];
function captionsRoot() {
  for (const sel of ROOTS) {
    for (const el of document.querySelectorAll(sel)) {
      if (sel === ROOTS.at(-1) && el.querySelector('[aria-label^="Leave call" i], [data-participant-id], video')) continue; // guess: not toolbar / video grid
      if (el.innerText.trim()) return el;
    }
  }
  return null;
}

// The CC button (toolbar or panel): by English label/text, then by its Material icon name (any UI language).
function ccButton() {
  const byLabel = document.querySelector('[aria-label^="Turn on captions" i], [aria-label^="Turn off captions" i]');
  if (byLabel) return byLabel.closest(BUTTONS) || byLabel;
  for (const el of document.querySelectorAll(BUTTONS)) {
    if (/^(closed_caption(_off)?\s*)?turn (on|off) captions\b/i.test(labelOf(el))) return el;
  }
  for (const icon of document.querySelectorAll('button i, button span, [role="button"] i')) {
    if (/^closed_caption(_off)?$/.test(icon.textContent.trim())) return icon.closest(BUTTONS);
  }
  return null;
}

// The 文A toolbar button that opens the captions/translation panel.
function captionsPanelButton() {
  for (const el of document.querySelectorAll('button, [role="button"]')) {
    const label = el.getAttribute('aria-label') || '';
    if (/turn (on|off) captions|translate speech|setting/i.test(label)) continue; // those live inside the panel
    if (/caption|translat/i.test(label)) return el;
    const icon = el.querySelector('i, span')?.textContent.trim();
    if (/^(translate|g_translate)$/.test(icon || '')) return el;
  }
  return null;
}

function closePanel(toggle) {
  if (toggle.getAttribute('aria-expanded') === 'true') return press(toggle);
  const esc = { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true };
  (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', esc));
}

function isOn(btn) {
  const pressed = btn.getAttribute('aria-pressed') || btn.getAttribute('aria-checked');
  if (pressed) return pressed === 'true';
  const label = labelOf(btn);
  if (/turn off captions/i.test(label)) return true;
  if (/turn on captions/i.test(label)) return false;
  return !/closed_caption_off/.test(btn.textContent);
}

// Meet's buttons react to the full pointer sequence, not always to a bare .click().
function press(el) {
  const opts = { bubbles: true, cancelable: true, view: window };
  el.dispatchEvent(new PointerEvent('pointerdown', opts));
  el.dispatchEvent(new MouseEvent('mousedown', opts));
  el.dispatchEvent(new PointerEvent('pointerup', opts));
  el.dispatchEvent(new MouseEvent('mouseup', opts));
  el.click();
}
