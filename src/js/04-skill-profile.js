/* ---------------- v4.7 : 392명 스킬·패시브·속성 프로필 ----------------
   <script id="skill-prof"> = 392명 전원의 스킬 형태·패시브 트리거·기믹 플래그.
   f: 영웅 전체 플래그(콤마) · s: [1스,2스,3스]별 플래그('p:'=패시브) · t: 태그
   플래그 코드 — ao 광역 na 비타격 et 추가턴 ea 추가공격 sn 단일관통
   a1 광역피격 nn 비타격반응 db 약화반응 bf 적강화반응 ex 추가타반응 cr 치명반응 ht 피격반응
   ai 불사해제 ar 부활차단 ac 비반격 gr 행게면역 ir 효저무시 sl 봉인 ij 부상 fx 고정피해
   pn 관통 cl 해제 st 강화해제 im 불사 rv 부활 iv 무적 sh 은신 ds 피해분배 br 보호막
   ct 반격 cu 게이지증가 cd 게이지감소 dr 피해감소 hl 회복 */
const SKLAB = {aa:'단일 공격',ao:'광역',na:'비타격',et:'추가턴',ea:'추가공격',sn:'단일관통',a1:'광역피격 반응',
  nn:'비타격 반응',db:'약화 반응',bf:'적 강화 반응',ex:'추가타 반응',cr:'치명 반응',ht:'피격 반응',
  ai:'불사 해제',ar:'부활 차단',ac:'비반격',gr:'행게 면역',ir:'효저 무시',sl:'봉인',ij:'부상',
  fx:'고정피해',pn:'관통',cl:'해제',st:'강화해제',im:'불사',rv:'부활',iv:'무적',sh:'은신',
  ds:'피해분배',br:'보호막',ct:'반격',cu:'게이지증가',cd:'게이지감소',dr:'피해감소',hl:'회복'};
const SKP = (function(){
  const el = document.getElementById('skill-prof'); if(!el) return {};
  let o; try{ o = JSON.parse(el.textContent); }catch(e){ return {}; }
  const out = {};
  Object.keys(o.heroes||{}).forEach(function(c){
    const x = o.heroes[c];
    out[c] = {e:x.e, j:x.j, t:x.t||[],
      f:(x.f||'').split(',').filter(Boolean),
      s:(x.s||[]).map(function(s){ const p=s.charAt(0)==='p'; return {p:p, f:s.slice(2).split(',').filter(Boolean)}; })};
  });
  return out;
})();
function skP(code){ return SKP[code] || null; }
function skF(code){ const p=SKP[code]; return p ? p.f : []; }
function skHas(code, flag){ return skF(code).indexOf(flag) >= 0; }
/* 액티브 스킬 중 해당 플래그를 가진 '몇 스'인지 (0=없음) */
function skSkill(code, flag){
  const p=SKP[code]; if(!p) return 0;
  for(let i=0;i<p.s.length;i++){ if(!p.s[i].p && p.s[i].f.indexOf(flag)>=0) return i+1; }
  return 0;
}
function skPassive(code, flag){
  const p=SKP[code]; if(!p) return 0;
  for(let i=0;i<p.s.length;i++){ if(p.s[i].p && p.s[i].f.indexOf(flag)>=0) return i+1; }
  return 0;
}
function skSkillLabel(code, flag){ const i=skSkill(code,flag); return i ? i+'스('+SKLAB[flag]+')' : ''; }
/* 속성 상성 — 화염>자연>냉기>화염, 빛↔어둠은 서로 우위
   v5.1 : 에테르(2026-12-10~) — 빛·어둠에 유리, 화염·냉기·자연에 불리 */
const EL_BEAT = {fire:'wind', ice:'fire', wind:'ice'};
const EL_STD = {fire:1, ice:1, wind:1};
function elDiff(a, b){
  if(!a || !b || a===b) return 0;
  if(a==='aether') return (b==='light'||b==='dark') ? 1 : (EL_STD[b] ? -1 : 0);
  if(b==='aether') return (a==='light'||a==='dark') ? -1 : (EL_STD[a] ? 1 : 0);
  if((a==='light'&&b==='dark') || (a==='dark'&&b==='light')) return 1;
  if(a==='light'||a==='dark'||b==='light'||b==='dark') return 0;
  if(EL_BEAT[a]===b) return 1;
  if(EL_BEAT[b]===a) return -1;
  return 0;
}
function elKo(e){ return (EL[e]||['?'])[0]; }

