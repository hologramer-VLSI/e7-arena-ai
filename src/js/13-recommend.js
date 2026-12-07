/* ---------------- candidate filtering ---------------- */
function usedCodes(){
  const u={};
  S.myPre.concat(S.oppPre, S.my, S.opp).forEach(c=>{ if(c) u[c]=1; });
  if(S.myBan) u[S.myBan]=1; if(S.oppBan) u[S.oppBan]=1;
  return u;
}
/* 실제 실레나 규칙
   · 내 프리밴 2칸끼리만, 상대 프리밴 2칸끼리만 중복 금지
   · 내 프리밴과 상대 프리밴은 같은 영웅이어도 된다
   · 한 번이라도 프리밴된 영웅은 양 팀 1~5픽에서 모두 선택 불가 */
function blockedForStep(st){
  st = st || activeStep();
  const b={};
  if(!st) return b;
  if(st.t==='pre'){
    // 같은 팀 프리밴의 '다른 칸'만 차단 (상대 프리밴·내 다른 칸은 허용)
    S[st.s+'Pre'].forEach(function(c,i){ if(c && i!==st.i) b[c]=1; });
    // 이미 픽/최종밴된 영웅은 프리밴 칸을 나중에 고칠 때도 다시 넣지 않는다
    S.my.concat(S.opp).forEach(function(c){ if(c) b[c]=1; });
    if(S.myBan) b[S.myBan]=1; if(S.oppBan) b[S.oppBan]=1;
    return b;
  }
  // 1~5픽: 양 팀 프리밴 + 이미 픽된 영웅 전부 차단
  S.myPre.concat(S.oppPre, S.my, S.opp).forEach(function(c){ if(c) b[c]=1; });
  if(S.myBan) b[S.myBan]=1; if(S.oppBan) b[S.oppBan]=1;
  return b;
}
function candidates(kind){
  kind = kind || {};
  const st = kind.step || activeStep();
  const blocked = kind.blocked || blockedForStep(st);
  return LIST.filter(function(h){
    if(blocked[h.code]) return false;
    if(!kind.ignoreMissing && isMissing(h.code)) return false;
    const _ds = dstOf(h.code);
    const hasReal = !!(_ds && (_ds.rp + _ds.bp > 0)) || !!(h.m && (h.m.pun>0));
    if(h.pick<=0 && h.ban<=0 && !hasReal && kind.mode!=='ban') return false;   // 실전 표본 없음
    return true;
  });
}

