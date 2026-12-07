#!/usr/bin/env python3
"""공식 전적검색(epic7.onstove.com/ko/gg)에서 랭커 실전 기록을 모아 collect/matches.jsonl 에 쌓는다.

    python3 tools/refresh/collect.py [--world world_kor] [--top 100]

1) getSeasonList → 현재·직전 시즌 코드
2) getWorldUserRankingDetail → 그 서버 상위 N명 (현재 시즌 순위가 비어 있으면 직전 시즌)
3) 한 명씩 getBattleList(최근 전투 최대 100판) → 5:5·최종 밴 1:1 인 판만 한 줄로 저장
   (battle_seq 로 중복 제거, 닉네임·회원 번호는 저장하지 않는다)
   v2: 판마다 영웅별 장비 세트·아티팩트·준 피해·받은 피해·회복·처치·MVP·부활·시작 행동 게이지
       (teamBettleInfo / energyGauge)와 턴 수·전투 시간도 함께 저장한다(fb·sb·turn·sec).
       예전에 저장한 판에 이 정보가 없으면 다시 받았을 때 채워 넣는다.

요청 사이에 쉬고, 연속 실패가 5번이면 멈춘다. 결과 요약은 collect/last_run.json.
"""
import argparse, datetime, gzip, io, json, os, sys, time
import urllib.error, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STORE = os.path.join(ROOT, 'collect', 'matches.jsonl')
API = 'https://e7api.onstove.com/gameApi/'
PAUSE = 0.8
MAX_FAILS = 5
KST = datetime.timezone(datetime.timedelta(hours=9))


class ApiError(Exception):
    pass


def call(method, **query):
    url = API + method + '?' + urllib.parse.urlencode({'lang': 'ko', **query})
    req = urllib.request.Request(url, method='POST', data=b'{}', headers={
        'Content-Type': 'application/json;charset=UTF-8', 'Accept-Encoding': 'gzip',
        'Origin': 'https://epic7.onstove.com', 'Referer': 'https://epic7.onstove.com/',
        'User-Agent': 'Mozilla/5.0'})
    err = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                raw = r.read()
                if r.headers.get('Content-Encoding') == 'gzip':
                    raw = gzip.GzipFile(fileobj=io.BytesIO(raw)).read()
            data = json.loads(raw)
            time.sleep(PAUSE)
            return data
        except (urllib.error.URLError, TimeoutError, ConnectionError, ValueError, EOFError) as e:
            err = e
            time.sleep(5 * (attempt + 1))
    raise ApiError('%s: %s' % (method, err))


def body(data):
    return (data.get('value') or {}).get('result_body') or {}


def _frag(s):
    """teamBettleInfo·energyGauge 는 바깥 중괄호가 빠진 JSON 조각 문자열이다."""
    if isinstance(s, dict):
        return s
    if not isinstance(s, str) or not s.strip():
        return {}
    s = s.strip()
    try:
        return json.loads(s if s.startswith('{') else '{' + s + '}')
    except ValueError:
        return {}


def _first_list(d):
    for v in d.values():
        if isinstance(v, list):
            return v
    return []


def _num(v):
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return 0


def hero_details(b):
    """영웅 코드 → [아티팩트, '세트+세트', 준 피해, 받은 피해, 회복, 처치, MVP(0/1), 부활, 시작 게이지(없으면 -1)]"""
    out = {}
    for key in ('teamBettleInfo', 'teamBettleInfoenemy'):
        for e in _first_list(_frag(b.get(key))):
            if not isinstance(e, dict) or not e.get('hero_code'):
                continue
            eq = e.get('equip') or []
            if isinstance(eq, str):
                eq = [x for x in eq.split(',') if x]
            out[e['hero_code']] = [str(e.get('artifact') or ''), '+'.join(sorted(str(x) for x in eq)),
                                   _num(e.get('attack_damage')), _num(e.get('receive_damage')),
                                   _num(e.get('recovery')), _num(e.get('kill_count')),
                                   1 if _num(e.get('mvp')) else 0, _num(e.get('respawn')), -1]
    for e in _first_list(_frag(b.get('energyGauge'))):
        if isinstance(e, dict) and e.get('hero_code') in out:
            out[e['hero_code']][8] = _num(e.get('energy'))
    return out


