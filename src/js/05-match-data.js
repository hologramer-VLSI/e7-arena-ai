/* ---------------- 실전 매치 데이터 (v4) ----------------
   실제 실레나 전투 기록에서 뽑은 픽순서별 승률·2인 조합·매치업·프리밴·후밴 손익·세팅 */
const PATD = (function(){ try{ return JSON.parse(document.getElementById('patch-data').textContent); }catch(e){ return null; } })();
function patOf(code){ return (PATD && PATD.heroes) ? PATD.heroes[code] : null; }
const MS = (MATCH && MATCH.meta) ? MATCH.meta : null;
const TOT = MS ? 2*MS.matches : 0;
const TOTR = (MS && MS.recent) ? 2*MS.recent : 0;
const PAIR = {}, MU = {};
(function(){
  if(!MATCH) return;
  (MATCH.pair||[]).forEach(function(p){
    PAIR[p[0]+'|'+p[1]] = [p[2], p[3]];
    PAIR[p[1]+'|'+p[0]] = [p[2], p[3]];
  });
  (MATCH.mu||[]).forEach(function(p){ MU[p[0]+'|'+p[1]] = [p[2], p[3]]; });
  LIST.forEach(function(h){
    const m = MATCH.h[h.code]; if(!m) return;
    h.m = {n:m[0], w:m[1], bn:m[2], bnw:m[3],
           on:m.slice(4,9), ow:m.slice(9,14), ob:m.slice(14,19),
           fpn:m[19], fpw:m[20], pun:m[21], puw:m[22],
           rpun:m[23], rpuw:m[24], rbn:m[25], rfpn:m[26], rfpw:m[27],
           ron:m.slice(28,33), row:m.slice(33,38), rn:m[38], rw:m[39]};
    h.pr = (MATCH.pre && MATCH.pre.hero) ? (MATCH.pre.hero[h.code]||0) : 0;
    /* v4.5.4 : 선픽 팀 / 후픽 팀 프리밴율 (% — 각 팀 기준 판수로 나눈 값) */
    h.prF = (MATCH.pre && MATCH.pre.first && MATCH.pre.first.hero) ? (MATCH.pre.first.hero[h.code]||0) : 0;
    h.prS = (MATCH.pre && MATCH.pre.second && MATCH.pre.second.hero) ? (MATCH.pre.second.hero[h.code]||0) : 0;
  });
})();
/* v4.26 : 상대 세실리아 실전 카운터 스트립 */
function renderVs5002(rec){
  const el = $('vsStrip'); if(!el) return;
  const on = (rec && rec.kind==='pick' && !rec.opp) && RCN && RCN.ctr && RCN.ctr.c5002
             && enemiesState().indexOf('c5002') >= 0;
  if(!on){ el.style.display='none'; return; }
  const top = RCN.ctr.c5002.filter(function(x){ return x[0] !== 'c5002' && x[1] >= 25; })
    .sort(function(a,b){ return b[2]-a[2]; }).slice(0,5);
  const c5 = RCN.h && RCN.h.c5002;
  const w5 = c5 ? Math.round(100*c5[1]/c5[0]*10)/10 : null;
  el.style.display = '';
  el.innerHTML = '<div class="ch">⚔️ 세실리아(신캐) 실전 카운터 — 최근 '+RCN.post_n.toLocaleString()+'판 · 세실리아 '
    + (c5 ? (c5[0]+'판 승률 <b>'+w5+'%</b>') : '') + '</div>'
    + '<div class="cl">' + top.map(function(x){
        const q = H[x[0]];
        return '<span class="f">'+esc(q ? q.name : x[0])+'</span> <b>'+(+x[2]).toFixed(1)+'%</b><span class="cn">'+x[1]+'판</span>';
      }).join(' · ') + ' <span class="cn">— 최근 3일(11/26~28) 랭커 실전에서 실제로 이긴 카드</span></div>';
}
function vsC5002Bonus(code){
  if(!RCN || !RCN.ctr || !RCN.ctr.c5002) return null;
  if(enemiesState().indexOf('c5002') < 0 || code === 'c5002') return null;
  const v = vsC5002(code);
  if(!v || v.n < 25) return null;
  const b = Math.max(-3, Math.min(5, (v.wr-50)*0.5*Math.min(1, v.n/60)));
  if(!b) return null;
  return {v:b, wr:v.wr, n:v.n};
}
/* ══ v4.26 : 최근 실전 레이어 (11/26~28 · 랭커 100명 8,787판) ══════════════════
   기본 19,438판에는 한 판도 없던 신캐(바니걸 메이드 세실리아 c5002)를 실제 전적으로 채운다.
   · 기본 표본이 두꺼운 카드(pun>=40)는 합산하지 않는다 — 기존 19,438판 수치 보존.
   · 1:1(MU)·조합(PAIR) 표는 기본 표에 없는 쌍만 채운다.
   · rc = 최근 구간(11/26~28) 값 — 신캐 픽률은 이 구간이 맞는 분모다. */
