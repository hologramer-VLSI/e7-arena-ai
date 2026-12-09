# 업데이트 공지 학습 (매일 밤 확인)

공식 업데이트 공지·패치 노트·사전 예고(밸런스 조정 예정 등)를 **매일 밤 빠짐없이** 확인하고,
공지에 적힌 적용일(점검일)에 맞춰 밴픽 학습 데이터에 미리 반영한다.

## 무엇을 뽑나
밸런스 조정(영웅 스킬 수치), 신규 영웅·속성, 아티팩트, 장비 세트, 실시간 아레나 규칙(시즌·밴픽 방식·금지 카드),
월드 아레나·서버 변경. PvE 전용 변경(각인 회로 등)은 '아레나 영향 없음'으로만 적는다.

## 어디에 넣나
| 내용 | 위치 |
|---|---|
| 공지 요약·적용일·항목 | `src/data/patch-data.json` → `updates[]` (사이트 📊 메타 창 '📢 업데이트 공지 학습') |
| 밸런스 패치 영웅별 전후 지표 | `src/data/patch-data.json` → `heroes`, `windows` (적용 후 실전 표본이 쌓이면) |
| 신규 속성·상성 규칙 | `src/js/00-bootstrap.js` `EL`·`normEl`, `src/js/04-skill-profile.js` `elDiff` |
| 실시간 아레나 규칙 | `docs/RTA_RULES.md` |
| 신규 영웅·장비·아티 이름 | 매일 23시 `daily-refresh`(hero_builds.py)가 공식 목록에서 자동 추가 |

`updates[]` 항목: `id`, `announced`, `apply`, `status`(예정/적용), `title`, `source`, `items[{kind: rule|hero|balance|artifact|equip|system, text}]`.

## 순서
1. 공지 확인 → 새 공지가 없으면 아무것도 바꾸지 않는다.
2. 새 공지면 `updates[]` 에 '예정'으로 추가, 적용일이 지나면 '적용'으로 바꾸고 실전 표본으로 `heroes` 전후 비교.
3. `python3 tools/build.py`, 테스트 2종, 원본과 `tools/smoke_test.js` 비교 후 PR → 확인되면 머지.
4. 사용자 PC(H:\Claude)에 넣을 학습 자료는 프로젝트 폴더 `e7bot-pc-queue/queue.jsonl` 에 쌓고, PC가 켜져 있을 때 반영.

## 기록
- 2026-12-02 공지 / 2026-12-10 적용: 에피소드 6 Part2 '재의 묵시', 신규 속성 에테르(빛·어둠에 유리, 화염·냉기·자연에 불리),
  프시케(에테르 ★5 기사) 외 신규 영웅 예고, 각인 회로 개편(PvE 전용), 파운드리 서버 월드 아레나. → v5.1 에 속성 상성 반영.
