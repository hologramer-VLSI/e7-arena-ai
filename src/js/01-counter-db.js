/* ════════════════════════════════════════════════════════════════════
   v4.10 : 392명 전 캐릭터 카운터·기믹·소울번 DB
   <script id="full-counter"> = work/full_counter_app.json (2026-11-23, 실전 21,005판 + 392명 스킬 원문)
     ctr   영웅별 카운터 8명 (수작업 기믹 → 실전 상성 → 유사 기믹 전적 → 기믹 상성 → 메타 범용 순)
     tags  그 영웅을 상대할 때 필요한 대응 기믹 (예: 에스텔 → 피해분배무시·소멸·봉인·회복불가)
     gimmick 그 영웅이 가진 기믹 태그 · notes 메커니즘 설명 · soul 소울번 팁
   · meta-data 는 23:00 자동 갱신(epic7_rta_refresh.py)이 counters(공식 3명)·tags를 덮어쓴다.
     그래서 앱이 열릴 때마다 이 블록에서 다시 병합한다(applyFullData).
   · 카운터는 1순위일수록 강하게 반영한다(CWR). 8명을 모두 같은 무게로 쓰면
     1순위 신호가 8순위 노이즈에 묻힌다.
   ════════════════════════════════════════════════════════════════════ */
const FULL = (function(){ try{ return JSON.parse(document.getElementById('full-counter').textContent); }catch(e){ return null; } })();
/* 실전 21,005판 보정 — 바니걸 마피아 유피네(c7016)는 공식 집계에 아직 잡히지 않아
   0%로 덮인다. 실전 7,065회 출전(16.8%)·승률 53.9% 로 채운다. */
const STATS_FIX = { c7016: [16.8, 53.9, 0, 7] };
/* full DB(스킬 원문 표기) → 앱 상성표(BEATS) 표기 */
const TAG_ALIAS = { '약화해제':'해제', '버프해제':'해제', '방어무시':'관통', '행게증가':'게이지증가',
  '속도증가':'속도', '상처':'부상', '강화불가':'강화무효' };
/* 상대 대응 태그(ctags) → 내가 갖춰야 하는 태그 */
const CTAG_MAP = {
  '피해분배무시':['분배무시'], '소멸':['소멸'], '부활차단':['소멸'], '봉인':['봉인'], '회복불가':['회복불가'],
  '강화해제':['강화해제'], '약화해제':['해제'], '버프해제':['해제'], '쿨밀기':['쿨밀기'],
  '선턴잡이':['게이지증가','속도'], '광역딜':['광역'], '행게감소':['게이지감소'], '행게억제':['게이지감소'],
  '보호막역전':['보호막역전'], '명중':['명중'], '불사':['불사'], '회복':['회복'], '고정피해':['고정피해'],
  '면역':['면역'], '상처':['부상'], '피해분배':['피해분배'], '보호막':['보호막'],
  '반격봉쇄':['비반격'], '반격차단':['비반격'], '불사해제':['불사해제'], '강화불가':['강화불가']
};
/* 카운터 순위별 가중치 — 1순위 100%, 5순위 60%, 8순위 35% */
const CWR = [1, .9, .8, .7, .6, .5, .42, .35, .28, .22, .18, .15];
function ctrW(list, code){
  const i = (list || []).indexOf(code);
  return i < 0 ? 0 : (CWR[i] !== undefined ? CWR[i] : 0.15);
}
/* ══ v4.36 : 파도의 균열 엘비라(c2148) 상성·카운터 교정 ═══════════════════
   2026-12-04 22:06 패배 : 상대 2픽 c2148 앞에서 내 보건교사 율하(c2131)·하루(c1192)·조장 아룬카(c2124)가
   모두 1스 2턴 '봉인'(균열 가르기) + 패시브 '방어력 관통'(갈구하는 애정) + 뒤틀린 일격(공포)·저주에 당했습니다.
   28,225판(match-db 19,438 + recent-db 8,787) 실측 — 60판 이상만:
     · 열세(45.5% 이하) 레노아 34.3 · 달토끼 도미니엘 36.2 · 루트비히 38.6 · 슈니엘 40.5 · 카웨릭 41.7 ·
       빌트레드 42.9 · 바사르 43.3 · 리디카 43.5 · 로앤나 44.1 · 하루 44.1 · 지오 44.2 · 벨로나 44.7 ·
       아룬카 44.9 · 루엘 45.0 · 율하 45.3
     · 강세(52% 이상) 천칭의 주인 59.5 · 리제트 57.1 · 이세리아 56.2 · 콜리 56.2 · 모로 55.9 · 페이라 55.8 ·
       릴리아스 55.0 · 디에네 54.2 · 태유 53.8 · 테네브리아 52.4 · 하르세티 52.2 · 리나크 52.2
   그런데 meta-data.hardCounters(c2148)는 ['c1183','c2131','c2124'] (에스텔 50.8 · 율하 45.3 · 아룬카 44.9)로
   실제 열세인 두 장을 '공식 하드 카운터'로 두고 있었습니다(추천 +6.5점) — 그래서 아룬카가 3픽에 올라왔습니다.
   ★ 매일 23시 자동 갱신이 meta-data 를 다시 쓰므로 교정은 코드에서 합니다(이 블록은 갱신에도 남습니다). */