const RCN = (function(){ try{ return JSON.parse(document.getElementById('recent-data').textContent); }catch(e){ return null; } })();
(function(){
  if(!RCN || !RCN.h) return;
  LIST.forEach(function(h){
    const r = RCN.h[h.code]; if(!r) return;
    const p = (RCN.p && RCN.p[h.code]) || null;
    if(!h.m) h.m = {n:0,w:0,bn:0,bnw:0,on:[0,0,0,0,0],ow:[0,0,0,0,0],ob:[0,0,0,0,0],
                    fpn:0,fpw:0,pun:0,puw:0,rpun:0,rpuw:0,rbn:0,rfpn:0,rfpw:0,
                    ron:[0,0,0,0,0],row:[0,0,0,0,0],rn:0,rw:0};
    /* 기본 표본이 충분한 카드는 최근 레이어로 덮지 않는다 — 기존 19,438판 수치 보존 */
    if((h.m.pun||0) >= 40) return;
    const pn = (p ? p[0] : r[0]), pw = (p ? p[1] : r[1]);
    h.rc = {n:(p ? RCN.post_n : RCN.n), pun:pn, base:r[0],
            wr:(pn ? 100*pw/pn : null), fpn:(p?p[2]:r[2]), fpw:(p?p[3]:r[3]), ban:(p?p[6]:r[6]),
            on:(p?p[4]:r[4]), ow:(p?p[5]:r[5])};
    h.m.pun += r[0]; h.m.puw += r[1]; h.m.fpn += r[2]; h.m.fpw += r[3];
    h.m.bn += (r[6]||0); h.m.n += r[0] + (r[6]||0);
    for(let i=0;i<5;i++){ h.m.on[i]+=(r[4][i]||0); h.m.ow[i]+=(r[5][i]||0); }
    h.m.rpun += r[0]; h.m.rpuw += r[1]; h.m.rbn += (r[6]||0);
    h.m.rn += r[0]; h.m.rw += r[1];
    for(let i=0;i<5;i++){ h.m.ron[i]+=(r[4][i]||0); h.m.row[i]+=(r[5][i]||0); }
  });
  (RCN.mu||[]).forEach(function(q){ const k=q[0]+'|'+q[1]; if(!MU[k]) MU[k]=[q[2],q[3]]; });
  (RCN.pair||[]).forEach(function(q){ const k=q[0]+'|'+q[1], rk=q[1]+'|'+q[0];
    if(!PAIR[k]){ PAIR[k]=[q[2],q[3]]; PAIR[rk]=[q[2],q[3]]; } });
})();
function recentOf(code){ const h=H[code]; return (h && h.rc) ? h.rc : null; }
/* 최근 실전에서 이 카드가 상대 c5002를 이긴 비율 (없으면 null) */
function vsC5002(code){
  if(!RCN || !RCN.ctr || !RCN.ctr.c5002) return null;
  for(let i=0;i<RCN.ctr.c5002.length;i++){ if(RCN.ctr.c5002[i][0]===code) return {n:RCN.ctr.c5002[i][1], wr:RCN.ctr.c5002[i][2]}; }
  return null;
}
/* v4.17 : MU 상호 매치업의 랭커 평균(표본 가중) — 1:1 승률 인플레 보정 기준선.
   실측 58.0% (2,534쌍). 이 값을 빼야 '내 조합이 평균보다 유리한가'가 50% 기준으로 읽힌다. */
