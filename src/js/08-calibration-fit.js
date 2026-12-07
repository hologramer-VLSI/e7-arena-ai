/* ---------------- v4.3 : 내 전적(VLSI) 맞춤 ----------------
   work/vlsi_battles.json — VLSI(한국, nick_no 59561606) 실제 전적 68판.
   · 표본 5판 이상만 내 픽 추천 점수에 반영 (55%+ 가산 / 40% 미만 감산)
   · 프리밴은 '내 주력 덱을 실제로 잡는 카운터' + 랭커 프리밴을 결합
   · 3픽(밴가드) = 내 에이스 보호 / 4·5픽 = 1픽 밴 대비 딜러 확보 */
const PSS = (playerStats && playerStats.heroes) ? playerStats.heroes : {};
/* ════════════════════════════════════════════════════════════════════
   v4.22 : 19,438판 실전 캘리브레이션 — 개인 68판 의존 제거(사용자 지시 #14860)
   검증 방식(work/calib_v422.py · work/backtest_v422.py):
     · 19,438판을 짝수 판(학습) / 홀수 판(평가)으로 나눠, 학습 절반으로 맞대결·조합 표를 만들고
       평가 절반 9,719판 × 양방향 19,438행에서 모델 est와 실제 승패를 비교(홀드아웃).
     · 홀드아웃 구간표: est 47 → 실제 39.3% · 49 → 46.4% · 51 → 51.9% · 53 → 60.7% · 55 → 66.5%
       → est는 방향은 맞지만 폭이 좁다(수축 과다). 로지스틱 적합 기울기 0.1455.
     · 캘리브레이션 후 Brier 0.2431 (보정 전 0.2467 · 50% 고정 0.2500).
   → 화면 숫자 = 100/(1+exp(-0.1455×(est-50))). 개인 승률·개인 전적은 쓰지 않는다.
     랭커 인플레는 est 안에서 이미 제거했고(MU 랭커 평균 MUBASE 차감), 남은 착시(수축 과다)만
     이 캘리브레이션으로 편다. 표본이 얇은 4:4는 50%로 한 번 더 수축한다. */
const CAL = {logit:0.1455, n:19438, holdout:9719, brier:0.2431, check:0.2467,
             fitBase:(playerStats && playerStats.wr) ? playerStats.wr : null};
function calRaw(est){
  const d = Math.max(-20, Math.min(20, est - 50));
  const L = CAL.logit;
  let p;
  if(Math.abs(d) <= 6){
    p = 100/(1+Math.exp(-L*d));
  } else {
    /* v4.32 : 계수 구간(est ±6) 밖은 로지스틱 외삽이 90%대까지 티어 오릅니다 —
       est 59.6 → 80.2%가 바로 그 경우(2026-12-04 02:12 판의 70.8%).
       계수 끝값에서 기울기만 1.8점/포인트로 꺾고 상한 72%(하한 28%)로 조인다. */
    const edge = 100/(1+Math.exp(-L*6*(d>0?1:-1)));
    p = edge + (Math.abs(d)-6)*1.8*(d>0?1:-1);
  }
  return Math.max(28, Math.min(72, p));
}
function calEstimate(est, sn){
  if(est==null) return {p:null, base:50, edge:null, conf:1};
  let p = calRaw(est);
  /* 저표본 착시 억제 — 근거 표본이 얇은 4:4는 50%로 수축해 과신을 막는다 */
  const conf = (typeof sn==='number') ? Math.max(0.30, Math.min(1, 0.40 + sn/500)) : 1;
  p = 50 + (p-50)*conf;
  /* v4.22 : '내 전적 맞춤'을 켠 경우에만 내 계정 기준선(44.1%)으로 한 번 더 옮긴다.
     기본(OFF)은 전체 19,438판 랭커 기준 확률 그대로 — 개인 데이터를 쓰지 않는다. */
  let personal = false;
  if(fitOn() && CAL.fitBase != null){
    p = 50 + (p-50)*0.90 + (CAL.fitBase - 50);
    personal = true;
  }
  p = Math.max(12, Math.min(88, p));
  return {p:p, base: personal ? CAL.fitBase : 50, edge:p-est, conf:conf, personal:personal};
}
function calLabel(p){
  if(p==null) return '';
  if(p>=53) return '우위';
  if(p>=49) return '근소 우위';
  if(p>=45) return '반반 이하';
  if(p>=40) return '불리';
  return '매우 불리';
}
/* v4.21 : 내가 진 38판에서 그 카드가 낸 것 — [판수, 평균 피해, MVP 수]
   (적 팀 기준 · 2026-11-08~11-16 68판 실측. 표본 5판 이상만) */
