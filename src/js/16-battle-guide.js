/* ════════════════════════════════════════════════════════════════════
   v4.8 : 4:4 상세 전투 운영 가이드
   - skill-ko(스킬별 한국어 핵심 효과 + 기본 속도)를 근거로
     ① 1턴 오프닝 ② 상대 위협·대응 ③ 점사 루트 ④ 아군 연계·금기 를 만든다.
   - 실제 규칙 반영(사용자 지적):
     (1) 역속성(화염→냉기·냉기→자연·자연→화염)에게는 공격형 디버프/쿨밀기/해제를 1턴 지시로 내지 않는다.
     (2) 상대에 오프너가 있고 내가 더 느리면 '내 중턴 딜러가 선턴'이라 가정하지 않고
         상대 오프너 선턴을 받아낸 뒤 후속 턴에 끊는 오프닝으로 안내한다.
   ════════════════════════════════════════════════════════════════════ */
const SKKO = (function(){
  const el = document.getElementById('skill-ko'); if(!el) return {};
  try{ return JSON.parse(el.textContent); }catch(e){ return {}; }
})();
function spdOf(code){ const x=SKKO[code]; return (x && x.sp) || 0; }
/* v4.13 : 실전 속도 경쟁력 — 기본 속도 + 실제 속도셋 착용 비중(MATCH.sets) */
function spdSetPct(code){
  const st = MATCH && MATCH.sets && MATCH.sets[code];
  if(!st || !st.n) return 0;
  const nm2 = function(k){ return (MATCH.setn||{})[k] || k; };
  let k2 = 0;
  (st.eq||[]).forEach(function(e){
    const names = (e[0]||[]).map(nm2);
    if(names.some(function(x){ return String(x).indexOf('속도')>=0; })) k2 += (e[1]||0);
  });
  return Math.min(1, k2/st.n);
}
/* 기대 속도 — 속도셋(4셋 +25%)을 실제 착용률만큼 가중 */
function effSpd(code){
  const base = spdOf(code);
  if(!base) return 0;
  return base * (1 + 0.25*spdSetPct(code));
}
/* 선턴 패시브/기믹 보정 — 지오는 전투 시작 행게 20%로 상한을 넘는다 */
function spdBonus(code){ return code === 'c1133' ? 15 : 0; }
function slotOf(code, i){
  const x=SKKO[code]; if(!x || !x.s) return null;
  const raw=x.s[i-1]; if(!raw) return null;
  const p=raw.charAt(0)==='p', body=raw.slice(2), bar=body.indexOf('|');
  return {p:p, k:(bar<0?body:body.slice(0,bar)).split(',').filter(Boolean), tr:bar<0?'':body.slice(bar+1)};
}
function slotK(code, i){ const s=slotOf(code,i); return s ? s.k : []; }
function slotHas(code, i, lab){ return slotK(code,i).indexOf(lab) >= 0; }
/* 그 효과를 가진 '액티브' 스킬 번호 (0=없음) */
function findSlot(code, lab){
  for(let i=1;i<=3;i++){ const s=slotOf(code,i); if(s && !s.p && s.k.indexOf(lab)>=0) return i; }
  return 0;
}
/* 패시브까지 포함해 찾기 (효과 출처 표기용) */
function findAnySlot(code, lab){
  for(let i=1;i<=3;i++){ if(slotHas(code,i,lab)) return i; }
  return 0;
}
function nmOf(code){ return H[code] ? H[code].name : code; }
function skAt(code, i){
  const s=slotOf(code,i); if(!s) return i+'스';
  const k=s.k.slice(0,3).join('·');
  return i+'스'+(s.p?' 패시브':'')+(k?'('+k+')':'');
}
/* ── 속성 상성: 공격형 스킬은 역속성에서 50% 빗나감 ── */
function elBad(m, f){ return (H[m] && H[f]) ? elDiff(H[m].el, H[f].el) < 0 : false; }
function elPair(m, f){ return elKo(H[m].el)+'→'+elKo(H[f].el); }
/* 순수 오프너 — 역할에 '오프너'가 있거나 속도 태그, 또는 오프너 태그 + 기본 속도 115 이상.
   '선턴 딜러'처럼 중속 딜러를 오프너로 세지 않는다(사용자 지적: 카웨릭은 선턴 보장이 없음). */
function isPureOpener(code){
  const h=H[code]; if(!h) return false;
  /* v4.20 : 지오(c1133)는 전투 시작 행게 +20% 패시브 — 기본 속도와 무관하게 실질 선턴이다.
     (v4.19까지는 카웨릭처럼 '선턴 딜러' 역할을 중속으로 눌러 두는 규칙에 걸려 지오가 빠졌고,
      그 자리를 가장 빠른 리디카가 '상대 선턴'으로 대신 차지했다 — #92554006) */
  if(code==='c1133') return true;
  const role=String(h.role||'');
  if(role.indexOf('오프너')>=0) return true;
  if(tagHas(h,'speed')) return true;
  if(tagHas(h,'opener') && spdOf(code)>=115) return true;
  return false;
}
/* ════════════════════════════════════════════════════════════════════
   v4.20 : 선턴·속도 압박 프로필 (setEstimate · battlePlan · scorePick 공용)
   - 실제 선턴은 기본 속도만으로 정해지지 않는다.
     · 지오(c1133) : 전투 시작 행게 +20% → 확정 선턴
     · 하르세티(c1153) : 속도 상한 90% → 턴 순서 고정
   - 속도 압박 카드(speedThreat): 확정 선턴 + 역할 '선턴/오프너' + 태그 opener/speed
       + 실효 속도 118 이상 + 1~3스에 행게증가·쿨밀기·침묵 보유
   - 받아치기(antiSpeed): 선턴 경합(고속·오프너) · 오프너 무력화(봉인·쿨밀기·침묵)
       · 정화(약화해제·해제) · 받아내기(반격·피해분배·보호막·면역)
   ════════════════════════════════════════════════════════════════════ */
