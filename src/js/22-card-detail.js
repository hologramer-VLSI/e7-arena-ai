/* ════════════════════════════════════════════════════════════════
   v4.23 : 카드별 수치·스킬 — 392명 한국어 스킬 원문 + 실전 수치
   사용자 요청(#14916/#14934) : "데이터에 없는 조합이 상대로 나오면 어떻게 추천하니
   → 수치, 스킬설명 보고 판단도 필요해"
   · SKD.h[code].sk = 1·2·3스킬(이름·쿨타임·소울·설명·소울번), .f = 원문에서 뽑은 수치 특징
   · skillThreat(foe) = 상대 조합의 스킬 압박(행게·제어·눕·패시브·관통·광역·버프·해제·쿨밀·부활)
   · skillMatch(code,foe) = 내 카드가 그 압박을 수치로 얼마나 받아치는가 (이유 문장 포함)
   · caseDraft 표본이 얇으면(SN<8·프리밴 완화·상대 전원 미일치) 이 축의 가중을 키운다.
   ════════════════════════════════════════════════════════════════ */
const SKD = (function(){ try{ return JSON.parse(document.getElementById('skill-data').textContent); }catch(e){ return {h:{}}; } })();
function ski(code){ return (SKD.h && SKD.h[code]) || null; }
function skif(code){ const s=ski(code); return (s && s.f) ? s.f : {}; }
/* ── v4.25 : 명중 무관 추가피해 · 1:1 후반 캐리 ─────────────────────────────
   사용자 #15122 "마지막에 하루랑 이번 신캐랑 1대1로 남았고 추가피해로 결국 졌어".
   바니걸 메이드 세실리아(c5002)는 실전 픽률 0·태그 ['서포터'] 하나라 v4.24까지
   최종 밴에서 '위협 +0.0 · 표본 적음 · 4순위(꼴찌)'로 투명하게 취급됐다.
   그런데 스킬 원문에는 (1) 명중 여부와 관계없는 추가피해 (2) 최대 생명력·투지 비례 추가피해
   (3) 투지 최대 시 쿨타임 초기화 (4) 아군 회복 + 자가 행게 50%가 들어 있다.
   → 위협을 두 축으로 정량화한다. 형제 카드(뒤틀린 망령 카일론·슈니엘·루트비히·폴리티스·
     루이자·리무루·리나크)도 같은 식으로 전 영웅 공통 적용.
   fixedScore : 명중 무관·고정딜의 세기(0~1.2) — 회피·역속성·빗나감으로 못 막는다
   carryScore : 1:1로 남았을 때의 유지·역전력(0~6.6) — 4 이상이면 '1:1 후반 캐리' */