const ECARRY = {c2007:[11,26087,4], c1073:[5,20558,4], c2185:[9,20087,4], c1168:[8,16428,1],
                c2001:[7,14843,1], c1192:[8,14723,2], c1172:[5,13872,4], c5033:[5,12789,1],
                c1133:[6,12245,1]};
function ecarryIdx(code){
  const e = ECARRY[code]; if(!e) return 0;
  return (0.08*e[1]/1000 + 0.25*e[2]) * Math.min(1, e[0]/8);
}
/* v4.21 : 내가 가장 많이 진 카드 — 68판에서 그 카드가 '상대 팀'에 있을 때의 내 성적.
   [상대 등장 판수, 내 승] · 표본 8판 이상만. (리안나 12판 3승 · 하루 10판 2승 · 리나크 11판 3승) */
const EBEAT = {c2185:[12,3], c1168:[11,3], c1192:[10,2], c2001:[10,3], c5154:[12,4], c2131:[28,11]};
const MYREC = {c2124:[35,15], c2007:[28,13], c2053:[27,12], c1073:[23,10], c2131:[28,11],
               c1183:[27,14], c2185:[26,10], c5147:[20,9], c1172:[18,10], c2079:[19,9],
               c1153:[14,8], c6005:[16,10], c1176:[12,5], c1133:[12,5], c5112:[9,3]};
function myRec(code){
  const r = MYREC[code]; if(!r || r[0] < 8) return null;
  return {n:r[0], w:r[1], wr:100*r[1]/r[0]};
}
/* v4.5.4 : 기본값 OFF (사용자 지시).
   v4.5.3 이하는 기본이 ON이어서 저장값 '1'이 '기본값'인지 '직접 켠 값'인지 구분되지 않는다.
   그래서 v4.5.4 첫 실행에서 1회만 OFF로 맞추고(마이그레이션 표시), 그 뒤 사용자가 헤더의
   '👤 내 전적 맞춤'을 누른 값은 그대로 저장·유지한다. */