function hasRowLabel(code, lab){
  for(let i=1;i<=3;i++){ if(slotK(code,i).indexOf(lab)>=0) return i; }
  return 0;
}
function speedThreat(code){
  const h=H[code]; if(!h) return 0;
  const r=String(h.role||'');
  let v=0;
  if(code==='c1133') v+=2;                                   // 확정 선턴(행게 +20%)
  if(code==='c1153') v+=2;                                   // 턴 순서 고정
  if(r.indexOf('선턴')>=0) v+=1;
  if(r.indexOf('오프너')>=0) v+=1;
  if(tagHas(h,'opener')) v+=1;
  if(tagHas(h,'speed')) v+=1;
  if(effSpd(code)>=118) v+=1;
  if(hasRowLabel(code,'행게증가') || hasRowLabel(code,'쿨밀기') || hasRowLabel(code,'침묵')) v+=1;
  /* v4.20 : 베로니카(c1150) — 전투 시작 행게증가 패시브로 1턴을 앞당긴다(불사 해제 겸) */
  if(hasCond(code,'turn_start') && hasCond(code,'cr_up')) v+=1;
  return v;
}
function turnScore(code){
  return effSpd(code) + (code==='c1133' ? 26 : 0) + (code==='c1153' ? 20 : 0);
}
function antiSpeed(code){
  const h=H[code]; if(!h) return 0;
  let v=0;
  if(isPureOpener(code) || code==='c1153' || effSpd(code)>=118) v+=1;      // 선턴 경합
  if(findSlot(code,'봉인') || findSlot(code,'쿨밀기') || findSlot(code,'침묵')) v+=1;  // 오프너 무력화
  if(findSlot(code,'약화해제') || findSlot(code,'해제')) v+=1;              // 정화
  if(tagHas(h,'반격') || tagHas(h,'피해분배') || tagHas(h,'보호막') || anyTag(h,['면역','행게면역'])) v+=1;
  return v;
}
function speedProfile(team){
  const t=(team||[]).filter(function(c){ return c && H[c]; });
  const threats=t.filter(function(c){ return speedThreat(c)>=2; })
                  .sort(function(a,b){ return turnScore(b)-turnScore(a); });
  const firsts=t.filter(function(c){ return c==='c1133' || c==='c1153'; });
  const anti=t.filter(function(c){ return antiSpeed(c)>=2; });
  const top=t.slice().sort(function(a,b){ return turnScore(b)-turnScore(a); })[0]||null;
  return {n:t.length, threats:threats, firsts:firsts, anti:anti, top:top};
}
/* 상대 속도 압박 - 내 대응 = 감점. 상대에게 확정 선턴이 있고 내 최고 속도가 그보다 느리면 한 번 더. */
function speedPenalty(mine, foe){
  const F=speedProfile(foe), M=speedProfile(mine);
  const gap=F.threats.length - M.threats.length;
  if(gap<=0) return 0;
  const uncovered=Math.max(0, gap - Math.floor(M.anti.length/2));
  if(!uncovered && !F.firsts.length) return 0;
  let pen = -0.85 * (gap>=3?1.5:1) * Math.min(2, uncovered);
  if(F.firsts.length && M.top && turnScore(F.firsts[0]) > turnScore(M.top)) pen -= 0.5;
  pen = Math.max(-2.6, Math.min(0, pen));
  return Math.round(pen*100)/100;
}
const ATK_DEBUFF = ['쿨밀기','봉인','강화해제','약화해제','행게감소','침묵','기절','도발','회복불가','방어력감소'];
function slotIsAtkDebuff(code, i){
  const k=slotK(code,i);
  for(let j=0;j<ATK_DEBUFF.length;j++){ if(k.indexOf(ATK_DEBUFF[j])>=0) return true; }
  return false;
}
/* ══ v4.24 : 4·5픽 선턴 카운터의 '최종 밴 취약성' ════════════════════════
   최종 밴은 3픽(밴가드)만 면제된다. 상대 3픽이 신월의 루나처럼 선턴을 잡는 오프너일 때,
   4·5픽에서 그 오프너를 막는 카드가 '선턴을 잡는 카드' 하나뿐이면
   상대는 최종 밴으로 그 한 장을 지워 오프너를 그대로 풀어 버린다
   (#92564068 — 상대 3픽 신월의 루나 → 내 4픽 지오가 최종 밴. 사용자 #15016).
   · turnAnchor(code) : 턴 순서를 실제로 잡는 정도(확정 선턴 +2 · 턴 고정 +2 · 실효 속도 145+ +1)
   · oppOpenerInfo(foe) : 상대 오프너(속도 압박)와 그중 3픽 밴가드 여부
   · 1~2픽이나 3픽(밴가드) 자리에는 걸지 않는다 — 3픽은 밴 면제, 1~2픽은 초반 설계 자리다. */
const TURN_SOLO = 4;
function turnAnchor(code){
  if(!H[code]) return 0;
  let v = speedThreat(code);
  if(code==='c1133' || code==='c1153') v += 2;   // 확정 선턴(행게 +20%) · 턴 순서 고정
  if(effSpd(code) >= 145) v += 1;                // 실효 속도 최상위
  return v;
}
function oppOpenerInfo(foe){
  const list = (foe||[]).filter(function(c){
    return H[c] && c!=='undefined' && (speedThreat(c) >= 3 || isPureOpener(c));
  }).sort(function(a,b){ return turnScore(b)-turnScore(a); });
  const guard = (foe && foe[2]) ? foe[2] : null;
  const guardOpener = !!(guard && H[guard] && (speedThreat(guard) >= 2 || isPureOpener(guard)));
  return {list:list, guard: guardOpener ? guard : null, any: list.length > 0 || guardOpener};
}
/* 상대 카드의 '가장 위험한 스킬' 순서 — 위험도 높은 효과부터 */
const DANGER = ['불사해제','소멸','부활','불사','봉인','쿨밀기','강화해제','광역','관통','회복',
                '행게증가','피해분배','반격','보호막','기절','침묵','도발','회복불가','효저무시',
                '추가턴','추가공격','방어력증가','공격력증가'];
function keySlots(code, n){
  const out=[];
  for(let i=1;i<=3;i++){
    const s=slotOf(code,i); if(!s || !s.k.length) continue;
    let r=99;
    s.k.forEach(function(l){ const j=DANGER.indexOf(l); if(j>=0 && j<r) r=j; });
    if(s.tr) r=Math.min(r, 3.5);          // 발동형 패시브는 조금 더 위험하게 본다
    out.push({i:i, s:s, rank:r});
  }
  out.sort(function(a,b){ return a.rank-b.rank || a.i-b.i; });
  return out.slice(0, n||2);
}
/* 상대가 가진 모든 효과 라벨 */
function foeLabs(code){
  const o={};
  for(let i=1;i<=3;i++){
    const s=slotOf(code,i); if(!s) continue;
    s.k.forEach(function(l){ o[l]=1; });
    if(s.tr) o['반응:'+s.tr]=1;
  }
  return o;
}
/* 같은 효과를 가진 다른 스킬 중 avoid 라벨이 없는 것 */
function altSlot(code, lab, avoid){
  for(let i=1;i<=3;i++){
    const k=slotK(code,i); if(k.indexOf(lab)<0) continue;
    let bad=false; for(let q=0;q<avoid.length;q++){ if(k.indexOf(avoid[q])>=0) bad=true; }
    if(!bad) return i;
  }
  return 0;
}
/* 내 팀에서 그 라벨을 가진 첫 카드 → {m, i, lab}
   vs 를 주면 '그 상대에게 역속성인 카드'는 건너뛴다 (공격형 스킬은 빗나감) */
