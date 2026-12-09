/* ════════════════════════════════════════════════════════════════════
   v4.13 : 하르세티(c1153) 상대 규칙 — 392명 DB 원문 근거
   FULL.notes[c1153] = "첫 전투 후 속도 고정, 모든 영웅 속도를 자신 속도의 90%로 제한,
   자신 턴에는 행게 증가 효과 미적용(PvP 전용) ... 상대 턴 순서를 자기 속도에 맞춰 묶는 컨트롤 브루저"
   → ① 속도로 선턴을 잡는 카드(순수 오프너·선턴 딜러·퀵 오프너)는 선턴 가정이 무너진다.
     ② 행게(CR)로 밀어올리거나, 반격·비공격 패시브·불사로 받아치거나,
        고정피해·상처·쿨밀기로 하르세티 자신을 묶는 카드가 답이다.
   ════════════════════════════════════════════════════════════════════ */
const HARS_CODE = 'c1153';
const HARS_MECH = '패시브: 모든 영웅의 속도를 하르세티 속도의 90%로 제한';
/* 실전 표본이 확인된 카드(1순위) + 스킬 조건이 명확한 카드(표본이 적으면 theoryScale 로 눌러 반영) */
const HARS_CTR = {
  c1176: [3.4, '패시브 <b>아군 회피 30%</b>·반격 — 속도 상한과 무관하게 하르세티 광역 3스를 되돌려줌'],
  c2076: [3.2, '<b>쿨밀기·봉인</b> 누커 — 하르세티 3스(버프 지속 감소·관통)를 쓰기 전에 잠금'],
  c2001: [3.0, '<b>반격·보호</b> 브루저 — 느려도 반격으로 딜을 돌려받음'],
  c2046: [2.8, '3스 <b>쿨타임 최대 증가(효저 무시)</b> — 하르세티 3스 자체를 잠금'],
  c2066: [2.6, '단일 누커 — 하르세티 광역 3스에 휩쓸리지 않고 한 명씩 정리'],
  c7016: [2.6, '최대 생명력 비례 <b>관통 딜 탱커</b> — 느려도 맞으면서 때리는 구조'],
  c1148: [2.4, '<b>강화해제·쿨밀기</b> — 하르세티의 강화불가·관통 세팅을 벗겨냄'],
  c1193: [2.2, '관통 누커 — 속도 대신 화력으로 밀어붙임'],
  c2071: [2.2, '누커 — 하르세티가 묶은 턴 순서를 화력으로 끊음'],
  c1183: [2.0, '<b>피해 40% 분담</b> 패시브 — 하르세티 광역 관통을 대신 받아냄'],
  c2128: [2.0, '패시브 <b>강화불가</b>·3스 피해분배 — 하르세티의 강화해제·관통을 흘림'],
  c4158: [1.8, '<b>불사</b>+관통·도발 — 하르세티 첫 턴을 불사로 버티고 되받음'],
  c2113: [1.8, '패시브 <b>관통 저항 30%</b>·상처 탱커 — 하르세티 관통 딜을 깎음'],
  c1178: [1.8, '브루저 — 반격·유지력으로 느린 턴을 버팀'],
  c2109: [1.6, '<b>면역</b>+관통·기절 — 하르세티 3스의 버프 지속 감소를 면역으로 흘림']
};
/* 속도·선턴에 기대는 카드인가 — 하르세티가 있으면 그 가정이 무너진다 */
function harsSpeedDep(code){
  const h = H[code]; if(!h) return '';
  if(isPureOpener(code)) return '순수 오프너(속도 선턴)';
  if(String(h.role||'').indexOf('선턴') >= 0) return '선턴 딜러';
  if(tagHas(h,'opener') || tagHas(h,'speed')) return '오프너 기믹';
  return '';
}
/* ════════════════════════════════════════════════════════════════════
   v4.13 : 의존축 × 상대 대응 — 392명 스킬/패시브 학습 + 실전 전적 기준
   카드가 무엇에 기대는지(소울번·버프/면역·행게·부활/불사·분배/반격)를 학습 데이터에서 뽑고,
   상대 픽이 그 축을 끊는 기믹(소울차단·강화해제·쿨밀기·소멸·분배무시)을 갖고 있으면 감점한다.
   감점 강도는 muWR(실전 매치업)로 보정한다 — 전적이 '그 상대에게도 이긴다'고 말하면 약하게,
   '실제로 밀린다'고 말하면 강하게. (프리렌처럼 약점이 뚜렷한 카드의 무조건 상위 노출을 막는다)
   ════════════════════════════════════════════════════════════════════ */
