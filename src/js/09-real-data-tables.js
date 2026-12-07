/* ---------------- v4.6 : 실전 유사 상대 승리 덱 DB ----------------
   전적검색 랭커 19,438판을 [승리 팀 4명][패배 팀 4명] = 16글자(2글자 36진수/영웅)로 내장.
   지금 상대 픽과 패배 팀이 겹치는 판을 찾아, 그 판들에서 승리 팀이 실제로 쓴 카드를 센다.
   · 상대 2명 이상 겹치는 판이 3판 이상이면 그 판들(lvl 2), 아니면 1명 겹치는 판(lvl 1)을 쓴다.
   · 승리 팀이 내가 이미 뽑은 픽과 겹치는 판(비슷한 내 덱)은 가중치를 더 준다. */
const B36 = '0123456789abcdefghijklmnopqrstuvwxyz';
function mkMDB(idname){
  const el = document.getElementById(idname); if(!el) return null;
  let o; try{ o = JSON.parse(el.textContent); }catch(e){ return null; }
  if(!o || !o.codes || !o.rows) return null;
  const BV = {}; for(let i=0;i<36;i++) BV[B36.charAt(i)] = i;
  const codes = o.codes.split(',');
  const rows = o.rows, n = Math.floor(rows.length/16);
  const IDX = {}; codes.forEach(function(c,i){ IDX[c]=i; });
  const W = new Uint16Array(n*4), L = new Uint16Array(n*4);
  const dec = function(p){ return (BV[rows.charAt(p)]||0)*36 + (BV[rows.charAt(p+1)]||0); };
  for(let m=0;m<n;m++){
    const b=m*16;
    for(let k=0;k<4;k++){ W[m*4+k]=dec(b+k*2); L[m*4+k]=dec(b+8+k*2); }
  }
  const LOS = {};
  for(let m=0;m<n;m++){
    for(let k=0;k<4;k++){
      const c = codes[L[m*4+k]]; if(!c) continue;
      (LOS[c] || (LOS[c]=[])).push(m);
    }
  }
  /* v4.13 : 전체 승리 덱에서의 점유율(기준선) — 유사 상대 덱 점유율과 비교해 '리프트'를 낸다.
     전역 픽률이 높다는 이유만으로 어떤 상대에게나 '실전 최다 픽'으로 올라가던 편향 교정용. */
  const WINN = {}, WSH = {}, WIN = {};
  for(let m=0;m<n;m++){
    for(let k=0;k<4;k++){
      const c = codes[W[m*4+k]]; if(!c) continue;
      WINN[c]=(WINN[c]||0)+1;
      (WIN[c] || (WIN[c]=[])).push(m);
    }
  }
  Object.keys(WINN).forEach(function(c){ WSH[c] = n ? WINN[c]/n : 0; });
  return {n:n, codes:codes, idx:IDX, W:W, L:L, LOS:LOS, WIN:WIN, WINN:WINN, WSH:WSH, built:(o.built||'')};
}
const MDB = mkMDB('match-db');          // 기본 19,438판 (11/23 이전 수집분)
const RMDB = mkMDB('recent-db');        // v4.26 : 최근 8,787판(11/26~28)
/* ══ v4.32 : 두 실전 표를 '조회 시점 합산' — 조합 범위를 28,225판으로 ═══════════════
   사용자 지시(2026-12-04) : "더 많은 조합 범위로 넓혀도 좋을 것 같아 최근판도 좋지만" ·
                              "최신랭커도 좋은데 조합면에서 이긴 조합이 아주 많이 있다면 그것도 반영".
   · MDB(2026-11-23 00:46 수집)와 RMDB(11/26~28)는 기간이 겹치지 않고, 16글자 판 문자열
     전수 대조에서 동일 판 0건 → 그대로 더해도 중복이 없다(19,438 + 8,787 = 28,225판).
   · 내장 JSON 블록 두 개는 그대로 둔다(HTML 용량·로딩 변화 없음) — JS 조회에서만 합산한다.
   · 승리 팀(W) 기준 유지 : '이 조합으로 이겼다'는 근거(caseDraft)와 추천 조합 매칭은
     승리 팀에서만 센다. 패배 팀(L)은 '상대가 진 판'을 찾는 색인으로만 쓴다(h2h 분모). */
const DBS = [MDB, RMDB].filter(function(d){ return !!d; });
function dbHas(D, c){ return !!D && D.idx[c] !== undefined; }
function dbFor(codes){
  if(!RMDB) return MDB;
  for(let i=0;i<(codes||[]).length;i++){ if(codes[i] && MDB && MDB.idx[codes[i]]===undefined) return RMDB; }
  return MDB;
}
/* ══ v4.35 : 일일 실전 지표 — 월간 공식 통계표 대신 매일 쌓이는 실전 표 ══════════
   사용자 지시(2026-12-04) : "다 반영해줘 월간 통계표가 아니라 매일 단위로 봐야지 않아? 매일 업뎃 중이잖아"
   · 지금까지 픽률·승률은 meta-data.stats(마스터·챔피언·레전드 월간 표)를 썼고, 그 표가 비어 있는
     신캐(바니걸 메이드 세실리아 c5002 = [0,50,0,999])는 추천 가중치에서 사실상 0으로 빠졌다.
   · 이제 매일 23시 갱신되는 recent-db(RMDB)와 match-db(MDB)의 실제 픽/승리를 그 자리에서 센다.
       DST.t[c] = {rp, rw : recent-db 픽 수·승 수, bp, bw : match-db 픽 수·승 수}
       픽률(%) = 픽 수 / (2 × 판수) — 판마다 양 팀이 8칸을 채우므로 '팀 한 칸' 기준
       승률(%) = 승 수 / 픽 수 (표본 90판으로 50% 수축 — 실전 표는 50%가 기준선)
   · 표본이 최근 창에서 얇으면 누적 창으로 내려가고, 둘 다 없을 때만 공식 표를 쓴다(value()).
   · 밴·프리밴은 두 표에 남지 않으므로 기존 실제 소스(match-data rbn · 공식 ban · preBanPct)를 유지한다.
   ═══════════════════════════════════════════════════════════════════ */
