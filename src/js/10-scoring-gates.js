/* ---------------- scoring ---------------- */
const normPick = p => Math.log1p(Math.max(0,p))/Math.log1p(MAXPICK);
const normBan  = (b,p) => Math.min(1, Math.max(0,b)/40) * Math.min(1, Math.max(0,p||0)/4);
const winAdj   = w => Math.max(-0.6, Math.min(1.2, (w-50)/8));
/* 영웅 한 명의 종합 가치 — v4.35 : 매일 갱신되는 실전 표(RMDB→MDB)의 픽률·승률이 중심.
   공식 월간 표(meta-data.stats)는 두 표에 표본이 전혀 없을 때만 보조로 쓴다. */
function value(h){
  let v=0;
  const dp = dstPick(h.code), dw = dstWin(h.code);
  /* v4.38 : 픽률은 프리밴에 잘린 만큼 구조적으로 낮게 잡힌다 — 가용률로 나눠
     '살아 있을 때 실제로 쓰이는가'로 되돌린다(리제트 2.7% → 21.9%, 천칭 10.7% → 24.3%). */
  if(dp) v += 2.0*Math.log1p(Math.min(60, dp.pct * pbAvailScale(h.code)))/Math.log1p(30);
  if(dw) v += 1.5*winAdj(dw.pct);
  if(dp || dw) v += 0.25*Math.min(1, recentBanPct(h)/40);
  if(!dp && !dw){
    /* 실전 표에 아직 한 번도 안 나온 카드만 공식 표 폴백 */
    const m=h.m;
    if(m && m.pun>=20) v += 1.3*winAdj(shrink(m.puw,m.pun,90))*Math.min(1,m.pun/80);
    if(h.pick>0){
      v += 0.5*normPick(h.pick) + 0.35*normBan(h.ban,h.pick) + 0.35*winAdj(h.win)*Math.min(1,h.pick/6);
    }
  }
  return v;
}
function roleOf(h){
  const t=h.tag, r=String(h.role||'');
  /* v4.41 : 역할 판정 1차 기준을 role 문자열로 옮겼다.
     태그 우선이던 기존 규칙은 태그 하나로 몸통 역할을 덮어써서
       · 빌트레드(암살 누커)·메이린(누커) → '힐'   (태그 부활·회복)
       · 후미르(디버프 마법딜러)       → '탱'   (태그 보호막)
       · 헤카테(브루저)·아키(브루저)    → '힐', 이세리아(브루저) → '탱'
     으로 분류됐다. 그래서 4:4 '탱·힐 0명'·'화력 공백' 판정과 픽 단계 '딜러 확보(bal)'가
     같은 조합을 서로 다르게 봤다(2026-12-07 09:41 살로메 vs 엘비라).
     role 문자열에 아무 정보가 없을 때만 태그로 돌아간다. */
  if(r.indexOf('누커')>=0 || r.indexOf('딜러')>=0) return '딜러';
  if(r.indexOf('탱커')>=0 || r.indexOf('기사')>=0 || r.indexOf('방어')>=0) return '탱';   /* '브루저·탱커'는 전열을 서는 탱으로 */
  if(r.indexOf('브루저')>=0) return '브루저';
  if(r.indexOf('힐')>=0 || r.indexOf('서포터')>=0 || r.indexOf('정령사')>=0) return '힐';
  if(r.indexOf('오프너')>=0 || r.indexOf('속도')>=0) return '오프너';
  if(t.indexOf('회복')>=0||t.indexOf('부활')>=0) return '힐';
  if(t.indexOf('피해분배')>=0||t.indexOf('보호막')>=0) return '탱';
  if(t.indexOf('봉인')>=0||t.indexOf('기절')>=0||t.indexOf('수면')>=0||t.indexOf('도발')>=0||t.indexOf('침묵')>=0||t.indexOf('회복불가')>=0) return '디버퍼';
  return '딜러';
}
// 기믹 상성: [공격태그, 방어태그, 가중치, 설명문]
const BEATS = [
  ['분배무시','피해분배',2.4,'피해 분배를 무시'],
  ['소멸','부활',2.6,'부활 차단'],
  ['관통','보호막',1.5,'보호막 관통'],
  ['관통','피해분배',1.1,'분배 탱커 압박'],
  ['부상','회복',1.9,'회복 봉쇄(부상)'],
  ['회복불가','회복',1.3,'회복 불가'],
  ['강화무효','불사',1.7,'불사 무효화'],
  ['강화무효','보호막',1.1,'보호막 무효화'],
  ['강화해제','면역',1.2,'면역 해제'],
  ['강화해제','보호막',.9,'보호막 제거'],
  ['비반격','반격',1.5,'반격 불가 공격'],
  ['해제','봉인',1.1,'봉인 해제'],['해제','기절',.7,'기절 해제'],['해제','수면',.7,'수면 해제'],['해제','도발',.6,'도발 해제'],
  ['면역','봉인',1.0,'면역으로 봉인 차단'],['면역','기절',.6,'기절 면역'],['면역','수면',.6,'수면 면역'],
  ['게이지감소','게이지증가',.9,'행게 감소로 선턴 차단'],
  ['행게면역','게이지감소',1.0,'행게 조작 면역'],
  ['소울차단','불사',.9,'소울번 봉쇄로 불사 패시브 차단'],
  ['도발','추가공격',.5,'추가 공격 봉쇄'],
  ['기절','추가공격',.4,'턴 봉쇄']
];
function tagEdges(a,b){ // a가 b를 이기는 정도
  let s=0, msgs=[];
  BEATS.forEach(function(r){
    if(a.tag.indexOf(r[0])>=0 && b.tag.indexOf(r[1])>=0){ s+=r[2]; msgs.push({v:r[2], t:r[3], atk:r[0], def:r[1]}); }
  });
  return {v:s, msgs:msgs};
}
function tagSyn(a,b){
  let s=0, m='';
  const has=(h,t)=>h.tag.indexOf(t)>=0;
  if((has(a,'게이지증가')&&(has(b,'관통')||has(b,'추가공격'))) || (has(b,'게이지증가')&&(has(a,'관통')||has(a,'추가공격')))){ s+=1.1; m='선턴 이후 딜 연결'; }
  if(has(a,'피해분배')&&has(b,'회복')){ s+=.8; m='분배 탱커+힐 유지력'; }
  if(has(a,'보호막')&&has(b,'회복')){ s+=.7; m='보호막+회복 유지력'; }
  if(has(a,'봉인')&&has(b,'추가공격')){ s+=.8; m='봉인 후 추가타 마무리'; }
  if(has(a,'반격')&&has(b,'보호막')){ s+=.6; m='반격 브루저 보호'; }
  if(has(a,'부활')&&(has(b,'피해분배')||has(b,'보호막'))){ s+=.7; m='부활 축 유지'; }
  return {v:s, m:m};
}

