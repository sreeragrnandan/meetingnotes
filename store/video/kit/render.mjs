// Renders the demo video's pictures:  node store/video/kit/render.mjs            -> <work>/video.mp4 + marks.json
//                                     node store/video/kit/render.mjs 5,12,30    -> preview stills at those seconds
// Needs only Node 22+, Chrome and ffmpeg (set FFMPEG if it isn't on PATH). Run make.py for the finished video with music.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KIT = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(KIT, '../../..');
const WORK = process.env.WORK || fs.mkdtempSync(path.join(os.tmpdir(), 'mn-video-'));
const stills = (process.argv[2] || '').split(',').filter(Boolean).map(Number);
const FPS = 30, SCALE = 1.5; // 1280x720 stage -> 1920x1080
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
  let body = fs.readFileSync(file);
  if (file.endsWith('.html') && file.startsWith(path.join(ROOT, 'src'))) body = String(body).replace('<head>', '<head><script src="/store/video/kit/page-shim.js"></script>');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'mn-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
  '--hide-scrollbars', '--lang=en-US', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
const portFile = path.join(profile, 'DevToolsActivePort');
for (let i = 0; i < 200 && !(fs.existsSync(portFile) && fs.readFileSync(portFile, 'utf8').includes('\n')); i++) await new Promise(r => setTimeout(r, 50));
const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => (ws.onopen = r));
let id = 0; const waiting = new Map();
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.exceptionThrown') console.log('page error:', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  const w = waiting.get(m.id); if (!w) return;
  waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result);
};
const cdp = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async expression => {
  const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};

let ff, code = 0;
try {
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: SCALE, mobile: false });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/store/video/kit/stage.html` });
  for (let i = 0; i < 200; i++) { if (await evaluate('!!window.ready').catch(() => false)) break; await new Promise(r => setTimeout(r, 50)); }

  const video = path.join(WORK, 'video.mp4');
  if (!stills.length) {
    ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', video], { stdio: ['pipe', 'inherit', 'inherit'] });
  }
  let f, n = 0; const started = Date.now();
  do {
    f = await evaluate('nextFrame()');
    if (f.mouse) {
      await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...f.mouse });
      for (const a of f.input) {
        if (a.type === 'text') await cdp('Input.insertText', { text: a.text });
        else await cdp('Input.dispatchMouseEvent', { type: a.type === 'down' ? 'mousePressed' : 'mouseReleased', button: 'left', clickCount: 1, ...f.mouse });
      }
    }
    const want = stills.find(s => Math.abs(s - f.t) < .5 / FPS);
    if (ff || want != null) {
      const shot = Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true })).data, 'base64');
      if (ff) { if (!ff.stdin.write(shot)) await new Promise(r => ff.stdin.once('drain', r)); }
      else fs.writeFileSync(path.join(WORK, `still-${String(want).padStart(5, '0')}.jpg`), shot);
    }
    if (++n % 300 === 0) console.log(`${f.t.toFixed(0)} s rendered in ${((Date.now() - started) / 1000).toFixed(0)} s`);
  } while (!f.done);
  fs.writeFileSync(path.join(WORK, 'marks.json'), JSON.stringify({ duration: f.t, marks: f.marks }));
  console.log(`duration ${f.t.toFixed(1)} s`, f.marks.filter(m => !['click', 'key'].includes(m.name)).map(m => `${m.name}=${m.t.toFixed(1)}`).join(' '));
  if (ff) { ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('wrote', video); }
} catch (e) { console.error(e.message); code = 1; ff?.kill(); } finally {
  ws.close(); chrome.kill(); server.close();
  await new Promise(r => setTimeout(r, 500));
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(code);