function depProfile(code){
  const d = [];
  const s0 = (typeof soulOf === 'function') ? soulOf(code) : null;
  if(s0 && !s0.none) d.push(['소울번', '소울차단']);
  if(skHas(code,'im') || hasCond(code,'immunity') || hasCond(code,'buff_immune')) d.push(['버프·면역','강화해제']);
  if(hasCond(code,'cr_up') || skPassive(code,'cu')) d.push(['행게','쿨밀기']);
  if(hasCond(code,'revive') || hasCond(code,'immortal')) d.push(['부활·불사','소멸']);
  if(hasCond(code,'dmg_share') || hasCond(code,'counter')) d.push(['분배·반격','분배무시']);
  return d;
}
function weakRisk(code, foe){
  if(!foe || !foe.length) return null;
  const deps = depProfile(code); if(!deps.length) return null;
  const hits = []; let w0 = 0;
  foe.forEach(function(e){
    const E = H[e]; if(!E) return;
    const q = muWR(code, e);
    /* v4.13 : 전적이 우위면 약점 감점을 줄이고, 실제로 밀리면 키운다 */
    const dataAdj = (q && q.n >= 25) ? Math.max(0, Math.min(1.7, 1 - (q.wr-50)/12)) : 1;
    deps.forEach(function(dd){
      if(!hasGimmick(e, dd[1])) return;
      if(dataAdj < 0.25) return;                  // 전적상 압도적 우위면 이 대응은 무시
      hits.push(esc(E.name)+' <b>'+dd[1]+'</b>');
      w0 += 1.15 * dataAdj;
    });
  });
  if(!hits.length) return null;
  return {v:-Math.min(9.5, w0), n:hits.length, t:hits.slice(0,2).join(', '),
          deps:deps.map(function(d){ return d[0]; })};
}

/* ════════════════════════════════════════════════════════════════════
   v4.13 : 피아 구분 없는 '필드 효과' — 아군에게도 그대로 걸린다
   근거는 392명 DB(FULL.notes)와 사용자 확인:
     · c1178 헤카테  "모든 영웅 부활·불사 부여 불가"
     · c2024 잿빛 숲의 이세리아 "아군·적 모두 부활 불가"
     · c2181 노토스  3스 투쟁의 성역 — "모든 영웅 강화·약화 면역"(고유효과·패시브는 유지)
     · c1153 하르세티 "모든 영웅 속도를 자신 속도의 90%로 제한"
     · c1104 모르트  "자신을 제외한 모든 영웅 반격 불가"
     · c1117 벨리안  "적 소울 획득 100% 감소"
     · c2112 바다의 유령 폴리티스 "적 자원 획득 50% 감소"
     · c5112 미지의 개척자 폴리티스 — 자원 획득 50% 감소 + 행게 밀기(사용자 확인)
   ════════════════════════════════════════════════════════════════════ */