/* ---------------- v4.7 : 내 스킬 ↔ 상대 패시브 충돌 ----------------
   운영 화면·밴 근거에서 같이 쓴다. sev 3=금기급, 2=주의, 1=참고 */
function skillClash(mine, foe){
  const out=[], nm=function(c){ return H[c] ? '<b class="nm">'+esc(H[c].name)+'</b>' : ''; };
  /* v4.25 : 상대의 1:1 후반 캐리 — 내 조합이 무엇으로 끊는지까지 적는다 */
  const lc0 = (typeof lateCarryOf === 'function') ? lateCarryOf(foe, mine) : null;
  if(lc0){
    const ansL = [];
    (mine||[]).forEach(function(m){ carryAnswer(m).slice(0,1).forEach(function(a){ ansL.push('<b class="nm">'+esc(H[m]?H[m].name:m)+'</b> '+a); }); });
    out.push({sev:4, k:'warn', t:'1:1 후반 캐리 주의 — 상대 '+nm(lc0.code)+' '+esc(lc0.why)
      + '. 1:1로 남기면 회복·쿨초기화로 역전당합니다 → '
      + (ansL.length ? ansL.slice(0,2).join('·') : '봉인·상처·회복불가·쿨밀기') + ' + 고화력 점사로 먼저 끊기'});
  }
  const has = function(c,f){ return skHas(c,f); };
  foe.forEach(function(f){
    if(!H[f]) return;
    if(has(f,'a1')){
      const ao = mine.filter(function(c){ return skSkill(c,'ao'); });
      if(ao.length){
        out.push({sev:3, k:'warn', t:'광역기 주의 — 상대 '+nm(f)+' 패시브가 광역 피격에 발동. '
          + ao.slice(0,2).map(function(c){ return nm(c)+' '+skSkillLabel(c,'ao'); }).join('·')
          + '는 봉인/단일기로 상대 패시브를 먼저 끊은 뒤'});
      } else if(mine.length){
        out.push({sev:1, k:'good', t:'상대 '+nm(f)+' 광역 피격 패시브 — 내 조합은 광역 없이 단일 위주라 안전'});
      }
    }
    if(has(f,'ai')){
      const im = mine.filter(function(c){ return skHas(c,'im'); });
      if(im.length){
        out.push({sev:3, k:'warn', t:'불사 해제 주의 — 상대 '+nm(f)+'가 턴 시작에 불사를 전부 해제(효저 무시). '
          + im.slice(0,2).map(nm).join('·') + ' 불사 의존 금지, 봉인·강화해제를 먼저'});
      } else {
        out.push({sev:1, k:'good', t:'상대 '+nm(f)+' 불사 해제 패시브 — 내 조합은 불사 의존이 없어 영향 없음'});
      }
    }
    if(has(f,'ar')){
      const rv = mine.filter(function(c){ return skHas(c,'rv'); });
      if(rv.length){
        out.push({sev:3, k:'warn', t:'부활 차단 — 상대 '+nm(f)+'가 소멸/부활 불가. '
          + rv.slice(0,2).map(nm).join('·') + ' 부활이 무효라 다른 카드로 버텨야'});
      }
    }
    if(has(f,'nn')){
      const na = mine.filter(function(c){ return skHas(c,'na'); });
      if(na.length){
        out.push({sev:2, k:'warn', t:'비타격 주의 — 상대 '+nm(f)+'가 비타격 스킬 사용에 반응. '
          + na.slice(0,2).map(nm).join('·') + ' 비타격은 상대 패시브 확인 후'});
      }
    }
    if(has(f,'ds')){
      const pn = mine.filter(function(c){ return skHas(c,'pn'); });
      if(pn.length) out.push({sev:1, k:'good', t:'상대 '+nm(f)+' 피해분배 — '+pn.slice(0,2).map(nm).join('·')+' 관통 딜로 뚫기'});
    }
  });
  mine.forEach(function(m){
    if(!H[m]) return;
    if(has(m,'ai')){
      const im = foe.filter(function(c){ return skHas(c,'im'); });
      if(im.length) out.push({sev:2, k:'good', t:nm(m)+'가 상대 '+im.slice(0,2).map(nm).join('·')+' 불사를 해제(효저 무시)로 차단'});
    }
    if(has(m,'ar')){
      const rv = foe.filter(function(c){ return skHas(c,'rv'); });
      if(rv.length) out.push({sev:2, k:'good', t:nm(m)+' 소멸로 상대 '+rv.slice(0,2).map(nm).join('·')+' 부활 차단'});
    }
  });
  out.sort(function(a,b){ return b.sev-a.sev; });
  return out;
}
function elementClash(mine, foe){
  const good=[], bad=[];
  mine.forEach(function(m){
    if(!H[m]) return;
    foe.forEach(function(f){
      if(!H[f]) return;
      const d = elDiff(H[m].el, H[f].el);
      if(d>0) good.push({m:m, f:f});
      else if(d<0) bad.push({m:m, f:f});
    });
  });
  return {good:good, bad:bad};
}
function skKeyLabels(code){
  const order=[['ai','불사해제'],['ar','소멸'],['sl','봉인'],['im','불사'],['rv','부활'],['ao','광역'],
    ['sn','단일관통'],['na','비타격'],['ds','피해분배'],['st','강화해제'],['cl','해제'],['ij','부상'],['pn','관통']];
  const out=[];
  for(let i=0;i<order.length && out.length<2;i++){ if(skSkill(code,order[i][0]) || (order[i][0]==='sn' && skSkill(code,'sn'))) out.push(order[i][1]); }
  if(!out.length && skHas(code,'cu')) out.push('게이지');
  return out;
}
function targetReason(code, mine, foe){
  const h=H[code]; if(!h) return '상대 핵심, 먼저 제거';
  const foeArr = foe || enemiesState();
  const harsOn = (foeArr.indexOf('c1153') >= 0) && code !== 'c1153';   // v4.13 : 하르세티가 턴 순서를 고정
  const mineAo = mine.some(function(c){ return skSkill(c,'ao'); });
  /* v4.19 : 인왕서기 — 아룬카만 단일 대상이 된다. 그녀를 봉인·처치하지 않으면 나머지를 점사할 수 없다. */
  if(hasCond(code,'target_lock')) return '인왕서기 — 그녀만 단일 지정 가능, 봉인·처치로 나머지를 엽니다';
  if(skHas(code,'rv') && skHas(code,'ai')) return '부활+불사 해제 요원 — 먼저 끊어야 조합이 유지';
  if(skHas(code,'rv')) return '부활 요원 — 먼저 끊어 되살림 차단';
  if(skHas(code,'ai')) return '불사 해제 요원 — 내 불사 카드의 카운터';
  if(skHas(code,'a1') && mineAo) return '광역 피격 패시브 — 광역을 막거나 봉인 1순위';
  if(skHas(code,'ds')) return '피해 분배 탱커 — 분배무시·관통으로 먼저';
  if(skHas(code,'dr')) return '피해감소 탱커 — 고정피해·관통으로 먼저';
  if(skHas(code,'im')) return '불사 보유 — 불사 켜지기 전에 봉인/강화해제';
  if(skHas(code,'hl') || roleOf(h)==='힐')
    return harsOn ? '힐·서포트 — 고정피해·행게로 버티는 축, 먼저 끊기' : '힐·서포트 — 회복 차단';
  /* v4.20 : 'cu'(게이지증가)는 소울 게이지이지 행게가 아니다 — 이 조건 때문에 브루저·누커인
     후계자 태유까지 '속도 오프너'로 찍혀 킬 순서 이유가 전부 같은 문장이 됐다(#92554006).
     선턴은 확정 선턴 패시브·순수 오프너·오프너 역할로만 판정한다. */
  if(isPureOpener(code) || roleOf(h)==='오프너'){
    if(harsOn) return roleOf(h)==='힐'
      ? '행게 지원 — 하르세티 상한 아래에서도 턴을 앞당겨 줌'
      : '행게·딜 축 — 하르세티가 묶은 순서에서 턴을 벌어줌';
    return code==='c1133' ? '속도 오프너(행게 +20% 확정 선턴) — 선턴 먼저 차단' : '속도 오프너 — 선턴 먼저 차단';
  }
  if(tagHas(h,'반격') || hasRowLabel(code,'보호막')) return '반격·보호막 벽 — 관통·봉인으로 먼저';
  if(roleOf(h)==='딜러') return '핵심 딜러 — 최우선 점사';
  const rw = recentWin(h);
  if(rw!=null && rw>=52) return '최근 실전 승률 '+pc(rw)+'% — 상대 조합의 축, 먼저 제거';
  return '상대 조합 축, 먼저 제거';
}
function targetRank(mine, foe){
  const arr = foe.slice().sort(function(a,b){ return targetScore(b, mine) - targetScore(a, mine); });
  return arr.map(function(c){ return {code:c, name:H[c]?H[c].name:c, why:targetReason(c, mine, foe)}; });
}
function targetScore(code, mine){
  const h=H[code]; if(!h) return 0;
  let s = 0;
  /* v4.19 : 인왕서기 보유자는 그 판의 점사 1순위 — 그녀가 살아 있으면 나머지는 단일 지정이 막힌다
     (v4.19 이전 : 1순위 보이세 점사 + 금기 '단일 불가'가 동시에 나와 브리핑이 모순되었다). */
  if(hasCond(code,'target_lock')) s += 16;
  /* v4.36 : 상대 c2148 — 내 팀에 실전 열세 카드가 2명 이상이면 1스 2턴 봉인이 매 턴 다시 들어와
     두 명이 동시에 멈춘다. 봉인이 아니라 '엘비라를 먼저 자르는 것'이 답이므로 점사 순서를 앞당긴다. */
  if(code === ELVIRA_CODE){ const _k = (mine||[]).filter(elvWeak).length; if(_k >= 2) s += 9 + 2*Math.min(2, _k-2); }
  /* v4.13 : 하르세티는 살아 있는 동안 양 팀 턴 순서를 자기 속도에 묶는다 — 최우선 정리 대상 */
  if(code === 'c1153') s += 14;
  try{ const b=scoreBan(code); if(b) s += b.sc*0.35; }catch(e){}
  if(skHas(code,'rv')) s += 11;
  if(skHas(code,'ai')) s += 12;
  if(skHas(code,'a1') && mine.some(function(c){ return skSkill(c,'ao'); })) s += 7;
  if(skHas(code,'im')) s += 4;
  if(skHas(code,'ds')) s += 3;
  if(skHas(code,'st') || skHas(code,'cl')) s += 2;
  /* v4.25 : 1:1 후반 캐리(세실리아·카일론·슈니엘)는 남겨 두면 역전 — 점사 순서를 앞당긴다 */
  const lcv = carryScore(skif(code));
  if(lcv >= 4) s += (lcv-3)*3.4;
  const r = roleOf(h);
  if(r==='힐') s += 3; else if(r==='오프너') s += 2.5; else if(r==='딜러') s += 2;
  return s;
}
function turnPlan(mine, foe, notes){
  const bits=[];
  const myAo = mine.filter(function(c){ return skSkill(c,'ao'); });
  const foeA1 = foe.filter(function(c){ return skHas(c,'a1'); });
  const foeAi = foe.filter(function(c){ return skHas(c,'ai'); });
  const myIm = mine.filter(function(c){ return skHas(c,'im'); });
  const foeRv = foe.filter(function(c){ return skHas(c,'rv'); });
  const myAr = mine.filter(function(c){ return skHas(c,'ar') || skHas(c,'ai'); });
  if(foeA1.length && myAo.length) bits.push('광역은 마지막 — ' + (H[foeA1[0]]?H[foeA1[0]].name:'상대') + ' 패시브 확인 전엔 단일·쿨밀기');
  if(foeAi.length && myIm.length) bits.push((H[foeAi[0]]?H[foeAi[0]].name:'상대') + ' 턴 전에 봉인·강화해제로 불사 라인 정리');
  if(foeRv.length && myAr.length) bits.push((H[myAr[0]]?H[myAr[0]].name:'내 카드') + '로 상대 부활부터 소멸');
  if(!bits.length){
    const opn = mine.some(function(c){ return roleOf(H[c])==='오프너' || skHas(c,'cu'); });
    const dis = mine.some(function(c){ return skHas(c,'sl') || skHas(c,'st'); });
    bits.push(opn ? '오프너 행게로 선턴 → ' : '상대 선턴을 받아내고 → ');
    bits.push(dis ? '디버퍼로 핵심 봉인 → 딜러 마무리' : '핵심 카드 보호하며 딜 교환');
  }
  return bits.slice(0,2).join(' · ');
}

