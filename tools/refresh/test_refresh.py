#!/usr/bin/env python3
"""네트워크 없이 갱신 파이프라인을 점검한다.

    python3 tools/refresh/test_refresh.py

1) 기존 recent-db 를 풀었다가 다시 묶으면 원본과 같은지
2) 가짜 getBattleList 응답 → parse_battle → build_data 결과가 기존 daily-data 와 같은 규칙(합계)을 지키는지
3) recent-db 에 '어제까지'만 더해지는지
실제 src/data 는 건드리지 않는다(임시 폴더에서 돌린다).
"""
import datetime, json, os, random, shutil, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import collect, build_data  # noqa: E402


def fake_battle(seq, day, heroes, rnd):
    picks = rnd.sample(heroes, 10)
    mine, foe = picks[:5], picks[5:]
    my_first = rnd.random() < .5
    def deck(ps, first):
        bi = rnd.randrange(5)
        return {'hero_list': [{'hero_code': c, 'ban': i == bi, 'first_pick': first and i == 0} for i, c in enumerate(ps)],
                'preban_list': rnd.sample([h for h in heroes if h not in picks], 2)}
    return {'battle_seq': str(seq), 'battle_day': day + ' 12:00:00', 'season_code': 'pvp_rta_ss22', 'worldCode': 'world_kor',
            'iswin': rnd.choice([1, 2]), 'my_deck': deck(mine, my_first), 'enemy_deck': deck(foe, not my_first)}


def main():
    src = os.path.join(build_data.ROOT, 'src', 'data')
    db = json.load(open(os.path.join(src, 'recent-db.json'), encoding='utf-8'))
    codes, rows = build_data.encode_db(build_data.decode_db(db))
    assert (codes, rows) == (db['codes'], db['rows']), 'recent-db 왕복 불일치'
    print('1) recent-db 풀기/묶기 왕복 동일 (%d판)' % db['n'])

    tmp = tempfile.mkdtemp()
    try:
        shutil.copytree(src, os.path.join(tmp, 'data'))
        build_data.DATA = os.path.join(tmp, 'data')
        store_path = os.path.join(tmp, 'matches.jsonl')
        rnd = random.Random(7)
        heroes = db['codes'].split(',')[:60]
        rows = {}
        # 가짜 판 날짜는 recent-db 의 마지막 날(to) 기준으로 잡는다 — 매일 갱신돼도 테스트가 깨지지 않게
        to = datetime.date.fromisoformat(db['to'])
        day = lambda k: (to + datetime.timedelta(days=k)).isoformat()
        days = [day(k) for k in range(-2, 6)]                      # to-2 ~ to+5 (to+5 = 오늘)
        today, yday = day(5), day(4)
        for i in range(1200):
            r = collect.parse_battle(fake_battle(10_000 + i, days[i % len(days)], heroes, rnd))
            assert r, '파싱 실패'
            rows[r['seq']] = r
        collect.save_store(rows, store_path)
        store = list(collect.load_store(store_path).values())
        assert len(store) == 1200

        res_db = build_data.build_recent_db(store, today + ' 23:00', yday)
        exp = sum(1 for r in store if db['to'] < r['day'][:10] <= yday)
        assert res_db['added'] == exp and res_db['to'] == yday, res_db
        new_db = json.load(open(os.path.join(tmp, 'data', 'recent-db.json'), encoding='utf-8'))
        dec = build_data.decode_db(new_db)
        assert len(dec) == db['n'] + exp and dec[:db['n']] == build_data.decode_db(db)
        print('2) recent-db: 기존 %d판 유지 + %s~%s %d판 추가 (오늘 %s 판은 제외)' % (db['n'], day(1), yday, exp, today))

        res = build_data.build_daily(store, today + ' 23:00', day(-2), yday)
        d = json.load(open(os.path.join(tmp, 'data', 'daily-data.json'), encoding='utf-8'))
        n, h = d['n'], d['h']
        assert all(len(a) == 40 for a in h.values())
        assert sum(a[0] for a in h.values()) == 10 * n
        assert sum(a[2] for a in h.values()) == sum(a[25] for a in h.values()) == 2 * n
        assert sum(a[21] for a in h.values()) == 8 * n
        assert sum(a[19] for a in h.values()) == n
        for a in h.values():
            assert a[0] == sum(a[4:9]) + sum(a[14:19]) and a[1] == a[22] + a[3] and a[21] == sum(a[4:9])
            assert a[21:23] == a[23:25] and a[2] == a[25] and a[19:21] == a[26:28] and a[0:2] == a[38:40]
        assert abs(sum(d['pre']['hero'].values()) - 400) < 1
        print('3) daily-data: %d판 · 영웅 %d명 · 합계 규칙(10n·2n·8n·n·프리밴 400%%) 통과' % (n, res['heroes']))
    finally:
        shutil.rmtree(tmp)
    print('OK')


if __name__ == '__main__':
    main()
