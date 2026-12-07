#!/usr/bin/env python3
"""src/ → 배포용 단일 파일 index.html 로 합친다.

    python3 tools/build.py            # 저장소 루트 index.html 을 다시 쓴다
    python3 tools/build.py -o out.html
    python3 tools/build.py --check    # 루트 index.html 이 src/ 와 일치하는지만 확인(다르면 종료 코드 1)

page.html 안의 토큰
    {{js}}             → src/js/*.js 를 파일명 순서로 이어 붙인 본문(하나의 IIFE)
    {{경로}} (줄 단독)  → src/경로 파일 내용 그대로 (css/style.css, build-notes.html)
    {{data/X.json}}    → src/data/X.json 내용(끝 줄바꿈 1개 제거) — <script type="application/json"> 안에 들어간다
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
TOKEN = re.compile(r'\{\{([A-Za-z0-9_./-]+)\}\}')


def read(rel):
    with open(os.path.join(SRC, rel), encoding='utf-8', newline='') as f:
        return f.read()


def js_bundle():
    d = os.path.join(SRC, 'js')
    parts = []
    for name in sorted(f for f in os.listdir(d) if f.endswith('.js')):
        t = read('js/' + name)
        parts.append(t if t.endswith('\n') else t + '\n')
    return ''.join(parts)


def build():
    out = []
    for ln in read('page.html').split('\n'):
        m = TOKEN.fullmatch(ln)
        if m:                                   # 줄 단독 토큰: 파일을 통째로 (자기 줄바꿈 포함)
            rel = m.group(1)
            body = js_bundle() if rel == 'js' else read(rel)
            out.append(body[:-1] if body.endswith('\n') else body)
            continue
        out.append(TOKEN.sub(lambda m: read(m.group(1)).rstrip('\n'), ln))
    return '\n'.join(out)


if __name__ == '__main__':
    html = build()
    if '--check' in sys.argv:
        cur = open(os.path.join(ROOT, 'index.html'), encoding='utf-8', newline='').read()
        if cur != html:
            sys.exit('index.html 이 src/ 와 다릅니다 — python3 tools/build.py 로 다시 만드세요.')
        print('OK — index.html 이 src/ 와 일치합니다.')
        sys.exit(0)
    dst = sys.argv[sys.argv.index('-o') + 1] if '-o' in sys.argv else os.path.join(ROOT, 'index.html')
    with open(dst, 'w', encoding='utf-8', newline='') as f:
        f.write(html)
    print('작성: %s (%d bytes)' % (dst, len(html.encode('utf-8'))))