let FIT = {on:false};
(function(){
  try{
    const MIG='454';
    if(localStorage.getItem('e7rta.fitMig') !== MIG){
      FIT.on = false;
      localStorage.setItem('e7rta.fit','0');
      localStorage.setItem('e7rta.fitMig', MIG);
    } else {
      FIT.on = localStorage.getItem('e7rta.fit') === '1';
    }
  }catch(e){ FIT.on = false; }
})();
function fitOn(){ return !!(FIT.on && playerStats); }
function fmtPct(v){
  if(v==null) return '—';
  const r = Math.round(v*10)/10;
  return (r===Math.round(r) ? String(Math.round(r)) : r.toFixed(1));
}
function pStat(code){
  const v = PSS[code]; if(!v) return null;
  const n = v[0]||0, w = v[1]||0;
  return {n:n, w:w, wr: n? 100*w/n : null, fp:v[2]||0, bn:v[3]||0};
}
let CORE = null;
function myCore(){
  if(CORE) return CORE;
  const arr = LIST.map(function(h){ return {c:h.code, p:pStat(h.code)}; })
    .filter(function(x){ return x.p && x.p.n>=5 && x.p.wr!=null; });
  const out = [];
  // 1) 내가 잘 이기는 에이스 (55%+) — 표본 많은 순 4명
  arr.filter(function(x){ return x.p.wr>=55; })
     .sort(function(a,b){ return (b.p.n-a.p.n) || (b.p.wr-a.p.wr); })
     .forEach(function(x){ if(out.length<4) out.push(x.c); });
  // 2) 자주 쓰는 카드 중 승률 45% 이상 — 6명까지
  arr.filter(function(x){ return x.p.wr>=45 && x.p.n>=8; })
     .sort(function(a,b){ return b.p.n-a.p.n; })
     .forEach(function(x){ if(out.length<6 && out.indexOf(x.c)<0) out.push(x.c); });
  CORE = out;
  return out;
}
function playerBadge(code){
  if(!fitOn()) return '';
  const p = pStat(code); if(!p || p.n<5 || p.wr==null) return '';
  const wInt = Math.round(p.wr);
  if(p.wr>=55) return '<span class="pb good">👤 내 전적 '+wInt+'% ('+p.n+'판)</span>';
  if(p.wr<40)  return '<span class="pb bad">👤 내 전적 저조 '+wInt+'% 주의</span>';
  return '<span class="pb mid">👤 내 전적 '+wInt+'% ('+p.n+'판)</span>';
}
/* 내 주력 덱을 실제로 위협하는 카드인가 (프리밴 결합용) */
function deckThreat(code){
  if(!fitOn()) return null;
  const h = H[code]; if(!h) return null;
  let sum = 0, cnt = 0, hits = [];
  myCore().forEach(function(mc){
    if(mc===code || !H[mc]) return;
    const M = H[mc];
    let w = 0, txt = '';
    const dw = ctrW(M.ctr, code);
    if(ctrOffHit(M, code)){ w = 3.2; txt = '공식 지표 카운터'; }
    else if(dw >= 0.7){ w = 3.2*dw; txt = '카운터 '+(M.ctr.indexOf(code)+1)+'순위'; }
    else if((EXTRA[code]||[]).indexOf(mc)>=0){ w = 2.6; txt = '기믹 카운터'; }
    else {
      const mu0 = muWR(code, mc);
      if(mu0 && mu0.n>=60 && mu0.wr>=62){ w = 1.4; txt = '실전 '+pc(mu0.wr)+'% ('+mu0.n+'판) 우위'; }
      else {
        const te = tagEdges(h, M);
        if(te.v>=1.6 && mu0 && mu0.n>=40 && mu0.wr>=56){ w = 1.1; txt = '<b>'+te.msgs[0].def+'</b> 무력화'; }
      }
    }
    if(w>0){ sum += w; cnt++; hits.push({w:w, name:M.name, t:txt}); }
  });
  if(!cnt) return null;
  hits.sort(function(a,b){ return b.w-a.w; });
  const bonus = Math.min(4.6, 0.75*sum + 0.7*(cnt-1));
  return {sc:sum, cnt:cnt, bonus:bonus, best:hits[0], hits:hits, n:myCore().length};
}
/* 화력(딜러/브루저) 판정 — 역할 텍스트 기준 */
function fireOf(h){
  if(!h) return null;
  const r = h.role || '';
  if(r.indexOf('브루저')>=0) return '브루저';
  if(r.indexOf('누커')>=0 || r.indexOf('딜러')>=0) return '딜러';
  return null;
}
/* 4:4 화력 점검 — 밴가드(3픽)를 뺀 4명 중 1명이 밴된다.
   1픽이 딜러면 그 카드가 잘릴 위험을 먼저 계산해 '확실히 남는 딜러'를 센다. */
