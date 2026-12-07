# 에픽세븐 실레나 밴픽 (epic7-rta 편집용 소스)

[hologramer-VLSI/epic7-rta](https://github.com/hologramer-VLSI/epic7-rta) (GitHub Pages: https://hologramer-vlsi.github.io/epic7-rta/)
의 단일 파일 `index.html`(2.7MB, v4.41)을 **고치기 쉬운 형태로 나눈 저장소**입니다.

* `src/` 를 고치고 → `python3 tools/build.py` 로 루트 `index.html` 을 다시 만듭니다.
* 루트 `index.html` 은 빌드 결과물이며, 나눈 직후 기준으로 **원본과 바이트 단위까지 같습니다**
  (`cmp` 확인 + 브라우저 스모크 테스트에서 추천 결과 동일). 그래서 GitHub Pages나 기존 자동 갱신
  스크립트가 그대로 쓸 수 있습니다.

## 구조

```
index.html               ← 빌드 결과(배포용). 직접 고치지 말 것
src/
  page.html              ← HTML 골격(헤더·보드·모달 마크업) + {{…}} 포함 토큰
  css/style.css          ← 전체 스타일
  data/*.json            ← 내장 데이터 16종 (<script type="application/json"> 블록 그대로)
  js/NN-*.js             ← 메인 스크립트(하나의 IIFE)를 기능별로 나눈 조각. 파일명 순서대로 이어 붙는다
  build-notes.html       ← </html> 뒤에 붙던 버전별 변경 이력 주석
tools/
  build.py               ← src/ → index.html (--check: 일치 여부만 확인)
  split.py               ← 단일 index.html → src/ (--data-only: 데이터만 가져오기)
  serve.py               ← 개발 서버: 요청마다 src/ 를 합쳐서 보여줌 (빌드 없이 새로고침)
  smoke_test.js          ← 두 페이지의 추천 결과·콘솔 오류 비교 (Playwright)
  js_fragments.json      ← JS 조각 경계(앵커)
docs/DATA_SOURCES.md     ← 데이터 출처·매일 갱신 방식 정리
```

### JS 조각 지도 (`src/js`)

| 파일 | 내용 |
|---|---|
| `00-bootstrap.js` | IIFE 시작, META/MATCH/PLAYER 로드, 기본 보유 설정, 속성·직업 표 |
| `01-counter-db.js` | 392명 카운터·기믹·소울번 DB 병합(applyFullData), 하드 카운터 교정(엘비라 등), 불사 해제·분배 무시 헬퍼 |
| `02-comp-matchup.js` | 조합 단위 치명 상성, 지속피해 조건부(슈니엘), 노출 리스크(상대 카운터 각) |
| `03-hero-rules.js` | 하르세티·의존축·필드 효과·속도/행게 의존·투지 봉인·보호막 전환 규칙 |
| `04-skill-profile.js` | 스킬·패시브·속성 프로필, 내 스킬 ↔ 상대 패시브 충돌 |
| `05-match-data.js` | 실전 매치 데이터, 최근 실전 레이어, 픽 순서 데이터, `shrink` |
| `06-matchup-fixes.js` | MU 인플레 교정, 개전·쿨밀·소멸 정정 |
| `07-state-draft.js` | 상태(S)·자동 저장/복원·드래프트 순서·`computeRecsAt`(당시 추천 재계산) |
| `08-calibration-fit.js` | 내 전적 맞춤, 실전 캘리브레이션 `calRaw`, 화력 등급 `fireGrade`, 롤모델 |
| `09-real-data-tables.js` | 승리 덱 DB(match-db), 두 표 합산, DST 일일 지표, daily-data, 프리밴 가용률, 팀 기여 지표, '이긴 덱' 게이트 |
| `10-scoring-gates.js` | 점수 공용 함수·추천 사유, 실전 표본 게이트, 픽 슬롯 적합도, 최종 밴 내성 |
| `11-score-pick.js` | **`scorePick`** — 픽 추천 점수 본체 |
| `12-score-preban-ban.js` | **`scorePreban`**, **`scoreBan`**, 상대 시점 점수 |
| `13-recommend.js` | 후보 필터, **`computeRecs`**, 4·5픽 최종 조합 가중(blendFinalEst·blendPostBan) |
| `13a-learned-model.js` | **v5.0 실전 학습 모델**(`lmApplyPick`·`lmMatchup`)·영웅 빌드(`hbCardHTML`) |
| `14-render-estimate.js` | 렌더링, 아이콘, 예상 승률(teamEstimate), 최종 밴 정렬, 4:4 배치 |
| `15-formation-engine.js` | 전열·후열·중앙 배치 + 특수 발동 조건 엔진, 조건 카운터 |
| `16-battle-guide.js` | 4:4 운영 가이드, 선턴·속도 프로필, 아티팩트 대응 |
| `17-briefing-follow.js` | ⚡ 3초 브리핑, 🎮 바로 따라 하기, 상대 패시브 반응, 상세 운영 HTML |
| `18-picker-sync.js` | 영웅 고르기 그리드, 공식 API 동기화(프록시) |
| `19-actions-modals.js` | 버튼 동작, 복기, 실시간 메타·매치 통계·롤모델·내 전적·패치 모달 |
| `20-render-mobile.js` | renderAll, 모바일 미니 바·탭 |
| `21-events.js` | 클릭·키보드 이벤트 |
| `22-card-detail.js` | 카드별 수치·스킬 상세 패널 |
| `23-boot.js` | 부팅 |
| `24-draft-log-sync.js` | 🔐 드래프트 기록 GitHub 동기화 |
| `25-app-api.js` | 검증용 `window.__app` 노출 + IIFE 끝 |

조각들은 하나의 `(function(){ "use strict"; … })();` 안에 순서대로 들어가므로, 다른 조각의 함수·상수를
그대로 쓸 수 있습니다(따로 import 없음). 함수 위치는 `grep -n "function 이름" src/js/*.js` 로 찾으면 됩니다.

## 작업 방법

```bash
python3 tools/serve.py            # http://127.0.0.1:8000/ — src/ 를 고치고 새로고침
python3 tools/build.py            # 루트 index.html 갱신 (커밋 전에)
python3 tools/build.py --check    # index.html 이 src/ 와 맞는지 확인

# 원본 사이트와 추천 결과 비교 (Playwright 필요)
node tools/smoke_test.js http://127.0.0.1:8001/index.html http://127.0.0.1:8000/
```

### 매일 23시 데이터 갱신 (이 저장소 전용)

`.github/workflows/daily-refresh.yml` 이 매일 **23:00 KST**(14:00 UTC)에 GitHub Actions에서 돈다.
epic7-rta 와는 따로 움직인다.

1. `tools/refresh/collect.py` — 공식 전적검색 API로 한국 서버 상위 100명 랭커의 최근 전투를 받아
   `collect/matches.jsonl` 에 쌓는다(battle_seq 로 중복 제거, 닉네임·회원 번호는 저장하지 않음).
   - `getSeasonList` → `getWorldUserRankingDetail`(랭커 목록) → `getBattleList`(한 명당 최근 최대 100판)
2. `tools/refresh/build_data.py` — 쌓인 판으로 `src/data` 의 세 블록을 다시 쓴다.
   - `recent-db`: 기존 판 + '기존 마지막 날 다음 날 ~ 어제' 판 (오늘 판은 내일 하루치로 더함)
   - `daily-data`: 최근 7일(어제까지) 영웅별 픽·밴·픽 순서·프리밴
   - `meta-data`: 갱신 시각만
3. `tools/build.py` 로 `index.html` 을 다시 만들고 main 에 커밋 → GitHub Pages 가 자동 반영.

4. (v5.0) `tools/refresh/hero_builds.py` — 영웅 빌드와 새 영웅
   - 공식 영웅 목록(`epic7_hero.json`)에 사이트에 없는 영웅이 생기면 `meta-data` 영웅 표에 자동으로 붙인다.
   - 공식 공략도감(`api.onstove.com/pub-meta/v1.0/epic7/guide/hunt/hero-detail-for-game`)에서 영웅별 많이 쓰는
     세트 조합·아티팩트·전용 장비 강화 스킬·스탯 분포(속도·생명력·공격력·방어력·치명·치피·적중·저항 분위수).
     주 1회 바뀌는 자료라 주가 바뀌었을 때만 전부 다시 받는다.
     상세가 비어 있는 영웅(주로 3성)은 착용 현황 순위(wearing-status)로 대신한다.
   - 매일 무엇이 바뀌었는지 `hero-builds.changes` 에 쌓는다: 새 영웅, 새 장비 세트·아티팩트(equip-data 에 이름 추가),
     공략도감 주간 갱신에서 1순위 세트·아티팩트가 바뀐 영웅, 최근 3일 실전 승률·픽률이 그 전 2주와 크게 다른 영웅
     (밸런스 패치·새 세팅 신호). 사이트의 🧠 매치업과 카드 🛠 빌드에 '최근 변화'로 보인다.
   - 실전 판의 `teamBettleInfo`·`energyGauge`(collect.py 가 판마다 저장)로 랭커 실전 빌드별 승률,
     팀 피해 비중, 받은 피해, 회복, MVP, 부활, 시작 행동 게이지(선턴 비율)를 영웅별로 모은다 → `src/data/hero-builds.json`
5. (v5.0) `tools/learn/train.py` — 조합 승률 모델 재학습 → `src/data/learned-model.json`
   - logit = Σ영웅 세기 + Σ같은 팀 시너지 + Σ맞대결 상성 + 선픽, L2 규제 로지스틱 회귀(표준 라이브러리만)
   - 마지막 7일을 떼어 두고 평가한 성적(Brier·정확도)을 파일에 남기고 사이트에 표시한다.
   - 사이트: 픽 추천 점수에 '넣으면 예상 승률 +x%p'를 더하고(`13a-learned-model.js` `lmApplyPick`),
     4:4 운영 카드 맨 위에 🧠 실전 학습 매치업(예상 승률·승률을 움직이는 맞대결·속도/생명력/추가 피해/해제·면역/효과 저항
     변수·점사 순서·스킬 순서)을, 카드 '수치·스킬 보기'에 🛠 빌드를 보여 준다.

직접 돌리기: 저장소 **Actions** 탭 → daily-refresh → Run workflow.
오프라인 점검: `python3 tools/learn/test_learn.py`.
오프라인 점검: `python3 tools/refresh/test_refresh.py`.

데이터 출처는 [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) 참고.