/* ---------------- recommendations ---------------- */
function recContext(){
  const a = activeStep();
  if(!a) return {kind:'done'};
  if(a.t==='ban') return {kind:'ban', step:a, label:a.s==='my'?'내 최종 밴':'상대 최종 밴'};
  if(a.t==='pre') return a.s==='my' ? {kind:'pre', step:a} : {kind:'oppPre', step:a, label:'상대가 프리밴할 카드'};
  if(a.t==='pick') return a.s==='my' ? {kind:'pick', step:a} : {kind:'oppPick', step:a, label:'상대가 노릴 픽'};
  return {kind:'done'};
}
function upcomingMyPick(){
  const all=steps();
  for(let i=0;i<all.length;i++){ const st=all[i]; if(st.t==='pick'&&st.s==='my'&&!slotGet(st)) return st; }
  return null;
}
/* 내 프리밴에서 지금 고르는 칸의 '짝' — 반대 칸에 이미 넣어둔 카드 */
function myPrePartner(step){
  if(!step || step.t!=='pre' || step.s!=='my') return null;
  return S.myPre[1-step.i] || null;
}
function computeRecs(){
  const ctx = recContext();
  const kind=ctx.kind, step=ctx.step||null;
  const opp = (kind==='oppPre'||kind==='oppPick');
  let arr=[];
  if(kind==='pre'){
    const partner = myPrePartner(step);   // 2번째 프리밴이면 1번째 프리밴, 그 반대도 동일
    arr = candidates({step:step, ignoreMissing:true}).map(h=>scorePreban(h.code, {partner:partner}));   // 프리밴은 내 미보유 카드도 상대 카드로 자를 수 있다
  } else if(kind==='oppPre'){
    arr = candidates({step:step, ignoreMissing:true}).map(h=>scoreOppPre(h.code));
  } else if(kind==='ban'){
    arr = banCandidates(step.s).map(banToRec);
  } else if(kind==='pick'){
    arr = candidates({step:step}).map(h=>scorePick(h.code,{step:step}));
    arr = lmApplyPick(arr, step);   /* v5.0 : 실전 학습 모델(영웅 세기·시너지·상성) 기여 */
    /* v4.27 : 4·5픽은 '이 카드 하나'가 아니라 '5명 완성 + 상대 최종 밴을 견딘 4:4'로 줄을 세운다
       v4.41 : 5픽은 한 걸음 더 — '최종 밴 이후 4:4'(postBanEstOf)로 줄을 세운다 */
    if(step && step.i >= 3) arr = (step.i === 4) ? blendPostBan(arr, step) : blendFinalEst(arr, step);
  } else if(kind==='oppPick'){
    arr = candidates({step:step, ignoreMissing:true}).map(h=>scoreOppPick(h.code, step));
  }
  if(kind!=='ban') arr.sort((a,b)=>b.sc-a.sc);
  const rec = {kind:kind, label:ctx.label, step:step, arr:arr, opp:opp,
          prePartner:(kind==='pre' ? myPrePartner(step) : null)};
  /* v4.40 : 플랜 B — 1순위 카드의 밴률이 높으면, 그 카드가 최종 밴으로 잘렸을 때
     같은 축을 맡을 대안 1장을 함께 보여준다(사용자: "1위로 내놓던 것들이 다 밴된다"). */
  if(kind==='pick' && arr.length){
    rec.planB = planBOf(arr, arr[0]);
  }
  return rec;
}
function planBOf(arr, top){
  if(!top || !top.code || !H[top.code]) return null;
  const b = recentBanPct(H[top.code]);
  if(b < 22) return null;
  const role = roleOf(H[top.code]);
  const isDps = mainFire(top.code);
  let alt = null;
  for(let i=1;i<arr.length;i++){
    const c = arr[i].code; if(!H[c] || arr[i].sc <= 0) continue;
    if(dataEvidence(c) < 60) continue;                     /* 대안은 실전 표본이 있는 카드로 */
    const same = (roleOf(H[c]) === role) || (isDps && mainFire(c));
    if(!same) continue;
    alt = arr[i]; break;
  }
  if(!alt) return null;
  return {code:alt.code, name:H[alt.code].name, ban:b, role:role,
          banTxt:pc(b), roleTxt:roleLabel(role)};
}


/* ─────────────────────────────────────────────────────────────────────
   v4.27 : 4·5픽 '최종 조합' 가중 — 전투 #92608453(2026-11-30)
   앱 1순위(보검의 군주 이세리아 24.4)와 최종 4:4 예상(이세리아 51.9 vs
   기원의 라스 54.1)이 서로 다른 답을 냈다. 사용자는 '앱 1순위'를 따르는
   흐름이므로, 픽 점수와 완성 조합의 승률이 어긋나면 추천 자체가 손해가 된다.
   → 4·5픽에서만 상위 후보 14명을 '내 5명 완성 → 상대 최종 밴(위협 1순위)
     적용 → 4:4 est'로 다시 계산해, 후보 평균 대비 기여만큼 점수에 더한다.
   특정 판·영웅 하드코딩 없음 — 모든 판의 모든 후보에 같은 식을 쓴다.
   ───────────────────────────────────────────────────────────────────── */