const ELVIRA_CODE = 'c2148';
/* c2148 의 공식 하드 카운터(ctrOff)를 실전 강세 3장으로 교체 — 율하·아룬카는 삭제 */
const CTR_OFF_FIX = { c2148: ['c6005', 'c2186', 'c2024'] };
/* 실전이 뒤집은 카운터 표기 삭제(카운터 목록에서도 뺀다) */
const CTR_DROP = { c2148: ['c1183', 'c2131', 'c2124', 'c1133'] };
/* 공식 지표 하드 카운터 전수 게이트 — 실전 맞대결이 45.5% 이하로 뒤집히면 하드 카운터로 치지 않는다
   (두 표 합산 120판 이상 표본 기준 · 2026-12-04 전수 감사에서 이런 모순 44쌍, 그중 200판+ 24쌍) */
const CTR_OFF_MIN_WR = 45.5, CTR_OFF_MIN_N = 120;
/* v4.31 : 공식 지표 하드 카운터(ctrOff) 가중 교정
   applyFullData 병합에서 공식 3명이 392명 DB 1~4순위 뒤(병합 5~7번째)로 밀려
   ctrW 가중이 0.42~0.60까지만 나왔다. 공식 지표 카운터는 병합 순위와 무관하게
   1순위(가중 1.0) 이상으로 본다 — 2026-12-04 01:47 패배(조향사 비브리스가
   리안나 루시엘라의 공식 하드 카운터인데 -2.31만 감점) 재발 방지.
   v4.36 : 표본이 충분한데 실전이 45.5% 이하로 뒤집은 하드 카운터는 여기서 걸러진다. */
