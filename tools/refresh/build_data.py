#!/usr/bin/env python3
"""collect/matches.jsonl → src/data 의 매일 갱신 블록 3개를 다시 쓴다.

    python3 tools/refresh/build_data.py [--today YYYY-MM-DD] [--days 7]

* recent-db   : 기존 판(이 저장소로 옮겨 올 때 받은 11,512판)에 '기존 to 다음 날 ~ 어제' 모은 판을 더한다.
                [승리 팀 4명][패배 팀 4명] = 16글자(2글자 36진수, codes 인덱스) — 앱의 mkMDB 형식 그대로.
* daily-data  : 최근 N일(기본 7일, 어제까지) 판으로 영웅별 40칸 압축 배열과 프리밴 통계를 새로 만든다.
* meta-data   : season.updated / season.built 만 갱신(영웅 통계표는 그대로).

모은 판이 없거나 너무 적으면(daily < 50판) 그 블록은 건드리지 않는다.
"""
import argparse, collections, datetime, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DATA = os.path.join(ROOT, 'src', 'data')
sys.path.insert(0, HERE)
import collect  # noqa: E402

B36 = '0123456789abcdefghijklmnopqrstuvwxyz'
KST = datetime.timezone(datetime.timedelta(hours=9))
DAILY_MIN = 50


def jload(name):
    with open(os.path.join(DATA, name + '.json'), encoding='utf-8') as fh:
        return json.load(fh)


def jsave(name, obj):
    with open(os.path.join(DATA, name + '.json'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '\n')


def enc(i):
    return B36[i // 36] + B36[i % 36]


def decode_db(db):
    codes = db['codes'].split(',')
    v = {c: i for i, c in enumerate(B36)}
    rows, out = db['rows'], []
    for m in range(len(rows) // 16):
        s = rows[m * 16:(m + 1) * 16]
        idx = [v[s[k]] * 36 + v[s[k + 1]] for k in range(0, 16, 2)]
        out.append(([codes[i] for i in idx[:4]], [codes[i] for i in idx[4:]]))
    return out


def encode_db(games):
    codes = sorted({c for w, l in games for c in w + l})
    ix = {c: i for i, c in enumerate(codes)}
    return ','.join(codes), ''.join(''.join(enc(ix[c]) for c in w + l) for w, l in games)


def final4(picks, ban):
    return [c for c in picks if c != ban]


def wl(r):
    f, s = final4(r['fp'], r['fpBan']), final4(r['sp'], r['spBan'])
    return (f, s) if r['fpWin'] else (s, f)


def build_recent_db(store, built, upto):
    """기존 to 다음 날 ~ upto(어제)까지의 '다 끝난 날' 판만 더한다 — 오늘 판은 내일 실행에서 하루치로 더한다."""
    db = jload('recent-db')
    old = decode_db(db)
    cut = db['to']
    new = [r for r in store if cut < r['day'][:10] <= upto]
    if not new:
        return None
    games = old + [wl(r) for r in new]
    codes, rows = encode_db(games)
    out = {'built': built, 'n': len(games), 'codes': codes, 'rows': rows,
           'from': db['from'], 'to': max(r['day'][:10] for r in new)}
    jsave('recent-db', out)
    return {'added': len(new), 'n': len(games), 'to': out['to']}


def build_daily(store, built, frm, to):
    win = [r for r in store if frm <= r['day'][:10] <= to]
    n = len(win)
    if n < DAILY_MIN:
        return None
    h = collections.defaultdict(lambda: [0] * 19)   # n,w,bn,bnw,on5,ow5,ob5,fpn,fpw,pun,puw
    pre_all, pre_f, pre_s = collections.Counter(), collections.Counter(), collections.Counter()
    pair_all, pair_f, pair_s = collections.Counter(), collections.Counter(), collections.Counter()
    for r in win:
        for team, picks, ban, won in (('f', r['fp'], r['fpBan'], r['fpWin']), ('s', r['sp'], r['spBan'], 1 - r['fpWin'])):
            for pos, c in enumerate(picks):
                a = h[c]
                a[0] += 1; a[1] += won
                if c == ban:
                    a[2] += 1; a[3] += won; a[14 + pos] += 1
                else:
                    a[4 + pos] += 1; a[9 + pos] += won
            pre = sorted(set(r['fpPre'] if team == 'f' else r['spPre']))
            for c in pre:
                pre_all[c] += 1
                (pre_f if team == 'f' else pre_s)[c] += 1
            if len(pre) == 2:
                k = tuple(pre)
                pair_all[k] += 1
                (pair_f if team == 'f' else pair_s)[k] += 1
    fp1 = collections.Counter(); fp1w = collections.Counter()
    for r in win:
        fp1[r['fp'][0]] += 1; fp1w[r['fp'][0]] += r['fpWin']
    H = {}
    for c, a in sorted(h.items(), key=lambda kv: -kv[1][0]):
        n_, w_, bn, bnw = a[0], a[1], a[2], a[3]
        on5, ow5, ob5 = a[4:9], a[9:14], a[14:19]
        pun, puw = sum(on5), w_ - bnw
        fpn, fpw = fp1[c], fp1w[c]
        H[c] = [n_, w_, bn, bnw] + on5 + ow5 + ob5 + [fpn, fpw, pun, puw] + [pun, puw, bn, fpn, fpw] + on5 + ow5 + [n_, w_]
    pct = lambda cnt: {c: round(100 * v / n, 1) for c, v in cnt.most_common()}
    pairs = lambda cnt: [[a, b, v] for (a, b), v in sorted(cnt.items(), key=lambda kv: (-kv[1], kv[0]))]
    out = {'v': 1, 'built': built, 'n': n, 'from': frm, 'to': to,
           'src': 'epic7.onstove.com/ko/gg getBattleList — 최근 %d일(%s~%s) 랭커 실전' % (
               (datetime.date.fromisoformat(to) - datetime.date.fromisoformat(frm)).days + 1, frm, to),
           'h': H,
           'pre': {'pair': pairs(pair_all), 'hero': pct(pre_all),
                   'first': {'n': n, 'hero': pct(pre_f), 'pair': pairs(pair_f)},
                   'second': {'n': n, 'hero': pct(pre_s), 'pair': pairs(pair_s)}}}
    jsave('daily-data', out)
    return {'n': n, 'from': frm, 'to': to, 'heroes': len(H)}


def build_meta(built, today):
    m = jload('meta-data')
    m['season']['updated'] = today
    m['season']['built'] = built
    jsave('meta-data', m)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--today', help='기준 날짜(KST). 기본: 오늘')
    ap.add_argument('--days', type=int, default=7)
    a = ap.parse_args()
    now = datetime.datetime.now(KST)
    today = a.today or now.strftime('%Y-%m-%d')
    built = today + ' ' + now.strftime('%H:%M')
    to = (datetime.date.fromisoformat(today) - datetime.timedelta(days=1)).isoformat()
    frm = (datetime.date.fromisoformat(to) - datetime.timedelta(days=a.days - 1)).isoformat()

    store = list(collect.load_store().values())
    res = {'store': len(store),
           'recent-db': build_recent_db(store, built, to),
           'daily-data': build_daily(store, built, frm, to)}
    if res['recent-db'] or res['daily-data']:
        build_meta(built, today)
        res['meta-data'] = 'updated'
    print(json.dumps(res, ensure_ascii=False))


if __name__ == '__main__':
    main()
