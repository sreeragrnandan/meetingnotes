// Stand-in for the chrome.* APIs so the extension's real pages run in a normal browser tab with demo-data.js.
// Also fakes Ollama (localhost:11434) and, when the URL has ?shot=..., performs the step the screenshot needs.
(() => {
  const demo = window.__DEMO;
  const listeners = [];
  const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

  function area(name, data) {
    return {
      async get(keys) {
        if (keys == null) return clone(data);
        const list = typeof keys === 'string' ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys);
        const out = Array.isArray(keys) || typeof keys === 'string' ? {} : { ...keys };
        for (const k of list) if (k in data) out[k] = clone(data[k]);
        return out;
      },
      async set(items) {
        const changes = {};
        for (const [k, v] of Object.entries(items)) { changes[k] = { oldValue: data[k], newValue: clone(v) }; data[k] = clone(v); }
        listeners.forEach(fn => fn(changes, name));
      },
      async remove(keys) {
        const changes = {};
        for (const k of [].concat(keys)) { changes[k] = { oldValue: data[k] }; delete data[k]; }
        listeners.forEach(fn => fn(changes, name));
      },
    };
  }

  const xhr = new XMLHttpRequest();
  xhr.open('GET', '/manifest.json', false);
  xhr.send();
  const manifest = JSON.parse(xhr.responseText);

  window.chrome = {
    storage: {
      local: area('local', demo.store),
      session: area('session', {}),
      onChanged: { addListener: fn => listeners.push(fn) },
    },
    runtime: {
      id: 'demo',
      getManifest: () => manifest,
      getURL: p => '/' + String(p).replace(/^\//, ''),
      sendMessage: async () => ({}),
      onMessage: { addListener() {} },
    },
    tabs: { create: async () => ({}), sendMessage: async () => ({}), query: async () => [] },
    windows: { getLastFocused: async () => ({ id: 1 }), update: async () => ({}), create: async () => ({}) },
  };

  const realFetch = window.fetch.bind(window);
  const json = body => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  window.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes(':11434/api/tags')) return json({ models: demo.models.map(name => ({ name })) });
    if (u.includes(':11434/api/version')) return json({ version: '0.13.0' });
    if (u.includes(':11434/api/chat')) return json({ message: { role: 'assistant', content: demo.askAnswer } });
    return realFetch(url, init);
  };

  // Screenshot steps, run once the page has rendered.
  const shot = new URLSearchParams(location.search).get('shot');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (sel, tries = 50) => { for (let i = 0; i < tries; i++) { const el = document.querySelector(sel); if (el) return el; await wait(100); } return null; };
  addEventListener('load', async () => {
    if (shot === 'popup') {
      (await until('details.last-time'))?.setAttribute('open', '');
    }
    if (shot === 'ask') {
      const box = await until('#search');
      box.value = 'What did we decide about the coffee machine?';
      box.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('#ask').click();
    }
    if (shot === 'coach') {
      // Headless capture ignores scrolling, so hide what sits between the meeting title and the review.
      await until('.coach .stats');
      const css = document.createElement('style');
      css.textContent = '.view > .toolbar, .view > .section:not(.coach) { display: none !important; }';
      document.head.append(css);
    }
    if (shot === 'settings') {
      await until('#open-settings');
      await wait(300);
      document.querySelector('#open-settings').click();
    }
  });
})();