function pickSlot(mine, labels, activeOnly, avoid, vs){
  for(let j=0;j<labels.length;j++){
    for(let m=0;m<mine.length;m++){
      if(vs && elBad(mine[m], vs)) continue;
      let i=activeOnly ? findSlot(mine[m], labels[j]) : findAnySlot(mine[m], labels[j]);
      if(!i) continue;
      if(avoid && avoid.length){
        const k=slotK(mine[m], i);
        let bad=false;
        for(let q=0;q<avoid.length;q++){ if(k.indexOf(avoid[q])>=0) bad=true; }
        if(bad){
          const alt=altSlot(mine[m], labels[j], avoid);
          if(alt) i=alt; else continue;
        }
      }
      return {m:mine[m], i:i, lab:labels[j], p:!!(slotOf(mine[m],i)||{}).p};
    }
  }
  return null;
}
function mkA(x, verb){
  return esc(nmOf(x.m))+' '+skAt(x.m,x.i)+' — '+verb;
}
/* ── ② 상대 위협: 왜 위험한가 + 어떻게 끊나 ── */
function threatWhy(code){
  /* v4.9 : 노토스는 3스가 모든 버프·약화효과를 막고 2스 패시브가 행게 증감을 면역이라
     일반 '위험 효과' 정렬로는 잡히지 않는다 — 실제 기믹으로 표기한다. */
  if(code==='c2181') return '3스(투쟁의 성역·풀회복) + 2스 패시브(행게 증감 면역)';
  const ks=keySlots(code,2), out=[];
  ks.forEach(function(x){ out.push(skAt(code, x.i)); });
  if(!out.length) out.push((H[code]&&H[code].role) || '조합 축');
  return out.join(' + ');
}
function threatAnswer(code, mine){
  const L=foeLabs(code), nm=nmOf(code);
  if(code==='c2181'){
    const lock=pickSlot(mine,['쿨밀기','봉인'],true,null,code);
    const ext=pickSlot(mine,['소멸'],false,null,code);
    const bits=[];
    if(lock) bits.push(mkA(lock,'3스(성역)가 켜지기 전에 잠그기'));
    if(ext) bits.push(mkA(ext,'처치 시 소멸 — 신성한 희생 부활까지 끊기'));
    if(bits.length) return bits.join(' → ')+'. 성역이 켜지면 버프·약화효과가 전부 무효, 고유효과·패시브만 남습니다';
    return '쿨밀기·소멸 수단이 없습니다 — 3스 전에 화력을 몰아 잡고, 켜진 뒤엔 딜로만 밀어내기';
  }
  if(L['부활']){
    const x=pickSlot(mine,['소멸'],false,null,code);
    if(x) return mkA(x,'부활 차단. '+nm+'를 되살리지 못하게 만든 뒤 점사');
    const y=pickSlot(mine,['쿨밀기','봉인'],true,null,code);
    if(y) return mkA(y,'부활 스킬 잠그기. 부활이 나가기 전에 차단');
    return '부활 요원 — 1순위로 먼저 제거. 되살아나면 같은 자리를 다시 눕혀 딜 손실을 줄입니다';
  }
  if(L['불사']){
    const x=pickSlot(mine,['강화해제','불사해제','소멸'],false,null,code);
    if(x) return mkA(x,'불사부터 벗기기. 불사가 켜진 채로 딜하면 전부 낭비');
    return '불사 보유 — 불사 턴을 버티고 끝나는 순간에 핵심기를 몰아넣기';
  }
  if(L['불사해제']){
    return '내 불사·보호막이 상대 턴에 벗겨집니다 — 불사는 상대 턴 직전에 짧게만, 상시 의존 금지';
  }
  if(L['반응:광역피격 반응']){
    const ao=mine.filter(function(c){ return findSlot(c,'광역'); });
    if(ao.length) return '광역기 금지 — 내 '+esc(nmOf(ao[0]))+' '+skAt(ao[0],findSlot(ao[0],'광역'))+'가 패시브를 발동시킵니다. 단일기로만';
    return '광역 피격 패시브 — 내 조합은 광역이 없어 안전, 단일 딜로 압박';
  }
  if(L['반응:비타격 반응']){
    const naMine=mine.filter(function(c){ return findSlot(c,'비타격'); });
    if(naMine.length) return '비타격 반응 패시브 — 내 '+esc(nmOf(naMine[0]))+' '+skAt(naMine[0],findSlot(naMine[0],'비타격'))+' 사용 시 발동. 제거·봉인 뒤에 쓰기';
    return '비타격 반응 패시브 — 내 조합은 버프·정화(비타격)를 써도 발동하니, 상대 패시브를 먼저 봉인';
  }
  if(L['피해분배']){
    const x=pickSlot(mine,['관통'],false,['광역'],code) || pickSlot(mine,['관통'],false,null,code);
    if(x) return mkA(x,'관통으로 분배 뚫기. 분배 탱커 뒤 딜러를 직접 노리기')
      +(slotK(x.m,x.i).indexOf('광역')>=0?' (광역 판정 — 반격·광역피격 패시브 주의)':'');
    return '피해분배 탱커 — 분배 대상(딜러)을 먼저 끊거나 고정피해로 우회';
  }
  if(L['보호막']){
    const x=pickSlot(mine,['강화해제'],true,null,code) || pickSlot(mine,['관통'],false,['광역'],code);
    if(x) return mkA(x, x.lab==='관통'?'보호막 관통. 보호막 남은 채로는 딜이 반감':'보호막 먼저 벗기기. 벗긴 턴에 몰아치기');
    return '보호막 — 보호막이 꺼지는 턴에 맞춰 딜 타이밍';
  }
  if(L['반격']){
    const x=pickSlot(mine,['비반격'],false,null,code);
    if(x) return mkA(x,'반격 무시 공격. 반격 맞을 각을 만들지 않기');
    const y=pickSlot(mine,['관통','단일딜'],false,['광역'],code);
    if(y) return '반격 주의 — '+esc(nmOf(y.m))+' '+skAt(y.m,y.i)+'로 한 방에 끝내기. 다단히트·광역은 반격 각';
    return '반격 — 한 번에 끝나는 단일 딜로. 약한 스킬로 반격을 유도하지 않기';
  }
  if(L['쿨밀기']){
    const x=pickSlot(mine,['행게증가'],true);
    if(x) return mkA(x,'행게로 턴 되찾기. 핵심 스킬은 '+nm+' 3스 전에 써 두기');
    const pv=pickSlot(mine,['행게증가']);
    if(pv) return esc(nmOf(pv.m))+' '+skAt(pv.m,pv.i)+'가 피격·턴마다 행게를 올려 턴을 되찾습니다 — 핵심 스킬은 '+nm+' 3스 전에';
    return '쿨밀기 — 핵심 스킬을 상대 3스보다 먼저 사용, 맞은 뒤에는 1스로 버티며 재정비';
  }
  if(L['봉인']){
    const y=pickSlot(mine,['보호막','회복'],true);
    if(y) return mkA(y,'봉인 맞은 카드 회복·보호. 봉인된 카드는 1스만 나가므로 보조로 턴 벌기');
    return '봉인 — 핵심 카드가 봉인되면 보조 카드로 턴을 넘기고, 봉인 풀린 턴에 몰아치기';
  }
  if(L['회복']){
    const x=pickSlot(mine,['회복불가','부상'],false,null,code);
    if(x) return mkA(x,'회복 차단. 힐량보다 딜이 앞서야 점사가 끝납니다');
    return '힐러 — 힐량을 앞지르는 화력으로 1순위 점사, 회복 턴 사이에 끊기';
  }
  if(L['행게증가']){
    const x=pickSlot(mine,['봉인','행게감소'],true,null,code);
    if(x) return mkA(x,'행게 차단. 상대 턴 순환을 끊기');
    return '행게 증가 — 상대 턴이 빨라집니다. 선턴 확보가 안 되면 버티기부터';
  }
  if(L['강화해제']){
    return '강화해제 보유 — 내 보호막·불사는 상대 2스 이후에 걸기 (먼저 걸면 그대로 벗겨집니다)';
  }
  if(L['침묵']||L['기절']||L['도발']){
    return 'CC 보유 — 핵심 카드가 묶이기 전에 행게로 먼저 움직이거나 보조로 CC 해제';
  }
  return targetReason(code, mine);
}
/* 상대에게 유효한(=역속성 아닌) 내 공격 카드로 실행할 1턴 행동 */
function actionOn(mine, targets, actor){
  const order=[['쿨밀기','상대 핵심기 쿨타임 잠그기'],['봉인','상대 패시브·핵심기 차단'],
    ['강화해제','상대 강화·보호막 먼저 벗기기'],['관통','방어 무시 점사'],['광역','전열 정리'],['단일딜','단일 점사']];
  const list=actor ? [actor].concat(mine.filter(function(c){ return c!==actor; })) : mine.slice();
  for(let a=0;a<list.length;a++){
    const m=list[a];
    for(let j=0;j<order.length;j++){
      const i=findSlot(m, order[j][0]);
      if(!i) continue;
      for(let t=0;t<targets.length;t++){
        if(elBad(m, targets[t].code)) continue;      // 역속성 상대에게는 공격형 디버프·쿨밀기를 쓰지 않는다
        return {m:m, i:i, t:targets[t], verb:order[j][1]};
      }
    }
  }
  return null;
}
/* ── ① 1턴 오프닝 ── */
function openerPlan(mine, foe, route, frontCode){
  /* v4.13 : 기본 속도 + 속도셋 착용률 + 선턴 패시브로 양 팀 8명을 실제로 비교 */
  const score0 = function(c){ return effSpd(c) + spdBonus(c); };
  /* v4.20 : 선턴은 기본 속도 순서가 아니다 — 지오(행게 +20%)·하르세티(상한 90%)는 확정 선턴이고,
     리디카(120)처럼 빠르기만 한 딜러를 '상대 선턴'으로 부르지 않는다(#92554006 오판). */
  const turn0 = function(c){ return turnScore(c); };
  const byMe=mine.filter(function(c){ return H[c]; }).sort(function(a,b){ return turn0(b)-turn0(a); });
  const byFoe=foe.filter(function(c){ return H[c]; }).sort(function(a,b){ return turn0(b)-turn0(a); });
  const me=byMe[0], op=byFoe[0];
  const myOpn=(mine.filter(isPureOpener).sort(function(a,b){ return turn0(b)-turn0(a); }))[0]||null;
  const foeOpn=(foe.filter(isPureOpener).sort(function(a,b){ return turn0(b)-turn0(a); }))[0]||op;
  const sp=me?Math.round(score0(me)):0, osp=op?Math.round(score0(op)):0, fsp=foeOpn?Math.round(turn0(foeOpn)):0;
  const lines=[];
  const targets=route.concat(foe.filter(function(c){ return !route.some(function(r){ return r.code===c; }); })
    .map(function(c){ return {code:c, name:nmOf(c)}; }));
  /* 선턴 판정 — 내 순수 오프너가 없으면 중속 딜러의 선턴을 가정하지 않는다 */
  const lead = myOpn ? turn0(myOpn) >= fsp : (sp >= fsp + 3);
  let act = actionOn(mine, targets, me);
  /* v4.34 : 상대에 '추가 턴 반응' 패시브(달토끼 도미니엘 c6037)가 있으면
     내 오프닝 주력의 추가턴 스킬을 그 턴에 쓰지 않는다 — 같은 영웅의 은신·보호막 스킬로 먼저 켠다.
     "달토끼가 나올 땐 심미르가 2→3스로 가는 걸 하면 안 돼 추가턴이니까" (사용자 #18314) */
  let xt = null;
  const xtF0 = xtReactFoe(foe);
  if(act && xtF0.length && slotK(act.m, act.i).indexOf('추가턴') >= 0){
    const alt0 = xtAltSlot(act.m);
    if(alt0){
      xt = {foe: xtF0[0], hero: act.m, blockedI: act.i, altI: alt0};
      act = {m: act.m, i: alt0, t: act.t, verb: '상대 추가 턴 반응 회피'};
    }
  }
  if(lead){
    if(sp && fsp) lines.push('선턴 <b>'+esc(nmOf(me))+'</b>('+sp+') — 상대 최고속 '+esc(nmOf(op))+'('+osp+')보다 '+(sp-osp>0? (sp-osp)+' 빠름':'같음, 장비 속도로 갈립니다'));
    else lines.push('1턴 주도 <b>'+esc(nmOf(me))+'</b> — 기본 속도 미확인 카드라 장비 속도로 판단하세요');
    if(act && xt){
      lines.push('<b>'+esc(nmOf(act.m))+'</b> '+skAt(act.m,act.i)+' — 상대 <b>'+esc(nmOf(xt.foe))+'</b> 추가 턴 반응 회피: '
        + xt.blockedI+'스(추가턴) 대신 <b>'+act.i+'스('+esc(keepKeyword(act.m,act.i))+')부터</b> — '+xt.blockedI+'스는 '+esc(josa(nmOf(xt.foe),'을','를'))+' 자른 뒤에');
    } else if(act){
      lines.push('<b>'+esc(nmOf(act.m))+'</b> '+skAt(act.m,act.i)+' → '+esc(act.t.name)+' — '+act.verb);
    } else {
      lines.push('역속성 상대뿐이라 1턴 디버프·쿨밀기는 빗나갑니다 — 버프·회복으로 준비하고 2턴에 화력');
    }
  } else {
    const fbName = (foeOpn==='c1133') ? '전투 시작 행게 +20% — 확정 선턴'
                 : (foeOpn==='c1153') ? '속도 상한 90% — 턴 순서 고정' : '';
    if(fbName){
      lines.push('선턴 열세 — 상대 <b>'+esc(nmOf(foeOpn))+'</b>('+fbName+')가 내 최고속 '
        + esc(nmOf(me))+'('+sp+')보다 먼저 움직입니다 — 받아낸 뒤 후속 턴에 끊는 순서로');
    } else {
      const cmp = fsp>sp ? ('내 최고속 '+esc(nmOf(me))+'('+sp+')보다 '+(fsp-sp)+' 빠릅니다')
                         : ('내 최고속 '+esc(nmOf(me))+'('+sp+')와 비슷해 선턴 보장이 없습니다');
      lines.push('선턴 열세 — 상대 오프너 '+esc(nmOf(foeOpn))+'('+fsp+')가 '+cmp+' (순수 오프너 대비 열세, 중속 딜러 선턴 가정 금지)');
    }
    const gv={피해분배:'피해분배로 첫 턴 피해를 나눠 받기', 보호막:'보호막으로 첫 턴 피해 흘리기',
              회복:'회복으로 첫 턴 버티기', 피해감소:'피해감소로 첫 턴 흘리기', 불사:'불사로 첫 턴 버티기'};
    let guard=pickSlot(mine,['피해분배','보호막','회복','피해감소','불사'],true), gPas=false;
    if(!guard){ const pv=pickSlot(mine,['피해분배','피해감소','보호막','불사']);
      if(pv){ guard=pv; gPas=true; } }
    if(guard && gPas) lines.push('1턴은 받아내기 — '+esc(nmOf(guard.m))+' '+skAt(guard.m,guard.i)+'가 자동으로 피해를 깎아줍니다. 이 턴은 딜보다 생존');
    else if(guard) lines.push('1턴은 받아내기 — '+mkA(guard, gv[guard.lab]||'첫 턴 버티기')+'. 이 턴은 딜보다 생존');
    else lines.push('1턴은 받아내기 — 전열 '+esc(frontCode?nmOf(frontCode):'탱커')+'로 첫 턴을 버티고 상대 오프너 스킬이 빠진 뒤 반격');
    if(act && xt) lines.push('후속 턴 <b>'+esc(nmOf(act.m))+'</b> '+act.i+'스('+esc(keepKeyword(act.m,act.i))+')부터 — 상대 <b>'+esc(nmOf(xt.foe))+'</b> 추가 턴 반응이라 '+xt.blockedI+'스(추가턴)는 뒤로');
    else if(act) lines.push('후속 턴 <b>'+esc(nmOf(act.m))+'</b> '+skAt(act.m,act.i)+' → '+esc(act.t.name)+' — '+act.verb);
    const ks=keySlots(foeOpn,1)[0];
    if(ks) lines.push('상대 1턴 예상 — '+esc(nmOf(foeOpn))+' '+skAt(foeOpn,ks.i)+' 대비');
  }
  /* 역속성 경고 — 내 디버퍼/딜러가 상위 타겟에게 역속성이면 그 카드의 디버프는 지시하지 않는다 */
  for(let q=0;q<Math.min(2,route.length);q++){
    const t=route[q];
    const bad=mine.filter(function(m){ return elBad(m, t.code) && (findSlot(m,'쿨밀기')||findSlot(m,'봉인')||findSlot(m,'강화해제')); });
    if(!bad.length) continue;
    const alt=pickSlot(mine,['쿨밀기','봉인','강화해제'],true,null,t.code);
    lines.push('역속성 주의 — '+esc(nmOf(bad[0]))+'('+elKo(H[bad[0]].el)+')→'+esc(t.name)+'('+elKo(H[t.code].el)+') : 50% 빗나감'
      +(alt?' · 이 상대 해제·쿨밀기는 '+esc(nmOf(alt.m))+' '+skAt(alt.m,alt.i)+'에 맡기기':' · 이 상대에는 디버프를 걸지 말고 화력으로'));
    break;
  }
  return {me:me, op:op, sp:sp, osp:osp, foeOpn:foeOpn, lead:!!lead, lines:lines, xt:xt,
          actM:act?act.m:'', actI:act?act.i:0, actT:act?act.t.code:''};
}
/* ── ③ 점사 루트 ── */
/* 킬 각 — 유리 속성 우선, 역속성 경고 (치명 +15%·피해 +10%·강타 +30% / 역속성 50% 빗나감) */
function killAngle(code, mine){
  const adv=mine.filter(function(m){ return H[m] && H[code] && elDiff(H[m].el,H[code].el)>0; });
  const dis=mine.filter(function(m){ return H[m] && H[code] && elDiff(H[m].el,H[code].el)<0; });
  const tEl=elKo(H[code].el);
  if(adv.length){
    const a=adv[0];
    return {k:'good', m:a, f:code,
      text: nmOf(a)+'('+elKo(H[a].el)+')→'+nmOf(code)+'('+tEl+') 유리 — 치명 +15%·피해 +10%·강타 +30%'};
  }
  if(dis.length>=2){
    return {k:'bad', m:dis[0], f:code,
      text:'내 딜러 대부분 역속성 — 50% 빗나감(치명 불가·피해 -25%·타격 효과 미발동) 위험, 관통·비타격으로'};
  }
  if(dis.length){
    return {k:'warn', m:dis[0], f:code,
      text:nmOf(dis[0])+'('+elKo(H[dis[0]].el)+')→'+nmOf(code)+'('+tEl+') 역속성 — 타격 시 50% 빗나감, 다른 타겟 우선'};
  }
  return null;
}
function elRisk(code, mine){
  let adv=0, dis=0, disName='';
  mine.forEach(function(m){
    if(!H[m] || !H[code]) return;
    const d=elDiff(H[m].el, H[code].el);
    if(d>0) adv++; else if(d<0){ dis++; if(!disName) disName=nmOf(m); }
  });
  if(dis>=2 && adv===0) return '내 딜러 대부분 역속성('+disName+' 등) — 관통·고정피해 위주로, 평타 딜은 반감';
  return '';
}
function cutFor(code, mine, used){
  /* v4.9 : 노토스는 '패시브·핵심기 봉인' 일반 루틴 대신 3스(투쟁의 성역) 시점을 직접 겨냥한다. */
  if(code==='c2181'){
    const lock=pickSlot(mine,['쿨밀기','봉인'],false,null,code);
    if(lock) return {m:lock.m, i:lock.i, text:mkA(lock,'노토스 3스(성역) 전에 잠그기 — 켜지면 디버프가 안 들어갑니다')};
    const ext=pickSlot(mine,['소멸'],false,null,code);
    if(ext) return {m:ext.m, i:ext.i, text:mkA(ext,'소멸로 마무리 — 신성한 희생 부활 차단')};
    return {m:'', i:0, text:'쿨밀기·소멸 없음 — 3스 전에 화력을 몰아 최대 체력을 먼저 깎기'};
  }
  const L=foeLabs(code);
  const cand=[];
  if(L['부활']) cand.push(['소멸','부활 차단']);
  if(L['불사']) cand.push(['강화해제','불사 해제'], ['불사해제','불사 해제']);
  cand.push(['봉인','패시브·핵심기 봉인'], ['쿨밀기','핵심기 쿨밀기'],
            ['강화해제','강화 벗기기'], ['관통','방어 무시 마무리']);
  for(let j=0;j<cand.length;j++){
    const x=pickSlot(mine,[cand[j][0]],false,null,code);   // 역속성 카드는 제외
    if(x){
      const key=x.m+'|'+x.i;
      if(!used || !used[key]){ if(used) used[key]=1; return {m:x.m, i:x.i, text:mkA(x, cand[j][1])}; }
    }
  }
  /* 역속성이라 정면 해제·쿨밀기가 안 되는 경우 */
  const badHero=mine.filter(function(m){ return elBad(m,code) && (findSlot(m,'쿨밀기')||findSlot(m,'봉인')||findSlot(m,'강화해제')); })[0];
  if(badHero) return {m:badHero, i:0, text:esc(nmOf(badHero))+'('+elKo(H[badHero].el)+')→'+esc(nmOf(code))+'('+elKo(H[code].el)+') : 역속성, 쿨밀기·해제는 빗나감 — 다른 카드에 맡기고 화력으로 정리'};
  return {m:'', i:0, text:'해제 수단 없음 — 화력으로 밀어내기'};
}
function routePlan(mine, foe, targets){
  const used={};
  const route=targets.slice(0,3).map(function(t, idx){
    const cut=cutFor(t.code, mine, used);
    return {rank:idx+1, code:t.code, name:t.name, why:t.why,
            cut:cut.text, cutM:cut.m, cutI:cut.i, risk:elRisk(t.code, mine),
            kill:killAngle(t.code, mine)};
  });
  const taboo=[];
  foe.forEach(function(c){
    if(!H[c]) return;
    if(route.some(function(x){ return x.code===c; })) return;
    const r=elRisk(c, mine);
    if(r) taboo.push({name:nmOf(c), why:'역속성 우선 — '+r});
  });
  return {route:route, taboo:taboo.slice(0,2)};
}
/* ── ④ 아군 연계·금기 ── */
function synergyPlan(mine, foe, route){
  const combo=[], taboo=[];
  const t0=route&&route.length?route[0].code:null;
  const safePick=function(labels){
    const raw=pickSlot(mine,labels,true);
    if(raw && t0 && elBad(raw.m,t0)){
      const alt=pickSlot(mine,labels,true,null,t0);
      return {pick:(alt||raw), raw:raw};
    }
    return {pick:raw, raw:raw};
  };
  const sStrip=safePick(['강화해제']), sSeal=safePick(['봉인']), sCd=safePick(['쿨밀기']);
  const strip=sStrip.pick, seal=sSeal.pick, cd=sCd.pick;
  const buff=pickSlot(mine,['보호막','불사']);
  const a1On=foe.some(function(c){ return foeLabs(c)['반응:광역피격 반응']; });
  const ao=a1On ? null : pickSlot(mine,['광역']);          // 상대 광역피격 패시브가 있으면 광역기 제안 금지
  const nuke=pickSlot(mine,['관통','단일딜'], false, ['광역'], t0||undefined);
  const heal=pickSlot(mine,['회복'],true);
  if(strip) combo.push(mkA(strip,'상대 보호막·강화 벗기기 → 그다음 딜'));
  if(seal) combo.push(mkA(seal,'핵심 패시브·스킬 봉인 → 봉인 턴에 점사'));
  else if(cd) combo.push(mkA(cd,'핵심기 쿨타임 잠그기 → 상대 콤보 시작 전'));
  if(buff) combo.push(buff.lab==='불사'
    ? mkA(buff,'불사 확보 → 상대 강화해제·불사해제 직후엔 의미 없음, 짧게만')
    : mkA(buff,'보호막 부여 → 후열 딜러 보호, 상대 강화해제 이후에'));
  if(ao) combo.push(mkA(ao,'광역 정리 → 상대 광역피격 패시브 카드가 없을 때만'));
  else if(nuke) combo.push(mkA(nuke,'단일 점사 마무리 → 1순위가 쓰러진 뒤 2순위로'));
  if(heal) combo.push(mkA(heal,'회복 → 점사 직전·직후에 넣어 딜러 생존 유지'));
  if(!combo.length) combo.push('1스 위주로 행게·게이지 싸움을 하다가 핵심기 쿨이 돌면 몰아치기');

  const naFoe=foe.filter(function(c){ return foeLabs(c)['반응:비타격 반응']; });
  const naMine=mine.filter(function(c){ return findSlot(c,'비타격'); });
  if(naFoe.length && naMine.length){
    taboo.push(nmOf(naMine[0])+' '+skAt(naMine[0],findSlot(naMine[0],'비타격'))+'는 비타격 — 상대 '+nmOf(naFoe[0])+' 패시브가 발동합니다. '+nmOf(naFoe[0])+' 제거·봉인 뒤에만');
  }
  const a1Foe=foe.filter(function(c){ return foeLabs(c)['반응:광역피격 반응']; });
  const aoAny=pickSlot(mine,['광역']);
  if(a1Foe.length && aoAny){
    taboo.push('광역기('+nmOf(aoAny.m)+')는 상대 '+nmOf(a1Foe[0])+' 패시브를 깨웁니다 — 단일 딜로 교체');
  }
  const aiFoe=foe.filter(function(c){ return foeLabs(c)['불사해제']; });
  if(aiFoe.length){
    taboo.push('내 불사·보호막은 상대 '+nmOf(aiFoe[0])+' 턴 직전에만 — 상시 유지하면 벗겨집니다');
  }
  const ctFoe=foe.filter(function(c){ return foeLabs(c)['반격']; });
  if(ctFoe.length && !pickSlot(mine,['비반격'])){
    taboo.push('상대 '+nmOf(ctFoe[0])+' 반격 — 광역·다단히트 자제, 한 방 단일 딜로');
  }
  if(t0){
    const badOnes=[sStrip.raw,sSeal.raw,sCd.raw].filter(function(x){ return x && elBad(x.m,t0); });
    if(badOnes.length){
      const alt=pickSlot(mine,['쿨밀기','봉인','강화해제'],true,null,t0);
      taboo.push(nmOf(badOnes[0].m)+'는 '+nmOf(t0)+'에게 역속성 — 쿨밀기·해제가 빗나가니 '
        +(alt?nmOf(alt.m)+' '+skAt(alt.m,alt.i)+'에 맡기기':'다른 타겟에 사용'));
    }
  }
  return {combo:combo.slice(0,5), taboo:taboo.slice(0,3)};
}
/* ── 턴별 운영 3단계 ── */
function turnSteps(mine, foe, opener, route, syn){
  const steps=[];
  const first=opener.lines.filter(function(l){ return l.indexOf('역속성 주의')<0; });
  steps.push({t:'1턴', lines: first.slice(0,3)});
  const mid=[];
  if(route.length){
    const same=(opener.actM && route[0].cutM===opener.actM && route[0].cutI===opener.actI);
    mid.push('<b>'+esc(route[0].name)+'</b> 점사 — '+(same?'위 1턴 잠금 유지, 풀리면 같은 스킬로 다시 걸고 점사':route[0].cut));
    if(route[0].risk) mid.push('주의 — '+esc(route[0].risk));
  }
  if(syn.taboo.length) mid.push('금기 — '+syn.taboo[0]);
  steps.push({t:'2~3턴', lines: mid.length?mid:['1순위 점사 지속 — 해제·봉인 풀린 카드부터 다시 잠그기']});
  const late=[];
  if(route.length>1) late.push('2순위 <b>'+esc(route[1].name)+'</b> — '+route[1].cut);
  if(route.length>2) late.push('3순위 <b>'+esc(route[2].name)+'</b> — '+route[2].cut);
  late.push('킬각이 안 나오면 후열 딜러 보호·행게 싸움으로 턴을 벌고, 상대 핵심기 쿨이 빈 턴에 다시 몰아치기');
  steps.push({t:'4턴~', lines: late});
  return steps;
}
function guidePlan(frontCode){
  const mine=myFinal4(), foe=oppFinal4();
  if(mine.length<3 || foe.length<3) return null;
  const rank=targetRank(mine, foe);
  const route=routePlan(mine, foe, rank);
  const opener=openerPlan(mine, foe, route.route, frontCode);
  const threats=foe.filter(function(c){ return H[c]; })
    .map(function(c){ return {code:c, name:nmOf(c), el:H[c].el, role:roleOf(H[c]), sp:spdOf(c),
                              why:threatWhy(c), ans:threatAnswer(c, mine), tsc:targetScore(c, mine),
                              art:topArt(c)}; })
    .sort(function(a,b){ return b.tsc-a.tsc; });
  const syn=synergyPlan(mine, foe, route.route);
  const steps=turnSteps(mine, foe, opener, route.route, syn);
  /* 실전 규칙 — 허황된 전제 대신 실제 저항·소울·속도 감각 */
  const tips=[];
  const foeCc=foe.some(function(c){ const L=foeLabs(c); return L['기절']||L['도발']||L['봉인']||L['침묵']; });
  tips.push('디버프는 <b>절대저항 15%</b>가 있어 단발로 새는 경우가 많습니다 — 핵심 봉인·쿨밀기는 소울번(효저 무시)이나 2연타로 확정하세요');
  if(foe.some(function(c){ const t=topArt(c); return t && t.a && t.a.cat==='soul'; }))
    tips.push('상대 <b>타그헬의 고서</b> = 시작 소울 확보 — 1턴 소울번 2연발이 나올 수 있으니 첫 턴 보호막·면역을 아끼지 마세요');
  if(foeCc) tips.push('상대 CC(기절·도발·봉인) 보유 — 면역·정화 타이밍을 한 턴 앞당겨 잡으세요');
  if(!opener.lead) tips.push('속도는 장비·행게로 갈립니다 — 선턴을 전제로 한 콤보는 금지, 받아낸 뒤 후속 턴에 끊는 순서로');
  if(foe.some(function(c){ return foeLabs(c)['반응:비타격 반응']; }))
    tips.push('비타격(버프·정화·행게) 스킬은 <b>속성 빗나감이 없습니다</b> — 역속성 상대에게도 확정으로 들어가지만, 상대 비타격 반응 패시브는 발동합니다');
  /* ── v4.9 : 노토스 상대 기믹 · 레테 징조 정확화 ── */
  if(foe.indexOf('c2181')>=0){
    tips.unshift('노토스 2스 패시브 = <b>행게 증감 면역</b> — 행게 조작 대신 <b>봉인·소멸</b>로 승부. 아티팩트 <b>신성한 희생</b>(실전 92.2%)으로 <b>1회 부활+보호막</b>이 있으니 두 번 잡을 계획으로');
    tips.unshift('노토스는 실전 <b>99.9%가 개전 4세트</b>(전투 시작 스킬 쿨타임 초기화) — 3스(투신)가 1턴부터 준비되므로 <b>쿨밀기로 그 3스를 미는 게 유효 카운터</b>(리디카 3스·카웨릭 2스). 성역이 켜지면 버프·약화효과 무효(고유효과·패시브는 유지)라 소멸·부활차단으로 <b>신성한 희생 1회 부활(92.2%)</b>까지 끊기');
  }
  if(mine.indexOf('c5149')>=0){
    tips.unshift('레테의 <b>징조</b>는 약화효과가 아닌 <b>고유효과</b> — 노토스 투쟁의 성역에서도 누적되고, 3번째 징조의 <b>심연의 부름</b>이 처치하면 소멸이 붙어 <b>신성한 희생·집빌 부활</b>을 끊습니다');
  }
  return {opener:opener, threats:threats, route:route.route, taboo:route.taboo,
          synergy:syn, steps:steps, tips:tips.slice(0,4), spdIdx:{me:opener.sp, op:opener.osp}};
}