const DST = (function(){
  const t = {}; let rn = 0, bn = 0;
  const get = function(c){ return t[c] || (t[c] = {rp:0, rw:0, bp:0, bw:0}); };
  if(RMDB){
    rn = RMDB.n;
    Object.keys(RMDB.WINN||{}).forEach(function(c){ const x=get(c); x.rp += RMDB.WINN[c]; x.rw += RMDB.WINN[c]; });
    Object.keys(RMDB.LOS||{}).forEach(function(c){ get(c).rp += (RMDB.LOS[c]||[]).length; });
  }
  if(MDB){
    bn = MDB.n;
    Object.keys(MDB.WINN||{}).forEach(function(c){ const x=get(c); x.bp += MDB.WINN[c]; x.bw += MDB.WINN[c]; });
    Object.keys(MDB.LOS||{}).forEach(function(c){ get(c).bp += (MDB.LOS[c]||[]).length; });
  }
  return {t:t, rn:rn, bn:bn, built:(RMDB&&RMDB.built)||(MDB&&MDB.built)||''};
})();
const DST_MIN_PICK = 12;   /* 최근 창 픽 12회 미만은 잡음 — 누적 창으로 내려간다 */
const DST_MIN_WIN  = 25;   /* 승률은 픽 25회부터 */
function dstOf(code){ return (code && DST.t[code]) || null; }
/* 픽률 한 칸 — 최근 창(daily-data) → 3일 창(recent-data) → 최근(recent-db) → 누적(match-db) */
function dstPick(code){
  const d = ddPick(code); if(d) return d;
  const p = postPick(code); if(p) return p;
  const r = dstOf(code); if(!r) return null;
  if(r.rp >= DST_MIN_PICK && DST.rn) return {pct:100*r.rp/(2*DST.rn), n:r.rp, src:'recent'};
  if(r.bp >= DST_MIN_PICK && DST.bn) return {pct:100*r.bp/(2*DST.bn), n:r.bp, src:'base'};
  if(r.rp && DST.rn) return {pct:100*r.rp/(2*DST.rn), n:r.rp, src:'recent'};
  if(r.bp && DST.bn) return {pct:100*r.bp/(2*DST.bn), n:r.bp, src:'base'};
  return null;
}
function dstWin(code){
  const d = ddWin(code); if(d) return d;
  const p = postWin(code); if(p) return p;
  const r = dstOf(code); if(!r) return null;
  if(r.rp >= DST_MIN_WIN) return {pct:shrink(r.rw,r.rp,90), n:r.rp, src:'recent'};
  if(r.bp >= DST_MIN_WIN) return {pct:shrink(r.bw,r.bp,90), n:r.bp, src:'base'};
  if(r.rp >= 6) return {pct:shrink(r.rw,r.rp,90), n:r.rp, src:'recent'};
  return null;
}
/* 두 표 합산 — 카드 상세·근거 줄 */
function dstAll(code){
  const d = dstOf(code); if(!d) return null;
  const n = DST.rn + DST.bn, p = d.rp + d.bp, w = d.rw + d.bw;
  if(!n) return null;
  return {pun:p, puw:w, n:n, pick:n? 100*p/(2*n) : 0, win:(p>=DST_MIN_WIN ? shrink(w,p,90) : null)};
}
const DST_DB = (MDB?MDB.n:0) + (RMDB?RMDB.n:0);
/* ══ v4.35 : daily-data — 최근 창(기본 7일)의 픽순서·밴·프리밴 ══════════════════
   매일 23시 `epic7_rta_recent_update.py` 가 recent-db 와 함께 다시 쓴다.
   픽률·승률은 DST(recent-db+match-db)가, 밴·픽순서는 이 블록이 일일 소스다.
   · h[c] = match-data 와 같은 압축 배열
     [n,w,bn,bnw][on5][ow5][ob5][fpn,fpw,pun,puw][rpun,rpuw,rbn,rfpn,rfpw][ron5][row5][rn,rw]
   · 밴은 판당 2회(양 팀이 하나씩)라 합계 = 2×판수 — 밴율(%) = rbn / rn
   ═══════════════════════════════════════════════════════════════════ */