function ctrOffHit(card, code){
  if(!card || !code || (card.ctrOff || []).indexOf(code) < 0) return false;
  /* card.ctrOff = 'card 가 어려워하는 카드' 목록 → code 가 실제로 card 를 이기는지 본다 */
  let q = null;
  try{ q = muWR(code, card.code); }catch(e){ q = null; }
  if(!q || !(q.n >= CTR_OFF_MIN_N)) return true;      /* 표본이 얇으면 공식 표를 존중 */
  return q.wr > CTR_OFF_MIN_WR;
}
function ctrWA(card, code){
  if(!card) return 0;
  const w = ctrW(card.ctr, code);
  return ctrOffHit(card, code) ? Math.max(w, 1.0) : w;
}
/* 내 카드가 이 기믹을 갖고 있는가 (앱 태그 + full DB 기믹 + 스킬 프로필) */
function hasGimmick(code, t){
  const h = H[code]; if(!h) return false;
  if(h.tag.indexOf(t) >= 0) return true;
  const g = (FULL && FULL.gimmick && FULL.gimmick[code]) || [];
  for(let i=0;i<g.length;i++){ if(g[i] === t || (TAG_ALIAS[g[i]] || g[i]) === t) return true; }
  if(t === '쿨밀기') return !!findSlot(code, '쿨밀기');
  return false;
}
/* v4.10 데이터 병합 — 여러 번 불러도 결과가 같다(멱등). */
function applyFullData(){
  if(!FULL || !FULL.ctr) return;
  if(!META.counters) META.counters = {};
  /* 공식 지표 카운터(3명)는 따로 보관 — '내 주력 덱을 잡는 카드'(deckThreat) 판정은
     사이트가 실제로 지목한 이 3명을 그대로 쓰고, 392명 DB는 순위 가중으로 따로 반영한다. */
  if(!META.countersOfficial){
    /* meta-data.hardCounters = 자동 갱신이 쓰는 공식 3명(원본). 없으면 지금 목록을 쓴다. */
    META.countersOfficial = {};
    const src = META.hardCounters || META.counters;
    Object.keys(src).forEach(function(k){ META.countersOfficial[k] = (src[k]||[]).slice(); });
  }
  if(!META.tags) META.tags = {};
  if(!META.ctags) META.ctags = {};
  Object.keys(FULL.ctr).forEach(function(k){
    const cur = META.counters[k] || [];
    const list = [];
    const push = function(c){ if(c && c !== k && list.indexOf(c) < 0) list.push(c); };
    (CTR_FIX[k] || []).forEach(push);          /* ① v4.9 큐레이션(노토스 7장) 먼저 */
    (FULL.ctr[k] || []).slice(0, 4).forEach(push);   /* ② 392명 DB 1~4순위 */
    cur.forEach(push);                         /* ③ 공식 지표 카운터(실측) — 중간에 둔다 */
    (FULL.ctr[k] || []).slice(4).forEach(push);      /* ④ 392명 DB 5~8순위 */
    META.counters[k] = list;
    META.ctags[k] = (FULL.tags && FULL.tags[k]) || META.ctags[k] || [];
    /* v4.10 : 기믹 태그는 앱의 '영웅 보유 기믹'(META.tags)을 덮지 않는다 —
       상성표(BEATS)가 v4.7 태그 어휘로 맞춰져 있어, 다른 어휘를 섞으면 기존 상성 계산이 흔들린다.
       기믹은 hasGimmick()/META.ctags 경로에서만 쓴다. */
  });
  if(!META.notesFull) META.notesFull = FULL.notes || {};
  /* v4.13 : 자동 갱신이 태그를 비운 영웅(마피네 c7016 등 3명) — 역할 텍스트로 최소 태그를 채운다.
     BEATS 상성표는 한국어 태그를 쓰므로 영어 태그를 넣어도 기존 계산은 흔들리지 않는다. */
  if(!META.tags) META.tags = {};
  (META.heroes||[]).forEach(function(row){
    const c = row[0], r0 = String(row[5]||'');
    if(META.tags[c] && String(META.tags[c]).length) return;
    const out = [];
    if(r0.indexOf('탱')>=0) out.push('탱커');
    if(r0.indexOf('브루저')>=0) out.push('브루저');
    if(r0.indexOf('누커')>=0 || r0.indexOf('딜러')>=0) out.push('누커');
    if(r0.indexOf('힐')>=0) out.push('힐러');
    if(r0.indexOf('서포터')>=0) out.push('서포터');
    if(r0.indexOf('오프너')>=0 || r0.indexOf('선턴')>=0) out.push('오프너');
    if(r0.indexOf('디버퍼')>=0) out.push('디버퍼');
    if(out.length) META.tags[c] = out;
  });
  /* 자동 갱신이 0%로 덮은 실전 카드 통계 복구 */
  if(!META.stats) META.stats = {};
  Object.keys(STATS_FIX).forEach(function(c){
    const st = META.stats[c];
    if(!st || !(st[0] > 0)) META.stats[c] = STATS_FIX[c].slice();
  });
}
/* META 를 고친 뒤 H/LIST 사본에도 같은 값을 밀어 넣는다(실시간 동기화 뒤 사용) */
function syncHeroMeta(){
  LIST.forEach(function(h){
    h.ctr = META.counters[h.code] || h.ctr;
    h.tag = META.tags[h.code] || h.tag;
    if(META.ctags) h.ctag = META.ctags[h.code] || [];
    h.noteFull = (META.notesFull && META.notesFull[h.code]) || h.noteFull || '';
    const fx = STATS_FIX[h.code];
    if(fx && !(h.pick > 0)){ h.pick = fx[0]; h.win = fx[1]; h.ban = fx[2]; }
  });
}

/* ════════════════════════════════════════════════════════════════════
   v4.9 : 카운터 큐레이션 — 공식 hard_heroes가 비어 있는 카드 보강
   · 노토스(c2181): 공식 지표에 카운터가 없어 상대로 만나도 추천 상위가 비었다.
     실제 메커니즘(3스 투쟁의 성역 = 버프/약화 무효·고유효과 유지, 2스 패시브 행게 증감 면역,
     주력 아티팩트 신성한 희생=사망 시 부활)을 끊는 카드로 채운다.
       잿빛 숲의 이세리아 c2024 — 패시브 '아군·적 부활 불가'로 신성한 희생 봉쇄
       불신자 리디카 c2046 — 3스 쿨타임 최대 증가로 3스(성역) 봉쇄
       카웨릭 c1073 — 2스 쿨밀기+강화해제(빛 상대라 역속성 없음)
       레테 c5149 — 징조(고유효과)는 성역에서도 누적, 심연의 부름 처치 시 소멸
       메이린 c1191 — 1·3스 처치 시 소멸(부활 차단)
       설화 c1176 / 잔영의 비올레토 c2074 — 패시브 회피는 성역에서도 유지
   · meta-data는 자동 갱신(epic7_rta_refresh.py)이 덮어쓰므로, 코드에서 매번 다시 병합한다.
   ════════════════════════════════════════════════════════════════════ */
