/* ════════════════════════════════════════════════════════════════════
   v4.32 : MU(상호 매치업) 인플레 교정 — 'MU 단독 과신' 제거
   2026-12-04 01:47 패배 : 리안나 루시엘라 vs 조향사 비브리스의 MU 표는 56.0%인데
   실제 19,438판 맞대결(h2hPair)은 1,610판 46.9%(최근 포함 2,314판 46.6%)였습니다.
   MU 표는 랭커 표본 평균이 58%로 부푸는 구조라 50% 기준선으로 바로 쓰면 안 됩니다.
   → 점수·밴·예상 승률에 쓰는 muWR()은 다음 순서로 값을 만듭니다.
     ① 두 표 합산 실제 맞대결 h2hPair 표본이 120판 이상  → 실전 승률 그대로
     ② 40~119판  → 실전 승률과 (MU - 랭커 평균 + 50) 을 표본 비율로 섞음
     ③ 맞대결 표본이 얇음  → MU 를 랭커 평균(MUBASE)만큼 빼고 표본으로 수축
   전수 검증(1,400쌍, 실전 100판 이상) : MU 원값 MAE 8.02%p → 평균 차감 2.89%p.
   ════════════════════════════════════════════════════════════════════ */
function muTrue(a,b){
  let q = null;
  try{ q = muRaw(a,b); }catch(e){ q = null; }
  let h = null;
  try{ h = (typeof h2hPair === 'function') ? h2hPair(a,b) : null; }catch(e){ h = null; }
  const hn = (h && h.n) ? h.n : 0;
  const hw = hn ? 100*h.w/hn : null;
  const cen = q ? Math.max(0, Math.min(100, 50 + (q.wr - MUBASE))) : null;
  if(hw != null && hn >= 120) return {n:hn, wr:Math.round(hw*10)/10, src:'h2h'};
  if(cen != null && hw != null){
    const t = Math.min(1, hn/120);
    return {n:Math.max(hn, Math.min(q.n, 120)), wr:Math.round((hw*t + cen*(1-t))*10)/10, src:'mix'};
  }
  if(cen != null) return {n:q.n, wr:Math.round((50 + (cen-50)*Math.min(1, q.n/80))*10)/10, src:'mu'};
  if(hw != null) return {n:hn, wr:Math.round(hw*10)/10, src:'h2h'};
  return null;
}
function muRaw(a,b){
  const q=MU[a+'|'+b]; if(q) return {n:q[0], wr:q[1]};
  const r=MU[b+'|'+a]; if(r) return {n:r[0], wr:Math.round((100-r[1])*10)/10};
  return null;
}
function banImpact(code){      // 이 영웅을 후밴했을 때의 손익
  const m=H[code]&&H[code].m; if(!m||m.bn<30) return null;
  const banTeam = 100*m.bnw/m.bn;
  const leaveTeam = m.pun? 100*m.puw/m.pun : null;
  return {n:m.bn, banTeam:banTeam, leaveTeam:leaveTeam, gain: leaveTeam!=null ? leaveTeam-banTeam : 50-banTeam};
}
function pc(v){ return (Math.round(v*10)/10).toFixed(1); }
/* ════════════════════════════════════════════════════════════════════
   v4.29 : 개전·쿨밀·소멸 정정 (2026-11-30)
     개전 4세트(전투 시작 쿨 초기화) → S3(시작 쿨 최대)가 1턴부터 준비 → 쿨밀기가 유효 카운터(v4.28 반대 해석 정정)
     대상 전수: 노토스·어둠의 코르부스·메이린·헤카테·페른·타마린느·라이아(사자왕 체르미아는 개전 미채용)
     부활 아티(신성한 희생) 상대 → 소멸·부활차단 카운터 / 빠졌던 회복·관통·분배무시·상처·쿨감 상호작용 보완
   v4.28 : 장비 세트·아티팩트 전수 공부 (equip-data)
     sets  24종 — 2/4세트 효과 원문 (예: 개전 = 생명력 20% + 전투 시작 스킬 쿨타임 초기화)
     arts 294종 — 아티팩트 효과 원문 (예: 신성한 희생 = 사망 시 1회 부활 + 보호막)
     h    392명 — 실전 주력 세트 TOP3·아티팩트 TOP3 (+판수·승률·기능 채용률 fx)
   · 코드/이름 = onstove 공식 gameRecord JSON, 효과 원문 = 나무위키 에픽세븐/장비·아티팩트 문서
   · 착용률·승률 = 실전 21,005판 중 ss21 시즌 비밴 픽 기준(직접 집계)
   ════════════════════════════════════════════════════════════════════ */