function fixedScore(f){
  if(!f) return 0;
  let v = 0;
  if(f.hitless)  v += 1.0;                                     // 명중 여부와 관계없이
  if(f.fixed)    v += Math.min(0.6, 0.2 + (f.fixed||0)/12000); // 고정 수치 추가피해
  if(f.extraHp)  v += 0.35;                                    // 최대 생명력 비례
  if(f.extraRes) v += 0.25;                                    // 투지·소울·집중 비례
  return Math.min(1.2, v);
}
function carryScore(f){
  if(!f) return 0;
  let v = 0;
  if(f.hitless || f.extraHp) v += 2.0;          // 막을 수 없는 추가피해
  if(f.fixed) v += 1.0;
  if(f.extraRes) v += 0.8;
  if(f.cdReset) v += 1.2;                       // 쿨타임 초기화 = 같은 화력 반복
  if(f.resSpend && f.resGain) v += 1.0;         // 투지 회복 → 소모 순환
  if(f.heal || f.selfHeal) v += 1.0;            // 자가·아군 회복
  if((f.crUp||0) >= 35) v += 0.6;               // 자가 행게 증가
  return v;
}
function carryBits(f){
  const b = [];
  if(f.hitless) b.push('명중 무관 추가피해');
  if(f.fixed) b.push('고정 '+f.fixed+' 추가피해');
  if(f.extraHp) b.push('최대 생명력 비례 추가피해');
  if(f.extraRes) b.push('투지 비례 추가피해');
  if(f.cdReset) b.push('쿨타임 초기화');
  if(f.resSpend && f.resGain) b.push('투지 회복 순환');
  if(f.heal) b.push('회복');
  if((f.crUp||0) >= 35) b.push('자가 행게 +'+(f.crUp||0)+'%');
  return b;
}
/* 단기 고화력 점사 — 관통·추가턴·확정 치명타를 가진 메인 딜러(캐리전 대응 수단) */
function burstPoint(code){
  const f = skif(code); if(!f) return false;
  if(f.pen && (f.extraTurn || (f.crUp||0) >= 50 || mainFire(code))) return true;
  if(f.extraTurn && mainFire(code)) return true;
  if(f.critAlways && mainFire(code)) return true;
  return false;
}
/* 내 카드가 이 압박을 실제로 끊는 수단 — 봉인·상처·회복불가·소멸·쿨밀기·자원차단 */
function carryAnswer(code){
  const f = skif(code), out = [];
  if(f.seal) out.push('봉인');
  if(f.injury) out.push('상처 '+(f.injury||'')+'%');
  if(f.unhealable) out.push('회복 불가');
  if(f.antiRevive) out.push('소멸');
  if(f.cdUp) out.push('쿨타임 최대 증가');
  if(FIELD_FX[code] && FIELD_FX[code].deny === 'soul') out.push('자원 획득 차단');
  return out;
}
/* 공식 통계·태그가 없는 카드는 스킬 원문에서 기믹 태그·설명을 채운다(전 영웅 공통) */
function mechTags(f){
  const t = [];
  if(f.hitless || f.extraHp || f.extraRes || f.fixed) t.push('추가피해');
  if(f.hitless) t.push('고정피해');
  if((f.crUp||0) >= 35 || f.crDown || f.crUpTeam) t.push('행게조작');
  if(f.dispel || f.dispelAll) t.push('강화해제');
  if(f.cdReset) t.push('쿨초기화');
  if(f.heal || f.selfHeal) t.push('힐러');
  if(f.resGain || f.resSpend) t.push('투지');
  return t;
}
function mechNote(f){
  const b = [];
  if(f.hitless) b.push('명중 여부와 관계없는 추가피해');
  if(f.extraHp) b.push('최대 생명력 비례 추가피해');
  if(f.extraRes) b.push('투지 비례 추가피해');
  if(f.cdReset) b.push('투지 최대 시 쿨타임 초기화');
  if(f.dispel >= 2) b.push('강화효과 '+f.dispel+'개 해제');
  if(f.crDown) b.push('행게 -'+f.crDown+'%');
  if(f.heal) b.push('아군 회복');
  return b.length ? ('스킬: ' + b.join(' · ')) : '';
}
(function applyMechIdentity(){
  LIST.forEach(function(h){
    /* 실전 표본·공식 태그가 있는 카드는 그대로 둔다 — 신캐/무표본만 보강.
       v4.26 : 공식 태그가 1개뿐인 카드는 최근 실전 표본이 생겨도 스킬 기믹 태그를 보완한다
              (바니걸 메이드 세실리아 = ['서포터'] 하나 → 추가피해·행게조작·강화해제·힐러 등). */
    const thinTag = !h.tag || h.tag.length <= 1;
    if((h.pick||0) > 0 || (h.ban||0) > 0) return;
    if((h.m && h.m.pun > 0) && !thinTag) return;
    const f = skif(h.code); if(!f) return;
    const mt = mechTags(f);
    if(mt.length && (h.tag||[]).length <= 3){
      const add = mt.filter(function(t){ return (h.tag||[]).indexOf(t) < 0; });
      if(add.length) h.tag = (h.tag||[]).concat(add);
    }
    if(!h.note){ const n0 = mechNote(f); if(n0) h.note = n0; }
  });
})();
const SKSRC = {game:'게임 원문', namu:'커뮤니티 정리', tr:'영문 원문 옮김', sum:'기믹 요약'};
function skNum(v){ return (v==null) ? '' : String(v); }