const DDAY = (function(){ try{ return JSON.parse(document.getElementById('daily-data').textContent); }catch(e){ return null; } })();
function ddOf(code){ return (DDAY && DDAY.h && code) ? (DDAY.h[code] || null) : null; }
function ddBan(code){
  const a = ddOf(code); if(!a) return null;
  const n = a[38]||0, bn = a[25]||0;
  if(n < 200 || bn < 25) return null;          /* 표본이 얇으면 기존 소스로 */
  return {pct:100*bn/n, n:n, bn:bn, from:(DDAY&&DDAY.from)||'', to:(DDAY&&DDAY.to)||''};
}
const DDP_MIN_N = 300;   /* daily-data 창이 이보다 작으면 잡음 — 3일 창(recent-data)·최근 표로 */
const DDP = (DDAY && DDAY.h && DDAY.n >= DDP_MIN_N) ? {n:DDAY.n, h:DDAY.h, from:DDAY.from||'', to:DDAY.to||''} : null;
function ddPick(code){
  if(!DDP) return null;
  const a = DDP.h[code]; if(!a) return null;
  const pun = a[21]||0;
  if(pun < DST_MIN_PICK) return null;
  return {pct:100*pun/(2*DDP.n), n:pun, src:'day'};
}
function ddWin(code){
  if(!DDP) return null;
  const a = DDP.h[code]; if(!a) return null;
  const pun = a[21]||0, puw = a[22]||0;
  if(pun < DST_MIN_WIN) return null;
  return {pct:shrink(puw,pun,90), n:pun, src:'day'};
}
/* recent-data 의 3일 창(post 11/26~28) — daily-data 가 없을 때의 최신 레이어 */
function postPick(code){
  if(!RCN || !RCN.p || !RCN.post_n) return null;
  const a = RCN.p[code]; if(!a) return null;
  const pun = a[0]||0;
  if(pun < DST_MIN_PICK) return null;
  return {pct:100*pun/(2*RCN.post_n), n:pun, src:'post'};
}
function postWin(code){
  if(!RCN || !RCN.p) return null;
  const a = RCN.p[code]; if(!a) return null;
  const pun = a[0]||0, puw = a[1]||0;
  if(pun < DST_MIN_WIN) return null;
  return {pct:shrink(puw,pun,90), n:pun, src:'post'};
}
function srcLabel(src){
  if(src==='day') return '최근 '+((DDP&&DDP.n)||0).toLocaleString()+'판';
  if(src==='post') return '최근 3일 '+((RCN&&RCN.post_n)||0).toLocaleString()+'판';
  if(src==='recent') return '최근 '+DST.rn.toLocaleString()+'판';
  return '누적 '+DST.bn.toLocaleString()+'판';
}
/* ══ v4.38 : 프리밴 가용률 — 프리밴에 거의 매 판 잘리는 카드는 등장·픽 횟수가 구조적으로 깎혀
   '픽률·픽순서' 축에서 손해를 본다. 2026-12-05 01:25 선픽 판에서 리제트(c2186)가
   천칭의 주인(c6005)보다 1픽 추천에서 12.5점 뒤진 원인이 정확히 이 물량 차이였습니다.
   · 리제트 : 선픽 팀 프리밴 18.5% · 후픽 팀 84.7% → 살아 있는 판 ≈ 12.4%
              실제 754판 창 등장 50판(6.6%) · 픽 41회(2.7%) · 1픽 점유 7.2%
   · 천칭의 주인 : 29.7% · 37.2% → 살아 있는 판 ≈ 44.1% · 1픽 점유 23.9%(1위)
   프리밴은 영웅당 판마다 최대 2회(양 팀)이므로 살아 있을 확률 = (1−선픽 팀)×(1−후픽 팀)로 두고,
   픽률·자리 점유를 이 값으로 나눠 '살아 있을 때 실제로 쓰이는가'로 되돌린다(0.10 하한). */
function pbAvail(code){
  const h = H[code]; if(!h) return 1;
  const pf = preBanPct(h, 'first')/100, ps = preBanPct(h, 'second')/100;
  const a = (1 - pf) * (1 - ps);
  const d = ddOf(code);
  const app = (DDP && d) ? (d[0]||0)/DDP.n : 0;         /* 754판 창의 등장 판 비율(밴 포함) */
  return Math.max(0.10, Math.min(1, Math.max(a, app)));
}
function pbAvailScale(code){ const a = pbAvail(code); return a >= 0.999 ? 1 : 1/a; }
/* ══ v4.38 : 카운터 표 vs 실전 — 표에 '카운터'로 적혀 있어도 실제 맞대결이 48% 미만이면
   카운터 가산을 그 비율만큼만 준다. 메이린(c1191)은 바니걸 마피아 유피네의 1순위 카운터로
   적혀 있지만 실전 35.0%(277판), 리제트 44.8%(531판)로 지고 있었는데 +6.5·+3.8을 받아
   4픽 1위(40.3)가 됐습니다. 표본 120판 이상만 판정합니다(muWR = 두 표 합산 실전 맞대결). */
const CTR_REAL_MIN_N = 120, CTR_REAL_FULL = 48, CTR_REAL_ZERO = 40;
function ctrRealScale(code, enemy){
  let q = null; try{ q = muWR(code, enemy); }catch(e){ q = null; }
  if(!q || !(q.n >= CTR_REAL_MIN_N)) return 1;
  if(q.wr >= CTR_REAL_FULL) return 1;
  if(q.wr <= CTR_REAL_ZERO) return 0;
  return (q.wr - CTR_REAL_ZERO)/(CTR_REAL_FULL - CTR_REAL_ZERO);
}
/* v4.38 : 내 픽이 이 상대 카드에게 실제로 몇 명이나 열세인가 — 최종 밴 우선순위 */
function teamWideWeak(code){
  let n = 0, sum = 0;
  mineState().forEach(function(m){
    if(!m || m === code) return;
    const q = muWR(m, code);
    if(!q || q.n < 25) return;
    if(q.wr <= 45){ n++; sum += q.wr; }
  });
  return {n:n, avg:n ? sum/n : 50};
}
/* 두 표의 기준선(승리 팀 점유율)을 판수 가중으로 합친 값 — caseDraft 의 사전분포 */
let WSHM = null;
function mergedShare(){
  if(WSHM) return WSHM;
  const out = {}; let n = 0;
  DBS.forEach(function(D){ n += D.n; });
  DBS.forEach(function(D){
    Object.keys(D.WINN||{}).forEach(function(c){ out[c] = (out[c]||0) + D.WINN[c]; });
  });
  if(n){ Object.keys(out).forEach(function(c){ out[c] = out[c]/n; }); }
  WSHM = out; return out;
}
/* ── v4.17 : 실전 팀 대결 지표 (19,438판) ─────────────────────────────
   MU(상호 매치업)는 랭커 표본 평균이 57.9%로 부풀어 있어, 그대로 쓰면 어떤 조합이든
   50% 위로 나온다. 그래서 실제 승리 팀/패배 팀을 그대로 세는 두 지표를 함께 쓴다.
   · h2hPair(m,f) : 내 영웅 m의 팀이 상대 영웅 f의 팀을 이긴 판 / 진 판(실전 맞대결)
   · coPair(a,b)  : 두 영웅이 같은 팀으로 함께 뽑혔을 때 이긴 판 / 진 판(조합 동반 승률)
   둘 다 '50%'가 자연 기준선이라 유불리가 50% 중심으로 정확히 잡힌다. */
