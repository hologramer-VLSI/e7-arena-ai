/* ════════════════════════════════════════════════════════════════════
   v4.12 : 392명 전수 '전열·후열·중앙 배치 + 특수 발동 조건' 엔진
   근거: work/formation_rules.json (392명 스킬 전문 문장 검토 · 위치 21명 교차검증)
   - FORM.pref 392명 위치 성향  F 전열 / B 후열 / E 전열·후열 중 하나(중앙 불가)
                               N 전열 불가 / K 후열 불가 / A 무관
   - FORM.kit  21명 정밀 규칙 + 아군 자리 시너지(want)
   - FORM.cond 392명 발동 조건(비공격 반응·피해 분배·부활 봉쇄·광역 피격 반응 …)
   4:4는 전열 1 · 중앙 2 · 후열 1. 중앙은 위치 효과가 없으므로
   조건 보유자를 전열/후열에 먼저 세우고 나머지를 중앙에 둔다.
   ════════════════════════════════════════════════════════════════════ */
const FORM = (function(){
  const el = document.getElementById('formation-data');
  try{ return JSON.parse(el.textContent); }catch(e){ return {pref:{},kit:{},cond:{}}; }
})();
const FPREF = FORM.pref || {}, FKIT = FORM.kit || {}, FCOND = FORM.cond || {};
const FSLOT = {F:'전열', B:'후열', E:'전열·후열 중 하나', N:'전열 불가', K:'후열 불가', A:'무관'};
/* 조건 키 → 화면용 짧은 이름 */
const CLAB = {
  target_lock:'단일 대상 지정 불가', share_ignore:'피해 분배 무시', ignore_share2:'피해 감소·분배 무시',
  revive_block:'부활·불사 봉쇄', immortal_strip:'불사 해제', no_counter:'반격 봉쇄',
  nonattack_ally:'아군 비공격 스킬 반응', foe_nonattack_react:'적 비공격 스킬 반응',
  dmg_share:'피해 분배', ally_evade:'아군 회피 반응', ally_aoe_react:'아군 광역 피격 반응',
  self_lethal:'자신 치명타 시 발동', ally_death:'아군 사망 트리거', enemy_defeat:'적 처치 연쇄',
  fs_full:'투지 최대 발동', state_req:'특정 상태 보유', all_same_el:'아군 전원 동일 속성',
  all_diff_el:'아군 전원 다른 속성', ally_el:'전열 아군 속성', partner_hero:'특정 영웅 동반',
  ally_count:'생존 아군 수 비례', turn_count:'아군 턴 누적', spd_cap:'속도 상한·행게 봉쇄',
  buff_immune:'강화·약화 면역', counter:'반격', immortal:'불사', revive:'부활', extinction:'소멸',
  crit_never:'치명타 미발동', er_ignore:'효저 무시', seal:'봉인', uncounterable:'반격 불가 공격',
  reflect:'피해 반사', self_counter:'반격 태세', cr_suppress:'적 행게 억제', cannot_buff:'강화 불가',
  hp_below:'생명 N% 이하 조건', once_battle:'전투 1회 한정', after_attacked:'피격 후 발동',
  battle_start:'전투 시작', extra_turn:'추가 턴', strip_first:'공격 전 강화 전부 해제',
  ally_front:'맨 앞 아군', ally_back:'후열 아군', self_front:'전열 조건', self_back:'후열 조건',
  ally_back_except:'자신 제외 후열 아군', ally_front_except:'자신 제외 전열 아군',
  enemy_front:'적 맨 앞 저격', enemy_revive:'적 부활 반응', ally_soulburn:'아군 소울번 반응',
  ally_attack:'아군 공격 반응', ally_crit:'아군 피치명타 반응', self_hp_low:'자신 생명 N% 이하',
  target_buffed:'대상 강화 보유', target_debuffed:'대상 약화 보유', vigor:'활력', offering:'제물',
  injuries:'부상', def_pen:'방어 관통', add_dmg:'추가 피해', cr_up:'행게 증가', cr_down:'행게 감소'
};
/* 상세 '조건' 줄에 보여줄 우선순위 — 이미 태그로 보이는 일반 효과는 뒤로 */
const CPRI = ['target_lock','share_ignore','ignore_share2','revive_block','immortal_strip','no_counter',
  'nonattack_ally','foe_nonattack_react','dmg_share','ally_evade','ally_aoe_react','self_lethal',
  'ally_death','enemy_defeat','spd_cap','buff_immune','all_same_el','all_diff_el','ally_el',
  'partner_hero','ally_count','turn_count','fs_full','state_req','counter','immortal','revive',
  'extinction','uncounterable','reflect','self_counter','cr_suppress','cannot_buff','seal','crit_never'];