/* 상대 조합의 스킬 압박 — 영웅 수로 나눈 평균 강도(0~1.2) */
const SKDIM = ['spd','ctrl','stall','pasv','burst','aoe','buff','dispel','cdlock','revive','debuff','fixed','carry'];
function skillThreat(foe){
  const T = {spd:0,ctrl:0,stall:0,pasv:0,burst:0,aoe:0,buff:0,dispel:0,cdlock:0,revive:0,debuff:0,fixed:0,carry:0};
  const who = {spd:[],ctrl:[],stall:[],pasv:[],burst:[],aoe:[],buff:[],dispel:[],cdlock:[],revive:[],debuff:[],fixed:[],carry:[]};
  let pkFix = 0, pkCar = 0;   // v4.25 : 1:1 잔존 위협은 평균이 아니라 최고 카드 기준
  (foe||[]).forEach(function(c){
    const f = skif(c), h = H[c]; if(!h) return;
    const add = function(k,v){ if(v>0){ T[k]+=v; who[k].push({c:c,v:v}); } };
    add('spd', Math.min(1,(f.crUp||0)/35)*(f.crUpTeam?1:0.5) + (f.spdUp?0.45:0) + (f.crDown?0.5:0) + (f.crBlock?0.2:0)
        + (f.crBlockDn?0.1:0) + (f.crGainCut?0.3:0) + (roleOf(h)==='오프너'?0.5:0));
    add('ctrl', (f.stun?0.55:0)+(f.sleep?0.5:0)+(f.provoke?0.5:0)+(f.silence?0.4:0)+(f.bind?0.4:0)+(f.fear?0.4:0)+(f.blind?0.3:0)
        +(f.amnesia?0.45:0)+(f.confuse?0.35:0));              /* v4.26 : 망각·혼란 */
    add('stall', (f.heal?0.45:0)+(f.barrier?0.35:0)+(f.dmgShare?0.6:0)+(f.revive?0.8:0)+(f.immortal?0.55:0)
        +(f.dmgRed?0.3:0)+(f.invincible?0.5:0)+(f.guard?0.3:0));   /* v4.26 : 피해감소·무적·대신맞기 */
    add('pasv', (f.counter?0.6:0)+(f.extraTurn?0.5:0)+(f.passive?0.35:0)
        +(f.coop?0.55:0)+(f.antiCoop?0.15:0)+(f.reflect?0.2:0));   /* v4.26 : 협공·반사 */
    add('burst', Math.min(1,(f.pen||0)/50)*0.7+(f.injury?0.4:0)+(f.fixed?0.4:0)+(f.critAlways?0.3:0)
        +(f.penNo?0.4:0)+(f.shareIgnore?0.25:0)+(f.dmgRedIgnore?0.2:0));  /* v4.26 : 수치없는 관통·분배/피해감소 무시 */
    add('aoe', (f.aoe?0.55:0));
    add('buff', (f.barrier?0.3:0)+(f.immunity?0.3:0)+(f.spdUp?0.2:0)+(f.heal?0.2:0));
    add('dispel', Math.min(1,(f.dispel||0)/2)*0.8+(f.dispelAll?0.3:0));
    add('cdlock', (f.cdUp?0.85:0));
    add('revive', (f.revive?0.8:0)+(f.immortal?0.55:0)+(f.invincible?0.3:0));
    add('debuff', (f.poison?0.3:0)+(f.bomb?0.3:0)+(f.dot?0.2:0)+(f.unhealable?0.45:0)
        +(f.brand?0.2:0)+(f.soulBlock?0.3:0));
    /* v4.25 : 명중 무관 추가피해 · 1:1 후반 캐리 (392명 공통) */
    const fx = fixedScore(f), cy = carryScore(f);
    if(fx > 0){ T.fixed += fx; who.fixed.push({c:c, v:fx}); if(fx > pkFix) pkFix = fx; }
    if(cy >= 4){ T.carry += (cy-3); who.carry.push({c:c, v:cy-3}); if(cy > pkCar) pkCar = cy; }
  });
  const n = Math.max(1,(foe||[]).length);
  const A = {};
  SKDIM.forEach(function(k){ A[k] = Math.min(1.25, T[k]/n); });
  /* v4.25 : 4:4에서 '마지막 한 장'이 남았을 때의 위협이라 인원수로 나누지 않는다
     (세실리아 1:1 — 명중 무관 추가피해·쿨초기화는 평균에 묻히면 0이 된다). */
  A.fixed = Math.min(1.25, pkFix);
  A.carry = Math.min(1.25, pkCar/6);
  return {A:A, who:who, n:n, pk:{fixed:pkFix, carry:pkCar}};
}
function nmOfFoe(c){ return H[c] ? H[c].name : c; }

