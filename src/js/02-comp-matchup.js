/* ════════════════════════════════════════════════════════════════════
   v4.32 : 조합 단위 치명 상성 (전수 판정 + 28,225판 실측 계수)
   2026-12-04 02:12 패배 : 상대가 하르세티·헤카테·방관자 화영을 확정했는데도
   내 4·5픽이 부활 의존(기원의 라스)·빛속 2명(라스·루나)을 그대로 쌓았고,
   최종 밴도 에스텔을 잘라 정작 조합을 막는 카드를 남겼습니다.
   → 1:1 쌍 평균이 못 잡는 '조합 단위' 구멍을 스킬 원문에서 전수 판정해 직접 감점합니다.

   실측(19,438판 + 최근 8,787판 = 28,225판, 양방향):
   ① 전역 부활·불사 봉쇄(헤카테 c1178) 상대 — 내 부활 의존 0명 55.8%(627) →
      1명 52.9%(1,223) → 2명 47.3%(110). 부활 의존 1명당 -1.1, 2명이면 추가 -1.6.
   ② 속성 지정 추가피해(방관자 화영 c2128 → 광속) — 상대 화영일 때 내 빛속
      0명 58.9%(141) → 1명 56.3%(286) → 2명 48.9%(180). 2명부터 -2.6.
   ③ 속도 상한(하르세티) — 내 오프너 0명 55.3%(2,103) → 1명 48.7% → 2명 45.3%(364).
      1명당 -0.6, 2명부터 추가 -1.0 (카드 단위 hars 감점과 중복되지 않게 작게).
   ④ 점검했지만 넣지 않은 축(실측 근거 없음) : 상대 분배무시 × 내 분배 의존
      (0/1/2명 = 52.2/50.8/51.3% — 차이 없음), 내 딜러 부재(딜러0·탱힐3 = 50.4%,
      오히려 딜러3·탱힐0 = 47.1%) → 근거 없는 감점은 만들지 않습니다.
   ════════════════════════════════════════════════════════════════════ */
/* 부활 계열 명명 버프 — 원문에 '부활'이라는 단어 없이 부활 효과를 거는 것들 */
const REV_NAMED = {'신성한 약속':0.9};
function revDep(code){
  const h = H[code]; if(!h) return 0;
  const t = immPhrase(code); let d = 0;
  if(skHas(code,'rv')) d += 0.6;
  if(hasCond(code,'revive')) d += 0.3;
  Object.keys(REV_NAMED).forEach(function(k){ if(t.indexOf(k) >= 0) d += REV_NAMED[k]; });
  if(/(사망|죽으면|죽을\s*때|치명타를?\s*받으면)[^.]{0,40}부활/.test(t)) d += 0.6;
  if(/부활\s*(효과|시키|하여|하고)/.test(t) && !/부활할\s*수\s*없|부활\s*불가/.test(t)) d += 0.15;
  return Math.max(0, Math.min(1.5, Math.round(d*10)/10));
}
/* 상대가 전장 전체의 부활·불사를 막는가 — 2.0(부활+불사 모두) / 1.4(부활만) / 1.0(부활차단 스킬) */
function globalReviveBlock(code){
  const t = immPhrase(code);
  if(/모든\s*영웅은?\s*부활할\s*수\s*없고\s*불사\s*효과(?:를|가)?\s*받을\s*수\s*없/.test(t)) return 2.0;
  if(/부활할\s*수\s*없/.test(t)) return 1.4;
  if(skHas(code,'ar')) return 1.0;
  return 0;
}
/* '대상이 X속성이라면 피해량이 증가' — 내 어느 속성이 몇 명인지로 조합 감점 */
function elemBonusOf(code){
  const t = immPhrase(code);
  const m = t.match(/대상이\s*(광|암|화염|냉기|자연|에테르)\s*속성이라면\s*피해량이\s*증가/);
  if(!m) return null;
  return {'광':'light','암':'dark','화염':'fire','냉기':'ice','자연':'wind','에테르':'aether'}[m[1]] || null;
}
/* 전장 속도 상한(하르세티형) */
function speedCapOf(code){
  const t = immPhrase(code);
  return /자신\s*속도의\s*90%\s*(이하로\s*)?제한|속도가\s*전투\s*시작\s*시\s*이후로\s*고정/.test(t) ? 1 : 0;
}
function isOpenerCard(code){
  const h = H[code]; if(!h) return false;
  /* 실측 정의(28,225판)와 같은 기준 — 역할이 오프너·선턴이거나 opener/speed 태그 */
  const r = roleOf(h);
  return r === '오프너' || tagHas(h,'opener') || tagHas(h,'speed');
}
/* ══ v4.36 : c2148(파도의 균열 엘비라) 상대 실전 표 ═════════════════════════
   h2hPair(두 표 합산 28,225판) — 그 카드의 팀이 c2148의 팀을 이긴 비율.
   매일 23시 recent-db 가 자라면 표도 같이 갱신된다(내장 목록을 고정하지 않는다). */