function fPref(code){ return FPREF[code] || 'A'; }
function fKit(code){ return FKIT[code] || null; }
function condOf(code){ return FCOND[code] || []; }
function hasCond(code, k){ return condOf(code).indexOf(k) >= 0; }
function isFragileCore(code){
  const h = H[code]; if(!h) return false;
  if(isDurableFront(code)) return false;              // 탱커·브루저는 보호 대상이 아니다
  return tagHas(h,'nuker') || tagHas(h,'heal') || tagHas(h,'support')
      || ['manauser','assassin','ranger','mage'].indexOf(h.job) >= 0;
}
function isDurableFront(code){
  const h = H[code]; if(!h) return false;
  return h.job === 'knight' || tagHas(h,'tank') || tagHas(h,'bruiser') || tagHas(h,'불사');
}
function hasNonAttack(code){
  for(let i=1;i<=3;i++){ const s = slotOf(code, i); if(s && !s.p && s.k.indexOf('비공격')>=0) return true; }
  return false;
}
function wantFit(code, need){
  const h = H[code]; if(!h) return false;
  return (need||[]).some(function(n){
    if(n==='fragile')   return isFragileCore(code);
    if(n==='tank')      return h.job==='knight' || tagHas(h,'tank');
    if(n==='immortal')  return tagHas(h,'불사');
    if(n==='bruiser')   return tagHas(h,'bruiser');
    if(n==='earth')     return h.el === 'earth';
    if(n==='nonattack') return hasNonAttack(code);
    return false;
  });
}
/* 팀이 공격적인가(≥0) 수비적인가(<0) — 폴리티스 전열/후열 임무 선택에 쓴다 */
function teamAggro(mine, foe){
  let a = 0;
  (mine||[]).forEach(function(c){
    const h = H[c]; if(!h) return;
    if(tagHas(h,'nuker')) a += 1;
    if(tagHas(h,'opener') || tagHas(h,'speed')) a += 0.6;
    if(tagHas(h,'tank') || tagHas(h,'heal')) a -= 0.8;
  });
  const opM = (mine||[]).filter(function(c){ return tagHas(H[c],'opener') || tagHas(H[c],'speed'); }).length;
  const opF = (foe||[]).filter(function(c){ return tagHas(H[c],'opener') || tagHas(H[c],'speed'); }).length;
  if(opM > opF) a += 1;
  return a;
}
/* 한 영웅을 한 자리에 놓았을 때의 점수 — 위치 성향 + 역할 + 아군 자리 시너지 */
function formationSlot(code, slot, team, foe){
  const h = H[code]; if(!h) return -999;
  const p = fPref(code), isF = slot==='front', isB = slot==='back';
  let s = 0;
  if(p==='F')       s += isF ? 40 : (isB ? -30 : -12);
  else if(p==='B')  s += isB ? 40 : (isF ? -30 : -12);
  else if(p==='E'){                                  // 미폴: 전열=공격 임무 / 후열=방어 임무
    const a = teamAggro(team, foe);
    if(isF)      s += 22 + a*3.5;
    else if(isB) s += 22 - a*3.5;
    else         s -= 48;                            // 중앙 = 임무 없음 → 강하게 회피
  }
  else if(p==='N')  s += isF ? -34 : 6;
  else if(p==='K')  s += isB ? -34 : 6;
  else              s += slot==='mid' ? 0.8 : 1;
  /* must(그 자리가 아니면 패시브가 죽는 영웅)는 어떤 역할 점수보다 우선한다 */
  const kk = fKit(code);
  if(kk && kk.m){
    if(kk.p==='F')      s += isF ? 70 : (isB ? -70 : -55);
    else if(kk.p==='E') s += (isF||isB) ? 34 : -70;
    else if(kk.p==='N') s += isF ? -70 : 12;
    else if(kk.p==='K') s += isB ? -70 : 12;
  }
  s += (isF ? frontScore(code) : (isB ? backScore(code) : 0)) * 0.6;
  /* 아군이 원하는 자리(전열/후열)를 내가 채우는가 */
  (team||[]).forEach(function(t){
    if(t===code) return;
    const k = fKit(t); if(!k || !k.w) return;
    k.w.forEach(function(w){ if(w.to===slot && wantFit(code, w.need)) s += w.v; });
  });
  /* v4.30 : 천칭의 주인(c6005) 제물 배치 — v4.29까지 '전열 +3'이라 탱커·브루저가
     한 명만 있어도 천칭이 중앙·후열로 밀렸다(사용자 지적: "천칭이 전열이여야 하는거 아닌가").
     S2 '공정의 천칭'은 전투 시작 시 **전열 아군**에게 제물(피해 분배 70%·불사 1회·
     사망 시 아군 전체 50% 회복)을 준다. 본인이 전열이면 그 제물을 직접 받아
     뒤의 딜러·힐러를 지키는 것이 기본 배치다.
     단, 조장 아룬카(인왕서기)처럼 '전열이 아니면 패시브가 죽는' 영웅(kit.m && kit.p==='F')이
     있으면 그 영웅이 전열이고 천칭은 후열 지원으로 내러간다. */
  if(code==='c6005'){
    const mustF = (team||[]).some(function(t){ const k = fKit(t); return t !== code && k && k.m && k.p === 'F'; });
    if(mustF){
      if(isB) s += 3; else if(isF) s += 6;
    } else {
      if(isF) s += 62;            // 전열 제물 최우선 — 일반 탱커(≈44)보다 위, 전열 필수(≈113)보다 아래
      else if(isB) s -= 26;
      else s -= 36;
    }
  }
  return s;
}
/* 최적 배치 — 전열 1 · 후열 1 · 나머지 중앙 (4×3 = 12가지 전수 비교) */
function formationPlan(mine, foe){
  mine = (mine || myFinal4()).filter(Boolean);
  if(!mine.length) return null;
  foe = foe || oppFinal4();
  if(mine.length === 1){
    const c = mine[0];
    return {front:{code:c, name:H[c].name, why:fWhy(c,'front'), tag:(fKit(c)||{}).g||''},
            back:{code:c, name:H[c].name, why:'', tag:''}, mids:[], note:'', alt:null};
  }
  let best = null, second = null, order = [];
  for(let i=0;i<mine.length;i++){
    for(let j=0;j<mine.length;j++){
      if(i===j) continue;
      const f = mine[i], b = mine[j];
      const mids = mine.filter(function(c){ return c!==f && c!==b; });
      let s = formationSlot(f,'front',mine,foe) + formationSlot(b,'back',mine,foe);
      mids.forEach(function(c){ s += formationSlot(c,'mid',mine,foe); });
      const rec = {s:s, f:f, b:b, mids:mids};
      order.push(rec);
      if(!best || s > best.s) best = rec;
    }
  }
  order.sort(function(a,b){ return b.s-a.s; });
  second = order[1] || null;
  /* 주의: 조건 보유자가 조건 자리에 못 들어간 경우 */
  const warn = [];
  const placed = {};
  placed[best.f] = 'front'; placed[best.b] = 'back';
  best.mids.forEach(function(c){ placed[c] = 'mid'; });
  mine.forEach(function(c){
    const k = fKit(c); if(!k) return;
    const at = placed[c];
    if(k.m && k.p==='F' && at!=='front') warn.push(H[c].name+'는 전열이어야 인왕서기가 살아납니다');
    if(k.m && k.p==='E' && at==='mid')   warn.push(H[c].name+'가 중앙이라 임무가 없습니다');
    if(k.m && k.p==='N' && at==='front') warn.push(H[c].name+'는 전열이면 패시브가 죽습니다');
    if(k.m && k.p==='K' && at==='back')  warn.push(H[c].name+'는 후열이면 패시브가 죽습니다');
    if(!k.m && k.p==='F' && at!=='front' && mine.some(function(x){ const kk=fKit(x); return kk && kk.m && kk.p==='F'; }))
      warn.push(H[c].name+'는 전열 선호 — 전열이 '+H[best.f].name+'로 고정되어 '+({front:'전열',mid:'중앙',back:'후열'}[at]||at)+'에 섭니다');
  });
  const alt = (second && second.s < best.s) ? {
    front:H[second.f].name, back:H[second.b].name,
    why:'전열·후열을 바꾸는 대안 — '+H[second.f].name+' 전열 / '+H[second.b].name+' 후열'
  } : null;
  let bWhy = fWhy(best.b,'back');
  /* 전열이 다른 조건 영웅으로 고정돼 후열로 내려온 경우 그 이유를 붙인다 */
  const kf = fKit(best.f), kb = fKit(best.b);
  if(kf && kf.m && kf.p==='F' && kb && kb.p==='E')
    bWhy = '전열이 '+H[best.f].name+'로 고정 → '+bWhy;
  return {
    front:{code:best.f, name:H[best.f].name, why:fWhy(best.f,'front'), tag:(fKit(best.f)||{}).g||''},
    back:{code:best.b, name:H[best.b].name, why:bWhy, tag:(fKit(best.b)||{}).g||''},
    mids:best.mids, note:(warn[0]||''), warn:warn, alt:alt, score:Math.round(best.s*10)/10
  };
}
/* 그 자리에 놓는 이유 — 조건 보유자는 원문 근거, 나머지는 역할 근거 */
function fWhy(code, slot){
  const k = fKit(code), h = H[code];
  if(k){
    if(slot==='front') return k.f || k.b || '전열 조건';
    if(slot==='back')  return k.b || k.f || '후열 조건';
    return '중앙 — 위치 효과 없음';
  }
  if(!h) return '';
  if(slot==='front'){
    const tags = [];
    if(tagHas(h,'피해분배')) tags.push('피해 분배');
    if(tagHas(h,'보호막')) tags.push('보호막');
    if(tagHas(h,'도발')) tags.push('도발');
    if(tagHas(h,'반격')) tags.push('반격');
    if(tagHas(h,'불사')) tags.push('불사');
    if(tagHas(h,'tank') || h.job==='knight') tags.unshift('탱커');
    const t = tags.slice(0,2).join('·') || '탱커';
    return t + ' — 상대 선턴을 받아냅니다';
  }
  if(isFragileCore(code)) return '핵심 딜러·서포터 — 점사·광역에서 살려야 합니다';
  return '조합 핵심 — 먼저 지워지지 않게 후열에';
}
/* ⚡ 브리핑 카드의 '배치' 한 줄 — 390px에서 1~2줄로 들어가게 태그는 필요할 때만 */
function placeLine(F){
  if(!F) return '';
  const nm = function(c){ return H[c] ? H[c].name : c; };
  const withTag = function(x){ return x.name + (x.tag ? '(' + x.tag + ')' : ''); };
  const mids = (F.mids||[]).map(nm);
  let s = '전열 ' + withTag(F.front) + ' · 후열 ' + withTag(F.back) + (mids.length?' · 중앙 '+mids.join('·'):'');
  if(s.length > 50) s = '전열 ' + F.front.name + ' · 후열 ' + withTag(F.back) + (mids.length?' · 중앙 '+mids.join('·'):'');
  if(s.length > 50) s = '전열 ' + withTag(F.front) + ' · 후열 ' + withTag(F.back);
  if(s.length > 50) s = '전열 ' + F.front.name + ' · 후열 ' + F.back.name;
  return s;
}
/* 상세 분석 '조건' 줄 — 양 팀의 결정적 발동 조건 3개씩 */
function condLine(){
  const mine = myFinal4(), foe = oppFinal4();
  const take = function(list){
    const out = [];
    list.forEach(function(c){
      condOf(c).forEach(function(k){
        const lab = CLAB[k];
        if(lab && CPRI.indexOf(k)>=0 && out.indexOf(lab)<0) out.push(lab);
      });
    });
    return out.slice(0,3);
  };
  const dedupe = function(arr){
    const strong = arr.indexOf('부활·불사 봉쇄') >= 0;
    return arr.filter(function(x){ return !(strong && (x==='부활' || x==='불사')); });
  };
  const a = dedupe(take(mine)), b = dedupe(take(foe));
  if(!a.length && !b.length) return '';
  return '<b class="cdw">조건</b><span>'
    + (a.length ? '<i>내팀</i> '+esc(a.join('·')) : '<i>내팀</i> —')
    + (b.length ? ' <i>상대</i> '+esc(b.join('·')) : '') + '</span>';
}

