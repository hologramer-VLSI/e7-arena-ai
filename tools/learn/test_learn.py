#!/usr/bin/env python3
"""네트워크 없이 학습·빌드 집계를 점검한다.

1) 가짜 판에서 '강한 영웅'·'상성'을 심어 두면 모델이 그것을 찾아내는가
2) teamBettleInfo·energyGauge 조각이 parse_battle → fb/sb 로 들어가는가
3) hero_builds.rta_stats 가 그 판으로 빌드별 승률·지표를 만드는가
4) 공략도감 분포 → 분위수, 세트 코드 변환
"""
import json, os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, 'tools', 'refresh'))
import model, collect, hero_builds  # noqa: E402


def t_model():
    rnd = random.Random(3)
    heroes = ['c%04d' % i for i in range(40)]
    strong, ctr_a, ctr_b = 'c0001', 'c0002', 'c0003'
    games = []
    for _ in range(6000):
        picks = rnd.sample(heroes, 8)
        A, B = picks[:4], picks[4:]
        z = (1.0 if strong in A else 0) - (1.0 if strong in B else 0)
        z += (1.2 if ctr_a in A and ctr_b in B else 0) - (1.2 if ctr_a in B and ctr_b in A else 0)
        y = 1 if rnd.random() < 1 / (1 + 2.718281828 ** -z) else 0
        games.append((A, B, y, 0, 1.0))
    w, _ = model.fit(games[:5000], l2={'h': 7.0, 's': 20.0, 'x': 30.0, 'f': 0.1}, epochs=10)
    hs = sorted(((v, k) for k, v in w.items() if k.startswith('h:')), reverse=True)
    assert hs[0][1] == 'h:' + strong, hs[:3]
    assert w.get('x:%s>%s' % (ctr_a, ctr_b), 0) > 0.2, w.get('x:%s>%s' % (ctr_a, ctr_b))
    m = model.brier(w, games[5000:])
    print('1) 모델: 강한 영웅·상성 복원 (가짜 판 평가 Brier %.4f)' % m['brier'])


def fake_battle():
    my = ['c1001', 'c1002', 'c1003', 'c1004', 'c1005']
    en = ['c2001', 'c2002', 'c2003', 'c2004', 'c2005']
    def team(codes, ban):
        return [{'pick_order': i + 1, 'hero_code': c, 'attack_damage': 0 if c == ban else 1000 * (i + 1),
                 'receive_damage': 0 if c == ban else 500, 'recovery': 10, 'mvp_point': 0,
                 'artifact': '' if c == ban else 'efa14', 'equip': [] if c == ban else ['set_speed', 'set_immune'],
                 'respawn': 0, 'mvp': 1 if i == 0 else 0, 'kill_count': 1, 'position': i}
                for i, c in enumerate(codes)]
    frag = lambda key, lst: json.dumps({key: lst})[1:-1]
    eg = [{'hero_code': c, 'energy': 50 + i, 'team': '1', 'position_no': i} for i, c in enumerate(my)]
    eg += [{'hero_code': c, 'energy': 30 + i, 'team': '2', 'position_no': i} for i, c in enumerate(en)]
    return {'battle_seq': '1', 'battle_day': '2026-12-08 12:00:00', 'season_code': 's', 'worldCode': 'world_kor',
            'iswin': 1, 'turn': 7, 'battle_time': 92,
            'my_deck': {'hero_list': [{'hero_code': c, 'ban': c == 'c1005', 'first_pick': i == 0} for i, c in enumerate(my)],
                        'preban_list': ['c9001', 'c9002']},
            'enemy_deck': {'hero_list': [{'hero_code': c, 'ban': c == 'c2005', 'first_pick': 0} for c in en],
                           'preban_list': ['c9001', 'c9003']},
            'teamBettleInfo': frag('my_team', team(my, 'c1005')),
            'teamBettleInfoenemy': frag('MY_TEAM', team(en, 'c2005')),
            'energyGauge': frag('energy_gauge', eg)}


def t_parse():
    r = collect.parse_battle(fake_battle())
    assert r and r['fp'][0] == 'c1001' and r['fpWin'] == 1
    assert r['fb'][0] == ['efa14', 'set_immune+set_speed', 1000, 500, 10, 1, 1, 0, 50], r['fb'][0]
    assert r['sb'][3][8] == 33 and r['turn'] == 7 and r['sec'] == 92
    assert r['fb'][4] is None and r['sb'][4] is None, '밴당한 영웅은 null'
    print('2) parse_battle: 영웅별 장비·전투 지표·시작 게이지 저장')
    return r


def t_rta(r):
    rows = []
    for i in range(30):
        x = dict(r)
        x['seq'] = str(i)
        x['fpWin'] = 1 if i % 3 else 0
        rows.append(x)
    out, meta = hero_builds.rta_stats(rows)
    a = out['c1001']
    assert a['n'] == 30 and abs(a['wr'] - 66.7) < 0.1 and a['first'] == 0.0, a
    assert out['c1004']['first'] == 100.0, out['c1004']
    assert a['sets'][0][0] == 'set_immune+set_speed' and a['mvp'] == 100.0
    assert 'c1005' not in out and meta['games'] == 30
    print('3) 실전 빌드 집계: 승률·선턴·세트 승률·MVP')


def t_detail():
    q = hero_builds.quantiles([0, 0, 0, 0, 0, 0, 15, 387, 346, 5086], 110, 270)
    assert 254 <= q[1] <= 270, q
    d = hero_builds.parse_detail({'speed_statistics': '0,0,0,0,0,0,15,387,346,5086',
                                  'hero_eqips': [{'rank_sets': 'speed,res', 'eqip_rank_share': 17.5}],
                                  'hero_arti': [{'rank_arti': 'efh18', 'arti_rank_share': 82.7}],
                                  'hero_dedicated_eqip': [{'enhancemen_skill': '3', 'skill_rank_share': 92.53}]})
    assert d['sets'][0][0] == 'set_res+set_speed' and d['ee'][0] == [3, 92.5] and d['st']['spd'][1] == q[1]
    print('4) 공략도감 분포 → 속도 중앙값 %d · 세트 코드 변환' % q[1])


def t_shift():
    import datetime
    rows, rnd = [], random.Random(5)
    base = datetime.date(2026, 12, 1)
    for i in range(1700):
        day = (base + datetime.timedelta(days=i % 17)).isoformat()
        recent = (i % 17) >= 14
        heroes = ['c%04d' % k for k in rnd.sample(range(30), 10)]
        if 'c0001' in heroes[:5]:
            fp_win = 1 if rnd.random() < (0.85 if recent else 0.5) else 0
        else:
            fp_win = rnd.randint(0, 1)
        rows.append({'day': day + ' 10:00:00', 'fp': heroes[:5], 'sp': heroes[5:], 'fpBan': heroes[4], 'spBan': heroes[9], 'fpWin': fp_win})
    out = hero_builds.meta_shift(rows, (base + datetime.timedelta(days=16)).isoformat())
    hit = [o for o in out if o['code'] == 'c0001' and o['kind'] == 'win']
    assert hit and hit[0]['to'] > hit[0]['from'], out
    print('5) 실전 승률 급변 감지: c0001 %.1f%% → %.1f%%' % (hit[0]['from'], hit[0]['to']))


if __name__ == '__main__':
    t_shift()
    t_model()
    t_rta(t_parse())
    t_detail()
    print('OK')