const MUBASE = (function(){
  let sw=0, sn=0;
  Object.keys(MU).forEach(function(k){
    const v = MU[k]; if(!v || v[0] < 20) return;
    const w = Math.min(80, v[0]); sw += v[1]*w; sn += w;
  });
  return sn ? sw/sn : 50;
})();
/* 랭커가 '두 장을 함께' 프리밴한 횟수 — 2번째 프리밴 추천의 짝꿍 신호.
   v4.5.4 : 선픽 팀 / 후픽 팀을 분리 집계한 표를 따로 둔다.
   선픽  예) 지오+하르세티 2,019 · 노토스+리안나 1,636 · 리안나+천칭 1,613 · 노토스+천칭 1,398
   후픽  예) 리제트+천칭 6,768 · 리안나+리제트 3,484 · 노토스+리제트 3,080
   통합(pre.pair)은 분리 집계가 없는 옛 데이터의 폴백으로만 쓴다. */
const PREPAIR = {}, PREPAIR_F = {}, PREPAIR_S = {};
(function(){
  function fill(tbl, rows){
    (rows||[]).forEach(function(p){
      if(!p || !p[0] || !p[1] || !p[2]) return;
      tbl[p[0]+'|'+p[1]] = p[2];
      tbl[p[1]+'|'+p[0]] = p[2];
    });
  }
  if(!MATCH || !MATCH.pre) return;
  fill(PREPAIR, MATCH.pre.pair);
  fill(PREPAIR_F, MATCH.pre.first && MATCH.pre.first.pair);
  fill(PREPAIR_S, MATCH.pre.second && MATCH.pre.second.pair);
})();
function prePairN(a, b, split){
  if(!a || !b || a===b) return 0;
  const t = split==='first' ? PREPAIR_F : (split==='second' ? PREPAIR_S : PREPAIR);
  return t[a+'|'+b] || 0;
}
/* v4.5.4 : 지금 내가 선픽인지(S.first==='me') 후픽인지에 따라 어느 팀 통계를 볼지 정한다.
   · 내 프리밴 추천  → 내가 선픽이면 '선픽 팀', 내가 후픽이면 '후픽 팀' 기준
   · 상대 프리밴 예상 → 상대는 나와 반대이므로 반대로 고른다 */
function preSplitFor(who){
  const meFirst = (S && S.first === 'me');
  if(who === 'opp') return meFirst ? 'second' : 'first';
  return meFirst ? 'first' : 'second';
}
function preSplitName(split){ return split==='first' ? '선픽' : '후픽'; }
function preBanPct(h, split){
  const v = split==='first' ? (h.prF||0) : (h.prS||0);
  return v || h.pr || 0;          // 분리 집계가 없는 옛 데이터면 통합값으로 폴백
}
/* 픽순서별 물량 기준 — 최근 3주에서 i번째 픽이 가장 많은 카드.
   예전 8*min(1,on0/500) 처럼 500판에서 포화되면 500판 카드와 5,000판 카드가 같은 점수를 받으므로,
   최다 카드 대비 비율로 쓴다. (1픽뿐 아니라 2~5픽도 같은 방식) */