/* ---------------- reasons ---------------- */
function fmt(v){ return (Math.round(v*10)/10).toFixed(1); }
function josa(name, withB, withoutB){
  const t=String(name).trim();
  const c=t.charCodeAt(t.length-1);
  const has = (c>=0xAC00 && c<=0xD7A3) ? ((c-0xAC00)%28)>0 : true;
  return name + (has? withB : withoutB);
}
function statLine(h){
  const dp=dstPick(h.code), dw=dstWin(h.code);
  if(dp){
    return srcLabel(dp.src)+' 픽 '+pc(dp.pct)+'%'
      + (dw?' · 승 '+pc(dw.pct)+'%':'')
      + (recentBanPct(h)>0?' · 밴 '+pc(recentBanPct(h))+'%':'');
  }
  if(h.pick>0) return '공식 픽 '+fmt(h.pick)+'% · 승 '+fmt(h.win)+'% · 밴 '+fmt(h.ban)+'%';
  return '표본 적음';
}

function enemiesState(){ return S.opp.filter(Boolean); }
/* v4.13 : 힐·해제(케어) 카드인가 — 학습 데이터(태그·스킬) 기준 */
function isCareCard(h){
  if(!h) return false;
  const code = h.code;
  /* 부활·불사를 '막는' 필드 카드(헤카테·잿빛 이세리아)는 케어가 아니다 */
  if(FIELD_FX[code] && FIELD_FX[code].deny === 'revive') return false;
  if(findSlot(code,'회복') || findSlot(code,'약화해제') || skHas(code,'rv')) return true;
  if(roleOf(h)==='힐' && (tagHas(h,'heal') || tagHas(h,'회복'))) return true;
  return false;
}
/* 4~5픽 시점: 상대 최종 밴 1명이 내 픽에 들어왔을 때 0명이 되는 축 */
function myAxisRisk(){
  const picks = (S.my||[]).filter(Boolean).filter(function(c){ return c !== S.oppBan; });
  const guard = S.my[2];
  const care = picks.filter(function(c){ return isCareCard(H[c]); });
  const fire = picks.filter(function(c){ return !!fireOf(H[c]); });
  /* 상대가 아직 밴을 안 했어도, 가장 위험한 1명이 잘린다고 보고 계산 */
  /* v4.13 : 케어가 1명이면 밴 1명에 0명, 아예 없으면 지금 0명 — 둘 다 '케어 확보' 신호 */
  const careRisk = care.length <= 1;
  return {careN:care.length, careName:care.length===1 ? H[care[0]].name : '',
          fireN:fire.length, careRisk:careRisk, careZero:care.length===0};
}
function mineState(){ return S.my.filter(Boolean); }