let ELV_T = null;
function elvTable(){
  if(ELV_T) return ELV_T;
  const t = {};
  for(let i=0;i<LIST.length;i++){
    const c = LIST[i].code;
    const q = h2hPair(c, ELVIRA_CODE);
    if(q && q.n) t[c] = {wr: 100*q.w/q.n, n: q.n};
  }
  ELV_T = t;
  return t;
}
function elvVs(code){ return elvTable()[code] || null; }
/* 28,225판 60판 이상에서 45.5% 이하 = 실제 열세 */
function elvWeak(code){ const q = elvVs(code); return !!(q && q.n >= 60 && q.wr <= 45.5); }
/* 52% 이상 = 실제 강세 (50판 이상 — 태유처럼 50판대 강세 카드 포함) */
function elvStrong(code){ const q = elvVs(code); return !!(q && q.n >= 50 && q.wr >= 52); }
function elvWeakN(team){
  let n = 0;
  (team||[]).forEach(function(c){ if(c && elvWeak(c)) n++; });
  return n;
}
/* ══ v4.37 : 지속피해 조건부 카드 — 슈니엘(c1060)의 '해독'은 중독·맹독에서만 켜진다 ══════════
   392명 스킬 원문(skill-data) 전수 스캔 결과를 코드가 매번 다시 센다:
   · 중독·맹독을 실제로 거는 영웅 10명 — 샤룬(S1·S3 맹독)·키리스(S1 중독)·환영의 테네브리아(S1)·
     레브나(S1)·바알&세잔(S1)·비브리스(S3 70% 맹독)·레이(S3)·로만(S3)·알렉사(S2)·여름의 제자 알렉사(S2).
     이 중 S1(매 턴) 공급원은 5명 — 나머지 5명은 쿨·확률 조건부다.
   · 지속피해(중독·맹독·출혈·화상)를 거는 영웅은 모두 42명이고, 화상·출혈만 거는 32명은
     슈니엘 패시브를 켜지 못한다(원문: "아군이 중독, 맹독 상태라면").
   · 이렇게 '상대 지속피해'에 값이 묶인 카드는 392명 중 슈니엘 한 장뿐이다(해독 트리거 전수 확인).
   → 상대에 매 턴 독 공급원이 없거나 조건부(3스 70% 한 번)뿐이면 슈니엘은 3스 고정피해·보호막만
     남는데, 2026-12-04 22:58 판은 상대 유피네·이세리아·비브리스(3스 맹독 한 번)뿐인데도
     슈니엘을 4픽 1위(25.7)로 올려 최종 4인이 목디에네 1딜 3탱/서포터가 됐다.
     같은 판 실전 맞대결 슈니엘 vs 조향사 비브리스는 50.9%(1,468판)로 '카운터'라 부를 우위가 없다. */