function fireStatus(){
  const picks = S.my || [];
  const nonGuard = [];
  picks.forEach(function(c,i){ if(c && i!==2) nonGuard.push(c); });
  /* v4.41 : 점수로 센다 — 캐리 딜 1.0 · 브루저 0.5 (fireComp와 같은 등급) */
  const grd = nonGuard.map(fireGrade);
  const carries = grd.filter(function(g){ return g===2; }).length;
  const brus    = grd.filter(function(g){ return g===1; }).length;
  const fires = nonGuard.filter(function(c){ return fireOf(H[c]); });   // 화면·호환용(브루저 포함)
  const g2 = picks[2] ? fireGrade(picks[2]) : 0;
  const guardPts = g2 === 2 ? 1 : (g2 === 1 ? 0.5 : 0);
  const guardFire = guardPts > 0 ? 1 : 0;
  const firstFire = !!(picks[0] && fireGrade(picks[0]) > 0);
  const banHit = !!(S.oppBan && S.oppBan!==picks[2] && picks.indexOf(S.oppBan)>=0 && fireGrade(S.oppBan) > 0);
  const pts = carries + 0.5*brus;
  const lost = banHit ? (fireGrade(S.oppBan) === 2 ? 1 : 0.5) : (firstFire ? 1 : 0);   // 상대 최종 밴 1명
  const guaranteed = Math.max(0, pts - lost) + guardPts;
  /* v4.13 : 최악 기준 — 상대 최종 밴 1명이 (밴가드가 아닌) 내 화력에 반드시 들어오는 경우.
     4~5픽에서는 '최종 밴 뒤에도 화력 2.0점이 남는가'로 판정한다. */
  const worst = Math.max(0, pts - 1) + guardPts;
  const final = myFinal4().filter(function(c){ return fireGrade(c) === 2; }).length;
  const r2 = function(v){ return Math.round(v*100)/100; };
  return {fires:fires.length, guardFire:guardFire, firstFire:firstFire, banHit:banHit,
          carry:carries, bru:brus, pts:r2(pts), guardPts:r2(guardPts),
          guaranteed:r2(guaranteed), deficit:r2(Math.max(0, FIRE_TARGET-guaranteed)),
          worst:r2(worst), deficitWorst:r2(Math.max(0, FIRE_TARGET-worst)), final:final};
}
/* ── v4.19 : 메인 딜러 / 벽 파훼 기믹 / 상대 기믹 벽 ────────────────────────
   전투 #92552529 : 상대 `조장 아룬카`(인왕서기 — 나를 제외한 아군 단일 지정 불가)
   + `보검의 군주 이세리아`(엘브리스의 보검 100% — 아군 피격 시 반격)·`살로메`·`마피네`
   조합에서, 단일 점사는 아룬카가 막고 광역은 반격을 맞는 '벽'이 섰다.
   그런 판은 1:1 승률이나 소표본 덱 점수가 아니라
   (1) 실제로 벽을 뚫는 기믹(봉인·비반격·강화해제·고정피해·관통)을 가진 메인 딜러와
   (2) 최종 밴 1명이 들어와도 파훼 메인 딜러가 2명 남는 조합으로 판단한다. */
/* ══ v4.41 : 화력 등급 — 픽 단계(bal)와 4:4 화력 공백(dps)이 같은 함수를 쓴다 ══════════
   2026-12-07 09:41 패배 : 5픽 추천에서 살로메(브루저)가 '딜러 확보' bal +9.8을 받아
   1위(28.4)에 올랐는데, 살로메를 뽑고 디에네가 밴당한 4:4는 '화력 공백 — 캐리 딜
   1명(심해의 눈 후미르)뿐'(-3.8)으로 43.7%가 났다(엘비라 55.9%).
   원인은 두 판정이 서로 다른 함수를 쓴 것 :
     · 픽 단계 fireStatus() → fireOf()  = 브루저도 '화력 1명'으로 센다(살로메가 딜러 확보)
     · 4:4 compMatchup()   → mainFire() = 누커·딜러만 '캐리 딜'로 센다(살로메는 화력 공백)
   → 392명 전원을 '캐리 딜 2(누커·딜러) / 브루저 1(화력 보조·0.5점) / 그 외 0'의 단일
     등급으로 통일하고, 목표 화력 2.0점을 두 판정이 함께 쓴다. 브루저는 딜을 보태지만
     1딜 3탱/서포터를 메우지는 못한다(2026-12-04 22:58 하루 브루저가 화력으로 세어져
     디에네 1딜 조합이 50.1%로 나온 판). */