/* v4.13 : 추천 카드 '근거' 한 줄 — 내 스킬/패시브 원문 + 이 판 상대 실전 수치.
   사용자 지적("캐릭터 학습한 기반도 보여주라고 했잖아") 반영. */
function pickBasis(code, mine, foe){
  const h = H[code]; if(!h) return '';
  const bits = [];
  const mine1 = (mine||[]).filter(function(c){ return c!==code && H[c]; });
  const foe1  = (foe||[]).filter(function(c){ return H[c]; });
  /* ① 내 핵심 스킬 구성 (skill-ko: 1~3스 한국어 효과 라벨) */
  const ks = [];
  for(let i=1;i<=3;i++){
    const sl = slotOf(code, i);
    if(!sl || !sl.k.length) continue;
    ks.push(i+'스 '+sl.k.slice(0,2).join('·'));
  }
  if(ks.length) bits.push('<b>내 스킬</b> '+ks.join(' / '));
  /* ② 이 판 상대 중 가장 잘 맞는 매치업 — 실제 승률 */
  let mq = null;
  foe1.forEach(function(c){ const q = muWR(code, c); if(q && q.n>=20 && (!mq || q.wr>mq.wr)) mq = {c:c, q:q}; });
  if(mq && mq.q.wr >= 52) bits.push('상대 <b>'+esc(H[mq.c].name)+'</b> '+pc(mq.q.wr)+'% <small>('+mq.q.n+'판)</small>');
  /* ③ 내 조합과의 실전 동반 승률 */
  let bp = null;
  mine1.forEach(function(c){ const p = pairWR(code, c); if(p && p.n>=25 && (!bp || p.wr>bp.wr)) bp = {c:c, p:p}; });
  if(bp && bp.p.wr >= 53) bits.push('내 <b>'+esc(H[bp.c].name)+'</b> 동반 '+pc(bp.p.wr)+'% <small>('+bp.p.n+'판)</small>');
  /* ④ 이 카드의 패시브·발동 조건 원문 (392명 DB) */
  if(h.noteFull){
    const t = briefTxt(h.noteFull, 52);
    if(t) bits.push('<span class="nf">원문</span> '+esc(t));
  }
  return bits.slice(0,3).join(' · ');
}
/* ══ v4.40 : 실전 표본 게이트 — '이론 보정'이 실전 축을 덮지 못하게 ═══════════
   2026-12-07 01:03 선픽 판: 4픽 1위 아룬카(23.8)는 전체 실전 30,950판에서
   등장 0판(공식 픽률 0 · 상성 0 · 동반 0 · 이긴 덱 0)인데도 1~5위에 올랐다.
   점수 전부가 태그·역할·축 보정에서 나왔다 — 딜러 확보 bal +9.8 · 케어 축 axis +6.0 ·
   공식 시너지 syn +6.6 · 역할 arch +3.6 · 조합 cond +2.3 · 스킬 skx +2.3 ·
   세팅 eq +0.2 등 합 30점 이상. 같은 이유로 라이아(19판)·아키(293판)·페른(35판)도
   실전 카드를 제쳤다.
   왜 이런 일이 생겼나 — v4.13~v4.39에서 조합 밸런스(bal·axis)·시너지(syn·arch)·
   스킬(skx·skill)·세팅(eq) 축이 계속 늘었고, 그 축들은 표본과 무관하게 392명 전원에
   같은 식으로 적용되며, 상당수가 tanh 압축(±8) 밖 hard 버킷이라 선형으로 더해졌다.
   v4.39의 caseSampleCap은 '이긴 덱' 한 축만 상한을 걸었고, 보정 총합에는 상한이 없었다.
   사용자 원칙: '데이터에 없는 조합은 스킬·수치로 판단'(허용) / '전적이 아예 없는 카드를
   1순위로'(금지) → 카드는 후보에 남기되, 이론 보정 합계에 표본 비례 상한을 둔다. */
