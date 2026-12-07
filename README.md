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

### 매일 23시 데이터 갱신 가져오기

지금 매일 갱신(`epic7_rta_refresh.py`, `epic7_rta_recent_update.py`)은 **epic7-rta 저장소의 index.html 줄을
직접 바꿔** 커밋합니다. 이 저장소로 최신 데이터를 가져오려면:

```bash
curl -sL https://raw.githubusercontent.com/hologramer-VLSI/epic7-rta/main/index.html -o /tmp/live.html
python3 tools/split.py /tmp/live.html --data-only   # src/data/*.json 만 갱신 (코드는 그대로)
python3 tools/build.py
```

나중에 갱신 스크립트가 `src/data/<id>.json` 을 직접 쓰고 `tools/build.py` 를 부르도록 바꾸면 이 단계가 필요 없습니다.
데이터 출처는 [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) 참고.