const FIELD_FX = {
  c1178: {kind:'no_revive', deny:'revive', why:'모든 영웅 부활·불사 부여 불가'},
  c2024: {kind:'no_revive', deny:'revive', why:'아군·적 모두 부활 불가'},
  c2181: {kind:'sanctuary', deny:'buff',    why:'투쟁의 성역 — 모든 영웅 강화·약화 면역'},
  c1153: {kind:'spd_cap',   deny:'speed',   why:'모든 영웅 속도를 하르세티 속도의 90%로 제한'},
  c1104: {kind:'no_counter',deny:'counter', why:'자신을 제외한 모든 영웅 반격 불가'},
  c1117: {kind:'soul_deny', deny:'soul',    why:'적 소울 획득 100% 감소'},
  c2112: {kind:'res_deny',  deny:'soul',    why:'적 자원 획득 50% 감소'},
  c5112: {kind:'res_deny',  deny:'soul',    why:'자원 획득 50% 감소 + 행게 밀기'}
};
/* 이 카드가 무엇에 기대는가 — 학습 데이터(스킬 라벨·조건 DB·원문)에서 뽑는다 */
function depAxes(code){
  const h = H[code]; if(!h) return [];
  const ax = [];
  const note = String(h.noteFull || '');
  /* 부활·불사 의존 (성약·신성한 희생 포함) */
  if(hasCond(code,'revive') || hasCond(code,'immortal') || tagHas(h,'부활') || skHas(code,'rv')
     || /부활|불사|성약|신성한 희생/.test(note))
    ax.push('revive');
  /* 버프·면역 의존 */
  if(skHas(code,'im') || hasCond(code,'immunity') || hasCond(code,'buff_immune')
     || tagHas(h,'보호막') || hasCond(code,'barrier') || hasCond(code,'atk_up'))
    ax.push('buff');
  /* 속도·선턴 의존 */
  if(String(h.role||'').indexOf('선턴') >= 0 || isPureOpener(code) || tagHas(h,'speed')) ax.push('speed');
  /* 소울·투지·집중 등 자원 의존 */
  const s0 = (typeof soulOf === 'function') ? soulOf(code) : null;
  if((s0 && !s0.none) || hasCond(code,'fs_full') || /투지|집중|소울/.test(note)) ax.push('soul');
  /* 반격 의존 */
  if(hasCond(code,'counter') || hasCond(code,'self_counter') || skPassive(code,'ct')) ax.push('counter');
  return ax;
}
const AXIS_KO = {revive:'부활·불사', buff:'버프·면역', speed:'속도·선턴', soul:'소울·투지', counter:'반격'};
/* 내 팀 안에서 필드 효과가 아군을 무력화하는가 (양방향) */
function antiSynergy(code, mine){
  if(!mine || !mine.length) return null;
  const out = [];
  /* ① 내 팀의 필드 효과가 이 카드를 무력화 */
  mine.forEach(function(m){
    const fx = FIELD_FX[m]; if(!fx || m === code) return;
    if(depAxes(code).indexOf(fx.deny) >= 0)
      out.push({v:-4.4, t:nmOf(m)+'의 <b>'+fx.why+'</b> — 내 '+nmOf(code)+'의 '
        +(AXIS_KO[fx.deny]||fx.deny)+' 축이 같이 꺼집니다'});
  });
  /* ② 이 카드가 필드 효과 보유 — 내 팀의 의존 카드를 무력화 */
  const fx2 = FIELD_FX[code];
  if(fx2){
    const victims = mine.filter(function(m){ return m !== code && depAxes(m).indexOf(fx2.deny) >= 0; });
    if(victims.length)
      out.push({v:-(3.2 + 1.6*Math.min(2, victims.length)),
        t:'내 '+victims.map(nmOf).slice(0,2).join('·')+'의 '+(AXIS_KO[fx2.deny]||fx2.deny)
          +' 의존이 <b>'+nmOf(code)+'</b>('+fx2.why+')에 같이 꺼집니다'});
  }
  if(!out.length) return null;
  out.sort(function(a,b){ return a.v - b.v; });
  return out[0];
}
/* v4.13 : 먼저 나오면 '그 카드 전용 대응'이 필요한 기믹 리더 — 초반 픽에서만 카운터 가중을 올린다.
   노토스(성역) · 하르세티(속도 상한) · 조장 아룬카(단일 대상 지정 불가) · 헤카테(부활 봉쇄)
   · 리안나 루시엘라(피해 분배 무시) · 천칭의 주인(제물 분배) · 에스텔(피해 40% 분담) */
