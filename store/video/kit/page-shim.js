// chrome.* stand-in for the extension pages inside the demo video. All state and time live in the stage (parent.bus),
// so the popup and the board share one store, as they do in Chrome.
(() => {
  const bus = parent.bus;
  window.__NOW = () => bus.now();
  const RealDate = Date;
  window.Date = class extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(bus.now()); }
    static now() { return bus.now(); }
  };
  const copy = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const area = name => ({
    async get(keys) {
      const data = bus.areas[name];
      if (keys == null) return copy(data);
      return Object.fromEntries([].concat(keys).filter(k => k in data).map(k => [k, copy(data[k])]));
    },
    async set(items) { bus.set(name, copy(items)); },
    async remove(keys) { bus.remove(name, [].concat(keys)); },
  });
  const xhr = new XMLHttpRequest();
  xhr.open('GET', '/manifest.json', false);
  xhr.send();
  const manifest = JSON.parse(xhr.responseText);
  window.chrome = {
    storage: { local: area('local'), session: area('session'), onChanged: { addListener: fn => bus.listen(window, fn) } },
    runtime: { id: 'demo', getManifest: () => manifest, getURL: p => '/' + String(p).replace(/^\//, ''), sendMessage: async m => bus.message(m) },
    tabs: { create: async ({ url }) => bus.openTab(url), sendMessage: async () => ({}) },
    windows: { getLastFocused: async () => ({ id: 1 }), update: async () => ({}), create: async ({ url }) => bus.openTab(url) },
  };
  const json = body => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  window.fetch = async url => {
    if (String(url).includes('/api/tags')) return json({ models: bus.models.map(name => ({ name })) });
    if (String(url).includes('/api/chat')) { await bus.delay(1.5); return json({ message: { content: bus.askAnswer }, done: true }); }
    throw new Error('offline demo');
  };
})();