const EQD = (function(){ try{ return JSON.parse(document.getElementById('equip-data').textContent); }catch(e){ return null; } })();
const EQS = (EQD && EQD.sets) || {}, EQA = (EQD && EQD.arts) || {}, EQB = (EQD && EQD.h) || {};
function eqSetKo(c){ return (EQS[c] && EQS[c].ko) || String(c||'').replace(/^set_/,''); }
function eqArtKo(c){ return (EQA[c] && EQA[c].ko) || ((MATCH && MATCH.artn && MATCH.artn[c]) || c || ''); }
function eqBuild(code){ return EQB[code] || null; }
function eqPct(a, b){ return b ? Math.round(100*a/b) : 0; }
function eqCut(s, n){ s = String(s||''); return s.length > n ? s.slice(0, n-1)+'…' : s; }
function eqComboTxt(combo){
  if(!combo || !combo.length) return '';
  /* 4세트를 앞에 — '개전4+면역2' 처럼 읽히게 */
  const ord = combo.slice().sort(function(a,b){ return ((EQS[b]&&EQS[b].pc)||2) - ((EQS[a]&&EQS[a].pc)||2); });
  return ord.map(function(c){ return eqSetKo(c) + ((EQS[c] && EQS[c].pc) || 2); }).join('+');
}
function eqComboEff(combo){
  if(!combo || !combo.length) return '';
  const ord = combo.slice().sort(function(a,b){ return ((EQS[b]&&EQS[b].pc)||2) - ((EQS[a]&&EQS[a].pc)||2); });
  return ord.map(function(c){ const s = EQS[c]; return s ? eqSetKo(c)+': '+s.eff : ''; }).filter(Boolean).join(' / ');
}
/* 상대 세팅에서 읽는 기능 채용률 — 실전에서 그 세트/아티를 실제로 낀 비율(%) */
function eqFxOf(code){ const b = EQB[code]; return (b && b.fx) || null; }
function eqCardRows(code){
  const b = EQB[code]; if(!b) return [];
  const rows = [];
  if(b.eq && b.eq.length){
    const e0 = b.eq[0];
    rows.push(['실전 세트', '<b>'+esc(eqComboTxt(e0[0]))+'</b> '+eqPct(e0[1], b.n)+'% · 승 <b>'+pc(e0[2])+'%</b>'
      + (b.eq[1] ? ' / '+esc(eqComboTxt(b.eq[1][0]))+' '+eqPct(b.eq[1][1], b.n)+'%' : '')]);
    const ef = eqComboEff(e0[0]);
    if(ef) rows.push(['세트 효과', esc(eqCut(ef, 110))]);
  }
  if(b.ar && b.ar.length){
    const a0 = b.ar[0], ao = EQA[a0[0]];
    rows.push(['주력 아티팩트', '<b>'+esc(eqArtKo(a0[0]))+'</b> '+eqPct(a0[1], b.n)+'% · 승 <b>'+pc(a0[2])+'%</b>'
      + (b.ar[1] ? ' / '+esc(eqArtKo(b.ar[1][0]))+' '+eqPct(b.ar[1][1], b.n)+'%' : '')]);
    if(ao && ao.eff) rows.push(['아티 효과', esc(eqCut(ao.eff, 110))]);
  }
  rows.push(['세팅 표본', b.n.toLocaleString()+'판 (비밴 착용 기준)']);
  return rows;
}
/* 랭커 실제 세팅: 세트 2종 + 아티팩트 */
function setNames(code){
  /* v4.28 : 새 착용 데이터(equip-data, 274명)를 먼저 — 없으면 예전 MATCH.sets(40판 이상)로 */
  const b0 = (typeof EQB !== 'undefined') ? EQB[code] : null;
  if(b0 && b0.eq && b0.eq.length){
    const e0 = b0.eq[0];
    return {eq:eqComboTxt(e0[0]), eq2:(b0.eq[1]?eqComboTxt(b0.eq[1][0]):''),
            art:(b0.ar && b0.ar[0]) ? eqArtKo(b0.ar[0][0]) : '',
            n:b0.n, eqn:e0[1], arn:(b0.ar && b0.ar[0]) ? b0.ar[0][1] : 0};
  }
  const s=MATCH && MATCH.sets && MATCH.sets[code]; if(!s) return null;
  const nm=k=>(MATCH.setn||{})[k]||k;
  const an=k=>(MATCH.artn||{})[k]||k;
  const eq = (s.eq && s.eq[0]) ? s.eq[0][0].map(nm).join('+') : '';
  const eq2 = (s.eq && s.eq[1]) ? s.eq[1][0].map(nm).join('+') : '';
  const ar = (s.ar && s.ar[0] && s.ar[0][0]!=='?') ? an(s.ar[0][0]) : '';
  return {eq:eq, eq2:eq2, art:ar, n:s.n, eqn:(s.eq&&s.eq[0])?s.eq[0][1]:0, arn:(s.ar&&s.ar[0])?s.ar[0][1]:0};
}
function setChips(code, maxn){
  /* v4.28 : 392명 전원의 실전 착용 데이터(equip-data)를 먼저 쓴다 — 세트 효과를 title 로 */
  const b = EQB[code];
  if(b && b.eq && b.eq.length){
    const out = [];
    const e0 = b.eq[0];
    out.push('<span class="s" title="'+esc(eqComboEff(e0[0]))+'">'+esc(eqComboTxt(e0[0]))+' '+eqPct(e0[1], b.n)+'%</span>');
    if(b.ar && b.ar[0]){
      const ao = EQA[b.ar[0][0]];
      out.push('<span class="s art" title="'+esc(ao?ao.eff:'')+'">'+esc(eqArtKo(b.ar[0][0]))+' '+eqPct(b.ar[0][1], b.n)+'%</span>');
    }
    return out.slice(0, maxn||2).join('');
  }
  const s=setNames(code); if(!s) return '';
  const out=[];
  if(s.eq) out.push('<span class="s">'+esc(s.eq)+(s.eqn?' '+Math.round(100*s.eqn/s.n)+'%':'')+'</span>');
  if(s.art) out.push('<span class="s art">'+esc(s.art)+(s.arn?' '+Math.round(100*s.arn/s.n)+'%':'')+'</span>');
  return out.slice(0, maxn||2).join('');
}

