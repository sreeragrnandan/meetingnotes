// Plays the demo one frame at a time. render.mjs calls nextFrame(), performs the returned mouse/keyboard input through
// Chrome (so hovers, clicks and typing are real), then takes the picture. Everything depends on T (seconds), not on real time.
import { speakerStats } from '/src/lib/transcript.js';

const FPS = 30, W = 1280, H = 720;
const $ = s => document.querySelector(s);
const demo = window.__DEMO;
const START = new Date(2026, 11, 18, 10, 33).getTime();
let T = 0, done = false;

/* ---------- frame clock ---------- */
let ticks = [], delays = [], holds = 0, input = [];
const marks = [];
const real = ms => new Promise(r => setTimeout(r, ms));
const tick = () => new Promise(r => ticks.push(r));
const sleep = async s => { const end = T + s - 1e-6; while (T < end) await tick(); };
const hold = async p => { holds++; try { return await p; } finally { holds--; } }; // freeze the clock while pages load
const mark = name => marks.push({ name, t: T });

/* ---------- shared extension state ---------- */
const listeners = [];
const emit = (area, changes) => listeners.slice().forEach(l => l.fn(changes, area));
const all = structuredClone(demo.store);
const launch1 = all['note:demo-launch-1'], launch2 = all['note:demo-launch-2'];
const shift = (n, days, h, m, mins) => { n.startedAt = new Date(2026, 11, 18 - days, h, m).getTime(); n.endedAt = n.startedAt + mins * 60e3; };
shift(launch1, 7, 10, 0, 31);
shift(launch2, 0, 10, 0, 34);
const others = ['demo-design', 'demo-support', 'demo-hiring'].map(id => all['note:' + id]);
const meta = n => ({ id: n.id, title: n.title, meetingName: n.meetingName, platform: n.platform, startedAt: n.startedAt, endedAt: n.endedAt, status: n.status, updatedAt: n.endedAt });
const index = notes => notes.map(meta).sort((a, b) => b.startedAt - a.startedAt);

window.bus = {
  now: () => START + T * 1000,
  models: demo.models,
  askAnswer: `The team **approved a new coffee machine, up to $400**, in today's launch sync, right after the old one broke mid-meeting [1]. Sam owns buying it, marked high priority [1].

It first came up last week, when Sam was asked to get quotes after the machine leaked on Mei's desk [2].

Still unresolved: who broke it [1].
SOURCES: 1, 2`,
  areas: {
    local: {
      settings: all.settings,
      notesIndex: index([...others, launch1]),
      ...Object.fromEntries([...others, launch1].map(n => ['note:' + n.id, n])),
      live: { 7: { tabId: 7, captions: 'ok', hint: '', updatedAt: START, lines: [],
        meeting: { key: 'meet:abc-defg-hij', platform: 'meet', title: 'Weekly launch sync', url: 'https://meet.google.com/abc-defg-hij', startedAt: launch2.startedAt } } },
    },
    session: {},
  },
  set(area, items) {
    const changes = {};
    for (const [k, v] of Object.entries(items)) { changes[k] = { oldValue: this.areas[area][k], newValue: v }; this.areas[area][k] = v; }
    emit(area, changes);
  },
  remove(area, keys) {
    const changes = {};
    for (const k of keys) { changes[k] = { oldValue: this.areas[area][k] }; delete this.areas[area][k]; }
    emit(area, changes);
  },
  listen: (win, fn) => listeners.push({ win, fn }),
  delay: s => new Promise(r => delays.push({ at: T + s, r })),
  openTab: url => { openUrl = url; },
  async message({ type, id }) {
    if (type !== 'note:assess') return {};
    const note = () => structuredClone(bus.areas.local['note:' + id]);
    bus.set('local', { ['note:' + id]: { ...note(), coaching: { status: 'pending', startedAt: bus.now() } } });
    bus.delay(1.7).then(() => bus.set('local', { ['note:' + id]: { ...note(), coaching: {
      status: 'done', at: bus.now(), text: launch2.coaching.text, stats: speakerStats(launch2.transcript, ['you']) } } }));
    return {};
  },
};
let openUrl = '';