const MAXON = (function(){
  const out=[0,0,0,0,0];
  LIST.forEach(function(h){ if(!h.m || !h.m.ron) return;
    for(let i=0;i<5;i++){ const v=h.m.ron[i]||0; if(v>out[i]) out[i]=v; } });
  return out;
})();
const MAXON0 = MAXON[0] || 1;
/* ---------------- v4.14 : 픽 순서 데이터 — 선픽/후픽 분리 ----------------
   `order-data`: 최근 3주(2026-10-29~11-19, 18,472팀) 실전에서 선픽 팀과 후픽 팀의
   1~5픽 자리별 픽수·승수(f/s)와, 같은 더블 픽(연속 두 칸)에서 함께 뽑힌 조합(dp)을 담는다.
   기존 ron/row(선후픽 통합)는 두 모드가 섞여 3픽(밴가드)처럼 자리 성격이 다른 곳에서도
   프리렌(4·5픽 75%) 같은 카드가 1위로 올라왔다. v4.14는 자리 적합도를 모드별로 본다. */
const OD = (function(){ try{ return JSON.parse(document.getElementById('order-data').textContent); }catch(e){ return null; } })();
const ODN = (OD && OD.n) ? OD.n : {f:[0,0], s:[0,0]};
function myMode(){ return (S && S.first==='me') ? 'f' : 's'; }
function oppMode(){ return (S && S.first==='me') ? 's' : 'f'; }
function slotSplit(code, i, mode){
  const r = (OD && OD.h) ? OD.h[code] : null;
  if(!r || !r[mode]) return null;
  const a = r[mode][0], w = r[mode][1];
  const on = (a && a[i]) || 0, ow = (w && w[i]) || 0;
  return {on:on, ow:ow, wr: on ? 100*ow/on : null};
}
function heroModeTot(code, mode){
  const r = (OD && OD.h) ? OD.h[code] : null;
  if(!r || !r[mode]) return 0;
  const a = r[mode][0]; let t = 0;
  for(let i=0;i<5;i++) t += a[i]||0;
  return t;
}
const SPMAX = (function(){
  const out = {f:[1,1,1,1,1], s:[1,1,1,1,1]};
  if(!OD || !OD.h) return out;
  Object.keys(OD.h).forEach(function(c){
    if(c.charAt(0)==='_') return;
    const r = OD.h[c]; if(!r) return;
    ['f','s'].forEach(function(m){
      if(!r[m]) return;
      const a = r[m][0];
      for(let i=0;i<5;i++){ if((a[i]||0) > out[m][i]) out[m][i] = a[i]||0; }
    });
  });
  return out;
})();
const SPTOT = (function(){
  const out = {f:[0,0,0,0,0], s:[0,0,0,0,0]};
  if(!OD || !OD.h) return out;
  Object.keys(OD.h).forEach(function(c){
    if(c.charAt(0)==='_') return;
    const r = OD.h[c]; if(!r) return;
    ['f','s'].forEach(function(m){
      if(!r[m]) return;
      const a = r[m][0];
      for(let i=0;i<5;i++) out[m][i] += a[i]||0;
    });
  });
  return out;
})();
/* 이 자리(모드·픽순) 실전 픽수 순위 — 근거 문구용 */
const SLOTRANK = {};
function slotRank(code, i, mode){
  const key = mode+i;
  if(!SLOTRANK[key]){
    const arr = [];
    LIST.forEach(function(h){
      const sp = slotSplit(h.code, i, mode);
      /* v4.35 : order-data(OD)에 없는 신캐는 recent-data 로 병합된 m.ron/row 로 순위를 매긴다.
         0으로 두면 데이터가 있는데도 '이 자리 392위'로 밀려 3픽 밴가드·근거 줄이 왜곡된다. */
      const on = sp ? sp.on : ((h.m && h.m.ron) ? (h.m.ron[i]||0) : 0);
      const wr = (sp && sp.wr!=null) ? sp.wr : ((h.m && h.m.row && h.m.ron && h.m.ron[i]) ? 100*(h.m.row[i]||0)/h.m.ron[i] : 0);
      arr.push([h.code, on, wr]);
    });
    arr.sort(function(a,b){ return b[1]-a[1] || b[2]-a[2]; });
    const m = {}; arr.forEach(function(x,ix){ m[x[0]] = ix+1; });
    SLOTRANK[key] = m;
  }
  return SLOTRANK[key][code] || 0;
}
/* 더블 픽 짝 — 같은 차례에 두 장을 뽑을 때 실제로 함께 쓰인 조합 */
const DPART = (function(){
  const out = {};
  if(!OD || !OD.dp) return out;
  Object.keys(OD.dp).forEach(function(k){
    const mode = k.charAt(0), sp = +k.slice(1);
    OD.dp[k].forEach(function(row){
      const a=row[0], b=row[1], n=row[2], wr=row[3];
      [{x:a,y:b},{x:b,y:a}].forEach(function(o){
        const key = mode+':'+o.x;
        (out[key] || (out[key]=[])).push({p:o.y, n:n, wr:wr, sp:sp});
      });
    });
  });
  return out;
})();
const DPPAIR = (function(){
  const out = {};
  if(!OD || !OD.dp) return out;
  Object.keys(OD.dp).forEach(function(k){
    const mode = k.charAt(0), sp = +k.slice(1);
    OD.dp[k].forEach(function(row){ out[mode+':'+sp+':'+row[0]+'|'+row[1]] = [row[2], row[3]]; });
  });
  return out;
})();
/* 내 차례가 더블 픽의 앞/뒤인지 — 선픽은 2·3픽 / 4·5픽, 후픽은 1·2픽 / 3·4픽이 연속 */
function myDoublePos(idx){
  const pairs = (myMode()==='f') ? [[1,2],[3,4]] : [[0,1],[2,3]];
  for(let i=0;i<pairs.length;i++){
    if(pairs[i][0]===idx) return {role:'open', other:pairs[i][1], sp:pairs[i][0]};
    if(pairs[i][1]===idx) return {role:'close', other:pairs[i][0], sp:pairs[i][0]};
  }
  return null;
}
/* 내가 이 픽을 마친 뒤 상대가 뽑을 자리 — 선픽이면 상대 1·2픽 같은 연속 두 장 */
function oppNext(idx){
  const seq = pickSeq();
  const myPos = [];
  for(let i=0;i<seq.length;i++){ if(seq[i]==='my') myPos.push(i); }
  const pos = myPos[idx];
  if(pos===undefined) return null;
  for(let j=pos+1;j<seq.length;j++){
    if(seq[j]!=='opp') continue;
    let n = 1;
    for(let k=j+1;k<seq.length && seq[k]==='opp';k++) n++;
    let oi = 0;
    for(let k=0;k<j;k++){ if(seq[k]==='opp') oi++; }
    return {idx:oi, n:n};
  }
  return null;
}
/* 프리밴 환경 — 이 자리 상위 카드 중 몇 장이 이미 잘렸는지(대체 선봉), 내 카운터가 잘렸는지 */
let PBC = {k:''};
function prebanCtx(idx, mode){
  const key = (S.myPre||[]).join(',')+'|'+(S.oppPre||[]).join(',')+'|'+idx+'|'+mode;
  if(PBC.k===key) return PBC;
  const pb = (S.myPre||[]).concat(S.oppPre||[]).filter(Boolean);
  const pbs = {}; pb.forEach(function(c){ pbs[c]=1; });
  const all = LIST.map(function(h){ const sp = slotSplit(h.code, idx, mode); return {c:h.code, n:sp?sp.on:0}; });
  all.sort(function(a,b){ return b.n-a.n; });
  const ahead = {};
  all.forEach(function(r,i){
    let k=0; for(let j=0;j<i;j++){ if(pbs[all[j].c]) k++; }
    ahead[r.c] = k;
  });
  PBC = {k:key, pbs:pbs, ahead:ahead, pb:pb};
  return PBC;
}
/* 이름 목록의 마지막 이름에 맞춰 조사 선택 — '리안나 루시엘라가 / 리제트가' */
function josaLast(nm, withB, withoutB){
  const parts = String(nm).split('·');
  const last = parts[parts.length-1].trim();
  if(parts.length === 1) return nm + josa(last, withB, withoutB).slice(last.length);
  return nm + josa(last, withB, withoutB).slice(last.length);
}
function prebanEffect(code, idx){
  const h = H[code]; if(!h) return null;
  const c = prebanCtx(idx, myMode());
  if(!c.pb.length) return null;
  const out = {v:0, bits:[]};
  /* ① 이 카드의 카운터가 프리밴으로 빠짐 → 이 판에서 막히지 않는다 */
  const gone = (h.ctr||[]).filter(function(x){ return c.pbs[x] && x!==code; });
  if(gone.length){
    const v = Math.min(4.2, 1.9*gone.length);
    out.v += v;
    const nm = gone.slice(0,2).map(function(x){ return H[x]?H[x].name:x; }).join('·');
    out.bits.push({w:3.6, hot:1, pb:1,
      t:'카운터 <b>'+esc(nm)+'</b>'+(gone.length>2?' 등이':josaLast(nm,'이','가').slice(nm.length))+' 프리밴으로 빠짐 — 이 판에서는 막히지 않습니다'});
  }
  /* ② 단골 시너지 파트너가 프리밴 → 조합 가치 하락 */
  const synGone = (h.syn||[]).filter(function(x){ return c.pbs[x] && x!==code; });
  if(synGone.length){
    out.v -= Math.min(2.4, 1.2*synGone.length);
    const nm = synGone.slice(0,2).map(function(x){ return H[x]?H[x].name:x; }).join('·');
    /* 점수만 반영하고 근거 줄은 띄우지 않는다(다른 근거를 가리지 않게). 큰 감점일 때만 경고. */
    if(out.v <= -2.0)
      out.bits.push({w:2.4, warn:1, pb:1,
        t:'단골 파트너 <b>'+esc(nm)+'</b>'+(synGone.length>1?' 등이':josaLast(nm,'이','가').slice(nm.length))+' 프리밴 — 조합 시너지가 반감됩니다'});
  }
  /* ③ 이 자리 상위 카드가 프리밴으로 자리를 비움 → 대체 선봉
     (이 자리에서 실제로 쓰이는 카드에만 — 다른 자리 전용 카드가 '대체 선봉'으로 올라오면 안 된다) */
  const sp0 = slotSplit(code, idx, myMode());
  const sh0 = sp0 ? sp0.on/((SPMAX[myMode()] && SPMAX[myMode()][idx]) || 1) : 0;
  const ahead = (sh0 >= 0.12) ? (c.ahead[code]||0) : 0;
  if(ahead>0 && idx<=2){
    out.v += Math.min(3.4, 1.15*ahead);
    out.bits.push({w:3.4, hot:1, pb:1,
      t:'프리밴으로 이 자리 상위 <b>'+ahead+'명</b>이 빠졌습니다 — '+(idx+1)+'픽 '+(slotRank(code, idx, myMode())||'?')+'순위 후보'});
  }
  return out;
}
/* 상대 다음 픽 예측 — 그 자리(모드·픽순)에서 상대가 실제로 쓰는 카드 */
let THR = {k:''};
function oppThreats(idx){
  const nx = oppNext(idx);
  if(!nx) return null;
  const md = oppMode();
  const key = (S.opp||[]).join(',')+'|'+(S.my||[]).join(',')+'|'+nx.idx+'|'+md;
  if(THR.k===key) return THR;
  const blocked = blockedForStep();
  const maxS = (SPMAX[md] && SPMAX[md][nx.idx]) || 1;
  const rows = [];
  LIST.forEach(function(h){
    if(blocked[h.code]) return;
    const sp = slotSplit(h.code, nx.idx, md);
    if(!sp || sp.on < 25) return;
    rows.push({c:h.code, n:sp.on, wr:sp.wr, share: sp.on/maxS});
  });
  rows.sort(function(a,b){ return b.n-a.n; });
  const top = rows.slice(0, 8);
  let sw = 0; top.forEach(function(t){ sw += t.share; });
  top.forEach(function(t){ t.w = sw ? t.share/sw : 1/top.length; });
  THR = {k:key, idx:nx.idx, n:nx.n, mode:md, top:top};
  return THR;
}
/* 더블 픽 짝 후보 — 이어서 뽑을 자리에서 실제로 같이 쓰인 카드 중 아직 살아 있는 최고 */
function dpPartnerBest(code, sp, mode){
  const list = DPART ? DPART[mode+':'+code] : null;
  if(!list) return null;
  const blocked = blockedForStep();
  let best = null;
  for(let i=0;i<list.length;i++){
    const x = list[i];
    if(x.sp!==sp || blocked[x.p]) continue;
    const v = (x.wr-50)*Math.min(1, x.n/80);
    if(!best || v > best.v) best = {p:x.p, n:x.n, wr:x.wr, v:v};
  }
  return best;
}
/* 상대 프리밴 → 상대가 하려는 덱. 프리밴 2장은 '상대가 미리 지운 위협'이자 '하려는 덱의 예고'다.
   (2026-11-25 사용자 지적) pp[X] = X를 프리밴한 팀이 실제로 뽑은 카드의 lift(조건부/전체) 상위. */