const _FE_CACHE = {};
function finalEstOf(code, step){
  try{
    if(!step || step.t!=='pick' || step.s!=='my' || step.i < 3) return null;
    const mine = S.my.map(function(c,i){ return i===step.i ? code : (c || null); }).filter(Boolean);
    const foe = S.opp.filter(Boolean);
    if(mine.length < 3 || foe.length < 3) return null;
    const key = mine.join(',')+'|'+foe.join(',');
    if(_FE_CACHE[key] !== undefined) return _FE_CACHE[key];
    /* 양 팀이 5명을 채운 '최종 조합'의 4:4 예상 — 밴은 밴 패널에서 따로 본다 */
    const v = setEstimate(mine, foe).est;
    _FE_CACHE[key] = v;
    return v;
  }catch(e){ return null; }
}
function blendFinalEst(arr, step){
  const pool = arr.slice().sort(function(a,b){ return b.sc-a.sc; }).slice(0, 14);
  const vals = [];
  pool.forEach(function(r){ r._fe = finalEstOf(r.code, step); if(r._fe != null) vals.push(r._fe); });
  if(vals.length < 5) return arr;
  const mean = vals.reduce(function(a,b){ return a+b; }, 0) / vals.length;
  pool.forEach(function(r){
    if(r._fe == null) return;
    const d = Math.max(-3.5, Math.min(3.5, (r._fe - mean) * 1.4));
    if(Math.abs(d) < 0.05) return;
    r.sc += d; r._fdelta = d;
    if(Math.abs(d) >= 0.6){
      const n5 = S.my.filter(Boolean).length + (S.my[step.i] ? 0 : 1);
      r.why = (r.why || []).concat([{w: Math.abs(d)+1.4, fe:1,
        t:'최종 조합 — 이 카드까지 '+n5+'명을 채우면 예상 <b>'+pc(calRaw(r._fe))+'%</b>'
          + (d>0?' · 조합에 <b>+</b>':' · 조합에 −')}]);
    }
  });
  arr.sort(function(a,b){ return b.sc-a.sc; });
  return arr;
}

/* ─────────────────────────────────────────────────────────────────────
   v4.41 : 5픽 — '최종 밴 이후 4:4'로 줄을 세운다
   2026-12-07 09:41 : 내 1~4픽에 디에네(밴률 39.7%)가 있었는데 5픽 후보는 '5명이 다 살아
   있는 5v5'(blendFinalEst)로만 비교됐다. 그래서 살로메 28.4가 1위가 됐지만, 디에네가 잘린
   4:4는 43.7%(화력 공백 −3.8)였고 엘비라를 뽑으면 55.9%였다.
   → 5픽에서는 (내 5명 − 상대가 밴할 가장 유력한 1명) vs (상대 픽 − 내가 밴할 1명)의
     실제 4:4 예상 승률을 계산해 후보 평균 대비 기여를 점수에 반영하고,
     밴 뒤 화력·케어가 붕괴하면 따로 더 깎고 경고한다.
   특정 판·영웅 하드코딩 없음 — 모든 판의 모든 5픽 후보에 같은 식을 쓴다.
   ───────────────────────────────────────────────────────────────────── */