const FIRE_TARGET = 2.0;
function fireGrade(code){
  const h = H[code]; if(!h) return 0;
  const r = String(h.role || '');
  if(r.indexOf('누커') >= 0 || r.indexOf('딜러') >= 0) return 2;      // 캐리 딜
  if(r.indexOf('브루저') >= 0) return 1;                              // 화력 보조(0.5점)
  return 0;
}
function mainFire(code){ return fireGrade(code) === 2; }   // 브루저·탱·힐·서포터는 캐리 딜이 아니다
/* 조합의 화력 구성 — 픽 단계·4:4 판정·표시가 모두 이 함수를 쓴다 */
function fireComp(codes){
  const arr = (codes || []).filter(function(c){ return c && H[c]; });
  let carry = 0, bru = 0, sup = 0, care = 0;
  arr.forEach(function(c){
    const g = fireGrade(c);
    if(g === 2) carry++; else if(g === 1) bru++;
    const r = roleOf(H[c]);
    if(r === '탱' || r === '힐') sup++;
    if(isCareCard(H[c])) care++;
  });
  const score = carry + 0.5*bru;
  return {carry:carry, bru:bru, sup:sup, care:care, n:arr.length,
          score:Math.round(score*100)/100,
          deficit:Math.round(Math.max(0, FIRE_TARGET - score)*100)/100};
}
/* 이 카드가 상대 벽을 뚫는 기믹 — 없으면 ''
   v4.19 : 소멸은 '부활' 상대에게만 의미가 있다(인왕서기·반격은 못 깨다) — 상대를 넘겨 판정. */
function bypassOf(code, foe){
  const h = H[code]; if(!h) return '';
  if(findSlot(code,'봉인') || hasCond(code,'seal')) return '봉인';          // 인왕서기 같은 패시브 자체를 끄는 유일한 수단
  if(findSlot(code,'비반격') || hasCond(code,'uncounterable')) return '비반격';  // 광역·다단히트를 반격당하지 않음
  if(findSlot(code,'강화해제')) return '강화해제';                        // 보호막·버프(아룬카 보호막) 먼저 벗기기
  if(findSlot(code,'고정피해') || (h.tag||[]).indexOf('고정피해')>=0) return '고정피해';
  if(findSlot(code,'관통') || (h.tag||[]).indexOf('관통')>=0 || hasCond(code,'def_pen')) return '관통';
  const rev = (foe||[]).some(function(c){ return H[c] && (tagHas(H[c],'부활') || hasCond(c,'revive')); });
  if(rev && findSlot(code,'소멸')) return '소멸';                        // 부활 봉쇄는 부활 상대에게만
  return '';
}
/* 상대 기믹 벽 판정 — 단일 지정 불가 + 반격·반응 벽 */
function gimmickWall(foe){
  const f = (foe||[]).filter(function(c){ return !!H[c]; });
  if(f.length < 3) return null;
  const lock = f.filter(function(c){ return hasCond(c,'target_lock'); })[0] || null;
  const cnt = f.filter(function(c){
    if(hasCond(c,'counter') || hasCond(c,'self_counter') || hasCond(c,'reflect')) return true;
    if((H[c].tag||[]).indexOf('반격')>=0) return true;
    const k = fKit(c); if(k && /반격/.test(k.g||'')) return true;
    const t = topArt(c);
    return !!(t && t.a && t.a.cat === 'counter' && (t.pct||0) >= 25);
  });
  if(!lock && cnt.length < 2) return null;
  return {lock:lock, counter:cnt, heavy:(!!lock && cnt.length>=2)};
}
/* 3픽(밴가드)에 세울 내 에이스 — 내 전적 + 메타 */
function aceInfo(code){
  const h = H[code]; if(!h) return null;
  const ps = pStat(code);
  const isFire = !!fireOf(h);
  let bonus = 0, why = '', top = false;
  if(ps && ps.n>=5 && ps.wr!=null && ps.wr>=55){
    bonus += 3.2 + Math.min(2.4, (ps.wr-55)*0.35*(Math.min(1, ps.n/12)));
    why = '내 전적 '+fmtPct(ps.wr)+'% ('+ps.n+'판)';
    top = true;
  }
  const ci = myCore().indexOf(code);
  if(ci>=0 && ci<5){ bonus += 1.6; if(!why) why = '내가 가장 많이 쓰는 카드'; top = true; }
  // 딜러 가산은 위 '딜러 확보' 항이 이미 준다 — 여기서 또 주면 3픽이 딜러 전용 목록이 된다.
  // 3픽은 '밴가드' 자리이므로, 내가 실제로 이기는(내 전적 55%+) 딜러는 이 자리에 세운다
  if(isFire && ps && ps.n>=5 && ps.wr!=null && ps.wr>=55) bonus += 2.2;
  if(!bonus && h.rank<=12 && isFire){ bonus = 2.2; why = '랭커 메타 상위 딜러'; }
  if(bonus<=0) return null;
  return {bonus:Math.min(8.6, bonus), fire:isFire, wr:(ps?ps.wr:null), n:(ps?ps.n:0), why:why, top:top};
}
/* ---------------- v4.3+ : VLSI형 레전드 롤모델 ----------------
   VLSI와 비슷한 영웅 풀을 쓰면서 승률 64~75%를 낸 엠퍼러·레전드 고수의
   실제 2인 동반 승률 · 프리밴 조합을 추천에 결합한다. */