/* 내 카드가 상대 조합의 스킬 압박을 수치로 받아치는가 — -7 ~ +8 */
function skHit(code, pats){
  const s = ski(code); if(!s || !s.sk) return null;
  for(let i=0;i<s.sk.length;i++){
    const x = s.sk[i], t = (x.d||'') + ' ' + ((x.sb&&x.sb.d)||'');
    for(let j=0;j<pats.length;j++){ if(pats[j].test(t)) return x; }
  }
  return null;
}
function skCite(code, pats){
  const x = skHit(code, pats);
  if(!x) return '';
  const lb = String(x.l||'').replace('·각성','').replace('·패시브','');
  return '<b>'+esc(lb)+' '+esc(x.n||'')+'</b>';
}
function foeWhat(c, dim){
  const f = skif(c);
  if(dim==='spd'){
    const q=[];
    if(f.crDown) q.push('행게 -'+f.crDown+'%');
    if(f.crUp && f.crUpTeam) q.push('아군 행게 +'+f.crUp+'%');
    if(f.spdUp) q.push('속도 +'+f.spdUp+'%');
    return q.length ? q.join('·') : '속도 압박';
  }
  if(dim==='ctrl') return (f.stun?'기절':(f.sleep?'수면':(f.provoke?'도발':(f.silence?'침묵':(f.fear?'공포':'제어')))));
  if(dim==='stall') return (f.revive?'부활':(f.dmgShare?'피해분배':(f.immortal?'불사':(f.heal?'회복':'눕'))));
  if(dim==='pasv') return (f.counter?'반격':(f.extraTurn?'추가턴':'패시브'));
  if(dim==='burst') return '관통'+((f.pen)?(' '+f.pen+'%'):'')+(f.injury?('·상처 '+f.injury+'%'):'');
  if(dim==='aoe') return '광역';
  if(dim==='buff') return (f.barrier?'보호막':(f.immunity?'면역':(f.spdUp?'속도버프':'버프')));
  if(dim==='dispel') return '강화해제';
  if(dim==='cdlock') return '쿨타임 최대 증가';
  if(dim==='fixed') return '명중 무관 추가피해'+(f.fixed?(' '+f.fixed):'')+(f.extraHp?'·생명력 비례':'')+(f.hitless&&!f.fixed?'·고정딜':'');
  if(dim==='carry') return '1:1 후반 캐리'+(f.cdReset?'·쿨초기화':'')+((f.resSpend&&f.resGain)?'·투지 순환':'');
  if(dim==='revive') return (f.revive?'부활':'불사');
  return '';
}
function skillMatch(code, foe, opt){
  const f = skif(code), h = H[code];
  const res = {v:0, msgs:[], head:'', thin:1, w:0};
  if(!h || !foe || !foe.length) return res;
  const TH = skillThreat(foe), A = TH.A;
  let v = 0; const msgs = [];
  const top = function(k){ const l=(TH.who[k]||[]).slice().sort(function(a,b){return b.v-a.v;}); return l[0]||null; };
  const fname = function(k){ const x=top(k); return x ? nmOfFoe(x.c) : ''; };
  const fwhat = function(k){ const x=top(k); return x ? foeWhat(x.c, k) : ''; };
  const cite = function(pats){ return skCite(code, pats); };
  const push = function(dim, parts, verb, weight){
    const w = Math.min(1, weight);
    if(!parts.length || !top(dim) || w<0.1) return;
    v += w * Math.min(2.2, A[dim]*2.0);
    msgs.push('상대 <b>'+esc(fname(dim))+'</b> '+fwhat(dim)+' → 내 <b>'+esc(h.name)+'</b> '
      + (parts[0] ? parts[0] : '') + (parts.length>1 ? '·'+parts.slice(1).join('·') : '') + verb);
  };
  const A_ = function(k){ return A[k]||0; };
  const P = [];
  const elBadTo = function(k){
    const x = top(k); if(!x || !H[x.c] || !h.el) return null;
    /* 내 카드가 '불리한 속성의 영향을 받지 않는다'면 역속성 페널티는 없다 */
    if(f.noElem) return null;
    return elDiff(h.el, H[x.c].el) < 0 ? {c:x.c} : null;
  };

  /* 0) v4.25 : 명중 무관 추가피해 — 회피·역속성·빗나감으로 못 막는 고정딜 */
  if(A_('fixed') >= 0.35){
    P.length = 0; let w = 0;
    if(f.injury){ P.push('<b>상처 '+f.injury+'%</b>(최대 생명력 감소)'); w += 0.6; }
    if(f.unhealable){ P.push(cite([/회복\s*불가/]) + ' <b>회복 불가</b>'); w += 0.5; }
    if(f.seal){ P.push(cite([/봉인/]) + ' <b>봉인</b>'); w += 0.5; }
    if(f.antiRevive){ P.push('<b>소멸</b>'); w += 0.35; }
    if(!P.length && burstPoint(code)){
      P.push(f.pen ? '<b>방어 '+f.pen+'% 관통 단기 점사</b>' : '<b>단기 고화력 점사</b>'); w += 0.3;
    }
    if(P.length){
      v += Math.min(2.0, A_('fixed')*1.7) * Math.min(1, w);
      msgs.push('상대 <b>'+esc(fname('fixed'))+'</b> '+fwhat('fixed')+' → 내 <b>'+esc(h.name)+'</b> '
        + P.join('·') + '로 먼저 끊습니다');
    } else {
      const eb = elBadTo('fixed');
      v -= 0.9 * Math.min(1.3, A_('fixed')*1.2);
      msgs.push('상대 <b>'+esc(fname('fixed'))+'</b> 명중 무관 추가피해 — 내 <b>'+esc(h.name)+'</b>는 봉인·상처·회복불가가 없어 받아칠 수단이 없습니다'
        + (eb ? ' <b>역속성('+elKo(h.el)+'→'+elKo(H[eb.c].el)+')</b>이라 디버프·강화해제도 절반은 빗나갑니다' : ''));
    }
  }
  /* 0-b) v4.25 : 1:1 후반 캐리 — 투지·집중 회복 + 쿨초기화 + 명중 무관 추가피해 */
  if(A_('carry') >= 0.45){
    P.length = 0; let w = 0;
    if(f.seal){ P.push(cite([/봉인/]) + ' <b>봉인</b>(투지·패시브 순환 봉쇄)'); w += 0.85; }
    if(f.cdUp){ P.push(cite([/쿨타임[^.]{0,12}(?:최대로|증가)/]) + ' <b>쿨타임 최대 증가</b>'); w += 0.7; }
    if(f.unhealable){ P.push('<b>회복 불가</b>'); w += 0.5; }
    if(f.injury){ P.push('<b>상처 '+f.injury+'%</b>'); w += 0.5; }
    if(f.antiRevive){ P.push('<b>소멸</b>'); w += 0.3; }
    if(!P.length && burstPoint(code)){
      P.push(f.pen ? '<b>관통 '+f.pen+'% 단기 점사</b>' : '<b>단기 고화력 점사</b>'); w += 0.3;
    }
    if(P.length){
      v += Math.min(2.4, A_('carry')*1.9) * Math.min(1, w);
      msgs.push('상대 <b>'+esc(fname('carry'))+'</b> '+fwhat('carry')+' → 내 <b>'+esc(h.name)+'</b> '
        + P.join('·') + '로 1:1 전에 끊습니다');
    } else {
      const eb = elBadTo('carry');
      v -= 1.2 * Math.min(1.3, A_('carry')*1.2);
      msgs.push('상대 <b>'+esc(fname('carry'))+'</b> '+fwhat('carry')+' — 내 <b>'+esc(h.name)+'</b>는 봉인·쿨밀기·회복불가가 없어 1:1로 남으면 회복·쿨초기화에 밀립니다'
        + (eb ? ' <b>역속성('+elKo(h.el)+'→'+elKo(H[eb.c].el)+')</b>이라 디버프로는 못 잡습니다' : ''));
    }
  }

  /* 1) 행게·속도 압박 */
  if(A_('spd') >= 0.35){
    P.length = 0; let w = 0;
    if(f.crBlock){ P.push(cite([/행동 게이지 증가 및 감소/]) + ' 행게 증감 <b>무효</b>'); w += 0.8; }
    if(f.crDown){ P.push((P.length?'':'') + '<b>행게 '+f.crDown+'% 감소</b>'); w += 0.55; }
    if(f.counter){ P.push('<b>반격</b>'); w += 0.35; }
    if(!P.length && f.spdUp){ P.push('<b>속도 +'+f.spdUp+'%</b>'); w += 0.3; }
    push('spd', P, '로 선턴을 끊습니다', w);
  }
  /* 2) 제어(기절·수면·도발·침묵) */
  if(A_('ctrl') >= 0.3){
    P.length = 0; let w = 0;
    if(f.cleanse){ P.push(cite([/약화\s*효과[^.]{0,20}해제/]) + ' <b>약화효과 '+f.cleanse+'개 해제</b>'); w += 0.55; }
    if(f.immunity){ P.push(cite([/면역/]) + ' <b>면역</b>'); w += 0.45; }
    if(!P.length && f.evasion){ P.push('<b>회피</b>'); w += 0.3; }
    push('ctrl', P, '로 제어를 씻어냅니다', w);
    if(!P.length && roleOf(h)==='딜러' && !isDurableFront(code)){
      v -= 0.9 * Math.min(1.6, A_('ctrl')*1.6);
      msgs.push('상대 제어가 두꺼운데 <b>정화·면역이 없습니다</b> — '+(f.passive?'패시브 의존 카드는':'이 카드는')+' 묶이면 턴을 잃습니다');
    }
  }
  /* 3) 눕덱(회복·보호막·분배·부활) */
  if(A_('stall') >= 0.35){
    P.length = 0; let w = 0;
    if(f.antiRevive){ P.push(cite([/소멸|부활할 수 없|부활을 차단/]) + ' <b>부활 차단</b>'); w += 0.7; }
    if(f.unhealable){ P.push(cite([/회복\s*불가/]) + ' <b>회복 불가</b>'); w += 0.45; }
    if(f.pen){ P.push(cite([/방어력[^.]{0,12}관통/]) + ' <b>방어 '+f.pen+'% 관통</b>'); w += 0.4; }
    else if(f.penNo){ P.push(cite([/방어력[^.]{0,12}관통|방어(?:력)?(?:을|를)?\s*무시/]) + ' <b>방어력 관통</b>'); w += 0.35; }
    if(f.invincible || f.dmgRed){ P.push('<b>'+(f.invincible?'무적':'피해 감소')+'</b>으로 눕는 턴을 버팀'); w += 0.25; }
    if(f.injury){ P.push('<b>상처 '+f.injury+'%</b>'); w += 0.3; }
    if(!P.length && f.dispel){ P.push(cite([/강화\s*효과[^.]{0,20}해제/]) + (f.dispelAll ? ' <b>강화효과 전부 해제</b>' : ' <b>강화효과 '+f.dispel+'개 해제</b>')); w += 0.35; }
    push('stall', P, '로 눕덱을 뚫습니다', w);
  }
  /* 4) 반격·추가타·패시브 의존 */
  if(A_('pasv') >= 0.35){
    P.length = 0; let w = 0;
    if(f.seal){ P.push(cite([/봉인/]) + ' <b>봉인</b>(패시브 봉쇄)'); w += 0.75; }
    if(f.antiCounter){ P.push(cite([/반격이?\s*발생하지|반격\s*불가/]) + ' <b>반격 불가</b>'); w += 0.55; }
    if(f.antiCoop){ P.push(cite([/협공[^.]{0,10}(?:불가|발생하지\s*않)/]) + ' <b>협공 차단</b>'); w += 0.45; }
    else if(f.aoe && (TH.who.pasv||[]).some(function(x){ const g=skif(x.c); return g && g.coop; })){
      P.push('<b>광역</b>으로 협공 파트너까지 함께'); w += 0.35; }
    if(!P.length && f.cdUp){ P.push(cite([/쿨타임[^.]{0,12}증가/]) + ' <b>쿨타임 최대 증가</b>'); w += 0.35; }
    push('pasv', P, '로 발동을 끊습니다', w);
  }
  /* 5) 단일 폭딜·관통 */
  if(A_('burst') >= 0.35){
    P.length = 0; let w = 0;
    if(f.dmgShare){ P.push(cite([/피해\s*분배/]) + ' <b>피해 분배</b>'); w += 0.6; }
    if(f.barrier){ P.push(cite([/보호막/]) + ' <b>보호막</b>'); w += 0.35; }
    if(!P.length && f.immortal){ P.push('<b>불사</b>'); w += 0.3; }
    if(!P.length && f.evasion){ P.push('<b>회피</b>'); w += 0.25; }
    push('burst', P, '로 받아냅니다', w);
    if(!P.length && isFragileCore(code)){
      v -= 1.0 * Math.min(1.6, A_('burst')*1.6);
      msgs.push('상대 관통·폭딜에 <b>받아낼 수단이 없는 유리몸</b> — 후픽·최종 밴 주의');
    }
  }
  /* 6) 광역 압박 */
  if(A_('aoe') >= 0.45){
    P.length = 0; let w = 0;
    if(f.dmgShare){ P.push('<b>피해 분배</b>'); w += 0.5; }
    if(f.counter){ P.push('<b>반격</b>'); w += 0.3; }
    if(!P.length && f.heal){ P.push('<b>회복</b>'); w += 0.25; }
    push('aoe', P, '로 광역을 받아냅니다', w);
  }
  /* 7) 상대 버프 의존 — 해제·강화불가 */
  if(A_('buff') >= 0.45){
    P.length = 0; let w = 0;
    if(f.dispel){ P.push(cite([/강화\s*효과[^.]{0,20}해제/]) + (f.dispelAll ? ' <b>강화효과 전부 해제</b>' : ' <b>강화효과 '+f.dispel+'개 해제</b>')); w += 0.5; }
    if(f.unbuff){ P.push('<b>강화불가</b>'); w += 0.35; }
    push('buff', P, '로 상대 버프를 벗깁니다', w);
  }
  /* 8) 상대 쿨밀·해제 — 내가 버프·부활 의존이면 위험 */
  if(A_('cdlock') >= 0.5){
    if(f.cdDown || f.passive){ v += 0.3; }
    if(f.immortal || f.revive){ v -= 0.7; msgs.push('상대 <b>'+esc(fname('cdlock'))+'</b> 쿨타임 최대 증가 — 부활·불사 의존은 각이 늦습니다'); }
  }
  if(A_('dispel') >= 0.6 && (f.barrier || f.immortal)){
    v -= 0.6; msgs.push('상대 <b>'+esc(fname('dispel'))+'</b> 강화효과 해제 — 보호막·불사가 먼저 벗겨집니다');
  }
  /* 9) 소멸 대응 */
  if(A_('revive') >= 0.5 && f.antiRevive){
    v += 0.9 * Math.min(1.4, A_('revive')*1.3);
    msgs.push('상대 <b>'+esc(fname('revive'))+'</b> 부활·불사 → 내 '+(cite([/소멸/])||'')+' <b>소멸</b>로 부활까지 차단');
  }
  /* 10) 소울번 10소울 추가턴 */
  if(f.extraTurn && f.sbCost && f.sbCost <= 10){ v += 0.2; }

  v = Math.max(-7, Math.min(8, v));
  res.v = v; res.msgs = msgs.slice(0,2); res.head = msgs[0] || '';
  return res;
}