const THEO_N_FULL = 600;      /* 실전 600픽(약 2%) 이상이면 이론 보정 상한 없음 */
const THEO_K = {syn:1, syn2:1, arch:1, plan:1, oppNx:1, deny:1, dbl:1, form:1, cond:1,
                role:1, preban:1, art:1, exp:1, el:1, skill:1, eq:1, counter:1,
                hars:1, hgt:1, elv:1, dot:1, fz:1, brf:1, tempo:1, wall:1, comp:1,
                banrisk:1, imm:1, exp2:1, bal:1, axis:1, anti:1, weak:1, dps:1,
                fire:1, skx:1, bres:1, slotfit:1, revb:1};
/* 이 카드가 실제로 몇 판 등장했는가 — 최근 누적·14일 창·공식 픽률 환산 중 최댓값 */
function dataEvidence(code){
  const h = H[code]; if(!h) return 0;
  let n = 0;
  const d = dstAll(code);
  if(d && d.pun) n = Math.max(n, d.pun);
  if(h.m && h.m.pun) n = Math.max(n, h.m.pun);
  if(h.pick > 0) n = Math.max(n, Math.round(h.pick/100 * Math.max(1, DST_DB)));
  return n;
}
/* 표본 n판에서 허용되는 이론 보정 상한(점) — 0판 5.0 · 12판 7.0 · 40판 10.0 · 120판 15.0 · 400판 22.0 · 600판 이상 무제한
   기준: 실전 4·5픽에서 상위권 카드의 이론 보정 순기여 중앙값이 6~9점, 하위권까지 뻗으면 15점대다.
   그래서 0~40픽 카드는 '상위권 한 장'을 만들 수 있는 10점 미만으로 막고, 표본이 두꺼울수록 상한을 연다. */
const THEO_PTS = [[0,5.0],[12,7.0],[40,10.0],[120,15.0],[240,18.0],[400,22.0],[600,30.0]];
function theoryCap(n){
  if(n >= THEO_N_FULL) return Infinity;
  if(n <= 0) return THEO_PTS[0][1];
  for(let i=1;i<THEO_PTS.length;i++){
    const n1 = THEO_PTS[i][0], c1 = THEO_PTS[i][1];
    const n0 = THEO_PTS[i-1][0], c0 = THEO_PTS[i-1][1];
    if(n < n1) return c0 + (c1-c0)*(n-n0)/(n1-n0);
  }
  return Infinity;
}
/* ══ v4.40 : 픽 슬롯 역할 적합도 — 1~3픽 전용 카드가 마지막 자리에 오는 역전 ══
   2026-12-07 01:03 5픽: 실전 5픽 자리 45위·자리 점유 3.5%인 후미르(3픽 전용 64.5%)가
   19.1로 1위, 상대 3픽 하르세티(밴 불가)에 548판 63.3%인 기원의 라스가 2위로 밀렸다.
   마지막 자리는 상대 최종 밴으로 지킬 수 없어, 실전에 그 자리로 거의 안 나오는 카드를
   세우면 조합이 빈다 → 자리 전용도(ownShare)와 표본으로 감점한다. */