const INTER = function(A, B){
  if(!A || !B) return 0;
  let i=0, j=0, c=0;
  while(i<A.length && j<B.length){
    const a=A[i], b=B[j];
    if(a===b){ c++; i++; j++; }
    else if(a<b) i++; else j++;
  }
  return c;
};
const H2HC = {}, COWC = {};
/* v4.32 : 두 표 합산 조회 — 한쪽 표에만 있는 영웅은 그 표의 몫만 더한다 */
function h2hPair(m, f){
  if(!DBS.length) return null;
  const k = m+'|'+f;
  if(H2HC[k]) return H2HC[k];
  let w = 0, l = 0, used = 0;
  for(let i=0;i<DBS.length;i++){
    const D = DBS[i];
    if(!dbHas(D,m) || !dbHas(D,f)) continue;
    w += INTER(D.WIN[m], D.LOS[f]);
    l += INTER(D.LOS[m], D.WIN[f]);
    used++;
  }
  if(!used) return H2HC[k] = {w:0, l:0, n:0, dbs:0};
  return H2HC[k] = {w:w, l:l, n:w+l, dbs:used};
}
function coPair(a, b){
  if(!DBS.length || !a || !b || a===b) return null;
  const k = a<b ? a+'|'+b : b+'|'+a;
  if(COWC[k]) return COWC[k];
  let w = 0, l = 0, used = 0;
  for(let i=0;i<DBS.length;i++){
    const D = DBS[i];
    if(!dbHas(D,a) || !dbHas(D,b)) continue;
    w += INTER(D.WIN[a], D.WIN[b]);
    l += INTER(D.LOS[a], D.LOS[b]);
    used++;
  }
  if(!used) return COWC[k] = {w:0, l:0, n:0, dbs:0};
  return COWC[k] = {w:w, l:l, n:w+l, dbs:used};
}
/* 조합(2~5명) 동반 승률 — 쌍별 실전 승률을 표본(min(80,n))으로 가중 평균, 표본은 50%로 수축 */
function coWinRate(team, minN){
  minN = minN || 20;
  const t = (team||[]).filter(Boolean);
  if(t.length < 2) return null;
  let sw=0, sn=0, win=0, tot=0, pairs=0;
  for(let i=0;i<t.length;i++){
    for(let j=i+1;j<t.length;j++){
      const c = coPair(t[i], t[j]); if(!c || c.n < minN) continue;
      const wr = 100*(c.w + 8)/(c.n + 16);
      const w = Math.min(80, c.n);
      sw += wr*w; sn += w; win += c.w; tot += c.n; pairs++;
    }
  }
  if(!sn) return null;
  return {wr:sw/sn, n:sn, w:win, tot:tot, pairs:pairs};
}
/* 내 팀 vs 상대 팀 실제 맞대결 — 쌍별 실전 승률을 표본으로 가중 평균 */
function h2hAvg(mine, foe){
  let sw=0, sn=0, win=0, lose=0;
  for(let i=0;i<(mine||[]).length;i++){
    for(let j=0;j<(foe||[]).length;j++){
      const c = h2hPair(mine[i], foe[j]); if(!c || c.n < 20) continue;
      const wr = 100*(c.w + 8)/(c.n + 16);
      const w = Math.min(80, c.n);
      sw += wr*w; sn += w; win += c.w; lose += c.l;
    }
  }
  if(!sn) return null;
  return {wr:sw/sn, n:sn, w:win, l:lose};
}
/* ── v4.22 : 전체 19,438판 기준 기여 지표 ─────────────────────────────
   프리밴·최종 밴·브리핑이 '내 개인 전적' 없이 쓰는 객관 신호.
   · winLift(code)      : 그 카드가 승리 팀에 나온 비율 / 패배 팀에 나온 비율
   · pickWin(code)      : 그 카드가 뽑힌 팀이 이긴 비율(전체 실전 픽 승률)
   · teamContrib(code, T): 그 카드를 뺐을 때 조합 T의 동반 승률이 떨어지는 폭(Δ%p)
   · winAdd(code)       : 이 카드까지 채운 내 팀이 지금 상대 픽을 이기는 실전 승률 */