def parse_battle(b):
    """getBattleList 한 판 → 저장 행(dict). 5:5 이고 양 팀 최종 밴이 1명씩인 판만."""
    side = {}
    for who, key in (('my', 'my_deck'), ('enemy', 'enemy_deck')):
        deck = b.get(key) or {}
        heroes = deck.get('hero_list') or []
        banned = [h['hero_code'] for h in heroes if h.get('ban')]
        if len(heroes) != 5 or len(banned) != 1:
            return None
        side[who] = {'picks': [h['hero_code'] for h in heroes], 'ban': banned[0],
                     'pre': list(deck.get('preban_list') or []),
                     'first': any(h.get('first_pick') for h in heroes)}
    if side['my']['first'] == side['enemy']['first'] or b.get('iswin') not in (1, 2):
        return None
    f, s = ('my', 'enemy') if side['my']['first'] else ('enemy', 'my')
    det = hero_details(b)
    extra = {}
    if det:
        # fp·sp 와 같은 순서. 정보가 없는 영웅·밴당한 영웅은 null
        # (목록 키는 판마다 my_team / MY_TEAM 으로 달라서 _first_list 로 첫 목록을 쓴다)
        # 밴당한 영웅도 teamBettleInfo 에 빈 줄(아티·세트 없음, 0)로 들어 있으므로 null 로 바꾼다
        pick = lambda c, ban: None if c == ban else det.get(c)
        extra['fb'] = [pick(c, side[f]['ban']) for c in side[f]['picks']]
        extra['sb'] = [pick(c, side[s]['ban']) for c in side[s]['picks']]
        extra['turn'] = _num(b.get('turn'))
        extra['sec'] = _num(b.get('battle_time'))
    return {**{'seq': str(b['battle_seq']), 'day': str(b.get('battle_day') or '')[:19],
            'season': b.get('season_code') or '', 'world': b.get('worldCode') or '',
            'fp': side[f]['picks'], 'sp': side[s]['picks'],
            'fpPre': side[f]['pre'], 'spPre': side[s]['pre'],
            # ban 표시는 '그 팀 카드가 밴당했다'는 뜻 — fpBan = 선픽 팀에서 잘린 카드
            'fpBan': side[f]['ban'], 'spBan': side[s]['ban'],
            'fpWin': int((b['iswin'] == 1) == (f == 'my'))}, **extra}


def load_store(path=STORE):
    rows = {}
    if os.path.exists(path):
        with open(path, encoding='utf-8') as fh:
            for ln in fh:
                ln = ln.strip()
                if ln:
                    r = json.loads(ln)
                    rows[r['seq']] = r
    return rows


def save_store(rows, path=STORE):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8', newline='\n') as fh:
        for r in sorted(rows.values(), key=lambda r: (r['day'], r['seq'])):
            fh.write(json.dumps(r, ensure_ascii=False, separators=(',', ':')) + '\n')
    os.replace(tmp, path)


def rankers(world, seasons, top):
    for season in seasons:
        out = []
        for page in range(1, 11):
            b = body(call('getWorldUserRankingDetail', season_code=season, world_code=world, current_page=page))
            if not b:
                break
            out += [(u['nick_no'], u.get('world_code') or world) for u in b]
            if len(out) >= top:
                break
        if out:
            return season, out[:top]
    return None, []


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--world', default='world_kor')
    ap.add_argument('--top', type=int, default=100)
    a = ap.parse_args()

    rows = load_store()
    before = len(rows)
    seasons = [s['season_code'] for s in body(call('getSeasonList'))][:2]
    season, players = rankers(a.world, seasons, a.top)
    print('시즌 목록 %s · 순위 시즌 %s · 랭커 %d명' % (seasons, season, len(players)), flush=True)
    if not players:
        sys.exit('랭커 목록을 받지 못했습니다.')

    fails = got = ok_players = enriched = with_build = 0
    for i, (no, world) in enumerate(players, 1):
        try:
            b = body(call('getBattleList', nick_no=no, world_code=world, season_code=''))
            fails = 0
        except ApiError as e:
            fails += 1
            print('실패 %d/%d: %s' % (fails, MAX_FAILS, e), flush=True)
            if fails >= MAX_FAILS:
                break
            continue
        ok_players += 1
        for raw in (b.get('battle_list') or []):
            r = parse_battle(raw)
            if not r:
                continue
            old = rows.get(r['seq'])
            if old is None:
                rows[r['seq']] = r
                got += 1
            elif 'fb' in r and 'fb' not in old:
                rows[r['seq']] = r
                enriched += 1
            if 'fb' in r:
                with_build += 1
        if i % 20 == 0:
            print('%d명 · 새 판 %d' % (i, got), flush=True)

    if ok_players == 0:
        sys.exit('전투 기록을 한 명도 받지 못했습니다.')
    save_store(rows)
    summary = {'at': datetime.datetime.now(KST).strftime('%Y-%m-%d %H:%M'), 'world': a.world,
               'rankSeason': season, 'seasons': seasons, 'players': ok_players,
               'new': got, 'total': len(rows), 'before': before,
               'enriched': enriched, 'withBuild': with_build,
               'buildRows': sum(1 for r in rows.values() if 'fb' in r)}
    with open(os.path.join(ROOT, 'collect', 'last_run.json'), 'w', encoding='utf-8') as fh:
        json.dump(summary, fh, ensure_ascii=False, indent=1)
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == '__main__':
    main()
