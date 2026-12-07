#!/usr/bin/env python3
"""개발용 서버 — 요청마다 src/ 를 새로 합쳐서 보여준다(빌드 없이 수정 → 새로고침).

    python3 tools/serve.py [포트=8000]
    → http://127.0.0.1:8000/
"""
import http.server, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build  # noqa: E402

ROOT = build.ROOT


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def do_GET(self):
        if self.path.split('?')[0] in ('/', '/index.html'):
            body = build.build().encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print('http://127.0.0.1:%d/  (Ctrl+C 로 종료)' % port)
    http.server.ThreadingHTTPServer(('127.0.0.1', port), H).serve_forever()
