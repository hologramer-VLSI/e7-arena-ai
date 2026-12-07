# 데이터 출처 정리 (v4.41 기준)

코드 안의 `src`/`source` 필드, 주석, API 상수, 커밋 이력(115개)을 근거로 정리했습니다.
수집 스크립트와 `work/` 폴더는 epic7-rta 저장소에 올라가 있지 않아서, 스크립트 내부는 이름·주석으로만 추정했습니다.

## 1. 공식 전적검색 — epic7.onstove.com/ko/gg (핵심 출처)

| 데이터 블록 | 출처 표기 | 내용 |
|---|---|---|
| `meta-data` | `epic7.onstove.com/ko/gg/herorecord` | 영웅별 픽률·승률·밴률, 어려운 영웅 3·함께 쓴 영웅 3. 등급 가중 master 0.5 · champion 0.3 · legend 0.2 |
| `match-data` · `match-db` | `전적검색 getBattleList 실제 전투기록` | 랭커 1,344명 전투 21,005판 → ss21·ss21f 19,438판(2026-08-12~11-19). match-db는 [승리 팀 4명][패배 팀 4명] 압축 DB |
| `order-data` · `opp-preplan` | `work/rta_matches_raw2.json (getBattleList)` | 같은 원자료에서 1~5픽 자리별 픽·승, 프리밴한 팀의 실제 픽 |
| `recent-data` | `getBattleList — 상위 100명 랭커 최근 전투` | 2026-11-02~11-28, 8,787판 |
| `recent-db` | (매일 누적) | 최근 실전 누적 11,512판 — 매일 23시 갱신 |
| `daily-data` | `getBattleList — 최근 7일 랭커 실전` | 최근 7일 754판의 밴·픽 순서·프리밴 |
| `player-data` | `전적검색 getBattleList` | 사용자 계정(VLSI) 68판 |
| `equip-data` (buildSrc) | `실전 21,005판(rta_matches_raw2)` | 비밴 픽의 장비 세트·아티팩트 착용 비율 |
| `patch-data` | 11/19 밸런스 패치 + 같은 전투 기록 | 패치 전/후 창별 픽·승·밴 |

코드에 들어 있는 공식 API 주소(`src/js/18-picker-sync.js`):

* `https://e7api.onstove.com/gameApi/getSeasonList` — 시즌 목록
* `https://e7api.onstove.com/gameApi/getPopularHero?season_code=…&grade_code=master|champion|legend&current_page=…&lang=ko` — herorecord 화면의 영웅 통계
* `https://static-pubcomm.onstove.com/gameRecord/epic7/epic7_hero.json` — 전체 영웅 이름·코드(c1183 형태)
* 초상화: `static-pubcomm.onstove.com/event/live/epic7/guide/images/hero/`

`getBattleList`(플레이어별 전투 기록)는 브라우저 코드에는 없고 수집 스크립트 쪽에만 있습니다.
공식 API는 CORS로 `https://epic7.onstove.com` 출처만 허용하므로, 페이지는 내장 스냅샷으로 돌고
실제 수집은 PC의 파이썬 스크립트가 합니다(로컬 프록시 `http://127.0.0.1:8765/fetch` 옵션도 있음).

## 2. 매일 갱신 방식

* 주석에 나오는 스크립트: `epic7_rta_refresh.py` (meta-data, `--matches` 로 매치 수집),
  `epic7_rta_recent_update.py` (recent-db·daily-data).
* 매일 **23:00 KST** 무렵 실행 → epic7-rta 의 `index.html` 에서 해당 `<script type="application/json">` 줄만 바꿔 커밋.
  커밋 이름 `에픽세븐 실레나 밴픽 데이터 자동 갱신`(11/21~12/03, 23:01~23:06) →
  `에픽세븐 실레나 최근 실전 누적 갱신`(12/05~, 23:10~23:12, meta-data·daily-data·recent-db 3줄).
* 자동 갱신이 meta-data의 카운터·태그를 덮어쓰므로, 손으로 교정한 값은 코드(`applyFullData`, `CTR_OFF_FIX` 등)에서 매번 다시 병합합니다.
* 그 밖에 주석에 나오는 로컬 파일: `work/rta_matches_raw2.json`, `work/full_counter_app.json`, `work/vlsi_battles.json`,
  `work/formation_rules.json`, `work/skills`, `work/calib_v422.py`, `work/backtest_v422.py` — 모두 저장소 밖(사용자 PC로 추정).

## 3. 스킬·장비·카운터 원문

| 블록 | 출처 표기 |
|---|---|
| `skill-data` | 게임 한국어 원문 스킬 — e7rtabot.com 경유 374명, 나무위키 보충 15명, 번역 3명 |
| `skill-prof` · `skill-ko` | epic7db.com / e7rtabot / 나무위키 (392명) |
| `equip-data` | 세트: 나무위키 장비 세트 표 + onstove 공식 `equip.json` 코드 · 아티팩트: 공식 `artifact.json` 이름 + 나무위키 효과 원문 + epic7db 보충 |
| `full-counter` | 공식 hard_heroes + 실전 21,005판 상성 + 스킬 원문 기믹 → 영웅당 카운터 8명 |
| 화면 '참고 자료' | e7rtabot.com · dailyhub 티어표(2026-10) · Vortex Gaming 실레나 티어표(2026-09) · GameTPS 픽밴 가이드(2026-11) · 아카라이브 실레나 채널 · 에픽세븐 마이너 갤러리 · recollectx 밴픽 고찰 · 아이콘 epic7db.com |

## 4. 손으로 넣은 규칙

`CTR_OFF_FIX`, `STATS_FIX`, 엘비라·슈니엘·하르세티 규칙 등은 커밋 메시지에 적힌 **실제 패배 판**
(예: 2026-12-04 22:06, 2026-12-07 09:41)을 복기하면서 추가됐습니다. 커밋 작성자 `Pickle`/`VLSI Pickle` 과
코드 주석의 "피클"은 이 작업을 해 온 AI 비서 이름으로 보입니다.