function winLift(code){
  if(!MDB || !MDB.WINN) return null;
  let _D = MDB, w = MDB.WINN[code] || 0, l = (MDB.LOS[code] || []).length;
  if(w + l < 60 && RMDB && RMDB.WINN){        /* v4.26 : 기본 표에 없는 신캐는 최근 표로 */
    const w2 = RMDB.WINN[code] || 0, l2 = (RMDB.LOS[code] || []).length;
    if(w2 + l2 > w + l){ _D = RMDB; w = w2; l = l2; }
  }
  if(w + l < 60) return null;
  return {w:w, l:l, lift:(w+1)/(l+1), share:100*w/_D.n};
}
function pickWin(code){
  const m = H[code] && H[code].m;
  if(!m || !(m.pun >= 40)){
    /* v4.26 : 기본 19,438판에 없던 카드는 최근 실전(8,787판) 픽 승률로 대신한다 */
    const rc = recentOf(code);
    if(rc && rc.pun >= 40) return {wr:rc.wr, n:rc.pun, recent:1};
    return null;
  }
  return {wr:100*m.puw/m.pun, n:m.pun};
}
function teamContrib(code, team){
  const t = (team||[]).filter(function(c){ return !!H[c]; });
  if(t.length < 3 || t.indexOf(code) < 0) return null;
  const full = coWinRate(t);
  const rest = coWinRate(t.filter(function(c){ return c!==code; }));
  if(!full || !rest) return null;
  /* 표본이 얇은 조합은 기여 폭을 그만큼 줄여 과대 해석을 막는다 */
  return {drop:(full.wr - rest.wr)*Math.min(1, full.n/300), full:full.wr, rest:rest.wr, n:full.n};
}
function winAdd(code){
  const mine = mineState().filter(Boolean).concat(code ? [code] : []);
  const foe = enemiesState();
  if(!foe.length || mine.length < 2) return null;
  const hv = h2hAvg(mine, foe);
  const mc = coWinRate(mine);
  let p = null, n = 0;
  if(hv){ p = hv.wr; n += hv.n; }
  if(mc){
    const cv = 50 + Math.max(-6, Math.min(6, mc.wr - 50));
    p = (p==null) ? cv : 0.72*p + 0.28*cv;
    n += mc.n;
  }
  if(p==null) return null;
  return {p:p, n:n, h:hv?hv.wr:null, co:mc?mc.wr:null};
}
let CASEKEY='', CASE=null;
/* ---------------- v4.17 : '이긴 덱' 기준 + 이 판의 프리밴 환경 + 내 조합·상대 조합 동시 반영 ----------------
   사용자 지시(전투 #92547414) : "나와 상대 프리밴과 상대 픽에 따른 내 추천픽 그리고 상대 조합과
   내 조합 모두 고려해서 승리 덱을 추천해줘야해"
   · 이 판의 프리밴(myPre+oppPre) 영웅이 승리 팀(W)이나 패배 팀(L)에 있는 과거 판은 이 판의 환경이 아니다.
     그런 판을 빼고 센다 — 프리밴을 지킨 표본이 3판 미만일 때만 필터를 풀고 최소 폴백(conf 감점).
   · 내가 이미 뽑은 픽이 그 판의 승리 팀에 있으면 훨씬 무겁게(1명당 +0.9, 내 픽 전원이면 +1.2),
     내 픽이 패배 팀에 섞여 있는 판은 '내 조합으로 이긴 판'이 아니므로 0.5배까지 깎는다.
   · 내 픽 전원이 승리 팀에 있는 판은 따로 모아 '내 조합 동반 점유율'(shareAll)로 한 번 더 반영한다.
   · CASEKEY에 프리밴과 선픽/후픽을 넣어 프리밴이 바뀌면 캐시가 꼬이지 않게 한다. */