/* ════════════════════════════════════════════════════════════════════
   v4.8 : 상대 주력 아티팩트 대응
   MATCH.sets[code].ar[0] = 최다 장착 아티팩트 → 기믹 카테고리로 매핑.
   · scorePick : 상대 아티팩트를 깨는 내 카드에 가산
   · banThreat : 상대 아티팩트가 위협이면 밴 가치 가산 (최대 1.2)
   · battlePlan: 상대 4명의 아티팩트 변수를 그대로 경고
   ════════════════════════════════════════════════════════════════════ */
const ART = {
  efm03: {cat:'soul',   name:'타그헬의 고서', note:'전투 시작 소울 확보 — 소울번 폭딜',
          counter:['보호막','피해분배','면역'], warn:'소울번 2연발 주의 — 보호막·면역을 먼저'},
  efr13: {cat:'stealth',name:'인도하는 빛',   note:'전투 시작 은신 — 단일 타겟 지정 불가',
          counter:['광역','강화해제'], warn:'시작 은신 — 광역·강화해제로 먼저 벗기기'},
  efk02: {cat:'counter',name:'엘브리스의 보검', note:'아군 피격 시 확률 반격',
          counter:['비반격'], warn:'아군 피격 시 반격 — 광역·다단히트 자제, 비반격 스킬로'},
  efk03: {cat:'share',  name:'아우리우스',    note:'아군 피해 분배',
          counter:['관통','고정피해'], warn:'피해 분배 — 관통·고정피해로 뚫기'},
  efw01: {cat:'sustain',name:'시구르사이스',  note:'체력 50% 이하에서 공격력↑·피해 흡혈',
          counter:['회복불가','부상','고정피해'], warn:'피 낮을 때 폭딜·흡혈 — 회복 차단·고정피해'},
  efm01: {cat:'stun',   name:'심연의 왕관',   note:'공격 시 확률 기절',
          counter:['면역','약화해제'], warn:'공격 시 기절 — 면역·정화 준비'},
  efa08: {cat:'evasion',name:'보랏빛 탈리스만', note:'회피 증가',
          counter:['비타격','광역'], warn:'회피 — 확정 명중인 비타격·광역으로'},
  efa03: {cat:'evasion',name:'교월몽야',      note:'회피 증가',
          counter:['비타격','광역'], warn:'회피 — 확정 명중인 비타격·광역으로'},
  efw02: {cat:'cr',     name:'듀란달',        note:'피격 시 행게 증가',
          counter:['쿨밀기','행게감소'], warn:'피격마다 행게 증가 — 행게 차단·쿨밀기'},
  efa05: {cat:'extra',  name:'더스트 데빌',   note:'평타 확률 추가타',
          counter:['비반격'], warn:'평타 추가타 — 반격 각 주의'},
  efa07: {cat:'atkup',  name:'알렉사의 바구니', note:'턴 시작 공격력 증가',
          counter:[], warn:'턴 시작 공격력 증가 — 초반 폭딜 주의'},
  efk01: {cat:'revive', name:'신성한 희생', note:'사망 시 1회 부활·배리어',
          counter:['소멸'], warn:'사망 시 1회 부활 — 소멸(부활 차단)로 끊기'}
};
function topArt(code){
  const s=(MATCH && MATCH.sets) ? MATCH.sets[code] : null;
  if(!s || !s.ar || !s.ar[0] || !s.ar[0][0]) return null;
  const id=s.ar[0][0], cnt=s.ar[0][1]||0, tot=s.n||0;
  if(!id || id==='?' || !cnt) return null;
  const name=(MATCH.artn||{})[id]||'';
  if(!name) return null;
  return {id:id, name:name, pct: tot? Math.round(100*cnt/tot) : 0, a:ART[id]||null};
}
/* 상대 카드의 아티팩트가 내 카드를 흔드는가 → 밴 가치(0~1.2) */
function artThreat(code){
  const t=topArt(code);
  if(!t || !t.a) return {v:0, art:t, msg:''};
  let v=0;
  if(t.pct>=35) v=0.8;
  else if(t.pct>=15) v=0.45;
  if(t.a.cat==='soul' || t.a.cat==='counter' || t.a.cat==='share') v*=1.2;
  return {v:Math.min(1.2, v), art:t, msg:t.a.warn};
}
/* 상대 아티팩트를 깨는 내 카드 → 픽 가산 + 사유 */
function artPick(code, foe){
  let best=null;
  (foe||[]).forEach(function(f){
    const t=topArt(f);
    if(!t || !t.a || !t.a.counter.length || t.pct<15) return;
    for(let i=1;i<=3;i++){
      const k=slotK(code,i);
      for(let j=0;j<t.a.counter.length;j++){
        if(k.indexOf(t.a.counter[j])<0) continue;
        if(t.a.avoid && t.a.avoid.some(function(x){ return k.indexOf(x)>=0; })) continue;
        const w=0.9 + (t.pct>=35?0.5:0);
        if(!best || w>best.v){
          best={v:w, msg:'🏺 상대 <b>'+esc(nmOf(f))+'</b> 주력 아티팩트 <b>'+esc(t.name)+'</b> ('+t.pct+'%) — '
            +t.a.warn.split('—')[0].trim()+' 대응: <b>'+t.a.counter[j]+'</b>'};
        }
      }
    }
  });
  return best;
}