/* ══════════════════════════════════════════════════════════════════════
   v4.12 : 조건 카운터 픽 — 상대의 '발동 조건'을 실제로 끊는 카드인가
   상대가 조건부 패시브(피해 분배·불사·부활·반격·대상 지정 불가·성역)를
   뽑았을 때, 그 조건을 무력화하는 기믹을 가진 카드를 픽 추천에서 올린다.
   ══════════════════════════════════════════════════════════════════════ */
function theoryScale(code, foe){
  const h = H[code]; if(!h) return 0.35;
  let s = 0.5;
  const rp = recentPickPct(h), rw = recentWin(h);
  if(rp >= 3) s += 0.15;
  if(rp >= 10) s += 0.15;
  if(rw != null) s += Math.max(-0.2, Math.min(0.25, (rw-50)/50));
  if((h.pick||0) >= 3) s += 0.1;
  let mu = null;
  (foe||[]).forEach(function(e){ const m = muWR(code, e); if(m && m.n >= 20 && (mu==null || m.wr > mu)) mu = m.wr; });
  if(mu != null) s += Math.max(-0.2, Math.min(0.25, (mu-50)/40));
  return Math.max(0.3, Math.min(1.2, s));
}
function skillHasAny(code, labels){
  for(let i=1;i<=3;i++){
    const k = slotK(code, i);
    for(let j=0;j<labels.length;j++) if(k.indexOf(labels[j])>=0) return true;
  }
  return false;
}
function condPick(code, mine, foe){
  if(!foe || !foe.length) return null;
  const h = H[code]; if(!h) return null;
  let best = null, pen = null;
  const up = function(v, t){ if(v > 0 && (!best || v > best.v)) best = {v:v, w:1.6+v, t:t}; };
  const down = function(v, t){ if(!pen || v < pen.v) pen = {v:v, w:1.2+v, hot:1, warn:1, t:t}; };
  const nmE = function(c){ return '<b>'+esc(H[c].name)+'</b>'; };
  const hasAoe = function(){ return skillHasAny(code, ['광역']); };
  const rawDmg = function(){ return skillHasAny(code, ['고정피해','추가피해']) || hasCond(code,'add_dmg') || hasCond(code,'fixed_dmg'); };
  foe.forEach(function(e){
    if(!H[e]) return;
    /* ① 피해 분배(천칭의 제물·에스텔·크로제·쥬니) → 분배 무시 */
    if(hasCond(e,'dmg_share') && (hasCond(code,'share_ignore') || hasCond(code,'ignore_share2')))
      up(4.4, nmE(e)+'의 <b>피해 분배</b>를 무시합니다 — 전열 분담이 통하지 않습니다');
    /* ② 불사(천칭 제물·헤카테·아미키) → 불사 해제 */
    if(hasCond(e,'immortal') && hasCond(code,'immortal_strip'))
      up(4.2, nmE(e)+'의 <b>불사</b>를 해제합니다 — 불사로 버티는 턴을 끊습니다');
    /* ③ 부활(리제트·루엘·셀린·율하) → 소멸 */
    if((hasCond(e,'revive') || tagHas(H[e],'부활')) && hasCond(code,'extinction'))
      up(5.8, nmE(e)+'의 <b>부활</b>을 소멸로 차단합니다 — 되살아나지 않습니다');   // v4.13 : 부활 봉쇄는 판을 끝내는 하드 카운터
    /* ④ 단일 대상 지정 불가(아룬카 인왕서기) → 광역 */
    if(hasCond(e,'target_lock') && hasAoe())
      up(3.6, nmE(e)+'의 <b>단일 대상 지정 불가</b>를 광역으로 뚫습니다 — 인왕서기 무력');
    /* ⑤ 성역(노토스·화영: 강화·약화 면역) → 버프·디버프와 무관한 고정·추가 피해 */
    if(hasCond(e,'buff_immune') && rawDmg())
      up(3.0, nmE(e)+'의 <b>강화·약화 면역(성역)</b>에 버프·디버프 없이 고정·추가 피해로 대응');
    /* ⑥ 내 카드의 기믹이 상대 조건에 무력화되는 경우 — 감점 */
    if(hasCond(e,'revive_block') && (hasCond(code,'revive') || tagHas(h,'부활')))
      down(-3.6, nmE(e)+'가 <b>부활을 봉쇄</b>합니다 — 이 카드의 되살리기가 무력화');
    if(hasCond(e,'extinction') && (hasCond(code,'revive') || tagHas(h,'부활')))
      down(-2.8, nmE(e)+'의 <b>소멸</b>에 부활이 차단됩니다');
    if(hasCond(e,'immortal_strip') && (hasCond(code,'immortal') || tagHas(h,'불사')))
      down(-2.6, nmE(e)+'가 <b>불사를 해제</b>합니다 — 불사 생존이 통하지 않습니다');
    if(hasCond(e,'no_counter') && tagHas(h,'반격'))
      down(-2.4, nmE(e)+'가 <b>반격을 봉쇄</b>합니다 — 반격 세팅이 약해집니다');
    if(hasCond(e,'foe_nonattack_react') && hasNonAttack(code))
      down(-1.2, nmE(e)+josa(nmE(e),'은','는').slice(nmE(e).length)+' <b>비공격 스킬에 반응</b>합니다 — 액티브 비공격 '+skSkill(code,'na')+'스만 해당(패시브 무관)');
    if(hasCond(e,'crit_never') && hasCond(code,'crit_trigger'))
      down(-1.6, nmE(e)+'는 <b>치명타가 나오지 않게</b> 세팅 — 치명타 연계가 약해집니다');
    /* v4.13 : 하르세티 속도 90% 상한 — 속도 선턴은 무력, 반격·불사·CR·고정피해로 푼다 */
    if(hasCond(e,'spd_cap')){
      const dep0 = harsSpeedDep(code);
      if(dep0) down(-3.4, nmE(e)+'의 <b>속도 상한(90%)</b> — '+dep0+'은 선턴을 잡지 못합니다');
      if(hasCond(code,'counter') || hasCond(code,'self_counter'))
        up(2.4, nmE(e)+'의 속도 상한 아래에서는 <b>반격</b>으로 되돌려주는 카드가 유효');
      if(hasCond(code,'immortal') || hasCond(code,'revive'))
        up(2.0, nmE(e)+' 첫 턴을 <b>불사·부활</b>로 버티고 뒤집는 카드');
      if(hasCond(code,'cr_up'))
        up(1.8, '<b>행게(CR)</b>로 속도 상한을 넘겨 턴을 가져오는 카드');
      if(rawDmg()) up(1.6, '버프·디버프 없이 <b>고정·추가 피해</b>로 밀어붙이는 카드');
    }
  });
  /* ⑦ 내 팀 성역(노토스·화영) — 버프·디버프가 통하지 않으니 화력형 가산 */
  const mySanct = (mine||[]).some(function(c){ return hasCond(c,'buff_immune'); });
  if(mySanct){
    if(rawDmg()) up(2.2, '내 <b>성역(강화·약화 무효)</b> 아래서는 고정·추가 피해 카드가 유효');
    if(roleOf(h)==='힐' || roleOf(h)==='탱') down(-1.8, '내 성역 아래에서는 버프·회복·탱킹 카드의 가치가 떨어집니다');
  }
  if(pen && (!best || best.v + pen.v <= 0)) return pen;
  if(pen && best) return {v:Math.max(0, best.v+pen.v), w:best.w, t:best.t};
  if(best){
    /* 실전 데이터 강도로 스케일 — 이론 조건만으로 비주류 카드가 1위가 되지 않게 */
    const f = theoryScale(code, foe);
    best.v = Math.min(5.0, best.v * f);      // v4.13 : 부활 차단 같은 하드 카운터는 상위로 (4.0 상한 완화)
    best.w = 1.0 + best.v;
  }
  return best;
}
function condRowHTML(){
  const c = condLine();
  return c ? '<div class="pRow cd">' + c + '</div>' : '';
}
/* ── 픽 추천: 내 조합의 전열/후열 조건을 받아먹는 카드인가 ── */
function formationFit(code, mine, foe){
  mine = mine || mineState(); foe = foe || enemiesState();
  if(!mine.length) return null;
  const h = H[code]; if(!h) return null;
  const kit = fKit(code), p = fPref(code);
  const mustF = mine.filter(function(c){ const k=fKit(c); return k && k.p==='F' && k.m; });
  const mustK = mine.filter(function(c){ const k=fKit(c); return k && k.p==='K' && k.m; });
  const hasFront = mine.some(function(c){ return isDurableFront(c); });
  let best = null, pen = null;
  const push = function(v, t){ if(v && v > 0 && (!best || v > best.v)) best = {v:v, w:1.4+v, t:t}; };
  const minus = function(v, t){ if(!pen || v < pen.v) pen = {v:v, w:1.4+v, t:t}; };
  /* ③ 같은 자리 겹침 — 조건 패시브가 죽는 조합은 감점 */
  if(kit && kit.m && kit.p==='F' && mustF.length && mustF.indexOf(code)<0)
    return {v:-2.2, w:-1.4, t:'<b>'+esc(H[mustF[0]].name)+'</b>와 전열 자리가 겹칩니다 — '+esc(h.name)+'의 전열 조건 패시브가 죽습니다'};
  if(kit && kit.m && kit.p==='K' && mustK.length && mustK.indexOf(code)<0)
    return {v:-2.0, w:-1.2, t:'<b>'+esc(H[mustK[0]].name)+'</b>와 후열 불가 자리가 겹칩니다'};
  /* ① 내 팀이 원하는 전열 아군을 채우는가 */
  mine.forEach(function(t){
    const k = fKit(t); if(!k || !k.w || t===code) return;
    k.w.forEach(function(w){
      if(w.to==='front' && wantFit(code, w.need))
        push(w.v, '<b>'+esc(H[t].name)+'</b>의 전열 아군 효과('+esc(w.t.split('—')[0].trim())+')를 받는 카드');
      if(w.to==='back' && wantFit(code, w.need))
        push(w.v*0.7, '<b>'+esc(H[t].name)+'</b>가 후열 아군을 보호합니다 — 후열 보호 대상으로 적합');
    });
  });
  /* ④ 내 팀에 전열 세울 카드가 없으면 탱커 가산 */
  if(!hasFront && isDurableFront(code) && mine.length >= 1)
    push(1.8, '내 조합에 전열을 세울 탱커가 없습니다 — '+esc(h.name)+josa(h.name,'이','가').slice(h.name.length)+' 전열을 받아냅니다');
  /* ⑤ 미폴이 있으면 전열 탱커로 공격 임무 유지 */
  if(mine.indexOf('c5112')>=0 && isDurableFront(code) && mustF.length===0)
    push(1.4, '<b>미지의 개척자 폴리티스</b> 전열 공격 임무(아군 공격력 +10%)를 유지할 전열 카드');
  /* ② 상대 조건 대응 */
  (foe||[]).forEach(function(e){
    if(hasCond(e,'dmg_share') && (hasCond(code,'share_ignore')||hasCond(code,'ignore_share2')))
      push(2.0, '상대 <b>'+esc(H[e].name)+'</b>의 피해 분배를 무시합니다');
    if(hasCond(e,'target_lock') && (slotK(code,1).indexOf('광역')>=0 || slotK(code,2).indexOf('광역')>=0 || slotK(code,3).indexOf('광역')>=0))
      push(1.8, '상대 <b>'+esc(H[e].name)+'</b>의 단일 대상 지정 불가를 광역으로 뚫습니다');
    if(hasCond(e,'immortal') && hasCond(code,'immortal_strip'))
      push(1.8, '상대 <b>'+esc(H[e].name)+'</b>의 불사를 해제합니다');
    if(hasCond(e,'no_counter') && tagHas(h,'반격'))
      minus(-1.6, '상대 <b>'+esc(H[e].name)+'</b>가 반격을 봉쇄합니다 — 반격 세팅이 약해집니다');
  });
  if(pen) return pen;                       // 무력화 경고가 우선
  return best;
}