function caseDraft(){
  if(!DBS.length) return null;
  /* v4.32 : 기본 19,438판 + 최근 8,787판을 함께 상대한다(합계 28,225판).
     표마다 판 인덱스가 달라 '표번호:판번호' 로 키를 묶고, 센 것은 두 표 모두 '승리 팀(W)' 뿐이다.
     (패배 팀은 '상대가 진 판'을 찾는 LOS 색인으로만 쓴다 — 추천 조합 근거는 승리 팀에서만) */
  const foe = enemiesState().filter(function(c){ return !!H[c]; });
  if(!foe.length) return null;
  const mine = mineState().filter(function(c){ return !!H[c]; });
  /* 양 팀이 같은 영웅을 프리밴할 수 있으므로 중복을 지운다(프리밴 영웅 집합이 기준) */
  const pre = (S.myPre||[]).concat(S.oppPre||[]).filter(function(c,i,a){ return c && a.indexOf(c)===i; });
  const key = foe.join(',')+'#'+mine.join(',')+'#p:'+pre.slice().sort().join(',')+'#'+(S.first||'me')+'#'+DBS.length;
  if(CASEKEY===key) return CASE;
  CASEKEY=key; CASE=null;
  /* 이 판의 프리밴 영웅이 나온 과거 판 표시 */
  const pbSet = {}; pre.forEach(function(c){ pbSet[c]=1; });
  const pbHit = {};
  const conflict = function(di, m){
    const kk = di+':'+m;
    if(kk in pbHit) return pbHit[kk];
    const D = DBS[di];
    let bad = false;
    for(let j=0;j<4 && !bad;j++){
      const c1 = D.codes[D.W[m*4+j]], c2 = D.codes[D.L[m*4+j]];
      if((c1 && pbSet[c1]) || (c2 && pbSet[c2])) bad = true;
    }
    return pbHit[kk] = bad;
  };
  const hits = {}, hitsPB = {};
  for(let di=0;di<DBS.length;di++){
    const D = DBS[di];
    for(let i=0;i<foe.length;i++){
      if(!dbHas(D, foe[i])) continue;
      const lst = D.LOS[foe[i]]; if(!lst) continue;
      for(let j=0;j<lst.length;j++){
        const kk = di+':'+lst[j];
        hits[kk]=(hits[kk]||0)+1;
        if(!pre.length || !conflict(di, lst[j])) hitsPB[kk]=(hitsPB[kk]||0)+1;
      }
    }
  }
  /* 상대 몇 명이 겹치는 판을 쓸지 — 그 단계 판이 3판 이상이어야 한다 */
  const level = function(HM){
    let mx=0; const lvl={};
    for(const k in HM){ const v=HM[k]; if(v>mx) mx=v; lvl[v]=(lvl[v]||0)+1; }
    if(!mx) return null;
    let sel = Math.min(foe.length, mx);
    while(sel > 1 && (lvl[sel]||0) < 3 && (lvl[sel]||0)+(lvl[sel-1]||0) < 3) sel--;
    let SN = 0;
    for(const k in HM){ if(HM[k] >= sel) SN++; }
    return {sel:sel, SN:SN, lvl:lvl};
  };
  let use = pre.length ? level(hitsPB) : null, relaxed = 0;
  if(!use || use.SN < 3){ use = level(hits); relaxed = pre.length ? 1 : 0; }   // 최소 폴백
  if(!use || !use.SN) return null;
  const sel = use.sel, SN = use.SN, HM = relaxed ? hits : hitsPB;
  /* 프리밴 때문에 뺀 판 수(표시용) */
  let pbDrop = 0;
  if(pre.length && !relaxed){
    let all = 0, keep = 0;
    for(const k in hits){
      if(hits[k] < sel) continue;
      all++;
      if((hitsPB[k]||0) >= sel) keep++;
    }
    pbDrop = all - keep;
  }
  const list = [];
  for(const k in HM){ const ov=HM[k]; if(ov >= sel || (sel>1 && ov === sel-1)) list.push({k:k, ov:ov}); }
  const weakW = (SN < 8) ? 0.42 : 0;            // v4.19 : 소표본이면 한 단계 넓은 모집단을 조금 섞는다
  const mineSet = {}; mine.forEach(function(c){ mineSet[c]=1; });
  const allMine = mine.length >= 2;
  const cntw = {}, raw = {}, cntAll = {};
  let WT = 0, WTA = 0, stN = 0;
  for(let i=0;i<list.length;i++){
    const x = list[i];
    const sp = x.k.split(':'); const D = DBS[+sp[0]]; const m = +sp[1];
    if(!D) continue;
    if(x.ov < sel && !weakW) continue;
    let moW=0, moL=0;
    for(let j=0;j<4;j++){
      const cw = D.codes[D.W[m*4+j]], cl = D.codes[D.L[m*4+j]];
      if(cw && mineSet[cw]) moW++;
      if(cl && mineSet[cl]) moL++;
    }
    const allW = allMine && moW === mine.length;
    /* v4.22 : 내 픽 전원이 승리 팀 + 상대 픽 전원이 패배 팀인 판(둘 다 만족)을 1순위 근거로 —
       '이 상대를 이긴 덱'이면서 '내 조합을 그대로 이어간 덱'에 가장 큰 가중을 준다. */
    const both = allW && x.ov >= foe.length;
    if(both) stN++;
    /* v4.22 : 상대 몇 명이 겹치는 판인지(커버리지)를 연속 가중 — 상대 전원까지 겹칠수록 이긴 덱의 근거가 강하다.
       5픽에서는 '내 3장 + 상대 4장 전원 일치' 판이 표본에 거의 없어(엄격 조건) 완만한 가중으로 둔다. */
    const wt = (x.ov >= sel ? 1 : weakW)
             * (1 + 0.9*moW + (allW ? 1.2 : 0) + (both ? 1.2 : 0))
             * (moL ? Math.max(0.45, 1 - 0.22*moL) : 1);
    WT += wt;
    if(allW) WTA += wt;
    for(let j=0;j<4;j++){
      const c=D.codes[D.W[m*4+j]]; if(!c) continue;
      cntw[c]=(cntw[c]||0)+wt;
      if(allW) cntAll[c]=(cntAll[c]||0)+wt;
      if(x.ov >= sel) raw[c]=(raw[c]||0)+1;
    }
  }
  if(!WT) return null;
  /* v4.19 : 소표본 완화 — 일치 판수가 적으면 전체 픽 점유율(사전분포) 쪽으로 강하게 당긴다.
     예전에는 K0=4 고정이라 '4판 중 2회(50%)' 같은 우연 승리가 점유율 27%·리프트 3.0 으로 튀어
     소표본 특정 픽(카웨릭)이 1위로 쏠렸다(전투 #92552529 5픽 n=4).
     → 내 픽 동반 가중으로 WT가 커져도 표본 수는 판 단위(SN)로 세는 베이즈 사후평균을 쓴다. */
  const K0 = 4 + 15*Math.max(0, 1 - SN/16);      // SN 4 → 15.3 · SN 8 → 11.5 · SN 16+ → 4
  /* v4.32 : 사전분포는 두 표의 '승리 팀 점유율'을 판수 가중으로 합친 값 */
  const WSH = mergedShare();
  const share = {}, lift = {}, shareAll = {};
  const useAll = WTA >= 3;                      // 내 픽 전원 동반 판이 3판 이상일 때만
  Object.keys(WSH).forEach(function(c){
    const b0 = WSH[c] || 0;
    const obs = (cntw[c]||0) / WT;               // 가중 점유율(판당)
    const p = (obs*SN + K0*b0) / (SN + K0);
    share[c] = p;
    lift[c] = b0 > 0.004 ? Math.max(0.2, Math.min(3.0, p/b0)) : 1.0;
    if(useAll) shareAll[c] = (((cntAll[c]||0)/(WTA||1))*SN + K0*b0) / (SN + K0);
  });
  const order = Object.keys(raw).sort(function(a,b){ return raw[b]-raw[a]; });
  /* 근거 스트립은 '지금 고를 수 있는 카드'만 — 내 픽·프리밴은 제외 */
  const hide = {};
  (S.myPre||[]).concat(S.oppPre||[]).forEach(function(c){ if(c) hide[c]=1; });
  mine.forEach(function(c){ hide[c]=1; });
  const topPick = order.filter(function(c){ return !hide[c] && H[c]; }).slice(0,4);
  const conf = Math.min(1, 0.28 + SN/16) * (relaxed ? 0.85 : 1);   // v4.19 : SN 4 → 0.53 · SN 12+ → 1
  CASE = {n:SN, w:WT, wAll:WTA, strictN:stN, strict:stN>=3, cnt:cntw, cntRaw:raw, share:share, lift:lift,
          shareAll:useAll ? shareAll : null, lvl:sel, conf:conf, weak:weakW,
          cover:(foe.length ? Math.min(1, sel/foe.length) : 1),
          loose:(!!relaxed || stN === 0 || (foe.length ? sel < foe.length : false)),
          relaxed:relaxed, pbDrop:pbDrop, pre:pre.slice(), mine:mine.slice(), top:topPick,
          foe:foe.slice(), built:(MDB? MDB.built : ''), dbs:DBS.length};
  return CASE;
}
/* ══ v4.39 : 느슨한 폴백 소표본 상한 ══════════════════════════════════════════
   2026-12-05 16:42 4픽 : 상대 4명이 겹치는 판이 3판 미만이라 '상대 3명 일치' 59판 폴백으로
   넘어갔고, 그중 5판만 나온 후미르가 case 21.35로 1위(42.89)가 됐다. 5픽에서도 5판짜리
   리디카가 case 15.77로 1위(32.40)였다. 그 판들에서 5회 선택된 카드는 '이 상대를 이긴 덱'의
   근거가 아니라 인기 카드의 빈도일 수 있다.
   → 엄격 일치(strictN>=1)가 없거나 상대 전원이 안 겹치는 폴백에서는, 그 카드가 이긴 덱에서
     실제로 몇 번 쓰였는지(cntRaw)만큼만 상한을 연다: 5판 6.1 · 9판 16.7 · 16판 34.
     상대 커버리지(lvl/상대 수)가 낮으면 한 단계 더 조인다. 34 = caseScoreOf 최대치. */
