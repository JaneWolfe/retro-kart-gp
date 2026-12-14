"""Run any local edition, reusing the project server when already active."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
from urllib.request import urlopen
import webbrowser

ROOT = Path(__file__).resolve().parents[1]
GT = 'milestones/gt-o/'


class GameHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


def launch(version):
    page = {'GT': GT, 'Championship': 'milestones/championship/', 'Tour': 'milestones/world-tour/', 'X': 'milestones/phase-x/'}.get(version, '')
    target = page or '?build=championship-2'
    port = 8000
    try:
        with urlopen(f'http://localhost:{port}/{page}index.html', timeout=1) as response:
            if response.read(65536) == (ROOT / page / 'index.html').read_bytes():
                webbrowser.open(f'http://localhost:{port}/{target}')
                return
    except OSError:
        pass

    handler = partial(GameHandler, directory=str(ROOT))
    try:
        server = ThreadingHTTPServer(('127.0.0.1', port), handler)
    except OSError:
        server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    with server:
        url = f'http://localhost:{server.server_port}/{target}'
        print(f'Playing {version}: {url}\nLeave this window open. Press Control-C to stop.')
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    launch(sys.argv[1] if len(sys.argv) > 1 else '3D')