/* ---------- camera, pointer, captions ---------- */
const ease = k => (k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const cam = { x: W / 2, y: H / 2, s: 1 }, ptr = { x: 720, y: 470 };
const tweens = new Map(); // object -> { from, to, t0, d }
const go = (o, to, d) => tweens.set(o, { from: { ...o }, to, t0: T, d });
const zoom = (x, y, s, d = 1) => go(cam, { x, y, s }, d);
const wide = (d = 1) => zoom(W / 2, H / 2, 1, d);
const view = () => { // keep the stage edge out of the picture
  const hw = W / 2 / cam.s, hh = H / 2 / cam.s;
  return { s: cam.s, x: Math.min(Math.max(cam.x, hw), W - hw), y: Math.min(Math.max(cam.y, hh), H - hh) };
};
const toScreen = p => { const v = view(); return { x: W / 2 + (p.x - v.x) * v.s, y: H / 2 + (p.y - v.y) * v.s }; };
const toWorld = p => { const v = view(); return { x: v.x + (p.x - W / 2) / v.s, y: v.y + (p.y - H / 2) / v.s }; };

const frames = { popup: () => $('#popup iframe'), board: () => $('#board') };
function find(where, sel, text) {
  const doc = where ? frames[where]().contentDocument : document;
  const els = [...doc.querySelectorAll(sel)].filter(e => e.getClientRects().length && (!text || e.textContent.includes(text)));
  if (!els.length) throw new Error(`demo: nothing matches ${where || 'stage'} ${sel} ${text || ''}`);
  return els[0];
}
function spot(where, el, fx = .5, fy = .5) { // a point inside an element, in world coordinates
  const r = el.getBoundingClientRect();
  if (!where) return toWorld({ x: r.left + r.width * fx, y: r.top + r.height * fy });
  const f = frames[where]().getBoundingClientRect(), o = toWorld({ x: f.left, y: f.top });
  return { x: o.x + r.left + r.width * fx, y: o.y + r.top + r.height * fy };
}
async function move(to, d = .9) { go(ptr, to, d); await sleep(d); }
async function pointAt(where, sel, text, d, fx, fy) { await move(spot(where, find(where, sel, text), fx, fy), d); }
let ring = -9;
async function click() {
  await sleep(.12);
  const p = toScreen(ptr);
  if (p.x < 8 || p.y < 8 || p.x > W - 8 || p.y > H - 8) throw new Error(`demo: click outside the picture at ${T.toFixed(1)} s, step "${step.text}"`);
  ring = T; mark('click');
  input.push({ type: 'down' }); await tick(); await tick();
  input.push({ type: 'up' }); await tick(); await tick();
}
async function type(text) { for (const ch of text) { input.push({ type: 'text', text: ch }); mark('key'); await sleep(.052); } }
async function scroll(where, y, d = 1.2) {
  const win = frames[where]().contentWindow, from = win.scrollY, t0 = T;
  while (T - t0 < d) { win.scrollTo(0, from + (y - from) * ease(Math.min(1, (T - t0) / d))); await tick(); }
  win.scrollTo(0, y); await tick();
}
const pageY = (where, sel, text) => find(where, sel, text).getBoundingClientRect().top + frames[where]().contentWindow.scrollY;

let step = { text: '', t: 0 };
const say = text => { step = { text, t: T, old: step.text }; };

/* ---------- call scene ---------- */
const PEOPLE = { 'Priya Shah': ['PS', '#b4579b', '#7b3f8f'], 'Sam Okafor': ['SO', '#2f9e8f', '#1c6a73'], 'Mei Lin': ['ML', '#d9824b', '#b0503f'], You: ['Y', '#7c6cf0', '#4f46e5'] };
const face = n => `<div class="face" style="background:linear-gradient(140deg,${PEOPLE[n][1]},${PEOPLE[n][2]})">${PEOPLE[n][0]}</div>`;
$('#call .grid').innerHTML = Object.keys(PEOPLE).map(n => `<div class="tile" data-n="${n}">${face(n)}<small>${n}</small><div class="wave"><i></i><i></i><i></i></div></div>`).join('');
const LINES = [
  ['Sam Okafor', 'Tuesday works. Support is fully staffed from Tuesday.', .1],
  ['You', "Let's lock Tuesday the 5th.", 2.4],
  ['Mei Lin', "That's the coffee machine. It just made a sound like a dial-up modem.", 4.3],
  ['Sam Okafor', "And now it's completely dead. It's not turning on.", 7.6],
  ['Priya Shah', 'A new one is approved, up to four hundred dollars. Please buy it this week, Sam.', 10],
  ['You', "I'll write the launch email. Draft by the 30th.", 13.8],
  ['Priya Shah', "Great, thanks everyone. Let's finish here.", 16.2],
];
let callStart = null, lastLive = '';
function drawCall() {
  if (callStart == null || $('#call').hidden) return;
  const t = T - callStart;
  const shown = LINES.filter(l => t >= l[2]).map(([s, text, at]) => {
    const words = text.split(' '), n = Math.min(words.length, 1 + Math.floor((t - at) * 5.5));
    return { s, t: words.slice(0, n).join(' '), talking: t - at < words.length / 5.5 + .5 };
  });
  const cur = shown.at(-1);
  document.querySelectorAll('.tile').forEach(el => {
    const on = !!cur?.talking && cur.s === el.dataset.n;
    el.classList.toggle('talk', on);
    el.querySelectorAll('.wave i').forEach((b, i) => { b.style.height = (on ? 7 + 8 * Math.abs(Math.sin(T * 9 + i * 1.3)) : 3) + 'px'; });
  });
  $('#cc').innerHTML = shown.slice(-2).map(l => `<div class="line">${face(l.s)}<span><b>${l.s}</b>${l.t}</span></div>`).join('');
  $('#clock').textContent = `${new Date(bus.now()).getHours()}:${new Date(bus.now()).getMinutes()}  |  Weekly launch sync`;
  const key = JSON.stringify(shown);
  if (key !== lastLive && bus.areas.local.live[7]) {
    lastLive = key;
    const live = structuredClone(bus.areas.local.live);
    live[7].lines = shown.map(l => ({ s: l.s, t: l.t, at: bus.now() }));
    bus.set('local', { live });
  }
}

/* ---------- browser window ---------- */
const MEET = `<div class="tab on"><div class="fav"></div><span>Weekly launch sync</span><i>✕</i></div>`;
function setTabs(board) {
  $('#tabs').innerHTML = (board ? MEET.replace(' on', '') + `<div class="tab on"><img src="/icons/icon32.png"><span>Your board · Meeting Notes</span><i>✕</i></div>` : MEET)
    + `<div style="align-self:center;font-size:17px;padding-left:6px">+</div><div class="winbtns"><span>—</span><span>▢</span><span>✕</span></div>`;
  $('#url').innerHTML = board ? '<b>Meeting Notes</b> your board' : '<span style="opacity:.7">⚙</span> meet.google.com/abc-defg-hij';
}
async function loadFrame(parent, id, src, ready) {
  const f = document.createElement('iframe');
  if (id) f.id = id;
  f.src = src;
  parent.append(f);
  await hold((async () => {
    for (let i = 0; i < 6000; i++) { await real(15); if (ready(f.contentDocument)) return; }
    throw new Error('demo: page did not load: ' + src);
  })());
  return f;
}
let popupAt = null;
async function openPopup() {
  $('#ext').classList.add('hot');
  const box = $('#popup');
  box.style.visibility = 'hidden'; box.hidden = false;
  await loadFrame(box, '', '/src/popup/popup.html', d => d?.querySelector('#latest h2') && /Running/.test(d.querySelector('#settings')?.textContent || ''));
  box.style.visibility = ''; popupAt = T;
}
function closePopup() {
  const f = $('#popup iframe');
  for (let i = listeners.length - 1; i >= 0; i--) if (listeners[i].win === f?.contentWindow) listeners.splice(i, 1);
  f?.remove(); $('#popup').hidden = true; $('#ext').classList.remove('hot'); popupAt = null;
}

/* ---------- title and end cards ---------- */
const card = { v: 1 };
const cardHtml = {
  title: `<img src="/icons/icon128.png"><h1>Meeting Notes</h1><p>Free, open-source, local-first AI notes</p>`,
  end: `<img src="/icons/icon128.png"><h1>Meeting Notes</h1><p>Free · Open source · Local-first</p><div class="cta">Add it from the Chrome Web Store</div>
    <div class="fine">Made by o10d · Source code: github.com/sreeragrnandan/meetingnotes<br>Demo with a sample meeting. Waiting times are shortened.</div>`,
};

/* ---------- the story ---------- */
async function story() {
  $('#card').innerHTML = cardHtml.title;
  setTabs(false);
  mark('title');
  await sleep(2.7);
  callStart = T + .3;
  go(card, { v: 0 }, .6);
  await sleep(.6);
  mark('call');
  say('Join your Google Meet as usual');
  await sleep(2.9);

  // during the call: the popup
  const icon = () => spot('', $('#ext'));
  say('Meeting Notes reads the live captions');
  zoom(1010, 150, 1.5, 1.2);
  await move(icon(), 1.1);
  await click();
  await openPopup();
  zoom(968, 250, 1.6, 1);
  await sleep(2.2);
  await move(spot('popup', find('popup', '.live-lines'), .75, .9), .8);
  await sleep(2);
  say('Nothing is added to the meeting page during the call');
  closePopup();
  wide(1.1);
  await move({ x: 560, y: 330 }, 1);
  await sleep(2.2);

  // leave the call
  say('Leave the call, and your notes are written for you');
  zoom(590, 560, 1.5, 1.1);
  await move(spot('', $('#leave')), 1.1);
  while (T - callStart < 18.3) await tick();
  await click();
  mark('leave');
  $('#call').hidden = true; $('#left').hidden = false;
  const toast = document.createElement('div');
  toast.className = 'mn-toast';
  toast.innerHTML = '<span class="mn-tick">✓</span>Meeting saved · writing notes';
  $('#page').append(toast);
  launch2.endedAt = bus.now();
  const live = {};
  const pendingNote = { ...launch2, title: 'Weekly launch sync', notes: '', status: 'pending', coaching: undefined };
  bus.set('local', { live, ['note:' + launch2.id]: pendingNote, notesIndex: index([pendingNote, ...others, launch1]) });
  zoom(640, 520, 1.45, .9);
  await sleep(2);
  toast.classList.add('mn-out');

  // popup: writing -> ready
  zoom(968, 260, 1.5, 1.1);
  await move(icon(), 1);
  await click();
  toast.remove();
  await openPopup();
  await sleep(1.3);
  const ready = { ...launch2, coaching: undefined };
  mark('ready');
  bus.set('local', { ['note:' + ready.id]: ready, notesIndex: index([ready, ...others, launch1]) });
  say('A title, a summary, decisions and action items');
  await sleep(.4);
  await move(spot('popup', find('popup', '#latest h2'), .6, .8), .8);
  await sleep(1.2);
  await scroll('popup', pageY('popup', '#latest .btn', 'Open') - 290, 2);
  await sleep(1);
  await pointAt('popup', '#latest .btn', 'Open', .9);
  await click();
  while (!openUrl) await tick();

  // the board
  closePopup();
  setTabs(true);
  $('#left').hidden = true;
  await loadFrame($('#page'), 'board', openUrl, d => d?.querySelector('.view .md') && d.querySelector('.list .item'));
  mark('board');
  say('Every meeting is saved on your board');
  wide(1);
  await move({ x: 900, y: 400 }, 1);
  await sleep(1.3);
  zoom(730, 420, 1.35, 1.2);
  await scroll('board', pageY('board', '.md h3, .md h2, .md h4', 'Decisions') - 90, 1.7);
  await sleep(.8);
  say('Tick action items off as you go');
  const box = [...frames.board().contentDocument.querySelectorAll('.md input[type=checkbox]')].at(-1);
  await move(spot('board', box), .9);
  await click();
  await sleep(1);

  // assess my contribution
  say('Assess my contribution: feedback on how you took part');
  await scroll('board', pageY('board', '.coach') - 130, 1.3);
  await pointAt('board', '.coach .btn.primary', '', .8);
  await click();
  while (!frames.board().contentDocument.querySelector('.coach .stats')) await tick();
  mark('coach');
  await sleep(.3);
  await scroll('board', pageY('board', '.coach') - 80, .7);
  await move({ x: 800, y: 330 }, .8);
  await sleep(1.6);
  await scroll('board', pageY('board', '.coach .md h3, .coach .md h2, .coach .md h4', 'Communication growth') - 230, 1.6);
  await sleep(2);

  // AI search
  say('Ask a question across all your meetings');
  zoom(640, 250, 1.4, 1);
  await pointAt('board', '#search', '', 1, .4);
  await click();
  await type('What did we decide about the coffee machine?');
  await sleep(.2);
  await pointAt('board', '#ask', '', .5);
  await click();
  zoom(760, 290, 1.4, 1);
  while (!frames.board().contentDocument.querySelector('.sources')) await tick();
  mark('answer');
  await sleep(.5);
  await move({ x: 700, y: 300 }, .8);
  await sleep(1.6);
  await pointAt('board', '.source', '', .8, .35);
  await sleep(1.5);

  // action items
  say('Action items from every meeting, in one place');
  zoom(700, 260, 1.25, .9);
  await pointAt('board', 'a[href="#actions"]', '', .9);
  await click();
  while (!/action items/i.test(frames.board().contentDocument.querySelector('.view h1')?.textContent || '')) await tick();
  mark('actions');
  zoom(700, 340, 1.2, 1);
  await move({ x: 760, y: 420 }, .9);
  await sleep(2);

  // engines
  say('Local AI with Ollama. Gemini or Claude only if you choose');
  zoom(800, 260, 1.15, .9);
  await pointAt('board', '#open-settings', '', 1);
  await click();
  await sleep(.3);
  zoom(640, 400, 1.6, 1);
  await pointAt('board', 'dialog .engine', 'Ollama', 1, .7, .7);
  await sleep(1.2);
  await pointAt('board', 'dialog .engine', 'Claude', .9, .7);
  await sleep(1.5);

  // end card
  say('');
  $('#card').innerHTML = cardHtml.end;
  mark('end');
  wide(1);
  go(card, { v: 1 }, .7);
  await sleep(5.6);
  done = true;
}

/* ---------- drawing ---------- */
const seen = new WeakMap();
function animate(doc) { // CSS animations and transitions follow T, not real time
  for (const a of doc?.getAnimations?.() || []) {
    if (!seen.has(a)) seen.set(a, T);
    const end = a.effect.getComputedTiming().endTime, ms = (T - seen.get(a)) * 1000;
    if (ms >= end) a.finish(); else { a.pause(); a.currentTime = ms; }
  }
}
function draw() {
  for (const [o, w] of tweens) {
    const k = Math.min(1, (T - w.t0) / w.d), e = ease(k);
    for (const key in w.to) o[key] = w.from[key] + (w.to[key] - w.from[key]) * e;
    if (k >= 1) tweens.delete(o);
  }
  const v = view();
  $('#world').style.transform = `translate(${W / 2 - v.x * v.s}px, ${H / 2 - v.y * v.s}px) scale(${v.s})`;
  const p = toScreen(ptr);
  $('#cursor').style.transform = `translate(${p.x - 4}px, ${p.y - 2}px)`;
  const r = (T - ring) / .45;
  $('#ring').style.cssText = r < 1 ? `transform:translate(${p.x}px,${p.y}px) scale(${.35 + r * .75});opacity:${1 - r}` : 'opacity:0';
  const s = Math.min(1, (T - step.t) / .3);
  $('#step').textContent = step.text || step.old || '';
  $('#step').style.opacity = step.text ? s : step.old ? 1 - s : 0;
  $('#step').style.marginBottom = `${(1 - (step.text ? s : 1)) * -10}px`;
  $('#badge').hidden = !bus.areas.local.live[7] || callStart == null;
  if (popupAt != null) { const k = Math.min(1, (T - popupAt) / .16); $('#popup').style.opacity = k; $('#popup').style.transform = `scale(${.96 + .04 * k})`; }
  $('#card').style.opacity = card.v;
  $('#card').hidden = card.v < .004;
  $('#cursor').style.opacity = card.v > .5 ? 0 : 1;
  drawCall();
  animate(document);
  for (const f of Object.values(frames)) animate(f()?.contentDocument);
}

let failed = null;
window.ready = false;
window.nextFrame = async () => {
  T += 1 / FPS;
  const run = ticks; ticks = [];
  const due = delays.filter(d => d.at <= T); delays = delays.filter(d => d.at > T);
  due.forEach(d => d.r());
  run.forEach(r => r());
  await real(0);
  while (holds) await real(10);
  await real(0);
  draw();
  if (failed) throw failed;
  if (T > 150) throw new Error(`demo: stuck after "${marks.filter(m => m.name !== 'key').at(-1)?.name}" at ${marks.at(-1)?.t.toFixed(1)} s, step "${step.text}"`);
  return { t: T, done, mouse: card.v > .5 ? null : toScreen(ptr), input: input.splice(0), marks: done ? marks : undefined };
};
draw();
story().catch(e => { failed = e; });
window.ready = true;