const _PB_CACHE = {};
function postBanEstOf(code, step){
  try{
    if(!step || step.t!=='pick' || step.s!=='my' || step.i !== 4) return null;
    const mine5 = S.my.map(function(c,i){ return i===step.i ? code : (c || null); }).filter(Boolean);
    const opp5 = S.opp.filter(Boolean);
    if(mine5.length < 5 || opp5.length < 4) return null;
    /* ① 상대가 밴할 가장 유력한 내 카드 — 밴률·위협(banThreat) 최고, 밴가드(3픽) 제외 */
    let banMine = null, vMine = -1;
    mine5.forEach(function(c, i){
      if(i === 2) return;
      const t = banThreat('opp', c);
      const v = (t && t.total ? t.total : 0) + 0.05*recentBanPct(H[c]);
      if(v > vMine){ vMine = v; banMine = c; }
    });
    /* ② 내가 밴할 가장 유력한 상대 카드 — 밴가드(상대 3픽) 제외.
       상대 5픽이 아직 없으면(내 5픽 차례) 내 밴은 그 미지의 5픽으로 보내고,
       지금 보이는 상대 4인은 그대로 둔다 — 실제 4:4도 그 4인이 중심이다. */
    let banFoe = null, vFoe = -1;
    if(opp5.length >= 5){
      opp5.forEach(function(c, i){
        if(i === 2) return;
        const t = banThreat('my', c);
        const v = (t && t.total ? t.total : 0);
        if(v > vFoe){ vFoe = v; banFoe = c; }
      });
    }
    const m4 = mine5.filter(function(c){ return c !== banMine; });
    const f4 = banFoe ? opp5.filter(function(c){ return c !== banFoe; }) : opp5;
    if(m4.length < 4 || f4.length < 4) return null;
    const key = m4.join(',')+'|'+f4.join(',');
    if(_PB_CACHE[key] !== undefined) return _PB_CACHE[key];
    const e = setEstimate(m4, f4);
    const cd = calDisplay(e.est, e.h2h, e.mySyn);
    let cal = cd.p;
    /* teamEstimate와 같은 역할 공백 상한(탱·힐·케어가 빈 4:4는 h2h에서 공백 폭만큼 빼고 위로 안 올린다) */
    const rg = (e.comp && e.comp.parts && e.comp.parts.role) ? e.comp.parts.role : 0;
    if(rg > 0.2){
      const anchor = (e.h2h != null && isFinite(e.h2h)) ? e.h2h : e.est;
      const hi = Math.min(98, anchor - rg*0.6);
      if(cal > hi) cal = Math.max(2, hi);
    }
    const fc = fireComp(m4);
    const v = {cal:Math.round(cal*10)/10, est:Math.round(e.est*10)/10,
               h2h:(e.h2h==null?null:Math.round(e.h2h*10)/10),
               banMine:banMine, banFoe:banFoe, fire:fc, roleGap:rg,
               dps:(e.comp && e.comp.parts) ? (e.comp.parts.dps||0) : 0};
    _PB_CACHE[key] = v;
    return v;
  }catch(err){ return null; }
}
function blendPostBan(arr, step){
  if(!step || step.t!=='pick' || step.s!=='my' || step.i !== 4) return arr;
  const pool = arr.slice().sort(function(a,b){ return b.sc-a.sc; }).slice(0, 14);
  const vals = [];
  pool.forEach(function(r){ r._pb = postBanEstOf(r.code, step); if(r._pb) vals.push(r._pb.cal); });
  if(vals.length < 5) return blendFinalEst(arr, step);        /* 상대 픽이 덜 찼으면 기존 방식 */
  const mean = vals.reduce(function(a,b){ return a+b; }, 0) / vals.length;
  const nmOf = function(c){ return (c && H[c]) ? H[c].name : ''; };
  pool.forEach(function(r){
    if(!r._pb) return;
    let d = Math.max(-5, Math.min(5, (r._pb.cal - mean) * 0.85));
    /* 밴 뒤에 무너지는 카드는 승률과 별도로 한 번 더 — 사용자: "밴 맞고 망하는 픽보다 밴 후에도 이기는 픽" */
    const f = r._pb.fire, collapse = [];
    if(f.carry === 0){ d -= 1.0; collapse.push('캐리 딜 0명'); }
    else if(f.deficit > 0){ d -= 0.6; collapse.push('화력 '+(f.carry + 0.5*f.bru)+'점/2'); }
    if(f.care === 0){ d -= 0.6; collapse.push('케어 0명'); }
    d = Math.round(d*10)/10;
    if(Math.abs(d) < 0.05) return;
    r.sc += d; r._pbdelta = d;
    r.why = (r.why || []).concat([{w: Math.abs(d)+2.0, fe:1, warn: d<0?1:0,
      t:'<b>최종 밴 이후 4:4</b> — 상대 <b>'+esc(nmOf(r._pb.banMine))+'</b> 밴'
        + (r._pb.banFoe ? ' · 내 <b>'+esc(nmOf(r._pb.banFoe))+'</b> 밴' : ' · 상대 5픽은 아직 미지')
        + ' 구도에서 예상 <b>'+pc(r._pb.cal)+'%</b>'
        + (collapse.length ? ' ('+collapse.join('·')+')' : '')
        + (d>0 ? ' · 조합에 <b>+</b>' : ' · 조합에 −')}]);
  });
  arr.sort(function(a,b){ return b.sc-a.sc; });
  return arr;
}

