#!/usr/bin/env python3
"""실전 판으로 조합 승률 모델을 학습해 src/data/learned-model.json 을 쓴다.

    python3 tools/learn/train.py [--epochs 15] [--holdout-days 7]

학습 자료
  * src/data/match-db.json  — 이전 시즌 랭커 실전 19,438판(승/패 4명, 날짜·선픽 정보 없음, 가중 0.6)
  * collect/matches.jsonl   — 매일 23시 모으는 상위 100명 실전(최종 4:4·선픽·날짜, 가중 1.0)
    (match-db 의 마지막 날 이후 판만 써서 겹치지 않게 한다)

1) 마지막 N일(기본 7일)을 떼어 두고 학습 → 그 N일 판을 맞히는지 평가(Brier·정확도)
2) 전부로 다시 학습해 저장. 평가 숫자는 파일의 eval 에 남아 사이트에 표시된다.
"""
import argparse, datetime, json, os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, 'tools', 'refresh'))
import model          # noqa: E402
import build_data     # noqa: E402
import collect        # noqa: E402

OUT = os.path.join(ROOT, 'src', 'data', 'learned-model.json')
OLD_WEIGHT = 0.6
L2 = {'h': 7.0, 's': 20.0, 'x': 30.0, 'f': 0.1}
OLD_LAST_DAY = '2026-11-19'          # match-db 마지막 날 (match-data meta.dateMax)
KST = datetime.timezone(datetime.timedelta(hours=9))


def load_games(store=None):
    old = []
    rnd = random.Random(1)
    for w, l in build_data.decode_db(build_data.jload('match-db')):
        old.append((w, l, 1, 0, OLD_WEIGHT) if rnd.random() < .5 else (l, w, 0, 0, OLD_WEIGHT))
    new = []
    for r in collect.load_store(store or collect.STORE).values():
        if r['day'][:10] <= OLD_LAST_DAY:
            continue
        A = build_data.final4(r['fp'], r['fpBan'])
        B = build_data.final4(r['sp'], r['spBan'])
        if len(A) != 4 or len(B) != 4:
            continue
        new.append((r['day'], (A, B, r['fpWin'], 1, 1.0)))
    new.sort(key=lambda t: t[0])
    return old, new


def export(w, cnt, ev, n_old, n_new, last_day):
    r = lambda v: round(v, 3)
    h = {k[2:]: r(v) for k, v in w.items() if k.startswith('h:')}
    s, x = [], []
    for k, v in w.items():
        if abs(v) < 0.02:
            continue
        if k.startswith('s:'):
            a, b = k[2:].split('|')
            s.append([a, b, r(v), cnt.get(k, 0)])
        elif k.startswith('x:'):
            a, b = k[2:].split('>')
            x.append([a, b, r(v), cnt.get(k, 0)])
    s.sort(key=lambda t: -abs(t[2]))
    x.sort(key=lambda t: -abs(t[2]))
    return {'v': 1, 'built': datetime.datetime.now(KST).strftime('%Y-%m-%d %H:%M'),
            'src': '랭커 실전 %d판(이전 시즌 %d + 최근 %d, ~%s)' % (n_old + n_new, n_old, n_new, last_day),
            'how': 'logit = Σ영웅 세기 + Σ같은 팀 시너지 + Σ맞대결 상성 + 선픽, L2 규제 로지스틱 회귀',
            'eval': ev, 'f': r(w.get('f', 0.0)), 'h': h, 's': s, 'x': x}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--epochs', type=int, default=15)
    ap.add_argument('--holdout-days', type=int, default=7)
    ap.add_argument('--store', default=None)
    ap.add_argument('--out', default=OUT)
    a = ap.parse_args()

    old, new = load_games(a.store)
    if not new:
        print('최근 판이 없어 학습하지 않습니다.')
        return
    last_day = new[-1][0][:10]
    cut = (datetime.date.fromisoformat(last_day) - datetime.timedelta(days=a.holdout_days - 1)).isoformat()
    tr = [g for d, g in new if d[:10] < cut]
    te = [g for d, g in new if d[:10] >= cut]
    ev = None
    scale = 1.0
    if len(te) >= 200:
        w, _ = model.fit(old + tr, l2=L2, epochs=a.epochs)
        # 떼어 둔 판의 앞 절반으로 과신 배율을 고르고, 뒤 절반으로 평가한다
        half = len(te) // 2
        scale = model.fit_scale(w, te[:half])
        raw = model.brier(w, te[half:])
        m = model.brier(w, te[half:], scale)
        print('배율 %.2f · 배율 전 Brier %.4f → 후 %.4f' % (scale, raw['brier'], m['brier']), flush=True)
        base = model.brier({}, te[half:])
        ev = {'from': cut, 'to': last_day, 'n': m['n'], 'scale': scale, 'brier': m['brier'], 'acc': m['acc'],
              'logloss': m['logloss'], 'brier50': base['brier']}
        print('평가(%s~%s, %d판): Brier %.4f · 정확도 %.1f%% (50%% 고정 %.4f)'
              % (cut, last_day, m['n'], m['brier'], m['acc'] * 100, base['brier']), flush=True)
    games = old + [g for _, g in new]
    w, cnt = model.fit(games, l2=L2, epochs=a.epochs)
    out = export(w, cnt, ev, len(old), len(new), last_day)
    out['cal'] = scale
    with open(a.out, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('작성: %s (영웅 %d · 시너지 %d · 상성 %d)' % (a.out, len(out['h']), len(out['s']), len(out['x'])))


if __name__ == '__main__':
    main()