function caseSampleCap(code, cs){
  if(!cs) return 0;
  const raw = (cs.cntRaw && cs.cntRaw[code]) || 0;
  const cover = (cs.cover != null) ? cs.cover
    : ((cs.foe && cs.foe.length) ? Math.min(1, (cs.lvl||1)/cs.foe.length) : 1);
  const strictN = cs.strictN || 0;
  const loose = !!cs.loose || !!cs.relaxed || strictN === 0 || cover < 0.999;
  if(!loose) return 34;
  /* 표본 자체가 작은 경우(12판 미만)는 v4.19부터 nDamp·conf·obsDamp 가 이미 깎는다 —
     여기서는 '판은 많은데 그 카드가 몇 번뿐'인 빈도 착시(5/59)만 잡는다. */
  if((cs.n||0) < 12) return 34;
  /* 이긴 덱에서 그 카드가 실제로 쓰인 횟수만큼만 상한을 연다 : 5번 9.9 · 9번 20.4 · 14번 이상 전액(34).
     (인기 카드여도 이 상대를 이긴 59판 중 5번이면 우연인지 알 수 없다 — 상한은 표본 두께만 본다.) */
  const cap = 34 * Math.pow(Math.min(1, raw/14), 1.2);
  return Math.max(0, Math.min(34, Math.round(cap*100)/100));
}
/* v4.16 : 이 카드가 '지금 상대를 이긴 실전 덱'에서 얼마나 강한 근거인가 — -8 ~ +32 */
function caseScoreOf(code, cs){
  if(!cs) return 0;
  let p = (cs.share[code] !== undefined) ? cs.share[code] : 0;
  /* v4.17 : 내가 이미 뽑은 픽을 그대로 함께 쓴 승리 덱에서의 점유율을 섞는다 —
     '상대를 이긴 덱' + '내 조합을 이어가는 덱' 조건을 동시에 만족하는 카드가 먼저 온다. */
  if(cs.shareAll && cs.shareAll[code] !== undefined) p = 0.66*p + 0.34*cs.shareAll[code];
  const lf0 = cs.lift[code] || 1;
  const freq = Math.pow(Math.min(1, p/0.40), 0.75);          // 점유율: 그 상대를 이긴 덱의 40%를 만점 기준
  const lf   = Math.max(0, Math.min(1, (lf0-0.75)/1.45));     // 리프트 0.75 → 0, 2.2 이상 → 1
  const tiny = Math.min(1, p/0.06);                          // 1~2판짜리 저빈도 픽의 리프트 과대평가 억제
  /* v4.19 : 고른 판수(SN)와 그 카드의 등장 횟수가 적으면 근거 자체를 깎는다 —
     '4판 중 1~2판'으로 추천 1위가 되지 않게(전투 #92552529 5픽). */
  const nDamp = Math.min(1, 0.40 + cs.n/14);                 // n=4 → 0.69 · n=9 → 1
  const obsN = (cs.cntRaw[code]||0);
  const obsDamp = (cs.n >= 12 || obsN >= 3) ? 1 : (0.62 + 0.12*obsN);   // 1판 0.74 · 2판 0.86
  let v = 30*cs.conf*nDamp*obsDamp*(0.62*freq + 0.38*lf*tiny);
  /* v4.32 : '이긴 조합이 아주 많이 있다면' 그 근거를 더 키운다 — 두 표 합산으로 표본이
     두꺼워진 카드(상대를 이긴 40판 이상 + 그 판들에서 6회 이상 채택)는 최대 +22%.
     반대로 1~2판짜리 소표본은 위 nDamp·obsDamp 가 그대로 깎는다. */
  const evN = Math.min(1, (cs.n||0)/40);
  const evHit = Math.max(0, Math.min(1, (obsN-2)/4));
  const evBoost = 1 + 0.22*evN*evHit;
  v *= evBoost;
  if(!(cs.cntRaw[code]||0) && (cs.cnt[code]||0) < 0.6 && cs.n >= 6){
    /* 유사 상대를 이긴 덱에 한 번도 없는 카드 — 이 상대에게는 이긴 조합이 아니다 */
    v = -(3.0 + Math.min(5.0, cs.n/8))*cs.conf*nDamp;
  } else if(p > 0 && p < 0.035){
    v = Math.min(v, 4.0*cs.conf) - 2.0;                      // 1~2판만 나온 카드
  }
  return Math.max(-9, Math.min(34, v));
}
/* ════ v4.32 : '이긴 덱' 근거의 신뢰 게이트 — 실제 맞대결과 모순되면 깎는다 ════
   2026-12-04 01:47 패배 : 리안나 루시엘라는 조향사 비브리스의 공식 하드 카운터 대상인데
   (실제 맞대결 2,314판 46.6%), '조향사를 이긴 덱의 30%가 리루를 썼다'는 빈도 근거로 2픽 1위였습니다.
   그 승리 덱들은 리루가 아니라 다른 카드로 이긴 판입니다 — 인기 카드의 빈도를 '카운터'로 오독한 것.
   → 상대 공식 하드 카운터가 나를 지목했고 내가 그 상대를 지목하지 않았으면(역방향) 이긴 덱 근거를 줄이고,
     서로 지목한 상호 카운터(슈니엘↔조향사)는 실제 맞대결 승률로 결론을 낸다. */
