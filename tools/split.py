#!/usr/bin/env python3
"""단일 파일 index.html → src/ (HTML 골격 · CSS · 데이터 JSON · JS 조각) 로 나눈다.

    python3 tools/split.py <단일 index.html> [--data-only]

* 기본: src/ 전체를 다시 만든다(page.html · css/style.css · data/*.json · js/*.js · build-notes.html).
* --data-only: src/data/*.json 만 덮어쓴다. epic7-rta 쪽 매일 23시 자동 갱신(meta-data·daily-data·
  recent-db 등)을 이 저장소로 가져올 때 쓴다 — 코드(src/js)는 건드리지 않는다.

JS 조각 경계는 tools/js_fragments.json 의 [파일명, 시작 줄, 다음 줄] 앵커로 찾는다(앞에서부터 순서대로).
나눈 뒤 build.py 로 다시 합친 결과가 입력과 바이트 단위로 같은지 반드시 확인한다(--check 참고).
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
DATA_RE = re.compile(r'^<script id="([A-Za-z0-9_-]+)" type="application/json">(.*)</script>$')


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='') as f:
        f.write(text)


def split(html, data_only=False):
    lines = html.split('\n')
    page, data = [], {}
    i = 0
    css = main = notes = None
    while i < len(lines):
        ln = lines[i]
        m = DATA_RE.match(ln)
        if m:
            data[m.group(1)] = m.group(2)
            page.append('<script id="%s" type="application/json">{{data/%s.json}}</script>' % (m.group(1), m.group(1)))
            i += 1
            continue
        if ln == '<style>' and css is None:
            j = lines.index('</style>', i)
            css = '\n'.join(lines[i + 1:j]) + '\n'
            page += ['<style>', '{{css/style.css}}', '</style>']
            i = j + 1
            continue
        if ln == '<script>' and main is None:
            j = len(lines) - 1 - lines[::-1].index('</script>')
            main = lines[i + 1:j]
            page += ['<script>', '{{js}}', '</script>']
            i = j + 1
            continue
        if ln == '</html>' and notes is None:
            page.append(ln)
            notes = '\n'.join(lines[i + 1:])
            if notes:
                page.append('{{build-notes.html}}')
            break
        page.append(ln)
        i += 1

    for k, v in data.items():
        write(os.path.join(SRC, 'data', k + '.json'), v + '\n')
    if data_only:
        return sorted(data)

    write(os.path.join(SRC, 'page.html'), '\n'.join(page) + '\n')
    write(os.path.join(SRC, 'css', 'style.css'), css)
    if notes is not None:
        write(os.path.join(SRC, 'build-notes.html'), notes)

    frags = json.load(open(os.path.join(ROOT, 'tools', 'js_fragments.json'), encoding='utf-8'))
    starts, pos = [], 0
    for name, a, b in frags:
        for k in range(pos, len(main) - 1):
            if main[k] == a and main[k + 1] == b:
                starts.append(k)
                pos = k + 1
                break
        else:
            sys.exit('JS 조각 앵커를 찾지 못함: %s' % name)
    if starts[0] != 0:
        sys.exit('첫 JS 조각이 스크립트 첫 줄에서 시작하지 않음')
    jsdir = os.path.join(SRC, 'js')
    os.makedirs(jsdir, exist_ok=True)
    for f in os.listdir(jsdir):
        if f.endswith('.js'):
            os.remove(os.path.join(jsdir, f))
    for n, (name, _, _) in enumerate(frags):
        end = starts[n + 1] if n + 1 < len(starts) else len(main)
        write(os.path.join(jsdir, name), '\n'.join(main[starts[n]:end]) + '\n')
    return sorted(data)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = open(sys.argv[1], encoding='utf-8', newline='').read()
    ids = split(src, '--data-only' in sys.argv)
    print('데이터 %d개: %s' % (len(ids), ', '.join(ids)))
