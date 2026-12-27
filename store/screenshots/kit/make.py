"""Make the Chrome Web Store screenshots (1280x800 PNG) from the extension's real pages and made-up demo data.

    python store/screenshots/kit/make.py            # light and dark sets
    python store/screenshots/kit/make.py dark       # one set
    python store/screenshots/kit/make.py 5-action-items   # one shot, both sets

Serves the extension folder on localhost, adds chrome-shim.js + demo-data.js to every page, and captures each
shot with headless Chrome (or Edge). Output: store/screenshots/<scheme>/<n>-<name>.png and the promo tile
store/promo-440x280.png. Nothing here ships in the zip.
"""
import functools, http.server, os, shutil, socketserver, subprocess, sys, tempfile, threading

KIT = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(KIT, '..', '..', '..'))
OUT = os.path.abspath(os.path.join(KIT, '..'))
INJECT = b'<script src="/store/screenshots/kit/demo-data.js"></script><script src="/store/screenshots/kit/chrome-shim.js"></script>'

SHOTS = [
    ('1-popup', '/store/screenshots/kit/frame.html'),
    ('2-board', '/src/history/history.html?shot=note#demo-launch-2'),
    ('3-ai-search', '/src/history/history.html?shot=ask#demo-launch-2'),
    ('4-assess', '/src/history/history.html?shot=coach#demo-launch-2'),
    ('5-action-items', '/src/history/history.html#actions', 1520),  # wide enough for the stats panel, scaled down
]

BROWSERS = [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    shutil.which('google-chrome') or '', shutil.which('chromium') or '',
]


class Handler(http.server.SimpleHTTPRequestHandler):
    """Static files from the extension root; extension pages get the shim injected before their own scripts."""
    def send_head(self):
        path = self.translate_path(self.path)
        if path.endswith('.html') and os.sep + 'src' + os.sep in path and os.path.isfile(path):
            with open(path, 'rb') as f:
                body = f.read().replace(b'<head>', b'<head>' + INJECT, 1)
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *args):
        pass


def main(args):
    schemes = [a for a in args if a in ('light', 'dark')] or ['light', 'dark']
    only = [a for a in args if a not in schemes]
    browser = next((b for b in BROWSERS if b and os.path.isfile(b)), None)
    if not browser:
        sys.exit('Chrome or Edge not found.')
    server = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT))  # free port
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()

    def capture(url, out, size, scheme, width=None):
        w, h = map(int, size.split(','))
        scale = w / (width or w)
        profile = tempfile.mkdtemp(prefix='mn-shot-')
        args = [browser, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
                '--no-default-browser-check', '--lang=en-US', f'--user-data-dir={profile}',
                f'--window-size={round(w / scale)},{round(h / scale)}', f'--force-device-scale-factor={scale}', '--virtual-time-budget=8000',
                # Blink's preferred colour scheme: 0 = dark, 1 = light (otherwise it follows the Windows theme).
                f"--blink-settings=preferredColorScheme={0 if scheme == 'dark' else 1}",
                f'--screenshot={out}', f'http://127.0.0.1:{port}{url}']
        subprocess.run(args, capture_output=True, timeout=90)
        shutil.rmtree(profile, ignore_errors=True)
        print(('ok   ' if os.path.isfile(out) else 'FAIL ') + os.path.relpath(out, ROOT))

    try:
        for scheme in schemes:
            os.makedirs(os.path.join(OUT, scheme), exist_ok=True)
            for name, url, *width in SHOTS:
                if not only or name in only:
                    capture(url, os.path.join(OUT, scheme, name + '.png'), '1280,800', scheme, *width)
        # Small promo tile (440x280), one design for both themes.
        if not only:
            capture('/store/screenshots/kit/promo.html', os.path.join(ROOT, 'store', 'promo-440x280.png'), '440,280', 'light')
    finally:
        server.shutdown()


if __name__ == '__main__':
    main(sys.argv[1:])