const DOT_SRC_W = [1.0, 0.7, 0.45];       // S1(매 턴) · S2 · S3(쿨·확률 조건부)
const DOT_APPLY = /(중독|맹독|출혈|화상)[^.]{0,20}발생/;   // 'N개의 출혈 , 폭탄 을 발생'까지 잡는다
let DOT_T = null;
function dotTable(){
  if(DOT_T) return DOT_T;
  const t = {};
  try{
    Object.keys((SKD && SKD.h) || {}).forEach(function(c){
      const s = SKD.h[c]; const po = [], dp = [];
      (s.sk || []).forEach(function(x, i){
        const d = String(x.d || '');
        const m = DOT_APPLY.exec(d);
        if(!m) return;
        const w = DOT_SRC_W[Math.min(2, i)];
        const rec = {i:i, l:x.l, w:w, k:m[1]};
        dp.push(rec);
        if(m[1] === '중독' || m[1] === '맹독') po.push(rec);
      });
      t[c] = {po:po, dp:dp};
    });
  }catch(e){ /* skill-data 가 없으면 이 축은 끕니다 */ }
  DOT_T = t; return t;
}
function dotSrc(code){ return dotTable()[code] || {po:[], dp:[]}; }
/* 상대 조합의 독 압박 — 점수 합(1.0 이상이면 매 턴 독 공급원이 있다) */
function dotPress(foe){
  let po = 0, dp = 0; const list = [];
  (foe || []).forEach(function(c){
    const s = dotSrc(c); if(!s.po.length && !s.dp.length) return;
    let p = 0, d = 0;
    s.po.forEach(function(x){ p += x.w; });
    s.dp.forEach(function(x){ d += x.w; });
    po += p; dp += d;
    const first = s.po[0] || s.dp[0] || {};
    list.push({c:c, po:p, dp:d, slot:first.l || '', k:first.k || ''});
  });
  return {po:po, dp:dp, list:list};
}
/* 슈니엘 해독 조건 게이트 — 독 압박이 없거나 약하면 4·5픽 1순위 값이 아니다 */
const DOT_TRIG = {c1060:{lab:'해독(중독·맹독 해제)', pen:5.6, mid:3.6}};
function dotGateOf(code, foe){
  const g = DOT_TRIG[code]; if(!g) return null;
  if(!foe || !foe.length) return null;
  const p = dotPress(foe);
  let out;
  if(p.po >= 1.0)      out = {kind:'full', pen:0,       press:p};
  else if(p.po > 0)    out = {kind:'weak', pen:g.mid,   press:p};
  else                 out = {kind:'none', pen:g.pen,   press:p};
  /* 실전 맞대결 — 독 공급원만 상대로 좁혀 300판 이상일 때만 적는다 */
  const srcs = p.list.filter(function(x){ return x.po > 0; }).map(function(x){ return x.c; });
  const hv = (srcs.length && typeof h2hAvg === 'function') ? h2hAvg([code], srcs) : null;
  const n = hv ? (hv.w + hv.l) : 0;
  out.real = (hv && n >= 300) ? hv.wr : null; out.n = n;
  return out;
}
function compMatchup(mine, foe){
  const out = {pen:0, msgs:[], parts:{rev:0, elem:0, spd:0, elv:0, hgt:0, fz:0, brf:0, role:0, dps:0}, codes:{rev:null, elem:null, spd:null, elv:null, hgt:null, fz:null, brf:null, role:null, dps:null}};
  const M = (mine||[]).filter(function(c){ return !!H[c]; });
  const F = (foe||[]).filter(function(c){ return !!H[c]; });
  if(!M.length || !F.length) return out;
  /* ① 전역 부활·불사 봉쇄 × 내 부활 의존 */
  let gr = 0, grc = null;
  F.forEach(function(c){ const v = globalReviveBlock(c); if(v > gr){ gr = v; grc = c; } });
  if(gr > 0){
    const dep = M.filter(function(c){ return revDep(c) > 0; });
    const k = dep.length;
    if(k){
      const pen = (gr >= 1.4 ? 1.1 : 0.7) * k + (k >= 2 ? 1.6 : 0);
      out.pen -= pen; out.parts.rev = pen; out.codes.rev = grc;
      out.msgs.push({kind:'rev', code:grc, pen:pen,
        t:'상대 <b>'+esc(H[grc].name)+'</b>'+josa(H[grc].name,'이','가').slice(H[grc].name.length)+' <b>전장 부활·불사 봉쇄</b>(패시브) — 내 부활 의존 <b>'+k+'명</b>('
          + dep.slice(0,3).map(function(c){ return esc(H[c].name); }).join('·')+')의 부활이 아예 발생하지 않습니다'});
    }
  }
  /* ② 속성 지정 추가피해 × 내 해당 속성 다수 */
  F.forEach(function(e){
    const tgt = elemBonusOf(e); if(!tgt) return;
    const hit = M.filter(function(c){ return H[c].el === tgt; });
    if(hit.length < 2) return;
    const pen = Math.min(4.4, 2.6 + 1.0*(hit.length-2));
    if(pen > out.parts.elem){ out.parts.elem = pen; out.codes.elem = e; }
    out.msgs.push({kind:'elem', code:e, pen:pen,
      t:'상대 <b>'+esc(H[e].name)+'</b>'+josa(H[e].name,'은','는').slice(H[e].name.length)+' <b>'+(tgt==='light'?'광':tgt==='dark'?'암':elName(tgt))+'속성 대상에게 추가 피해</b>·처치 시 소멸 — 내 '+elName(tgt)+'속 <b>'+hit.length+'명</b>('
        + hit.slice(0,3).map(function(c){ return esc(H[c].name); }).join('·')+')이 그대로 노출됩니다'});
  });
  if(out.parts.elem){ out.pen -= out.parts.elem; }
  /* ③ 속도 상한 × 내 오프너 다수 */
  const sp = F.filter(function(c){ return speedCapOf(c); })[0];
  if(sp){
    const ops = M.filter(function(c){ return isOpenerCard(c); });
    if(ops.length){
      const pen = Math.min(2.8, 0.6*ops.length + (ops.length >= 2 ? 1.0 : 0));
      out.pen -= pen; out.parts.spd = pen; out.codes.spd = sp;
      if(ops.length >= 2) out.msgs.push({kind:'spd', code:sp, pen:pen,
        t:'상대 <b>'+esc(H[sp].name)+'</b>'+josa(H[sp].name,'이','가').slice(H[sp].name.length)+' <b>전장 속도를 자신의 90%로 상한</b> — 내 오프너 <b>'+ops.length+'명</b>('
          + ops.slice(0,3).map(function(c){ return esc(H[c].name); }).join('·')+')이 선턴을 잃습니다'});
    }
  }
  /* ③-b v4.39 : 속도 상한 × 내 '행게로 첫 전개를 여는' 카드(오프너 외) — 하르세티 3스는
     강화효과를 2턴 감소시키고 방어력을 관통한다. 실측 오프너 축(0/1/2명 55.3/48.7/45.3%)을
     기준으로, 같은 상한에 간접으로 걸리는 행게 지원 카드는 그 절반 계수로 더한다. */
  if(sp){
    const tp = M.filter(function(c){ return !!tempoDep(c) && !isOpenerCard(c); });
    if(tp.length){
      const ws = tp.reduce(function(a,c){ return a + (tempoDep(c).w||0); }, 0);
      const pen = Math.min(2.2, 0.9*ws);
      if(pen > 0.05){
        out.pen -= pen; out.parts.hgt = Math.round(pen*100)/100; out.codes.hgt = sp;
        out.msgs.push({kind:'tempo', code:sp, pen:pen,
          t:'상대 <b>'+esc(H[sp].name)+'</b> 속도 상한·턴 고정 아래에서 내 <b>행게·첫 전개 카드 '+tp.length+'명</b>('
            + tp.slice(0,3).map(function(c){ return esc(H[c].name); }).join('·')+')의 첫 턴이 함께 묶입니다'});
      }
    }
  }
  /* ③-c v4.39 : 미폴(c5112) 3스 — 강화효과 전부 해제 + 스킬 쿨타임 1턴 증가 × 내 첫 전개 카드 */
  if(F.indexOf('c5112') >= 0){
    const tp = M.filter(function(c){ return !!tempoDep(c); });
    if(tp.length){
      const ws = tp.reduce(function(a,c){ return a + (tempoDep(c).w||0); }, 0);
      const pen = Math.min(1.4, 0.5*ws);
      if(pen > 0.05){
        out.pen -= pen; out.parts.hgt = Math.round(((out.parts.hgt||0) + pen)*100)/100; out.codes.hgt = 'c5112';
        out.msgs.push({kind:'tempo', code:'c5112', pen:pen,
          t:'상대 <b>미지의 개척자 폴리티스</b> 3스(<b>강화효과 전부 해제·쿨 +1턴</b>) — 내 첫 전개 카드 <b>'+tp.length+'명</b>('
            + tp.slice(0,3).map(function(c){ return esc(H[c].name); }).join('·')+')이 한 턴 늦습니다'});
      }
    }
  }
  /* ③-d v4.39 : 엘비라(c1148) 투지 획득 100% 감소 × 내 투지 의존
     — 실전 60판 이상 48% 미만인 카드만 감점(유피네 53.2%·406판은 감점하지 않는다) */
  if(F.indexOf('c1148') >= 0){
    const dep = M.filter(function(c){ return fzDep(c) > 0; });
    const wk = dep.filter(fzWeak1148);
    if(wk.length){
      const pen = Math.min(3.2, 1.1*wk.length + 0.4*Math.max(0, dep.length - wk.length));
      out.pen -= pen; out.parts.fz = Math.round(pen*100)/100; out.codes.fz = 'c1148';
      out.msgs.push({kind:'fz', code:'c1148', pen:pen,
        t:'상대 <b>엘비라</b> 패시브 <b>적 투지 획득량 100% 감소</b> — 내 투지 의존 <b>'+dep.length+'명</b> 중 '+wk.length+'명('
          + wk.slice(0,3).map(function(c){ return esc(H[c].name)+' '+pc(fzVs1148(c).wr)+'%'; }).join('·')+')이 실제로 밀립니다'});
    } else if(dep.length){
      out.msgs.push({kind:'fz', code:'c1148', pen:0,
        t:'상대 <b>엘비라</b>가 <b>적 투지 획득량 100% 감소</b> — 내 투지 의존 <b>'+dep.length+'명</b>('
          + dep.slice(0,3).map(function(c){ return esc(H[c].name); }).join('·')+')이지만 실전 맞대결은 48% 이상이라 감점하지 않았습니다'});
    }
  }
  /* ③-e v4.39 : 보호막 전환(바사르 c2053) × 내 보호막 카드 */
  const bff = F.filter(function(c){ return barrierFlipTable()[c]; })[0];
  if(bff){
    const bc = M.filter(barrierCard);
    if(bc.length){
      const pen = Math.min(1.5, 0.5*bc.length);
      out.pen -= pen; out.parts.brf = Math.round(pen*100)/100; out.codes.brf = bff;
      out.msgs.push({kind:'brf', code:bff, pen:pen,
        t:'상대 <b>'+esc(H[bff].name)+'</b> 패시브 <b>보호막 전환</b> — 내 보호막 카드 <b>'+bc.length+'명</b>('
          + bc.slice(0,3).map(function(c){ return esc(H[c].name); }).join('·')
          + ')이 스킬을 쓸 때마다 보호막이 뒤집히고 행게 20%가 깎입니다'});
    }
  }
  /* ④ v4.36 : 상대 c2148 — 1스 '균열 가르기' 75% 2턴 봉인 + 패시브 방어력 관통 + 뒤틀린 일격(공포)·저주
     · 봉인은 스킬을 잠그고, 패시브 관통(치명·강타 없음)은 방어력으로 막지 못한다.
     · 내 조합에 28,225판 실측 45.5% 이하 카드가 겹칠수록 한 사람이 아니라 조합이 같이 짓밟힌다:
       1명 -1.1 / 2명 -2.7 / 3명 -3.4 / 4명 -4.1 (2026-12-04 22:06 패배: 율하·하루·아룬카가 동시에 묶임) */
  if(F.indexOf(ELVIRA_CODE) >= 0){
    const wk = M.filter(elvWeak);
    const k = wk.length;
    if(k){
      const pen = k === 1 ? 1.1 : Math.min(4.2, 2.7 + 0.7*(k-2));
      out.pen -= pen; out.parts.elv = pen; out.codes.elv = ELVIRA_CODE;
      out.msgs.push({kind:'elv', code:ELVIRA_CODE, pen:pen,
        t:'상대 <b>파도의 균열 엘비라</b>— <b>1스 2턴 봉인</b>·패시브 <b>방어력 관통</b> 앞에서 내 열세 카드 <b>'+k+'명</b>('
          + wk.slice(0,3).map(function(c){ return esc(H[c].name)+' '+pc(elvVs(c).wr)+'%'; }).join('·')+')이 스킬을 잠기고 관통딜을 그대로 맞습니다'});
    }
  }
  /* ⑤ v4.37·v4.41 : 화력 공백 — 픽 단계(bal)와 같은 등급(fireComp)으로 판정한다
     2026-12-04 22:58: 에스텔·하루·슈니엘·목디에네(디에네 1딜 3탱/서포터) vs 유피네·이세리아·
     비브리스·후미르 — 조합 감점 0으로 예상 50.1%가 떴지만 실제로 딜이 모자랐다.
     2026-12-07 09:41: 5픽 추천이 살로메(브루저)를 '딜러 확보'로 1위에 올렸는데, 살로메가
     들어간 4:4는 캐리 딜 1명으로 43.7%가 났다 — 이제 같은 등급으로 한 곳에서 판정한다.
     · 캐리 딜 1.0 · 브루저 0.5, 목표 2.0 → 부족분에 비례해 -3.0/점(최대 -4.6)
     · 상대 유지력(회복·보호막·탱·힐) 2명 이상이면 +0.8 */
  if(M.length >= 4){
    const fc = fireComp(M);
    out.fire = fc;
    if(fc.deficit > 0){
      const sus = F.filter(function(c){
        const hh = H[c]; if(!hh) return false;
        return tagHas(hh,'회복') || tagHas(hh,'보호막') || roleOf(hh)==='탱' || roleOf(hh)==='힐';
      });
      const base = fc.deficit >= 2 ? 4.6 : 3.0 * fc.deficit;
      const pen = base + (sus.length >= 2 ? 0.8 : 0);
      out.pen -= pen; out.parts.dps = Math.round(pen*100)/100; out.codes.dps = sus.length ? sus[0] : null;
      const carries = M.filter(function(c){ return fireGrade(c)===2; });
      const brus = M.filter(function(c){ return fireGrade(c)===1; });
      out.msgs.push({kind:'dps', code:(sus[0]||null), pen:pen,
        t:'<b>화력 공백</b> — 캐리 딜 <b>'+fc.carry+'명</b>'
          + (carries.length ? '('+carries.map(function(c){ return esc(H[c].name); }).join('·')+')' : '')
          + (fc.bru ? ' + 브루저 '+fc.bru+'명' : '')
          + '뿐인 4인 조합 — 상대 유지력 <b>'+sus.length+'명</b>('
          + sus.slice(0,3).map(function(c){ return esc(H[c].name); }).join('·')
          + ')을 뚫을 딜이 부족합니다'});
    }
  }
  /* ⑥ v4.40 : 역할군 공백 — 탱·힐 0명 / 케어 0명 (화력 공백은 위 ⑤에서 단일 판정) */
  if(M.length >= 4){
    const fc6 = out.fire || fireComp(M);
    const rl = M.map(function(c){ return roleOf(H[c]); });
    const tankN = rl.filter(function(r){ return r==='탱'; }).length;
    const healN = rl.filter(function(r){ return r==='힐'; }).length;
    const careN = fc6.care;
    const addRole = function(pen, msg){
      out.pen -= pen;
      out.parts.role = Math.round(((out.parts.role||0) + pen)*100)/100;
      out.msgs.push({kind:'role', code:null, pen:pen, t:msg});
    };
    if(tankN === 0 && healN === 0){
      addRole(2.6, '<b>탱·힐 0명</b> — 내 4인이 전열을 받아줄 탱커도, 회복·해제 힐러도 없이 딜러진만 남았습니다'
        + ' ('+M.slice(0,4).map(function(c){ return esc(H[c].name); }).join('·')+'의 역할: '
        + rl.slice(0,4).map(roleShort).join('·')+')');
    } else if(careN === 0){
      addRole(1.8, '<b>케어 0명</b> — 회복·약화해제 카드가 없어 상대 갉기·제어에 그대로 말립니다'
        + ' ('+rl.slice(0,4).map(roleShort).join('·')+')');
    } else if(tankN === 0){
      addRole(1.0, '<b>탱커 0명</b> — 전열을 받아줄 카드가 없어 딜러진이 먼저 열립니다');
    }
  }
  out.pen = Math.round(out.pen*100)/100;
  return out;
}
/* ════ v4.32 : 상대가 앞으로 낼 카운터 각 — 노출 리스크 ══════════════════
   "상대가 카운터 낼 것도 고려를 항상 해서 픽 추천해주고" (2026-12-04)
   상대 픽이 남아 있을 때, 내 조합(이 카드 포함)이 드러낸 축을 받아치는 카드가
   '아직 풀에 살아 있으면' 그 카드의 실제 픽률로 기대 노출을 계산해 감점·경고합니다.
   · 풀에 남아 있기만 해도 최소 12% 각으로 본다(람커는 실제로 카운터를 꺼낸다).
   · 상대 다음 픽 예상(oppThreats)에 들어 있으면 그 비중만큼 더합니다.
   · 픽률·카드 단위 감점(counter·hars)과 중복하지 않게 작게 두고, '경고'가 본체입니다. */