function banMini(rows, side){
  return '<div class="mini2" data-banmini="'+side+'">'+rows.map(function(r,i){    const h=H[r.code];
    const tag = side==='my'
      ? '<b>'+pc(banShowPct(r))+'%</b>'
      : '<b class="dn">'+pc(banShowPct(r))+'%</b>';
    const tip = esc(h.name)+' — '+(side==='opp'?'잘리면 내 승률(위협 +'+fmt(r.threat||0)+')':'밴 뒤 내 승률(위협 +'+fmt(r.threat||0)+')')+' · 참고용 목록입니다';
    return '<div class="row" title="'+tip+'"><i>'+(i+1)+'</i>'
      + '<img src="'+IMG(h.code)+'" alt="" onerror="this.style.visibility=\'hidden\'">'
      + '<span>'+esc(h.name)+'</span>'+tag+'</div>';
  }).join('')+'</div>';
}
function banShowPct(r){
  const x = (r && r.ban) ? r.ban : null;
  const e2 = x ? x.est2 : null;
  return calDisplay(r.est, e2 ? e2.h2h : null, e2 ? e2.mySyn : null).p;
}
function banCardHTML(r, side, histCode){
  const h=H[r.code];
  const one = r.rank===1 ? ' one' : '';
  const hist = typeof histCode==='string';             // v4.11 : 복기 모드
  const isSel = hist && histCode===r.code;
  const cls = 'bc'+one+(side==='opp'?' opp':'')+(isSel?' sel':'');
  /* v4.21 : 화면 숫자는 실전 보정값(모델 원값은 정렬에만 쓴다) */
  const showEst = function(){ return banShowPct(r); };
  const main = side==='my'
    ? '<span class="sc">'+pc(showEst())+'%<small>밴 뒤 내 승률</small></span>'
    : '<span class="sc">'+pc(showEst())+'%<small>잘리면 내 승률</small></span>';
  const dlt = (r.delta>=0? '+':'')+pc(r.delta)+'p';
  /* v4.6.1 : 순위가 예상 승률만으로 정해지지 않으므로 배지도 위협을 함께 본다 */
  const tv = 0.35*(r.threat||0);
  const risk = side==='opp'
    ? '<span class="risk '+riskOf(Math.abs(r.delta)+tv).k+'">'+riskOf(Math.abs(r.delta)+tv).t+'</span>'
    : (function(){ const val = r.delta + tv; const k = val>=1.0?'h':(val>=0.4?'m':'l');
        const t = val>=1.0?'밴 가치 높음':(val>=0.4?'밴 가치 보통':'밴 가치 낙음');
        return '<span class="risk '+k+'">'+t+'</span>'; })();
  const thr = (r.threat||0)>=0.5
    ? ' · 위협 <b>+'+fmt(r.threat)+'</b>'
    : '';
  const btn = hist
    ? (isSel
        ? '<span class="tg sel" style="flex:1;text-align:center;padding:4px 0">✅ 당시 선택</span>'
        : '<button class="btn pri" data-histapply="'+r.code+'">이 카드로 교체</button>')
    : (side==='my'
      ? '<button class="btn pri" data-apply="'+r.code+'">이 카드 밴</button>'
      : '<button class="btn" data-apply="'+r.code+'">이 카드가 밴됨</button>');
  return '<div class="'+cls+'" data-banrec="'+r.code+'" data-threat="'+fmt(r.threat||0)+'">'
    + '<div class="h"><span class="rk">'+r.rank+'</span>'
    +   '<span class="av"><span class="ini">'+esc(h.name.slice(0,1))+'</span><img src="'+IMG(h.code)+'" alt="" onerror="this.style.display=\'none\'">'+elIcon(h.el)+'</span>'
    +   '<span class="nm">'+esc(h.name)+'<small>'+elName(h.el)+' · '+esc(h.role||jobName(h.job))+' · '+dlt+thr+'</small></span>'
    +   main + '</div>'
    + '<div>'+risk+'</div>'
    + '<ul class="why">'+r.why.slice(0,3).map(w=>'<li class="'+(w.hot?'hot ':'')+'">'+w.t+'</li>').join('')+'</ul>'
    + '<div class="act">'+btn+'</div></div>';
}
function renderBanPanel(rec){
  const side = rec.step.s;
  const main = rec.arr.slice(0,4);
  const others = banCandidates(side==='my'?'opp':'my').map(banToRec);
  $('recTitle').textContent = side==='my' ? '내 최종 밴 추천' : '상대가 밴할 카드';
  $('recBadge').textContent = side==='my' ? '내 최종 밴' : '상대 최종 밴 예상';
  $('recBadge').className = 'badge '+(side==='my'?'gold':'opp');
  $('recCap').textContent = '3픽(밴가드) 제외 · 4명 비교';
  const dwB = $('dealerWarn'); if(dwB) dwB.style.display = 'none';
  const rmB = $('rmStrip'); if(rmB) rmB.style.display = 'none';
  const csB = $('caseStrip'); if(csB) csB.style.display = 'none';
  syncRecHead();
  if(!main.length){
    $('recList').innerHTML = '<div class="sub" style="padding:10px">5:5 픽이 모두 끝나야 계산됩니다.</div>';
    $('recCount').textContent=''; $('recFoot').textContent=''; return;
  }
  const head1 = side==='my' ? '밴할 카드 (내가 고르는 순서)' : '상대가 노릴 내 카드 (위험한 순서)';
  const head2 = side==='my' ? '상대 최종 밴 예상 (내 카드 위험)' : '내 최종 밴 추천 (참고)';
  $('recList').innerHTML = '<div class="banWrap">'
    + battlePlanHTML()
    + '<div class="banSec'+(side==='opp'?' opp':'')+'"><h4>'+head1+' <span>1~4순위</span></h4>'
    +   main.map(r=>banCardHTML(r, side)).join('')
    + '</div>'
    + '<div class="banSec'+(side==='my'?' opp':'')+'"><h4>'+head2+' <span>1~4순위</span></h4>'
    +   banMini(others, side==='my'?'opp':'my')
    + '</div>'
    + '<div class="bhint">표시된 승률은 <b>밴이 끝난 뒤 4:4 조합</b>의 예상 승률입니다. 픽 순서가 아니라 조합(집합)으로만 계산합니다.<br>v4.17부터 50% 착시를 보정했습니다 — <b>랭커 평균(약 58%)을 뺀 상호 매치업</b> + <b>19,438판 실제 팀 맞대결</b> + <b>조합 동반 승률</b>로 계산합니다.<br>순위는 그 승률에 <b>카운터·태그 무력화·실전 1:1 매치업·후밴 위협</b>을 더해 정합니다(최대 +6).'
    + (side==='opp' ? '<br><a class="lnkfin" data-act="finish" role="button">상대 최종 밴을 모르면 기록 없이 마치기</a>' : '')
    + '</div>'
    + '</div>';
  $('recCount').textContent = '';
  $('recFoot').textContent = side==='my' ? '내 최종 밴 — 1순위 추천' : '상대 최종 밴 — 위험 1순위';
}