const PP = (function(){ try{ return JSON.parse(document.getElementById('opp-preplan').textContent); }catch(e){ return null; } })();
const ARCH_NM = {speed:'속도·선턴', ctrl:'디버프·제어', stall:'탱·힐 눕덱', pasv:'반격·추가타'};
let PLC = {k:''};
function oppPlan(){
  const pb = (S.oppPre||[]).filter(Boolean);
  if(!pb.length) return null;
  const key = pb.join(',');
  if(PLC.k===key) return PLC;
  const agg = {}; let N = 0, maxLift = 0;
  pb.forEach(function(x){
    const pr = (PP && PP.pp) ? PP.pp[x] : null;
    if(!pr) return;
    N += pr.n;
    pr.top.forEach(function(row){
      const lift = row[1] || 1;
      if(lift > maxLift) maxLift = lift;
      const v = Math.min(1.6, Math.log(Math.max(1.05, lift)));
      const w = v * Math.min(1, row[2]/150) / pb.length;
      if(w > 0) agg[row[0]] = (agg[row[0]]||0) + w;
    });
  });
  const list = Object.keys(agg).map(function(c){ return {c:c, v:agg[c]}; }).sort(function(a,b){ return b.v-a.v; });
  const top = list.slice(0, 8);
  let sw = 0; top.forEach(function(x){ sw += x.v; });
  top.forEach(function(x){ x.w = sw ? x.v/sw : 1/top.length; });
  const arch = {speed:0, ctrl:0, stall:0, pasv:0};
  top.forEach(function(x){
    const E = H[x.c]; if(!E) return;
    const tg = E.tag || [], rl = roleOf(E), r = E.role || '';
    if(rl==='오프너' || tg.indexOf('속도')>=0) arch.speed += x.w;
    else if(tg.indexOf('게이지증가')>=0) arch.speed += x.w*0.5;
    if(r.indexOf('디버프')>=0 || tg.indexOf('기절')>=0 || tg.indexOf('봉인')>=0 || tg.indexOf('수면')>=0 || tg.indexOf('도발')>=0) arch.ctrl += x.w;
    else if(tg.indexOf('침묵')>=0 || tg.indexOf('회복불가')>=0) arch.ctrl += x.w*0.5;
    if(rl==='탱' || rl==='힐') arch.stall += x.w;
    if(tg.indexOf('피해분배')>=0 || tg.indexOf('보호막')>=0 || tg.indexOf('부활')>=0 || tg.indexOf('회복')>=0) arch.stall += x.w*0.5;
    if(tg.indexOf('반격')>=0 || tg.indexOf('추가공격')>=0) arch.pasv += x.w;
  });
  let bestA = '', bestV = 0;
  Object.keys(arch).forEach(function(k){ if(arch[k] > bestV){ bestV = arch[k]; bestA = k; } });
  PLC = {k:key, pb:pb, list:top, archA:bestA, archV:bestV, n:N, maxLift:maxLift};
  return PLC;
}
function dpPairStat(a, b, sp, mode){
  const k = mode+':'+sp+':'+(a<b ? a+'|'+b : b+'|'+a);
  const row = DPPAIR[k];
  return row ? {n:row[0], wr:row[1]} : null;
}

