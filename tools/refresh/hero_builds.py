#!/usr/bin/env python3
"""영웅 빌드 데이터(공식 공략도감 + 랭커 실전) → src/data/hero-builds.json

    python3 tools/refresh/hero_builds.py [--offline] [--max N] [--force]

1) 공식 영웅 목록(epic7_hero.json)과 사이트 영웅 표(meta-data heroes)를 비교해 **새 영웅을 찾는다**.
   새 영웅은 meta-data heroes 끝에 붙이고(이름·속성·직업·성급), hero-builds.new 에 처음 본 날을 남긴다.
2) 공식 공략도감 API(api.onstove.com/pub-meta …/hunt/hero-detail-for-game)에서 영웅별
   많이 쓰는 세트 조합·아티팩트·전용 장비 강화 스킬·스탯 분포(속도·생명력·공격력 …)를 받는다.
   이 자료는 주 1회 바뀌므로(wearing-status/last-update-time) 주가 바뀌었거나 새 영웅일 때만 다시 받는다.
3) collect/matches.jsonl 에 쌓인 판(fb·sb)에서 랭커 실전 빌드별 승률, 준/받은 피해, 회복, 처치,
   MVP, 부활, 시작 행동 게이지(속도 싸움)를 영웅별로 모은다.

4) 매일 '무엇이 바뀌었나'를 changes 에 쌓는다(최근 80건):
   새 영웅 · 새 장비 세트/아티팩트(공식 epic7_equip.json·epic7_artifact.json → equip-data 에도 이름 추가) ·
   공략도감 주간 갱신에서 영웅의 1순위 세트/아티팩트가 바뀐 것 · 실전 승률/픽률이 최근 3일에 크게 달라진 영웅
   (밸런스 패치·새 세팅 신호).

--offline : 1·2 를 건너뛰고 3·4(실전 변화) 만 다시 계산한다(테스트용).
"""
import argparse, collections, datetime, gzip, io, json, os, sys, time
import urllib.error, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DATA = os.path.join(ROOT, 'src', 'data')
sys.path.insert(0, HERE)
import collect  # noqa: E402

PM = 'https://api.onstove.com/pub-meta/v1.0/epic7/guide/'
STATIC = 'https://static-pubcomm.onstove.com/gameRecord/epic7/'
KST = datetime.timezone(datetime.timedelta(hours=9))
PAUSE = 0.4
# 공략도감 스탯 분포: 10칸 균등 구간의 사용자 수. 구간 범위는 공식 페이지 JS 에 고정돼 있다.
STAT_RANGE = {'atk': ('attack_stats', 1200, 5200), 'def': ('defense_stats', 800, 2400),
              'hp': ('vitality_statistics', 9000, 25000), 'spd': ('speed_statistics', 110, 270),
              'cr': ('critical_statistics', 15, 100), 'cd': ('critical_hit_statistics', 150, 350),
              'eff': ('effective_statistics', 0, 180), 'er': ('effect_resistance_statistics', 0, 225)}
SHRINK = 20       # 빌드별 승률: 영웅 전체 승률 쪽으로 20판만큼 당긴다


def get_json(url):
    req = urllib.request.Request(url, headers={
        'Accept': 'application/json', 'Accept-Encoding': 'gzip', 'User-Agent': 'Mozilla/5.0',
        'Origin': 'https://epic7.onstove.com', 'Referer': 'https://epic7.onstove.com/'})
    err = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                raw = r.read()
                if r.headers.get('Content-Encoding') == 'gzip':
                    raw = gzip.GzipFile(fileobj=io.BytesIO(raw)).read()
            time.sleep(PAUSE)
            return json.loads(raw)
        except (urllib.error.URLError, TimeoutError, ConnectionError, ValueError, EOFError) as e:
            err = e
            time.sleep(3 * (attempt + 1))
    raise collect.ApiError('%s: %s' % (url, err))


def pm(path, **q):
    d = get_json(PM + path + '?' + urllib.parse.urlencode({'world_code': 'world_kor', 'lang_code': 'ko', **q}))
    return d.get('value') if isinstance(d, dict) else None