const CTR_FIX = {
  c2181: ['c2024','c2046','c1073','c5149','c1191','c1176','c2074'],
  /* v4.13 : 프리렌(c1172) — 미지의 개척자 폴리티스(자원 획득 50% 감소 + 행게 밀기)가 핵심 카운터.
     프리렌은 '시작 자원 40% + 소울 4 이상 방어 마법'으로 굴러가므로 자원을 말리면 3스(버프 전부 해제+관통)까지 못 간다. */
  c1172: ['c5112','c1176','c1153','c2131','c2007','c2024','c1183','c1117'],
  /* v4.36 : c2148(파도의 균열 엘비라) — 28,225판 실전 강세 순(카운터 순위 가중 CWR 순서) */
  c2148: ['c6005','c2186','c2024','c5033','c2187','c2125','c5089','c2076','c2127','c6050','c1153','c1168']
};
/* 노토스 상대 카운터 가중치 — 공식 지표상 카웨릭이 노토스에게 약하다고 잡혀 있어도,
   실제 운영은 반대다: 노토스는 개전 4세트(실전 99.9%)로 3스(투신)가 1턴부터 준비되므로
   선턴 쿨밀기로 그 3스를 밀면 첫 전개(성역)가 늦어져 제대로 카운터가 된다(v4.29 정정).
   그래서 큐레이션한 7장에는 기존 ctr 감점과 별도로 명시 가산을 준다. */
const NOTOS_CTR = {
  c2024: [4.5, '패시브 <b>아군·적 부활 불가</b> — 신성한 희생(92%) 부활까지 봉쇄'],
  c2046: [4.0, '3스 <b>쿨타임 최대 증가</b> — 개전으로 1턴에 준비된 3스(투신)를 밀어 첫 전개를 늦춤'],
  c1073: [3.6, '2스 <b>쿨밀기·강화해제</b> — 빛 상대라 역속성 없이 들어가고, 준비된 3스를 밀며 버프를 벗김'],
  c5149: [4.2, '<b>징조는 약화효과가 아닌 고유효과</b> — 성역에서도 누적, 심연의 부름 처치 시 소멸'],
  c1191: [3.4, '1·3스 <b>소멸</b> — 신성한 희생·부활 차단'],
  c1176: [2.6, '패시브 <b>아군 회피 30%</b> — 성역에서도 유지되는 회피로 버티기'],
  c2074: [2.6, '패시브 <b>회피 50%</b> — 성역에서도 유지, 단일 평타는 거의 안 맞음']
};
/* ── v4.29 : 쿨밀기·부활차단 판정 헬퍼 — 여러 축에서 같은 기준을 쓰도록 공용화 ──
   cdUpSkill : 상대에게 거는 '쿨타임 증가'만 본다. '쿨타임 증가 및 감소 효과의 영향을 받지 않습니다'
               (리제트·율하 S3 등)는 쿨밀기가 아니고, '쿨타임이 최대로 증가된 상태로 시작'(메이린 S3)은
               자신의 시작 조건이라 카운터가 아니다. 태그가 아니라 스킬 원문으로 확인한다. */
function cdUpSkill(code){
  const s = ski(code); if(!s || !s.sk) return false;
  for(let i=0;i<s.sk.length;i++){
    const x = s.sk[i]; if(/패시브/.test(x.l||'')) continue;
    const d = x.d || '', sb = (x.sb && x.sb.d) || '';
    if(/쿨타임[을를][^.]{0,16}증가/.test(d) && !/영향을 받지 않습니다/.test(d)) return true;
    if(/쿨타임[을를][^.]{0,16}증가/.test(sb)) return true;
  }
  return false;
}
function noReviveSkill(code){ const h = H[code]; return !!(skHas(code,'ar') || (h && tagHas(h,'소멸'))); }
/* 상대 S3가 '쿨타임 증가에 영향받지 않는' 카드인가 — 쿨밀기 가치가 떨어지는 예외 */
function cdImmuneKey(code){
  const s = ski(code); if(!s || !s.sk) return false;
  return s.sk.some(function(x){ return /S3/.test(x.l||'') && /쿨타임\s*증가\s*및\s*감소\s*효과에?는?\s*영향을\s*받지\s*않습니다/.test(x.d||''); });
}