const GIMMICK_LEAD = { c2181:1, c1153:1, c2124:1, c1178:1, c2185:1, c6005:1, c1183:1 };
/* v4.13 : 노토스 3스 '투쟁의 성역'(모든 영웅 강화·약화 면역, 고유효과·패시브는 유지) 아래에서도
   딜이 나오는 카드인가 — 버프·디버프에 기대지 않는 패시브/반격/고유효과 딜러 */
function sanctCarrier(code){
  const h = H[code]; if(!h) return '';
  /* 성역에서도 '딜'이 나오는 패시브만 인정 — 회복·버프형 패시브(힐·서포터)는 제외 */
  if(hasCond(code,'counter') || hasCond(code,'self_counter') || skPassive(code,'ct')) return '반격 패시브';
  if(skPassive(code,'ea') || skPassive(code,'pn')) return '패시브 추가타·관통';
  if((hasCond(code,'immortal') || hasCond(code,'revive'))
     && (fireOf(h) || roleOf(h)==='디버퍼' || roleOf(h)==='오프너')) return '불사·부활 패시브';
  if(hasCond(code,'reflect')) return '피해 반사';
  return '';
}
/* 이 카드가 하르세티에게 왜 먹히는가 — 사유에 붙일 한 줄 (없으면 '') */
function harsWhy(code, foe, mine){
  if(!foe || foe.indexOf(HARS_CODE) < 0) return null;
  const dep = harsSpeedDep(code);
  if(dep) return {v:-4.6, t:'상대 <b>하르세티</b> — '+dep+'이라 선턴을 못 잡습니다 ('+HARS_MECH+')'};
  return null;
}
/* ════════════════════════════════════════════════════════════════════
   v4.39 : 속도·행게 의존 판정 전수 + 미폴(c5112)·하르세티(c1153) 상성
   2026-12-05 16:42 패배 : 상대 2픽 미폴·5픽 하르세티 앞에서 5픽 1순위가 '불신자 리디카'였다.
   리디카는 3스에서 아군 전체 스킬 대미지 무효 1회 + 행동 게이지 25% 증가로 첫 전개를 여는 카드다.
   하르세티 패시브는 모든 영웅 속도를 자신 속도의 90%로 제한하고 자기 턴의 행게 증가를 막으며,
   미폴 3스는 강화효과를 전부 해제한 뒤 스킬 쿨타임을 1턴 늘린다 — 행게로 첫 턴을 여는 카드는
   첫 전개 자체가 봉인된다. 기존 harsSpeedDep()는 역할·태그가 '선턴/오프너'인 카드만 봐서
   리디카·천칭처럼 '액티브 스킬로 아군 행게를 올려 전개'하는 카드가 빠졌다.
   · w 1.0 : 순수 오프너·선턴 역할·오프너 태그 (실측 하르세티 앞 오프너 0/1/2명 55.3/48.7/45.3%)
   · w 0.45~ : 2·3스로 아군 전체 행게를 올려 첫 전개를 잡는 카드 (같은 상한에 간접으로 걸림)
   · w 0.35 : speed 태그 + 실효 속도 130+ (속도 비례 딜·선턴 경합)
   ════════════════════════════════════════════════════════════════════ */