def jload(name, default=None):
    p = os.path.join(DATA, name + '.json')
    if not os.path.exists(p):
        return default
    with open(p, encoding='utf-8') as fh:
        return json.load(fh)


def jsave(name, obj):
    with open(os.path.join(DATA, name + '.json'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '\n')


# ── 공식 자료 ──────────────────────────────────────────────────────────
def quantiles(counts, lo, hi, qs=(.25, .5, .75)):
    """10칸 분포 → 분위수(칸 안은 고르게 퍼졌다고 보고 선형 보간)."""
    tot = sum(counts)
    if tot <= 0:
        return None
    w = (hi - lo) / len(counts)
    out = []
    for q in qs:
        need, acc = q * tot, 0.0
        for i, c in enumerate(counts):
            if c > 0 and acc + c >= need:
                out.append(round(lo + w * (i + (need - acc) / c)))
                break
            acc += c
        else:
            out.append(hi)
    return out


def parse_detail(v):
    if not isinstance(v, dict):
        return None
    st, n = {}, 0
    for k, (field, lo, hi) in STAT_RANGE.items():
        try:
            counts = [int(x) for x in str(v.get(field) or '').split(',') if x != '']
        except ValueError:
            counts = []
        if len(counts) == 10:
            q = quantiles(counts, lo, hi)
            if q:
                st[k] = q
                n = max(n, sum(counts))
    sets = [[str(e.get('rank_sets') or ''), float(e.get('eqip_rank_share') or 0)]
            for e in (v.get('hero_eqips') or []) if e.get('rank_sets')][:4]
    arts = [[str(e.get('rank_arti') or ''), float(e.get('arti_rank_share') or 0)]
            for e in (v.get('hero_arti') or []) if e.get('rank_arti')][:4]
    ee = [[int(e.get('enhancemen_skill') or 0), float(e.get('skill_rank_share') or 0)]
          for e in (v.get('hero_dedicated_eqip') or []) if e.get('enhancemen_skill')][:2]
    sk = [str(e.get('skill_name') or '') for e in (v.get('hero_skills') or [])][:3]
    if not (st or sets or arts):
        return None
    # 세트 코드는 'speed,res' 처럼 set_ 접두어가 빠져 있다 → 앱 코드와 맞춘다
    sets = [['+'.join(sorted('set_' + x.strip() for x in s.split(',') if x.strip())), round(p, 1)] for s, p in sets]
    return {'n': n, 'st': st, 'sets': sets, 'arts': [[a, round(p, 1)] for a, p in arts],
            'ee': [[i, round(p, 1)] for i, p in ee], 'sk': sk, 'reg': str(v.get('reg_date') or '')[:10]}


def ranking_fallback(code):
    """공략도감 상세가 비어 있는 영웅(주로 3성): 착용 현황 순위(단일 세트·아티팩트)로 대신한다."""
    e = pm('wearing-status/hero-equip-ranking', hero_code=code) or {}
    a = pm('wearing-status/hero-artifact-ranking', hero_code=code) or {}
    sets = [['set' + '_' + str(x.get('equip_code') or '').replace('set_', ''), round(float(x.get('specific_gravity') or 0), 1)]
            for x in (e.get('guide_list') or []) if x.get('equip_code')][:4]
    arts = [[str(x.get('artifact_code') or ''), round(float(x.get('specific_gravity') or 0), 1)]
            for x in (a.get('guide_list') or []) if x.get('artifact_code')][:4]
    if not (sets or arts):
        return None
    return {'n': 0, 'st': {}, 'sets': sets, 'arts': arts, 'ee': [], 'sk': [], 'single': 1}


def sync_gear(today, seen):
    """공식 장비 세트·아티팩트 목록에서 처음 보는 코드를 찾는다.
    공식 목록에는 토벌·이벤트용 세트도 섞여 있으므로, 처음 돌 때(seen 이 비어 있을 때)는 기준만 저장하고
    알리지 않는다. 그 뒤로 새로 생긴 코드만 equip-data 에 이름을 붙이고 돌려준다."""
    eq = jload('equip-data')
    if not eq:
        return []
    first = not seen
    added = []
    for fname, key in (('epic7_equip.json', 'sets'), ('epic7_artifact.json', 'arts')):
        try:
            d = get_json(STATIC + fname)
        except collect.ApiError as e:
            print('%s 실패: %s' % (fname, e), flush=True)
            continue
        cur = eq.setdefault(key, {})
        for it in (d.get('ko') or []):
            c, nm = it.get('code'), (it.get('name') or '').strip()
            if not c or c in seen.get(key, []):
                continue
            seen.setdefault(key, []).append(c)
            if first or c in cur or not nm:
                continue
            if key == 'sets':
                if not c.startswith('set_'):
                    continue
                cur[c] = {'ko': nm.replace('의 세트', '').replace(' 세트', ''), 'pc': 2, 'eff': '', 'tags': [], 'new': today}
            else:
                cur[c] = {'ko': nm, 'en': '', 'eff': '', 'src': 'official', 'tags': [], 'use': 0, 'new': today}
            added.append((key, c, nm))
    if added:
        jsave('equip-data', eq)
    return added


def meta_shift(rows, last_day, recent=3, base=14):
    """최근 recent 일 vs 그 전 base 일: 승률·픽률이 크게 달라진 영웅(밸런스 패치·새 세팅 신호)."""
    import math
    end = datetime.date.fromisoformat(last_day)
    r0 = (end - datetime.timedelta(days=recent - 1)).isoformat()
    b0 = (end - datetime.timedelta(days=recent + base - 1)).isoformat()
    cnt = {'r': collections.Counter(), 'b': collections.Counter()}
    win = {'r': collections.Counter(), 'b': collections.Counter()}
    games = {'r': 0, 'b': 0}
    for r in rows:
        d = r['day'][:10]
        k = 'r' if r0 <= d <= last_day else ('b' if b0 <= d < r0 else None)
        if not k:
            continue
        games[k] += 1
        for picks, ban, w in ((r['fp'], r['fpBan'], r['fpWin']), (r['sp'], r['spBan'], 1 - r['fpWin'])):
            for c in picks:
                if c != ban:
                    cnt[k][c] += 1
                    win[k][c] += w
    out = []
    if games['r'] < 150 or games['b'] < 300:
        return out
    for c in set(cnt['r']) | set(cnt['b']):
        nr, nb = cnt['r'][c], cnt['b'][c]
        pr, pb = 100 * nr / games['r'], 100 * nb / games['b']
        if nr >= 40 and nb >= 40:
            wr, wb = win['r'][c] / nr, win['b'][c] / nb
            se = math.sqrt(wr * (1 - wr) / nr + wb * (1 - wb) / nb) or 1
            if abs(wr - wb) >= 0.07 and abs(wr - wb) / se >= 2.5:
                out.append({'code': c, 'kind': 'win', 'from': round(100 * wb, 1), 'to': round(100 * wr, 1), 'n': nr})
        if nr >= 30 and (pr >= 2 * max(pb, 1.5) or (nb >= 60 and pr <= pb / 2.5)):
            out.append({'code': c, 'kind': 'pick', 'from': round(pb, 1), 'to': round(pr, 1), 'n': nr})
    return out


def official_heroes():
    d = get_json(STATIC + 'epic7_hero.json')
    return {h['code']: h for h in (d.get('ko') or []) if h.get('code')}


def sync_new_heroes(official, prev_new, today):
    """사이트 영웅 표에 없는 공식 영웅을 meta-data 에 붙인다. 붙인 영웅 목록을 돌려준다."""
    meta = jload('meta-data')
    known = {h[0] for h in meta['heroes']}
    names = {h[1] for h in meta['heroes']}
    added = []
    for code, h in sorted(official.items()):
        # c0xxx 는 같은 영웅의 중복 코드(예: 메르세데스 c0001·c0002), 이름이 이미 있으면 같은 영웅의 다른 코드
        if code in known or not code.startswith('c') or code.startswith('c0') or (h.get('name') in names):
            continue
        try:
            stars = int(h.get('grade') or 5)
        except ValueError:
            stars = 5
        meta['heroes'].append([code, h.get('name') or code, h.get('attribute_cd') or '', h.get('job_cd') or '',
                               stars, '신규 영웅', ''])
        added.append(code)
    if added:
        jsave('meta-data', meta)
    seen = {e['code'] for e in prev_new}
    new = list(prev_new) + [{'code': c, 'name': official[c].get('name') or c, 'first': today}
                            for c in added if c not in seen]
    return added, new[-30:]


# ── 랭커 실전 자료 ─────────────────────────────────────────────────────
def rta_stats(rows):
    """matches.jsonl 의 fb·sb 로 영웅별 실전 빌드·전투 지표를 모은다."""
    agg = collections.defaultdict(lambda: {'n': 0, 'w': 0, 'dmg': 0.0, 'tak': 0.0, 'heal': 0.0, 'kill': 0,
                                           'mvp': 0, 'rev': 0, 'en': 0.0, 'enN': 0, 'first': 0,
                                           'sets': collections.Counter(), 'setW': collections.Counter(),
                                           'arts': collections.Counter(), 'artW': collections.Counter()})
    games = 0
    turns = []
    for r in rows:
        if 'fb' not in r:
            continue
        games += 1
        if r.get('turn'):
            turns.append(r['turn'])
        sides = [(r['fp'], r['fpBan'], r['fb'], r['fpWin']), (r['sp'], r['spBan'], r['sb'], 1 - r['fpWin'])]
        # 시작 행동 게이지 1등(양 팀 최종 8명 중)
        best, best_en = None, -1
        for picks, ban, info, _ in sides:
            for c, d in zip(picks, info):
                if c != ban and d and d[8] > best_en:
                    best, best_en = c, d[8]
        for picks, ban, info, win in sides:
            team = [(c, d) for c, d in zip(picks, info) if c != ban and d]
            tdmg = sum(d[2] for _, d in team) or 1
            ttak = sum(d[3] for _, d in team) or 1
            for c, d in team:
                a = agg[c]
                a['n'] += 1
                a['w'] += win
                a['dmg'] += d[2] / tdmg
                a['tak'] += d[3] / ttak
                a['heal'] += d[4]
                a['kill'] += d[5]
                a['mvp'] += d[6]
                a['rev'] += d[7]
                if d[8] >= 0:
                    a['en'] += d[8]
                    a['enN'] += 1
                if c == best and best_en > 0:
                    a['first'] += 1
                if d[1]:
                    a['sets'][d[1]] += 1
                    a['setW'][d[1]] += win
                if d[0]:
                    a['arts'][d[0]] += 1
                    a['artW'][d[0]] += win
    out = {}
    for c, a in agg.items():
        n = a['n']
        if n < 5:
            continue
        wr = a['w'] / n
        def top(cnt, wins, k=4):
            res = []
            for key, m in cnt.most_common(k):
                if m < 3:
                    break
                res.append([key, m, round(100 * (wins[key] + SHRINK * wr) / (m + SHRINK), 1)])
            return res
        out[c] = {'n': n, 'wr': round(100 * wr, 1),
                  'dmg': round(100 * a['dmg'] / n, 1), 'tak': round(100 * a['tak'] / n, 1),
                  'heal': round(a['heal'] / n), 'kill': round(a['kill'] / n, 2),
                  'mvp': round(100 * a['mvp'] / n, 1), 'rev': round(a['rev'] / n, 2),
                  'en': round(a['en'] / a['enN'], 1) if a['enN'] else None,
                  'first': round(100 * a['first'] / n, 1),
                  'sets': top(a['sets'], a['setW']), 'arts': top(a['arts'], a['artW'])}
    turns.sort()
    return out, {'games': games, 'turnMed': turns[len(turns) // 2] if turns else None}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--offline', action='store_true')
    ap.add_argument('--force', action='store_true', help='주가 같아도 공략도감을 전부 다시 받는다')
    ap.add_argument('--max', type=int, default=0, help='공략도감을 받을 영웅 수 상한(점검용)')
    a = ap.parse_args()

    today = datetime.datetime.now(KST).strftime('%Y-%m-%d')
    prev = jload('hero-builds', {}) or {}
    out = {'v': 1, 'built': datetime.datetime.now(KST).strftime('%Y-%m-%d %H:%M'),
           'src': {'o': '공식 공략도감 착용 현황(api.onstove.com pub-meta, 주 1회 갱신)',
                   'r': '랭커 실전 getBattleList teamBettleInfo·energyGauge'},
           'week': prev.get('week'), 'new': prev.get('new', []), 'o': prev.get('o', {}),
           'changes': prev.get('changes', []), 'gearSeen': prev.get('gearSeen') or {}}
    changes = []
    names = {h[0]: h[1] for h in (jload('meta-data') or {}).get('heroes', [])}

    if not a.offline:
        official = official_heroes()
        added, out['new'] = sync_new_heroes(official, out['new'], today)
        print('공식 영웅 %d명 · 새 영웅 %s' % (len(official), ', '.join(added) or '없음'), flush=True)
        for c in added:
            names[c] = official[c].get('name') or c
            changes.append({'d': today, 'k': 'hero', 'c': c, 't': '새 영웅 %s 추가' % names[c]})
        for key, c, nm in sync_gear(today, out['gearSeen']):
            changes.append({'d': today, 'k': 'gear', 'c': c, 't': '새 %s %s' % ('장비 세트' if key == 'sets' else '아티팩트', nm)})
        try:
            lu = pm('wearing-status/last-update-time') or {}
            week = str(lu.get('week_end_date') or '')
        except collect.ApiError as e:
            print('갱신 주 확인 실패: %s' % e, flush=True)
            week = ''
        stale = a.force or not week or week != out['week']
        todo = [c for c in sorted(official) if stale or c not in out['o']]
        if a.max:
            todo = todo[:a.max]
        got = fails = 0
        for i, code in enumerate(todo, 1):
            try:
                d = parse_detail(pm('hunt/hero-detail-for-game', stage=1, hero_code=code, strategy_type=0, boss_type=1))
                if not d:
                    d = ranking_fallback(code)
                fails = 0
            except collect.ApiError as e:
                fails += 1
                print('실패 %s: %s' % (code, e), flush=True)
                if fails >= 5:
                    break
                continue
            if d:
                old = out['o'].get(code)
                if old and not old.get('single') and not d.get('single'):
                    for k, lab, fmt in (('sets', '1순위 세트', lambda x: x), ('arts', '1순위 아티팩트', lambda x: x)):
                        a0 = old.get(k) and old[k][0][0]
                        a1 = d.get(k) and d[k][0][0]
                        if a0 and a1 and a0 != a1:
                            changes.append({'d': today, 'k': 'build', 'c': code, 'f': k, 'from': a0, 'to': a1,
                                            't': '%s %s 변경' % (names.get(code, code), lab)})
                out['o'][code] = d
                got += 1
            if i % 50 == 0:
                print('공략도감 %d/%d' % (i, len(todo)), flush=True)
        if week and got and not a.max and fails < 5:
            out['week'] = week
        print('공략도감 받음 %d명 (주 %s → %s)' % (got, prev.get('week'), out['week']), flush=True)

    rows = list(collect.load_store().values())
    out['r'], out['rMeta'] = rta_stats(rows)
    if rows:
        last_day = max(r['day'][:10] for r in rows)
        for s in meta_shift(rows, last_day):
            nm = names.get(s['code'], s['code'])
            t = ('%s 실전 승률 %.1f%% → %.1f%%' if s['kind'] == 'win' else '%s 실전 픽률 %.1f%% → %.1f%%') % (nm, s['from'], s['to'])
            changes.append({'d': last_day, 'k': s['kind'], 'c': s['code'], 'from': s['from'], 'to': s['to'], 'n': s['n'], 't': t})
    # 같은 날 같은 내용은 한 번만
    seen = {(c['d'], c['k'], c.get('c'), c.get('f')) for c in out['changes']}
    for c in changes:
        key = (c['d'], c['k'], c.get('c'), c.get('f'))
        if key not in seen:
            out['changes'].append(c)
            seen.add(key)
    out['changes'] = out['changes'][-80:]
    print('감지한 변화 %d건' % len(changes))
    for c in changes[:20]:
        print('  ·', c['t'])
    print('실전 빌드: %d판 · 영웅 %d명' % (out['rMeta']['games'], len(out['r'])))
    jsave('hero-builds', out)


if __name__ == '__main__':
    main()