function slotRoleFit(code, idx){
  if(idx < 3) return null;
  const po = pickOrderFit(code, idx);
  if(!po || !po.tot || po.tot < 100) return null;
  const share = po.ownShare;
  const nRel = Math.min(1, po.tot/300);
  const lim = (idx >= 4) ? 0.06 : 0.05;
  if(po.bestSlot >= 0 && po.bestSlot <= 2 && po.bestShare >= 0.55 && share <= lim){
    const w = Math.min(1, (po.bestShare - share)/0.35) * nRel;
    const pen = ((idx >= 4) ? 2.6 : 2.0) + ((idx >= 4) ? 3.4 : 2.4)*w;
    return {v:-pen, share:share, bestSlot:po.bestSlot, rank:po.rank,
      t:'<b>자리 부적합</b> — 실전에서 <b>'+(po.bestSlot+1)+'픽</b> 전용('+pc(po.bestShare*100)+'%)인 카드입니다. '
        + (idx+1)+'픽 자리는 '+Math.round(share*1000)/10+'%'+(po.rank?' · 이 자리 '+po.rank+'위':'')+'뿐이고, '
        + ((idx>=4) ? '마지막 자리는 최종 밴으로 지킬 수 없어 여기 세우면 조합이 빕니다'
                    : '이 자리에 세우면 실전에서 쓰지 않는 자리라 조합이 어색해집니다')};
  }
  return null;
}
/* ══ v4.40 : 최종 밴 내성 — 밴률이 높은 한 장을 잃어도 4:4가 버티는가 ══════════
   사용자 지적: "내가 1위로 내놓던 것들이 다 밴된다". 앱 stats의 밴률(공식 전적검색과
   1~2%p 내 일치: 디에네 40.5 · 루트비히 35.4 · 리제트 34.8 · 벨리안 32.9)로,
   이 카드가 내 팀에서 유일하게 담당한 축(캐리 딜·힐·케어·탱·오프너)을 밴 1장으로
   잃는지 보고 감점한다. 축이 겹쳐 남으면 감점하지 않는다. */
function banResilience(code){
  const team = (S.my||[]).filter(function(c){ return c && H[c]; }).concat([code]).filter(function(c){ return !!H[c]; });
  if(team.length < 3) return null;
  const b = recentBanPct(H[code]);
  if(b < 15) return null;
  const rest = team.filter(function(c){ return c !== code; });
  const gap = function(arr){
    let n = 0;
    if(!arr.some(mainFire)) n++;
    if(!arr.some(function(c){ return roleOf(H[c])==='힐'; })) n++;
    if(!arr.some(function(c){ return isCareCard(H[c]); })) n++;
    /* v4.41 : 전열 축 = 탱 또는 브루저(역할 등급 통일에 맞춤) */
    if(!arr.some(function(c){ const r=roleOf(H[c]); return r==='탱'||r==='브루저'; })) n++;
    if(!arr.some(function(c){ return isOpenerCard(c) || roleOf(H[c])==='오프너'; })) n++;
    return n;
  };
  const d = gap(rest) - gap(team);
  if(d <= 0) return null;
  const v = -(1.1 + 1.1*d) * Math.min(1, b/40);
  return {v:v, ban:b, axes:d,
    t:'<b>최종 밴 내성</b> — 이 카드는 밴률 <b>'+pc(b)+'%</b>이고, 내 조합에서 '
      + d + '개 축(캐리 딜·힐·케어·전열·오프너)을 혼자 담당합니다. 밴 1장으로 지워지면 그 축이 빕니다'};
}