const RMC = {}, RMB = {};
(function(){
  if(!roleModel) return;
  (roleModel.combos||[]).forEach(function(c){
    const k1=c[0]+'|'+c[1], k2=c[1]+'|'+c[0];
    RMC[k1]=[c[2],c[3]]; RMC[k2]=[c[2],c[3]];
  });
  (roleModel.prebans||[]).forEach(function(p){
    RMB[p[0]]=(RMB[p[0]]||0)+p[2];
    RMB[p[1]]=(RMB[p[1]]||0)+p[2];
  });
})();
const RMT = {};
(function(){
  if(!roleModel) return;
  (roleModel.triples||[]).forEach(function(t){
    RMT[[t[0],t[1],t[2]].slice().sort().join('|')] = [t[3], t[4]];
  });
})();
function rmCombo(a, b){
  const q = RMC[a+'|'+b]; return q ? {n:q[0], wr:q[1]} : null;
}
function rmTriple(a, b, c){
  const q = RMT[[a,b,c].slice().sort().join('|')]; return q ? {n:q[0], wr:q[1]} : null;
}
function rmPrebanN(code){ return RMB[code]||0; }
function rmModels(){ return (roleModel && roleModel.models) ? roleModel.models : []; }
function fireCount(list){
  return (list||[]).filter(function(c){ return c && H[c] && fireOf(H[c]); }).length;
}
function toggleFit(){
  FIT.on = !FIT.on;
  try{ localStorage.setItem('e7rta.fit', FIT.on?'1':'0'); }catch(e){}
  renderFit(); renderAll();
  toast(fitOn() ? '내 전적 맞춤 ON — VLSI 실제 승률을 내 픽·프리밴 추천에 반영합니다'
                : '내 전적 맞춤 OFF — 랭커 11,913판 메타만 사용합니다');
}
function renderRmStrip(rec){
  const el = $('rmStrip'); if(!el) return;
  if(!(fitOn() && roleModel && rec && rec.kind==='pick' && rec.step)){ el.style.display='none'; return; }
  const hits = (rec.arr||[]).filter(function(r){ return r.rm; }).slice(0,2);
  if(!hits.length){ el.style.display='none'; return; }
  el.style.display = '';
  el.innerHTML = '<div class="rh">🏅 롤모델 고수 추천 — 같은 영웅 풀 고수들이 실제로 함께 이긴 픽</div>'
    + hits.map(function(r){
        const w = (r.why.find(function(x){ return x.rm; })||{}).t || '';
        const txt = w.replace(/<b>/g,'').replace(/<\/b>/g,'');
        return '<div class="rl"><button data-apply="'+r.code+'">'+esc(H[r.code].name)+'</button><span>'+esc(txt)+'</span></div>';
      }).join('');
}
function renderFit(){
  const b = $('btnFit'), st = $('fitSt');
  if(b){ b.classList.toggle('on', fitOn()); b.classList.toggle('off', !fitOn()); }
  if(st) st.textContent = fitOn() ? 'ON' : 'OFF';
}
/* 추천 탭 상단 안내 영역 — 경고·롤모델 스트립이 보일 때만 자리를 차지한다 */
function syncRecHead(){
  const h = $('recHead'); if(!h) return;
  const w = $('dealerWarn'), r = $('rmStrip'), c = $('caseStrip');
  const any = (w && w.style.display !== 'none') || (r && r.style.display !== 'none')
    || (c && c.style.display !== 'none');
  h.style.display = any ? '' : 'none';
}