let PUN = null;
function punishers(){
  if(PUN) return PUN;
  const e = {light:[], dark:[], fire:[], ice:[], wind:[], aether:[]}, r = [], s = [];
  LIST.forEach(function(hh){
    const c = hh.code;
    const el = elemBonusOf(c); if(el && e[el]) e[el].push(c);
    if(globalReviveBlock(c) >= 1.4) r.push(c);
    if(speedCapOf(c)) s.push(c);
  });
  PUN = {elem:e, rev:r, spd:s};
  return PUN;
}
function exposureRisk(code, mine, foe, step){
  if(!step || step.t!=='pick' || step.s!=='my') return null;
  /* 1·2픽은 상대 정보가 적어 메타·자리 적합도가 우선 — 노출 경고는 3픽부터 */
  if((step.i||0) < 2) return null;
  const oppN = (S.opp||[]).filter(Boolean).length;
  const left = Math.max(0, 5 - oppN);
  if(!left) return null;
  const team = (mine||[]).filter(function(c){ return c && c!==code; }).concat([code]).filter(function(c){ return !!H[c]; });
  const N = punishers();
  const used = {};
  (S.my||[]).concat(S.opp||[]).forEach(function(c){ if(c) used[c]=1; });
  (S.myPre||[]).concat(S.oppPre||[]).forEach(function(c){ if(c) used[c]=1; });
  if(S.myBan) used[S.myBan]=1; if(S.oppBan) used[S.oppBan]=1;
  const lightN = team.filter(function(c){ return H[c].el==='light'; }).length;
  const darkN  = team.filter(function(c){ return H[c].el==='dark'; }).length;
  const revN   = team.filter(function(c){ return revDep(c)>0; }).length;
  const opN    = team.filter(function(c){ return isOpenerCard(c); }).length;
  /* v4.39 : 오프너뿐 아니라 '행게로 첫 전개를 여는' 카드도 속도 상한 앞에서 노출된다 */
  const tpW    = team.reduce(function(a,c){ const t=tempoDep(c); return a + (t ? t.w : 0); }, 0);
  const myTp   = tempoDep(code);
  const th = (typeof oppThreats === 'function') ? oppThreats(step.i) : null;
  const nextShare = {};
  if(th && th.top) th.top.forEach(function(x){ nextShare[x.c] = x.share; });
  const slotMul = 0.55 + 0.28*left;
  const groups = [];
  if(lightN >= 2 && H[code] && H[code].el === 'light')
    groups.push({list:N.elem.light, need:'빛', n:lightN, sev:2.0 + 0.8*(lightN-2), why:'빛속 '+lightN+'명'});
  if(darkN >= 2 && H[code] && H[code].el === 'dark')
    groups.push({list:N.elem.dark,  need:'암', n:darkN,  sev:1.8 + 0.7*(darkN-2),  why:'암속 '+darkN+'명'});
  if(revN >= 1 && revDep(code) > 0)
    groups.push({list:N.rev, need:'부활', n:revN, sev:1.6 + 0.9*(revN-1), why:'부활 의존 '+revN+'명'});
  if(opN >= 1 && isOpenerCard(code))
    groups.push({list:N.spd, need:'속도', n:opN, sev:0.9 + 0.7*(opN-1), why:'오프너 '+opN+'명'});
  /* v4.39 : 아직 상대 풀에 '속도 상한' 카드(하르세티)가 살아 있을 때 — 행게·첫 전개 카드도 같은 각 */
  if(tpW >= 0.4 && myTp)
    groups.push({list:N.spd, need:'속도', n:Math.round(tpW*10)/10,
      sev:(0.5 + 0.45*tpW) * (0.55 + 0.45*(myTp.w||0)), why:'속도·행게 의존 '+Math.round(tpW*10)/10+'명'});
  let best = null;
  groups.forEach(function(g){
    const live = g.list.filter(function(c){ return c!==code && !used[c] && H[c]; });
    if(!live.length) return;
    let miss = 1; const names = [];
    live.slice(0,6).forEach(function(c){
      const hh = H[c];
      let rate = 0;
      try{ rate = (recentPickPct(hh)||0)/100; }catch(e){ rate = 0; }
      if(!rate && hh.m && hh.m.pun && TOT) rate = hh.m.pun/(TOT/2);
      let p = Math.min(0.55, 0.12 + rate + 0.45*(nextShare[c]||0));
      p *= slotMul;
      miss *= (1 - Math.min(0.6, p));
      names.push({c:c, p:p, rate:rate});
    });
    const exp = 1 - miss;
    const v = -(0.8 + 2.4*exp) * g.sev;
    if(!best || v < best.v) best = {v:v, exp:exp, g:g, names:names};
  });
  if(!best) return null;
  const names0 = best.names.slice(0,2).map(function(x){
    return esc(H[x.c].name)+(x.rate ? '('+pc(x.rate*100)+'%)' : '');
  }).join('·');
  return {v:Math.max(-9, Math.round(best.v*100)/100), exp:best.exp, why:best.g.why, need:best.g.need,
    t:'<b>상대 카운터 각</b> — 상대 '+left+'픽이 남았고 내 '+best.g.why+'을 받아치는 <b>'
      + names0 + '</b>이(가) 아직 풀에 있습니다 (기대 노출 <b>'+Math.round(best.exp*100)+'%</b>)'
      + ' — 이 픽으로 그 축을 더 키우면 위험합니다'};
}