let TEMPO_DEP = null;
function tempoDepTable(){
  if(TEMPO_DEP) return TEMPO_DEP;
  const t = {};
  LIST.forEach(function(h){
    const c = h.code;
    let why = '', w = 0;
    if(isPureOpener(c)){ why = '순수 오프너(속도 선턴)'; w = 1.0; }
    else if(String(h.role||'').indexOf('선턴') >= 0){ why = '선턴 딜러'; w = 1.0; }
    else if(tagHas(h,'opener')){ why = '오프너 기믹'; w = 1.0; }
    else {
      /* v4.39 : S2·S3(패시브 제외) 원문이 '아군의 행동 게이지 증가'로 첫 전개를 여는가.
         아미드 S2(아군 행게 15%+추가 턴)·아람 S3(아군 대상 행게 60%+쿨 초기화)·
         천칭 S3(아군 행게 15%+정화)·유피네 S3(아군 행게 30%)가 여기 들어간다.
         S1의 '자신 행게 증가'는 공격 후 이동이라 첫 전개가 아니여서 S2·S3만 본다. */
      const sd = ski(c), f = skif(c);
      let teamPct = 0, selfCR = 0;
      (sd && sd.sk ? sd.sk : []).forEach(function(x, i){
        if(i < 1) return;                                   // S2·S3만
        if(/패시브/.test(String(x.l||''))) return;            // 사망·피격 발동 패시브 제외
        String(x.d||'').split(/[。.]/).forEach(function(p){
          if(!/행동\s*게이지/.test(p) || !/증가/.test(p)) return;
          if(/감소/.test(p.replace(/증가/g,''))) return;      // 같은 문장에 감소가 섮여 있으면 제외
          if(/아군/.test(p)){
            const m = /(\d+)\s*%\s*(?:만큼\s*)?증가/.exec(p);
            teamPct = Math.max(teamPct, m ? (+m[1]) : 20);
          } else selfCR = 1;
        });
      });
      if(teamPct){ why = 'S2·S3 아군 행동 게이지 '+teamPct+'% 증가로 첫 전개'; w = Math.max(0.5, Math.min(0.85, 0.5 + 0.006*teamPct)); }
      else if(selfCR && (f.crUp||0) >= 30){ why = 'S2·S3 자신 행동 게이지 증가로 전개'; w = 0.45; }
      else if(tagHas(h,'speed') && effSpd(c) >= 130){ why = '고속·속도 비례 딜'; w = 0.35; }
    }
    t[c] = why ? {why:why, w:w} : null;
  });
  TEMPO_DEP = t; return t;
}
function tempoDep(code){ return tempoDepTable()[code] || null; }
/* ══ v4.39 : 투지 획득 100% 감소(c1148 엘비라 2스 패시브) × 투지 의존 ══════════
   원문 "적의 투지 획득량을 100% 감소시킵니다" — 시작 투지와 매 턴 획득이 모두 0이 된다.
   투지 의존 판정은 스킬 데이터(resGain/resSpend)와 원문으로 392명 전수.
   단, 실전이 우위인 카드까지 깎지 않는다(v4.38 ctrRealScale 과 같은 원칙):
   유피네 vs 엘비라 53.2%(406판)는 감점하지 않고, 벨로나 43.8%(89판)처럼
   60판 이상에서 48% 미만인 카드만 compMatchup 감점에 넣는다.
   ════════════════════════════════════════════════════════════════════ */
let FZ_DEP = null;
function fzDepTable(){
  if(FZ_DEP) return FZ_DEP;
  const t = {};
  LIST.forEach(function(h){
    const c = h.code, f = skif(c), s = ski(c);
    const txt = (s && s.sk) ? s.sk.map(function(x){ return String(x.d||''); }).join(' ') : '';
    let w = 0;
    if(f.resGain) w = 1.0;                      // 투지 획득(시작·매 턴)
    else if(f.resSpend) w = 0.6;                // 투지 소모(이미 쌓인 투지로만)
    else if(/투지/.test(txt)) w = 0.5;
    t[c] = w;
  });
  FZ_DEP = t; return t;
}
function fzDep(code){ return fzDepTable()[code] || 0; }
function fzBlockOf(foe){ return (foe||[]).indexOf('c1148') >= 0 ? {code:'c1148', pct:100} : null; }
function fzVs1148(code){
  const q = h2hPair(code, 'c1148');
  if(!q || !q.n) return null;
  return {wr: 100*q.w/q.n, n:q.n};
}
function fzWeak1148(code){
  if(!fzDep(code)) return null;
  const q = fzVs1148(code);
  return (q && q.n >= 60 && q.wr < 48) ? q : null;
}
/* ══ v4.39 : 보호막 전환 — 사막의 보석 바사르(c2053) ══════════════════════
   2026-12-05 17:03 패배 : 상대 2픽 바사르 + 3픽 세실리아 앞에서 4픽 '심해의 눈 후미르'(자기 보호막·은신)가
   1순위였다. 바사르 S2 패시브 원문 — "적이 스킬 사용 후 보호막 상태라면 사막의 폭풍:
   적 전체에게 보호막 전환 을 발생시킨 후 행동 게이지를 20% 감소시키고 자신의 행동 게이지를 20% 증가".
   → 내 보호막이 뒤집히고 템포까지 밀린다. 보호막을 까는 카드는 392명 전수 판정한다. */