/* ════════════════════════════════════════════════════════════════════
   v4.30 : 불사 해제 · 분배 무시 판정 헬퍼 (392명 전수)
   2026-12-01 실레나 — 상대 3픽(밴가드) 이바나가 있는 판에서 4픽 1순위로
   어둠의 목자 디에네가 떴고, 인게임에서 이바나 S2 '안식의 빛'
   (턴 시작 시 적 전체 불사 해제 · 효과저항 무시)에 디에네의 불사 생존과
   '불사 중 효저 200%·확정 치명'이 통째로 꺼져 완패했다.
   불사 해제는 디버프 판정이 아니라 효저 무시·턴 시작 자동이라 막을 수 없고,
   상대 3픽(밴가드)이면 최종 밴으로도 지울 수 없다.
   → 불사를 생존·딜 조건으로 쓰는 카드는 그 상대에게 후보에서 밀어낸다.
   판정 근거는 태그가 아니라 스킬 원문·프로필(im/ai)·발동 조건(immortal)이다.
   ════════════════════════════════════════════════════════════════════ */
function stripImmortal(code){          // 상대의 불사를 해제하는 카드인가
  if(!code || !H[code]) return false;
  if(skHas(code,'ai')) return true;
  const g = (FULL && FULL.gimmick && FULL.gimmick[code]) || [];
  if(g.indexOf('불사해제') >= 0) return true;
  return hasCond(code,'immortal_strip');
}
function shareIgnore(code){            // 피해 분배를 무시하는 카드인가(자신·아군 전체)
  if(!code || !H[code]) return false;
  if(hasCond(code,'share_ignore') || hasCond(code,'ignore_share2')) return true;
  const g = (FULL && FULL.gimmick && FULL.gimmick[code]) || [];
  return g.indexOf('분배무시') >= 0;
}
/* 불사를 생존·딜 조건으로 쓰는 정도 — 0(무관·불사 차단 카드) ~ 1.7(불사가 곧 카드의 몸통)
   프로필 플래그(im)는 '불사를 해제하는 카드'에도 붙어 있어(이바나·베로니카)
   그대로 쓰면 엉뚱한 감점이 생긴다 → 스킬 원문 문장으로 판정한다.
   · 자기·아군 불사 부여('불사를 발생'·'불사 상태라면'·'불사 중')  → 의존
   · 적 전체 불사 해제 · '불사 효과를 받을 수 없습니다'            → 불사와 반대편(의존 0)
   스킬 원문이 없는 카드만 프로필 플래그·발동 조건으로 폴백. */
const IMM_SRC = {};
function immPhrase(code){
  if(IMM_SRC[code] !== undefined) return IMM_SRC[code];
  const s = ski(code); let t = '';
  if(s && s.sk) s.sk.forEach(function(x){ t += ' ' + String(x.d||'') + ' ' + String((x.sb && x.sb.d)||'') + ' ' + String(x.n||''); });
  IMM_SRC[code] = t;
  return t;
}
function immDep(code){
  const h = H[code]; if(!h) return 0;
  const t = immPhrase(code);
  if(!t){
    let d0 = 0;
    if(skHas(code,'im')) d0 += 0.8;
    if(hasCond(code,'immortal')) d0 += 0.2;
    return Math.min(1.7, d0);
  }
  const gain = (function(){
    let g = 0, st = 0;
    String(t).split('.').forEach(function(sn){
      if(sn.indexOf('불사') < 0) return;
      if(/적\s*전체의\s*불사|적이\s*불사|적의\s*불사|불사\s*를?\s*해제|불사\s*효과(?:를|가)\s*받을\s*수\s*없/.test(sn)) st += 1;
      else g += 1;
    });
    return {g:g, s:st};
  })();
  const strip = gain.s, gN = gain.g;
  if(gN <= 0) return 0;                        // 불사를 안 쓰거나 오히려 끊는 카드
  let d = Math.min(1.2, 0.45 * gN);
  if(skHas(code,'im')) d += 0.2;
  if(hasCond(code,'immortal')) d += 0.2;
  if(strip) d -= 0.2;                           // 불사를 끊으면서 쓰는 카드는 서로 상쇄
  return Math.max(0.3, Math.min(1.7, Math.round(d*10)/10));
}