function caseGate(code, foe, csN, cs){
  if(!foe || !foe.length) return {f:1};
  const h = H[code]; if(!h) return {f:1};
  let rev = null, fwd = null;
  foe.forEach(function(e){
    const E = H[e]; if(!E) return;
    /* ctrOff[X] = 'X가 어려워하는 카드' 목록이다.
       → E.ctrOff 에 내가 있으면  내가 상대의 공식 하드 카운터(fwd)
       → 내 ctrOff 에 상대가 있으면  상대가 나의 공식 하드 카운터(rev) */
    const hitMe = ctrOffHit(h, e);        // 상대가 나를 공식 하드 카운터
    const hitThem = ctrOffHit(E, code);    // 내가 상대의 공식 하드 카운터
    if(hitMe && !hitThem && !rev) rev = e;
    if(hitThem && !hitMe && !fwd) fwd = e;
    if(hitMe && hitThem){ if(!rev) rev = e; if(!fwd) fwd = e; }
  });
  const hv = h2hAvg([code], foe);
  const rawN = hv ? (hv.w + hv.l) : 0;
  const real = (hv && rawN >= 300) ? hv.wr : null;
  let f = 1, looseShrink = false;
  if(rev && fwd){
    if(real != null) f = real >= 49 ? 1.0 : (real >= 47 ? 0.85 : 0.65);
  } else if(rev){
    /* 공식 하드 카운터 대상이라도 실제 맞대결이 우위면 근거를 깎지 않는다(표본 300판+) */
    if(real == null) f = 0.45;
    else f = real >= 53 ? 1.0 : (real >= 50 ? 0.80 : (real >= 47 ? 0.60 : 0.34));
  } else if(fwd){
    f = 1.10;
  }
  /* v4.38 : 공식 카운터 표기와 상관없이, 이 카드가 이 상대 조합에 실제로 지고 있으면
     '이 상대를 이긴 덱'의 픽 빈도를 근거로 쓰지 않는다.
     근거 판수가 얇을 때만(16판 미만 — 8판이면 전액) 적용한다. 표본이 두께우면(24판+)
     '그 판들에서 실제로 이긴 카드'라는 빈도 근거 자체를 존중한다.
     메이린·카웨릭은 '이 상대를 이긴 8판'의 2~3회 선택으로 4·5픽 1위(40.3·26.2)였고,
     실제 맞대결은 이 상대에게 35~44.8%·40.6%였습니다. */
  if(!rev && !fwd){
    const rw0 = (real != null) ? real : (hv && rawN >= 120 ? hv.wr : null);
    if(rw0 != null){
      let f0 = 1;
      if(rw0 < 42) f0 = 0.40;
      else if(rw0 < 46) f0 = 0.62;
      else if(rw0 < 48.5) f0 = 0.84;
      const thin = (csN == null) ? 1 : Math.max(0, Math.min(1, (16 - csN)/8));
      if(f0 < 1 && thin > 0) f = Math.min(f, 1 - (1 - f0)*thin);
    }
  }
  /* v4.39 : 느슨한 폴백(엄격 일치 없음·상대 전원 미일치)의 소표본은 게이트도 낮춘다 —
     5판짜리 빈도로 '이 상대를 이긴 덱'의 근거를 전액 인정하지 않는다.
     이미 실전 맞대결로 깎인 게이트(f<0.99)는 다시 깎지 않는다(중복 감점 금지). */
  if(cs && cs.loose && f >= 0.99 && ((cs.cntRaw && cs.cntRaw[code]) || 0) <= 6){
    const raw = (cs.cntRaw && cs.cntRaw[code]) || 0;
    f = 0.85 + 0.025*raw;                  // 5판 0.975 · 2판 0.90 · 0판 0.85
    if(f > 1) f = 1;
    looseShrink = true;
  }
  return {f:f, rev:rev, fwd:fwd, real:real, n:rawN, byMatch:(f < 0.99 && !looseShrink)};
}
/* v4.6 : 전적검색 실전 근거 스트립 — 유사 상대를 이긴 랭커 덱의 최다 픽 */
function renderCaseStrip(rec){
  const el = $('caseStrip'); if(!el) return;
  /* v4.26 : 신캐 세실리아가 상대일 때 — 최근 실전(11/26~28)에서 실제로 이긴 카드 */
  renderVs5002(rec);
  const cs = (rec && rec.kind==='pick' && !rec.opp) ? caseDraft() : null;
  if(!cs || cs.n<3 || !cs.top.length){ el.style.display='none'; return; }
  el.style.display = '';
  const foeTxt = cs.foe.map(function(c){ return esc(H[c].name); }).join('·');
  const topTxt = cs.top.map(function(c){
    return '<b>'+esc(H[c].name)+'</b><span class="cn">'+(cs.cntRaw[c]||0)+'회</span>';
  }).join(' · ');
  el.innerHTML = '<div class="ch">🏆 실전 근거 — 전적검색에서 상대 조합이 겹친 <b>'+cs.n+'판</b>'
    + (cs.lvl>=2 ? ' (상대 '+cs.lvl+'명 일치)' : ' (상대 1명 일치)')
    + (cs.pre && cs.pre.length ? (cs.relaxed ? ' · 프리밴 표본 부족(전체 판)' : ' · 프리밴 제외 '+(cs.pbDrop||0)+'판') : '') + '</div>'
    + '<div class="cl"><span class="f">'+foeTxt+'</span> 상대를 이긴 랭커 덱 최다 픽 — '+topTxt
    + (cs.mine && cs.mine.length ? ' <span class="cn">내 픽 동반 가중</span>' : '')
    + (cs.strictN ? ' <span class="cn">내 픽+상대 전원 일치 '+cs.strictN+'판</span>' : '') + '</div>';
}