/* 이 상대 조합에서 실전 표본이 얼마나 얇은가(0~1) — 얇을수록 스킬·수치 축 가중 */
function caseThinness(cs, foe){
  if(!cs) return 1;
  let t = 0;
  if(cs.n < 8) t = Math.max(t, 0.25 + 0.75*(8-cs.n)/8);   // 1판 0.91 · 4판 0.62 · 7판 0.34
  if(cs.relaxed) t = Math.max(t, 0.8);
  const need = Math.min(4, (foe||[]).length);
  if(cs.lvl && need && cs.lvl < need) t = Math.max(t, cs.n < 15 ? 0.6 : 0.32);
  return Math.min(1, t);
}

/* ── 카드 펼침 패널 ───────────────────────────────────────── */
function skStatRows(code, rec){
  const h = H[code]; if(!h) return '';
  const rows = [];
  /* v4.35 : 월간 공식 표 대신 매일 갱신되는 실전 표를 먼저 보여 준다. */
  const dp=dstPick(code), dw=dstWin(code), da=dstAll(code);
  if(dp){
    rows.push([srcLabel(dp.src), '픽률 <b>'+pc(dp.pct)+'%</b> · 픽 <b>'+dp.n.toLocaleString()+'회</b> · 승 <b>'
      + (dw?pc(dw.pct):'-')+'%</b>'+(recentBanPct(h)>0?' · 밴 <b>'+pc(recentBanPct(h))+'%</b>':'')]);
  }
  if(da){
    rows.push(['실전 두 표 '+DST_DB.toLocaleString()+'판', '픽률 <b>'+pc(da.pick)+'%</b> · 픽 <b>'+da.pun.toLocaleString()+'회</b> · 승 <b>'
      + (da.win!=null?pc(da.win):'-')+'%</b>'+(h.rank&&h.rank<999?' <span class="bad">공식 #'+h.rank+'</span>':'')]);
  } else if(!dp && h.pick>0){
    rows.push(['공식 월간', '픽 <b>'+fmt(h.pick)+'%</b> · 승 <b>'+fmt(h.win)+'%</b>'+(h.ban>0?' · 밴 <b>'+fmt(h.ban)+'%</b>':'')+' <span class="bad">#'+h.rank+'</span>']);
  } else {
    rows.push(['실전 표본', '<b>없음</b> — 두 실전 표에 한 번도 안 나온 카드']);
  }
  /* 예전 recent-data(11/26~28) 지표 — 두 실전 표와 교차 확인용 */
  if(h.rc){
    rows.push(['예전 최근 레이어', '<b>'+fmt(h.rc.pun)+'픽</b> / '+fmt(h.rc.n)+'판 (픽률 <b>'+pc(100*h.rc.pun/(2*h.rc.n))+'%</b> · 팀 한 칸 기준)'
      +' · 승 <b>'+pc(h.rc.wr)+'%</b>']);
  }
  const vsC = vsC5002(code);
  if(vsC) rows.push(['세실리아 상대', '실전 <b>'+pc(vsC.wr)+'%</b> ('+vsC.n+'판) — 최근 11/26~28']);
  const st = (rec && rec.step && rec.step.t==='pick') ? rec.step : null;
  if(st && st.s==='my'){
    const po = pickOrderFit(code, st.i);
    if(po){
      rows.push([(myMode()==='f'?'선픽 ':'후픽 ')+(st.i+1)+'픽',
        '<b>'+po.on.toLocaleString()+'판</b>('+pc(po.pct)+'%)'+(po.wr!=null?' · 승 <b>'+pc(po.wr)+'%</b>':'')+(po.rank?' · 이 자리 <b>'+po.rank+'위</b>':'')]);
    }
  }
  const sn = setNames(code);
  /* v4.25 : 공식 태그가 비어 있던 신캐는 스킬 원문에서 채운 기믹 태그를 그대로 보여 준다 */
  if(h.tag && h.tag.length) rows.push(['기믹 태그', h.tag.map(function(t){ return esc(t); }).join(' · ')]);
  /* v4.28 : 주력 세트·아티팩트 TOP 과 효과 원문 */
  eqCardRows(code).forEach(function(r){ rows.push(r); });
  const foe = enemiesState().filter(function(c){ return c && H[c]; });
  if(foe.length){
    const m = foe.map(function(c){
      const q = muWR(code, c);
      if(!q || q.n<10) return esc(H[c].name)+' <span class="bad">표본 '+((q&&q.n)||0)+'</span>';
      return esc(H[c].name)+' <b>'+pc(q.wr)+'%</b><span style="color:#7b8fac">('+q.n+'판)</span>';
    }).join(' · ');
    rows.push(['상대 1:1', m]);
  }
  const cs = (rec && rec.step && rec.step.t==='pick' && !rec.opp) ? caseDraft() : null;
  const thin = caseThinness(cs, foe);
  if(foe.length){
    const t = cs ? ('<b>'+cs.n+'판</b>'+(cs.lvl>=2?' (상대 '+cs.lvl+'명 일치)':'')+(cs.relaxed?' · 프리밴 완화':'')) : '없음';
    rows.push(['이 상대 표본', t + (thin>=0.55?' <span class="bad">— 얇음 → 스킬·수치 기준</span>':(thin>0?' <span style="color:#ffd97a">— 보조</span>':''))]);
  }
  return rows.map(function(r){
    return '<div class="skR"><span class="k">'+r[0]+'</span><span class="v">'+r[1]+'</span></div>';
  }).join('');
}
function skSkillRows(code){
  const s = ski(code);
  if(!s || !s.sk || !s.sk.length) return '<div class="skNote">이 영웅은 스킬 원문이 아직 없습니다.</div>';
  return s.sk.map(function(x){
    const tags = [];
    if(x.cd) tags.push('<span class="cd">쿨 '+x.cd+'턴</span>');
    if(x.s) tags.push('<span class="cd">소울 +'+x.s+'</span>');
    if(x.sb && x.sb.c) tags.push('<span class="cd sb">소울번 '+x.sb.c+'</span>');
    const lb = (x.l||'').replace('·각성','').replace('·패시브','');
    const pas = /패시브/.test(x.l||'');
    return '<div class="skSkill">'
      + '<div class="skName"><span class="lb'+(pas?' p':'')+'">'+esc(lb||'S')+'</span>'
      + esc(x.n||'') + (pas?' <span class="lb p">패시브</span>':'') + tags.join('') + '</div>'
      + '<div class="skDesc">'+esc(x.d||'')+'</div>'
      + (x.sb && x.sb.d ? '<div class="skSB"><b>소울번'+(x.sb.c?'('+x.sb.c+')':'')+'</b> '+esc(x.sb.d)+'</div>' : '')
      + '</div>';
  }).join('');
}
function skillPanelHTML(code, rec){
  const s = ski(code);
  const src = s ? (SKSRC[s.src]||'') : '';
  const sm = (rec && enemiesState().filter(function(c){return c&&H[c];}).length) ? skillMatch(code, enemiesState(), {}) : null;
  const cs = (rec && rec.step && rec.step.t==='pick') ? caseDraft() : null;
  const thin = caseThinness(cs, enemiesState());
  return '<div class="skH">📊 <b>실전 수치</b><span style="color:#6f86a6;font-weight:700">'+((typeof MS!=='undefined'&&MS&&MS.matches)?MS.matches:19438).toLocaleString()+'판</span></div>'
    + '<div class="skRows">'+skStatRows(code, rec)+'</div>'
    + (sm && Math.abs(sm.v)>=0.9
        ? '<div class="skNote"><b>스킬 상성 '+ (sm.v>0?'+':'') + sm.v.toFixed(1) +'</b> — '+sm.msgs.join(' / ')
          + (thin>=0.30?'<br>· 이 상대 조합은 <b>실전 표본이 얇아</b> 스킬·수치 기준 판단이 더 큽니다':(thin>0?'<br>· 표본이 넉넉하지 않아 스킬·수치를 함께 봅니다':''))+'</div>'
        : (thin>=0.30 ? '<div class="skNote"><b>유사 판 부족 → 수치·스킬 상성 기준 추천</b> — 이 조합을 이긴 실전 표본이 얇아, 아래 스킬 설명으로 직접 판단하세요.</div>' : ''))
    + '<div class="skH" style="margin-top:2px">📖 <b>스킬 설명</b><span style="color:#6f86a6;font-weight:700">'+esc(src)+'</span></div>'
    + skSkillRows(code)
    + hbCardHTML(code);   /* v5.0 : 공략도감·랭커 실전 빌드 */
}
function toggleSkillPanel(btn){
  const card = btn.closest('[data-reccard]'); if(!card) return;
  const code = card.getAttribute('data-reccard');
  const panel = card.querySelector('[data-skpanel]');
  const open = btn.classList.toggle('on');
  if(!panel) return;
  if(open){
    if(!panel.getAttribute('data-filled')){
      panel.innerHTML = skillPanelHTML(code, RECS);
      panel.setAttribute('data-filled','1');
    }
    panel.hidden = false;
    btn.textContent = '▴ 수치·스킬 접기';
  } else {
    panel.hidden = true;
    btn.textContent = '📊 수치·스킬 보기';
  }
}
function openSkillModal(code){
  const h = H[code]; if(!h) return;
  const body = $('skBody'); if(!body) return;
  body.innerHTML = '<div class="skHero"><span class="ava">'+portrait(code,46)+'</span>'
    + '<div><div class="nm">'+esc(h.name)+'</div><div class="sub">'+elName(h.el)+' · '+esc(h.role||jobName(h.job))+' · 실전 픽 '+pc(recentPickPct(h))+'%'+(recentWin(h)!=null?' · 승 '+pc(recentWin(h))+'%':'')+'</div></div></div>'
    + '<div class="skH">📊 <b>실전 수치</b></div><div class="skRows">'+skStatRows(code, null)+'</div>'
    + '<div class="skH" style="margin-top:2px">📖 <b>스킬 설명</b><span style="color:#6f86a6;font-weight:700">'+esc((ski(code)&&SKSRC[ski(code).src])||'')+'</span></div>'
    + skSkillRows(code);
  $('skOv').classList.add('show');
}


/* v4.23 : 수치·스킬 토글·모달 */
document.addEventListener('click', function(ev){
  const t = ev.target.closest('[data-skview]');
  if(t){ ev.preventDefault(); ev.stopImmediatePropagation(); toggleSkillPanel(t); return; }
  const d = ev.target.closest('[data-skslot]');
  if(d){ ev.preventDefault(); ev.stopImmediatePropagation(); openSkillModal(d.getAttribute('data-skslot')); return; }
});
if($('skClose')) $('skClose').addEventListener('click', function(){ $('skOv').classList.remove('show'); });
if($('skOv')) $('skOv').addEventListener('click', function(e){ if(e.target===this) this.classList.remove('show'); });