let BRF_SET = null;
function barrierFlipTable(){
  if(BRF_SET) return BRF_SET;
  const t = {};
  LIST.forEach(function(h){
    const sd = ski(h.code);
    const txt = (sd && sd.sk) ? sd.sk.map(function(x){ return String(x.d||''); }).join(' ') : '';
    if(/보호막\s*전환/.test(txt)) t[h.code] = 1;
  });
  BRF_SET = t; return t;
}
function barrierFlipFoe(foe){
  const F = foe || [];
  for(let i=0;i<F.length;i++){ if(barrierFlipTable()[F[i]]) return F[i]; }
  return null;
}
function barrierCard(code){
  if(!H[code]) return false;
  return !!(skHas(code,'br') || (skif(code) && skif(code).barrier) || tagHas(H[code],'보호막'));
}
applyFullData();
(function(){
  /* CTR_FIX 만 남은 사본(자동 갱신이 full-counter 를 지운 경우)에서도 큐레이션은 살린다 */
  if(!META.counters) META.counters = {};
  Object.keys(CTR_FIX).forEach(function(k){
    const cur = META.counters[k] || [];
    const add = CTR_FIX[k].filter(function(c){ return cur.indexOf(c) < 0; });
    META.counters[k] = add.concat(cur);
  });
})();
/* v4.36 : 실전이 뒤집은 카운터는 목록에서도 지운다(c2148 = 율하·아룬카·지오·에스텔) */
Object.keys(CTR_DROP).forEach(function(k){
  if(META.counters[k]) META.counters[k] = META.counters[k].filter(function(c){ return CTR_DROP[k].indexOf(c) < 0; });
  if(META.countersOfficial && META.countersOfficial[k])
    META.countersOfficial[k] = META.countersOfficial[k].filter(function(c){ return CTR_DROP[k].indexOf(c) < 0; });
});
const H = {}, LIST = [];
META.heroes.forEach(function(h){
  const o = {
    code:h[0], name:h[1], el:normEl(h[2]), job:h[3], stars:h[4], role:h[5], tags:h[6]||'',
    stat: META.stats[h[0]] || [0,50,0,999],
    ctr: META.counters[h[0]] || [], syn: META.synergy[h[0]] || [],
    ctrOff: (META.countersOfficial && META.countersOfficial[h[0]]) || [],
    tag: META.tags[h[0]] || [], note: META.notes[h[0]] || '',
    /* v4.10 : 392명 메커니즘 설명 · 상대 대응 태그 */
    noteFull: (META.notesFull && META.notesFull[h[0]]) || '',
    ctag: (META.ctags && META.ctags[h[0]]) || []
  };
  o.pick=o.stat[0]; o.win=o.stat[1]; o.ban=o.stat[2]; o.rank=o.stat[3];
  H[h[0]] = o; LIST.push(o);
});
/* v4.36 : 공식 하드 카운터(ctrOff) 교정 — 28,225판 실전 강세 3장(c6005·c2186·c2024)으로 */
Object.keys(CTR_OFF_FIX).forEach(function(k){ if(H[k]) H[k].ctrOff = CTR_OFF_FIX[k].slice(); });
const EXTRA = META.extra || {};
const IMG = c => 'https://static-pubcomm.onstove.com/event/live/epic7/guide/images/hero/' + c + '_s.png';
const MAXPICK = Math.max.apply(null, LIST.map(x=>x.pick)) || 1;

