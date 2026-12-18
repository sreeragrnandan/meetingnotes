// Brand: "Meeting Notes by o10d", its links, and the "At a glance" facts shown on the welcome page and in Settings → About.
// Keep these descriptive, not pledges (no "promise", "terms", "guarantee"), and accurate: only Ollama keeps the AI on
// this computer; Gemini and Claude are opt-in cloud engines.
import { h } from './util.js';

export const HOME_URL = 'https://www.o10d.com';
export const REPO_URL = 'https://github.com/sreeragrnandan/meetingnotes';
export const PRIVACY_URL = 'https://www.o10d.com/meeting-notes/privacy';
export const LICENSE_URL = REPO_URL + '/blob/main/LICENSE';
export const TAGLINE = 'Your meetings, on your board.';

const GLANCE = [
  ['🆓', 'Free', 'No account or subscription.'],
  ['🔓', 'Open source', 'Apache 2.0. Anyone can read the code.'],
  ['💻', 'Stored on your computer', "Notes and transcripts are kept only in this browser. The extension doesn't use any o10d servers."],
  ['🦙', 'Local AI with Ollama', 'With Ollama, the extension sends nothing off your computer.'],
  ['☁️', 'Cloud AI only if you pick it', 'Gemini and Claude are optional. If you pick one, transcripts are sent to Google or Anthropic.'],
];

/** "At a glance": a small heading and the facts as a list (welcome page and Settings → About). */
export const glanceList = () => h('section', { class: 'glance' },
  h('h3', { class: 'glance-title', text: 'At a glance' }),
  h('ul', {},
    GLANCE.map(([icon, title, text]) => h('li', {},
      h('span', { class: 'glance-icon', text: icon, 'aria-hidden': 'true' }),
      h('span', {}, h('strong', { text: title }), h('span', { class: 'muted', text: ' · ' + text }))))));

/** Settings → About body: name, tagline, version, the facts and links. */
export const aboutBody = () => h('div', { class: 'about' },
  h('p', {}, h('strong', { text: 'Meeting Notes' }), ' by ', link(HOME_URL, 'o10d'),
    h('span', { class: 'muted', text: ' · version ' + chrome.runtime.getManifest().version }),
    h('br'), h('em', { class: 'muted', text: TAGLINE })),
  glanceList(),
  h('p', { class: 'about-links' },
    link(REPO_URL, 'Source code'), ' · ', link(PRIVACY_URL, 'Privacy policy'), ' · ',
    link(LICENSE_URL, 'License (Apache 2.0)'), ' · ', link(HOME_URL, 'o10d.com')));

const link = (href, text) => h('a', { href, text, target: '_blank', rel: 'noopener' });