/* 이 카드가 최근 3주에 '몇 번째 픽'으로 나오는지 — 그 자리 추천의 근거 */
function pickOrderFit(code, idx, mode){
  const md = mode || myMode();
  const m = H[code] && H[code].m;
  const sp = slotSplit(code, idx, md);
  if(!sp && (!m || !m.ron)) return null;
  const on = sp ? sp.on : (m.ron[idx] || 0);
  const maxI = (SPMAX[md] && SPMAX[md][idx]) || MAXON[idx] || 1;
  const tot = heroModeTot(code, md) || (m && m.rpun) || 0;
  const totAll = (SPTOT[md] && SPTOT[md][idx]) || 0;
  /* 이 카드가 가장 많이 나오는 자리 — 전용 자리 판정(프리렌 = 4·5픽) */
  let best = -1, bestV = -1;
  const r = (OD && OD.h) ? OD.h[code] : null;
  if(r && r[md]){
    const a = r[md][0];
    for(let i=0;i<5;i++){ const v = a[i]||0; if(v > bestV){ bestV = v; best = i; } }
  }
  const _av = pbAvail(code);
  const _sh = maxI ? on/maxI : 0;
  return {on:on, share:_sh, shareAv:Math.min(1, _sh/_av), ded: tot? on/tot : 0, wr: sp? sp.wr : null,
          mode:md, pct: totAll? 100*on/totAll : 0,
          tot:tot, ownShare: tot? on/tot : 0, bestSlot:best,
          bestShare:(best>=0 && tot)? bestV/tot : 0,
          rank: slotRank(code, idx, md),
          thin: !!(tot>=200 && on<30)};
}
let ON0RANK = null;
function on0Rank(code){
  if(!ON0RANK){
    const arr = LIST.map(function(h){ return (h.m&&h.m.ron)?(h.m.ron[0]||0):0; }).sort(function(a,b){ return b-a; });
    ON0RANK = {};
    LIST.forEach(function(h){
      const on = (h.m&&h.m.ron)?(h.m.ron[0]||0):0;
      let r = 1; for(let i=0;i<arr.length;i++){ if(arr[i]>on) r++; else break; }
      ON0RANK[h.code] = r;
    });
  }
  return ON0RANK[code] || LIST.length;
}
function shrink(w,n,k){ k=k||60; return 100*(w + 0.5*k)/(n + k); }
function mWin(code){ const m=H[code]&&H[code].m; if(!m||m.pun<20) return null; return shrink(m.puw,m.pun); }
function mPlay(code){ const m=H[code]&&H[code].m; if(!m||m.pun<20) return null; return 100*m.puw/m.pun; }
function ordStat(code,i){
  const m=H[code]&&H[code].m; if(!m) return null;
  const on=m.on[i]||0, ow=m.ow[i]||0, ob=m.ob[i]||0;
  if(on+ob<12) return null;
  return {n:on, w:ow, wr: on? 100*ow/on : null, bn:ob, bnRate: on+ob? 100*ob/(on+ob) : 0};
}
function pairWR(a,b){ const p=PAIR[a+'|'+b]; return p? {n:p[0], wr:p[1]} : null; }
function muWR(a,b){            // a가 b를 만났을 때 a의 실제 승률
  return muTrue(a,b);
}
