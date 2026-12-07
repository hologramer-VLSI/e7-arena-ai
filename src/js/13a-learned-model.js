/* ─────────────────────────────────────────────────────────────────────
   v5.0 : 실전 학습 모델 + 영웅 빌드 데이터 (tools/learn/train.py · tools/refresh/hero_builds.py)
   손으로 넣은 규칙 대신, 매일 23시 모으는 랭커 실전 판으로 다시 배우는 값만 쓴다.
     · learned-model : logit = Σ영웅 세기 + Σ같은 팀 시너지 + Σ맞대결 상성 + 선픽 (L2 로지스틱 회귀)
                       eval = 학습에 안 쓴 마지막 7일 판을 맞힌 성적(Brier·정확도)
     · hero-builds   : o = 공식 공략도감(세트·아티팩트·전용장비·스탯 분포 분위수)
                       r = 랭커 실전(빌드별 승률·피해 비중·받은 피해·회복·MVP·부활·시작 게이지)
   ───────────────────────────────────────────────────────────────────── */
const LM = (function(){ try{ return JSON.parse(document.getElementById('learned-model').textContent); }catch(e){ return null; } })();
const HB = (function(){ try{ return JSON.parse(document.getElementById('hero-builds').textContent); }catch(e){ return null; } })();
const LM_S = {}, LM_X = {};
if(LM){
  (LM.s||[]).forEach(function(t){ LM_S[t[0]<t[1] ? t[0]+'|'+t[1] : t[1]+'|'+t[0]] = [t[2], t[3]||0]; });
  (LM.x||[]).forEach(function(t){ LM_X[t[0]+'>'+t[1]] = [t[2], t[3]||0]; });
}
function lmOn(){ return !!(LM && LM.h); }
function lmH(c){ return (LM && LM.h && LM.h[c]) || 0; }
function lmS(a, b){ const v = LM_S[a<b ? a+'|'+b : b+'|'+a]; return v ? v[0] : 0; }
function lmSN(a, b){ const v = LM_S[a<b ? a+'|'+b : b+'|'+a]; return v ? v[1] : 0; }
/* a 가 b 를 상대로 얼마나 이기는가(logit). 반대 방향은 부호만 바뀐다. */
function lmX(a, b){
  if(a === b) return 0;
  if(a < b){ const v = LM_X[a+'>'+b]; return v ? v[0] : 0; }
  const v = LM_X[b+'>'+a]; return v ? -v[0] : 0;
}
function lmXN(a, b){ const v = LM_X[a<b ? a+'>'+b : b+'>'+a]; return v ? v[1] : 0; }
function lmSig(z){ return 1/(1+Math.exp(-z)); }
function lmLogit(A, B, first){
  let z = 0;
  A.forEach(function(a){ z += lmH(a); });
  B.forEach(function(b){ z -= lmH(b); });
  for(let i=0;i<A.length;i++) for(let j=i+1;j<A.length;j++) z += lmS(A[i], A[j]);
  for(let i=0;i<B.length;i++) for(let j=i+1;j<B.length;j++) z -= lmS(B[i], B[j]);
  A.forEach(function(a){ B.forEach(function(b){ z += lmX(a, b); }); });
  if(first) z += (LM.f||0) * first;
  return z;
}
function lmWin(A, B, first){ return 100*lmSig(((LM && LM.cal) || 1) * lmLogit(A, B, first)); }
/* 이 카드를 넣으면 logit 이 얼마나 오르는가: 기본 세기 + 우리 팀 시너지 + 이미 나온 상대에 대한 상성 */
function lmDelta(code, mine, foe){
  const p = {h:lmH(code), s:0, x:0, sTop:null, xTop:null};
  mine.forEach(function(m){ if(m===code) return; const v=lmS(code, m); p.s += v; if(!p.sTop || Math.abs(v)>Math.abs(p.sTop.v)) p.sTop={c:m, v:v, n:lmSN(code,m)}; });
  foe.forEach(function(e){ const v=lmX(code, e); p.x += v; if(!p.xTop || Math.abs(v)>Math.abs(p.xTop.v)) p.xTop={c:e, v:v, n:lmXN(code,e)}; });
  p.z = p.h + p.s + p.x;
  return p;
}
const LM_PP = 25;          /* logit 1 ≈ 승률 25%p (50% 근처 기울기) */
const LM_K  = 0.9;         /* 픽 점수에 더하는 비중 — 승률 1%p ≈ 0.9점 */
const LM_CAP = 12;
function lmBanRisk(code){ const h = H[code]; const b = h ? (recentBanPct(h)||0) : 0; return Math.min(0.6, b/100); }
/* 픽 추천: scorePick 결과에 학습 모델 기여를 더한다(후보 평균 대비). */
function lmApplyPick(arr, step){
  if(!lmOn() || !arr.length) return arr;
  const mine = mineState(), foe = enemiesState();
  const ds = arr.map(function(r){
    const d = lmDelta(r.code, mine, foe);
    d.pp = LM_PP * d.z * (1 - 0.5*lmBanRisk(r.code));
    return d;
  });
  const top = ds.slice().map(function(d){ return d.pp; }).sort(function(a,b){ return b-a; }).slice(0, 30);
  const mean = top.reduce(function(s,v){ return s+v; }, 0) / Math.max(1, top.length);
  arr.forEach(function(r, i){
    const d = ds[i];
    const rel = d.pp - mean;
    const add = Math.max(-LM_CAP, Math.min(LM_CAP, LM_K*rel));
    r.sc += add;
    r.parts = r.parts || {};
    r.parts.lm = add;
    r.lm = {pp:rel, h:LM_PP*d.h, s:LM_PP*d.s, x:LM_PP*d.x, sTop:d.sTop, xTop:d.xTop};
    if(Math.abs(rel) >= 1.5 && r.why){
      const bits = [];
      if(Math.abs(LM_PP*d.h) >= 1) bits.push('기본 '+(d.h>0?'+':'')+pc(LM_PP*d.h));
      if(d.sTop && Math.abs(LM_PP*d.sTop.v) >= 1) bits.push('＋'+esc(H[d.sTop.c]?H[d.sTop.c].name:d.sTop.c)+' 시너지 '+(d.sTop.v>0?'+':'')+pc(LM_PP*d.sTop.v));
      if(d.xTop && Math.abs(LM_PP*d.xTop.v) >= 1) bits.push('vs '+esc(H[d.xTop.c]?H[d.xTop.c].name:d.xTop.c)+' '+(d.xTop.v>0?'+':'')+pc(LM_PP*d.xTop.v));
      r.why.unshift({w:rel>0?3.6:-1, hot:rel>=4?1:0, m:1, lm:1,
        t:'🧠 실전 학습: 넣으면 예상 승률 <b>'+(rel>0?'+':'')+pc(rel)+'%p</b>'+(bits.length?' ('+bits.join(' · ')+')':'')});
    }
  });
  return arr;
}

/* ── 빌드 데이터 조회 ── */
function hbO(c){ return (HB && HB.o && HB.o[c]) || null; }
function hbR(c){ return (HB && HB.r && HB.r[c]) || null; }
function hbStat(c, k, q){ const o = hbO(c); const v = o && o.st && o.st[k]; return v ? v[q==null?1:q] : null; }
function hbSpd(c){ return hbStat(c, 'spd'); }
function hbSetTxt(combo){ return eqComboTxt(String(combo||'').split('+').filter(Boolean)); }
function hbSetShare(c, codes){
  /* 공략도감 세트 조합 비중 중 codes 세트를 포함한 비율(%) — 실전 표본이 있으면 실전 비중 */
  const r = hbR(c);
  if(r && r.n >= 20 && r.sets && r.sets.length){
    let k = 0; r.sets.forEach(function(s){ if(codes.some(function(x){ return s[0].indexOf(x)>=0; })) k += s[1]; });
    return Math.round(100*k/r.n);
  }
  const o = hbO(c); if(!o || !o.sets) return 0;
  let k = 0; o.sets.forEach(function(s){ if(codes.some(function(x){ return s[0].indexOf(x)>=0; })) k += s[1]; });
  return Math.round(k);
}
function hbHpRank(c){
  if(!HB || !HB.o) return null;
  if(!HB._hpSorted){ HB._hpSorted = Object.keys(HB.o).map(function(k){ return hbStat(k,'hp'); }).filter(Boolean).sort(function(a,b){ return a-b; }); }
  const v = hbStat(c, 'hp'); if(!v || !HB._hpSorted.length) return null;
  let i = 0; while(i < HB._hpSorted.length && HB._hpSorted[i] < v) i++;
  return i / HB._hpSorted.length;
}
function skTagsOf(c, which){
  /* skill-ko: ["a:태그,태그|조건", "p:…", …] → 태그 배열 (which: 스킬 번호 0~2, 없으면 전체) */
  const x = SKKO[c]; if(!x || !x.s) return [];
  const out = [];
  x.s.forEach(function(s, i){
    if(which!=null && i!==which) return;
    String(s).split('|')[0].replace(/^[ap]:/,'').split(',').forEach(function(t){ if(t) out.push(t); });
  });
  return out;
}
function skHasTag(c, tags){ const t = skTagsOf(c); return tags.some(function(x){ return t.indexOf(x)>=0; }); }
function skName(c, i){ const s = ski(c); const k = s && s.sk && s.sk[i]; return k ? (k.n || ('S'+(i+1))) : ('S'+(i+1)); }
function skActive(c, i){ const x = SKKO[c]; return !!(x && x.s && x.s[i] && String(x.s[i]).charAt(0) === 'a'); }

/* ── 4:4(또는 5:5) 매치업 분석 ── */
function lmMatchup(mine, foe){
  if(!lmOn() || mine.length < 1 || foe.length < 1) return null;
  const nm = function(c){ return H[c] ? H[c].name : c; };
  const out = {mine:mine, foe:foe, p:lmWin(mine, foe, 0), keys:[], targets:[], order:[], pairs:[]};
  /* 승률을 움직이는 맞대결·시너지 상위 */
  mine.forEach(function(a){ foe.forEach(function(b){ const v=lmX(a,b); if(Math.abs(v)*LM_PP>=1) out.pairs.push({k:'x', a:a, b:b, pp:LM_PP*v, n:lmXN(a,b)}); }); });
  [[mine,1],[foe,-1]].forEach(function(t){ const T=t[0];
    for(let i=0;i<T.length;i++) for(let j=i+1;j<T.length;j++){ const v=lmS(T[i],T[j]); if(Math.abs(v)*LM_PP>=1) out.pairs.push({k:t[1]>0?'s':'os', a:T[i], b:T[j], pp:t[1]*LM_PP*v, n:lmSN(T[i],T[j])}); } });
  out.pairs.sort(function(a,b){ return Math.abs(b.pp)-Math.abs(a.pp); });
  out.heroGap = LM_PP*(mine.reduce(function(s,c){ return s+lmH(c); },0) - foe.reduce(function(s,c){ return s+lmH(c); },0));

  /* 1) 속도 싸움 — 공략도감 속도 중앙값 + 실전 '시작 게이지 1등' 비율 */
  /* 공략도감 속도가 없으면 기본 속도로 비교한다(차이 기준도 기본 속도 눈금으로 줄인다) */
  const useBase = !(mine.concat(foe).every(function(c){ return hbSpd(c); }));
  const sp = function(T){ return T.map(function(c){ const r=hbR(c); return {c:c, v:useBase?spdOf(c):hbSpd(c), first:r?r.first:null}; }).filter(function(x){ return x.v; }).sort(function(a,b){ return b.v-a.v; }); };
  const ms = sp(mine), fs = sp(foe);
  if(ms.length && fs.length){
    const d = (ms[0].v - fs[0].v) * (useBase ? 2 : 1);
    const push = skHasTag(fs[0].c, ['행게감소']) || foe.some(function(c){ return skHasTag(c, ['행게감소']); });
    out.keys.push({k:'spd', lv: d<=-8?2:(Math.abs(d)<8?1:0),
      t:'<b>속도 싸움</b>'+(useBase?' <small>(기본 속도 기준)</small>':'')+' — 우리 최속 '+esc(nm(ms[0].c))+' 약 '+ms[0].v+(ms[0].first!=null?' (실전 선턴 '+pc(ms[0].first)+'%)':'')
        +' vs 상대 최속 '+esc(nm(fs[0].c))+' 약 '+fs[0].v+(fs[0].first!=null?' (실전 선턴 '+pc(fs[0].first)+'%)':'')
        +' → '+(d>=8?'<b>우리 선턴 유력</b>':(d<=-8?'<b>상대 선턴 유력</b> — 첫 턴을 맞고 시작한다고 보고 배치':'<b>박빙</b> — 세팅 차이로 갈림'))
        +(push?' · 상대에 행동 게이지 감소 있음':'')});
  }
  /* 2) 생명력 — 공략도감 생명력 분포 상위 */
  foe.forEach(function(c){
    const hp = hbStat(c, 'hp'), rk = hbHpRank(c);
    if(hp && rk != null && rk >= 0.9){
      const ans = mine.filter(function(m){ return skHasTag(m, ['고정피해','관통']) || /대상의 최대 생명력|대상 최대 생명력/.test(JSON.stringify((ski(m)||{}).sk||'')) ; });
      out.keys.push({k:'hp', lv:1, t:'<b>생명력 높음</b> — '+esc(nm(c))+' 생명력 약 '+hp.toLocaleString()+' (전체 상위 '+Math.max(1,Math.round(100*(1-rk)))+'%)'
        +(ans.length?' · 우리 '+ans.map(function(m){ return esc(nm(m)); }).join('·')+'의 관통/고정·비례 피해로 처리':' · 우리 쪽에 관통·고정 피해가 없어 오래 걸릴 수 있음')});
    }
  });
  /* 3) 추가 피해 — 추가공격·반격·지속피해, 반격 계열 세트 */
  foe.forEach(function(c){
    const t = skTagsOf(c);
    const cs = hbSetShare(c, ['set_counter','set_riposte','set_revenant']);
    const bits = [];
    if(t.indexOf('반격')>=0) bits.push('반격 스킬');
    if(cs >= 25) bits.push('반격 계열 세트 '+cs+'%');
    if(t.indexOf('추가공격')>=0) bits.push('추가 공격');
    if(t.indexOf('지속피해')>=0) bits.push('지속 피해');
    if(bits.length) out.keys.push({k:'extra', lv:(cs>=25||t.indexOf('반격')>=0)?1:0, t:'<b>추가 피해</b> — '+esc(nm(c))+': '+bits.join(' · ')
      +((t.indexOf('반격')>=0||cs>=25) && mine.some(function(m){ return skHasTag(m,['광역']); })?' · 광역기로 여러 번 때리면 반격이 여러 번 터짐':'')});
  });
  /* 4) 해제·면역·부활 */
  const has = function(T, tags){ return T.filter(function(c){ return skHasTag(c, tags); }); };
  const fCl = has(foe, ['약화해제']), fImm = foe.filter(function(c){ return hbSetShare(c, ['set_immune']) >= 30; });
  const fRev = has(foe, ['부활','불사']), fShield = has(foe, ['보호막','피해분배','무적']);
  const mStrip = has(mine, ['강화해제']), mCtrl = has(mine, ['기절','침묵','수면','봉인']), mNoHeal = has(mine, ['회복불가','불사해제']);
  if(fCl.length || fImm.length) out.keys.push({k:'cleanse', lv:mCtrl.length?1:0,
    t:'<b>해제·면역</b> — '+(fCl.length?'약화 해제 '+fCl.map(function(c){ return esc(nm(c)); }).join('·'):'')
      +(fImm.length?(fCl.length?' · ':'')+'면역 세트 '+fImm.map(function(c){ return esc(nm(c))+' '+hbSetShare(c,['set_immune'])+'%'; }).join('·'):'')
      +(mStrip.length?' → 우리 '+mStrip.map(function(c){ return esc(nm(c)); }).join('·')+'의 강화 해제를 먼저':'')
      +(mCtrl.length?' · 우리 제어기는 해제 이후에 걸기':'')});
  if(fRev.length || fShield.length) out.keys.push({k:'stall', lv:1,
    t:'<b>버티기 장치</b> — '+fRev.concat(fShield).filter(function(c,i,a){ return a.indexOf(c)===i; }).map(function(c){
        const t=skTagsOf(c); return esc(nm(c))+'('+['부활','불사','보호막','피해분배','무적'].filter(function(x){ return t.indexOf(x)>=0; }).join('·')+')'; }).join(', ')
      +(mNoHeal.length||mStrip.length?' → '+mNoHeal.concat(mStrip).filter(function(c,i,a){ return a.indexOf(c)===i; }).map(function(c){ return esc(nm(c)); }).join('·')+'로 먼저 벗기기':' → 우리에게 해제 수단이 적어 장기전 각오')});
  /* 5) 효과 적중 vs 효과 저항 */
  const myEff = mine.map(function(c){ return {c:c, v:hbStat(c,'eff')}; }).filter(function(x){ return x.v!=null && skHasTag(x.c, ['기절','침묵','수면','봉인','행게감소','강화해제']); });
  const foeEr = foe.map(function(c){ return {c:c, v:hbStat(c,'er')}; }).filter(function(x){ return x.v!=null; }).sort(function(a,b){ return b.v-a.v; });
  if(myEff.length && foeEr.length && foeEr[0].v - Math.max.apply(null, myEff.map(function(x){ return x.v; })) >= 40){
    out.keys.push({k:'res', lv:1, t:'<b>효과 저항</b> — '+esc(nm(foeEr[0].c))+' 효과 저항 약 '+foeEr[0].v+'% vs 우리 최고 효과 적중 약 '+Math.max.apply(null, myEff.map(function(x){ return x.v; }))+'% → 약화가 자주 저항됨, 효과 무시/해제 없는 딜로 처리'});
  }

  /* 점사 순서 — 상대 영웅이 이 매치업에서 상대 팀 승률에 기여하는 정도(학습) + 실전 피해 비중·MVP + 팀을 지키는 역할 */
  foe.forEach(function(e){
    let z = lmH(e);
    foe.forEach(function(e2){ if(e2!==e) z += lmS(e, e2); });
    mine.forEach(function(m){ z += lmX(e, m); });
    const r = hbR(e);
    const dmg = r ? r.dmg : null, mvp = r ? r.mvp : null;
    const role = skHasTag(e, ['부활']) ? '부활' : (skHasTag(e, ['회복']) && skHasTag(e, ['약화해제']) ? '회복·해제' : (skHasTag(e, ['약화해제']) ? '해제' : ''));
    let sc = LM_PP*z + (dmg!=null ? (dmg-25)/3 : 0) + (mvp!=null ? (mvp-20)/8 : 0) + (role ? 3 : 0);
    const why = [];
    if(LM_PP*z >= 1) why.push('실전 학습상 이 매치업 핵심(상대 승률 +'+pc(LM_PP*z)+'%p)');
    if(dmg!=null && r.n >= 20) why.push('실전 팀 피해의 '+pc(dmg)+'%');
    if(mvp!=null && r.n >= 20 && mvp >= 25) why.push('MVP '+pc(mvp)+'%');
    if(role) why.push(role+' 담당');
    out.targets.push({c:e, sc:sc, why:why, hp:hbStat(e,'hp')});
  });
  out.targets.sort(function(a,b){ return b.sc-a.sc; });

  /* 스킬 순서 — 우리 영웅을 속도 순으로, 상대 조합에 맞춰 먼저 쓸 스킬 */
  const order = mine.map(function(c){ return {c:c, v:hbSpd(c)||0, b:spdOf(c)||0}; }).sort(function(a,b){ return (b.v-a.v) || (b.b-a.b); });
  const foeBuff = fShield.length + fImm.length + fRev.length > 0;
  const foeDebuff = foe.some(function(c){ return skHasTag(c, ['기절','침묵','수면','봉인','행게감소','지속피해']); });
  order.forEach(function(o, i){
    const c = o.c, steps = [];
    const idxOf = function(tags){ for(let k=2;k>=0;k--){ if(skActive(c,k) && tagsAt(c,k).some(function(t){ return tags.indexOf(t)>=0; })) return k; } return -1; };
    const sPush = idxOf(['행게증가','행게감소']);
    const sStrip = idxOf(['강화해제']);
    const sCtrl = idxOf(['기절','침묵','수면','봉인']);
    const sClean = idxOf(['약화해제']);
    const sNuke = idxOf(['광역','단일딜']);
    if(i===0 && sPush>=0) steps.push(skName(c,sPush)+'(S'+(sPush+1)+')로 템포 잡기');
    if(foeBuff && sStrip>=0) steps.push(skName(c,sStrip)+'(S'+(sStrip+1)+') 강화 해제 먼저');
    if(sCtrl>=0 && steps.length<2) steps.push(skName(c,sCtrl)+'(S'+(sCtrl+1)+')로 '+esc(nm(out.targets[0].c))+' 묶기');
    if(sClean>=0 && foeDebuff) steps.push(skName(c,sClean)+'(S'+(sClean+1)+')는 상대 약화가 걸린 뒤에');
    if(sNuke>=0 && steps.length<3 && sNuke!==sStrip && sNuke!==sCtrl) steps.push(skName(c,sNuke)+'(S'+(sNuke+1)+')로 '+esc(nm(out.targets[0].c))+' 점사');
    const ee = hbO(c) && hbO(c).ee && hbO(c).ee[0];
    out.order.push({c:c, v:o.v, steps:steps, ee:(ee && ee[1]>=50) ? ee : null});
  });
  return out;
}
function tagsAt(c, k){ return skTagsOf(c, k); }

function lmMatchupHTML(){
  if(!lmOn()) return '';
  const mine = S.my.filter(function(c){ return c && c!==S.oppBan; });
  const foe = S.opp.filter(function(c){ return c && c!==S.myBan; });
  if(mine.length < 2 || foe.length < 2) return '';
  const m = lmMatchup(mine, foe); if(!m) return '';
  const nm = function(c){ return esc(H[c] ? H[c].name : c); };
  const ev = LM.eval;
  const evTxt = ev ? '학습에 안 쓴 최근 '+ev.n.toLocaleString()+'판 적중 '+pc(ev.acc*100)+'% · Brier '+ev.brier.toFixed(4) : '';
  const full = (mine.length>=4 && foe.length>=4);
  const keys = m.keys.slice().sort(function(a,b){ return b.lv-a.lv; }).slice(0, 6)
    .map(function(k){ return '<li'+(k.lv>=2?' class="hot"':'')+'>'+k.t+'</li>'; }).join('');
  const pairs = m.pairs.slice(0, 4).map(function(p){
    const lab = p.k==='x' ? nm(p.a)+' vs '+nm(p.b)
      : (p.k==='s' ? '우리 '+nm(p.a)+'+'+nm(p.b)+(p.pp>0?' 궁합 좋음':' 궁합 나쁨')
                   : '상대 '+nm(p.a)+'+'+nm(p.b)+(p.pp>0?' 궁합 나쁨':' 궁합 좋음'));
    return '<li class="'+(p.pp>0?'good':'bad')+'">'+(p.pp>0?'▲ ':'▼ ')+lab+' <b>'+(p.pp>0?'+':'')+pc(p.pp)+'%p</b> <small>('+p.n+'판)</small></li>';
  }).join('');
  const tg = m.targets.slice(0, 3).map(function(t, i){
    return '<li><b>'+(i+1)+'순위 '+nm(t.c)+'</b>'+(t.why.length?' — '+t.why.join(' · '):'')+'</li>';
  }).join('');
  const od = m.order.map(function(o){
    if(!o.steps.length && !o.ee) return '';
    return '<li><b>'+nm(o.c)+'</b> <small>('+(o.v?'속도 약 '+o.v:'속도 정보 없음')+')</small> '+o.steps.join(' → ')
      +(o.ee?' <small>· 전용장비 보통 S'+o.ee[0]+' 강화('+pc(o.ee[1])+'%)</small>':'')+'</li>';
  }).join('');
  return '<details class="pbSec lmBox" open><summary>🧠 실전 학습 매치업'+(full?'':' (진행 중 조합)')+' — 예상 승률 <b>'+pc(m.p)+'%</b></summary>'
    + '<div class="pbB">'
    + '<div class="lmNote">'+esc(LM.src||'')+(evTxt?' · '+evTxt:'')+'</div>'
    + (pairs ? '<div class="lmH">승률을 움직이는 맞대결·시너지</div><ul class="lmL">'+pairs+'</ul>' : '')
    + (keys ? '<div class="lmH">이 판의 변수</div><ul class="lmL">'+keys+'</ul>' : '')
    + (function(){ const ch = hbChanges(mine.concat(foe)); return ch.length ? '<div class="lmH">최근 감지된 변화</div><ul class="lmL">'+ch.slice(0,4).map(function(c){ return '<li>'+hbChangeTxt(c)+'</li>'; }).join('')+'</ul>' : ''; })()
    + (tg ? '<div class="lmH">점사 순서</div><ol class="lmL">'+tg+'</ol>' : '')
    + (od ? '<div class="lmH">스킬 순서 (속도 순)</div><ul class="lmL">'+od+'</ul>' : '')
    + '<div class="lmNote">전투 중 턴 기록은 공개되지 않아, 점사·스킬 순서는 실전 승패·피해 비중·스킬 효과로 정한 제안입니다.</div>'
    + '</div></details>';
}

/* 카드 상세: 공략도감 빌드 + 랭커 실전 빌드 */
function hbCardHTML(code){
  const o = hbO(code), r = hbR(code);
  if(!o && !r && !hbChanges([code]).length) return '';
  const rows = [];
  if(o && o.st){
    const st = o.st, f = function(k, lab, pct){ return st[k] ? lab+' '+st[k][1].toLocaleString()+(pct?'%':'') : ''; };
    rows.push('<div class="skRow"><b>스탯 중앙값</b><span>'+[f('spd','속도'),f('hp','생명력'),f('atk','공격력'),f('def','방어력'),f('cr','치명',1),f('cd','치피',1),f('eff','적중',1),f('er','저항',1)].filter(Boolean).join(' · ')+'</span></div>');
  }
  if(o && o.sets && o.sets.length) rows.push('<div class="skRow"><b>많이 쓰는 세트</b><span>'+o.sets.slice(0,3).map(function(s){ return esc(hbSetTxt(s[0]))+' '+pc(s[1])+'%'; }).join(' · ')+'</span></div>');
  if(o && o.arts && o.arts.length) rows.push('<div class="skRow"><b>아티팩트</b><span>'+o.arts.slice(0,3).map(function(a){ return esc(eqArtKo(a[0]))+' '+pc(a[1])+'%'; }).join(' · ')+'</span></div>');
  if(o && o.single) rows.push('<div class="skRow"><b>참고</b><span>공략도감 상세가 없는 영웅이라 착용 순위(단일 세트 기준)만 표시</span></div>');
  if(o && o.ee && o.ee.length) rows.push('<div class="skRow"><b>전용 장비</b><span>'+o.ee.map(function(e){ return 'S'+e[0]+' 강화 '+pc(e[1])+'%'; }).join(' · ')+'</span></div>');
  if(r && r.n >= 10){
    rows.push('<div class="skRow"><b>랭커 실전 '+r.n+'판</b><span>승률 '+pc(r.wr)+'% · 팀 피해 '+pc(r.dmg)+'% · 받은 피해 '+pc(r.tak)+'% · MVP '+pc(r.mvp)+'%'+(r.first!=null?' · 선턴 '+pc(r.first)+'%':'')+'</span></div>');
    if(r.sets && r.sets.length) rows.push('<div class="skRow"><b>실전 세트 승률</b><span>'+r.sets.slice(0,3).map(function(s){ return esc(hbSetTxt(s[0]))+' '+pc(s[2])+'% ('+s[1]+')'; }).join(' · ')+'</span></div>');
    if(r.arts && r.arts.length) rows.push('<div class="skRow"><b>실전 아티 승률</b><span>'+r.arts.slice(0,3).map(function(a){ return esc(eqArtKo(a[0]))+' '+pc(a[2])+'% ('+a[1]+')'; }).join(' · ')+'</span></div>');
  }
  const ch = hbChanges([code]);
  if(ch.length) rows.push('<div class="skRow"><b>최근 변화</b><span>'+ch.slice(0,3).map(hbChangeTxt).join('<br>')+'</span></div>');
  return '<div class="skH" style="margin-top:2px">🛠 <b>빌드</b><span style="color:#6f86a6;font-weight:700">공략도감'+(HB.week?' ~'+esc(HB.week):'')+(r?' · 랭커 실전':'')+'</span></div><div class="skRows hbRows">'+rows.join('')+'</div>';
}
function hbNewHeroes(){ return (HB && HB.new) || []; }
/* 매일 23시에 감지한 변화(새 영웅·새 장비·1순위 세트/아티 변경·실전 승률/픽률 급변) */
function hbChanges(codes){
  const all = (HB && HB.changes) || [];
  return all.filter(function(c){ return !codes || codes.indexOf(c.c) >= 0; }).slice(-6).reverse();
}
function hbChangeTxt(c){
  const ic = {hero:'🆕', gear:'🧰', build:'🛠', win:(c.to>c.from?'📈':'📉'), pick:(c.to>c.from?'🔺':'🔻')}[c.k] || '•';
  let t = c.t;
  if(c.k==='build' && c.from && c.to){
    const f = c.f==='sets' ? hbSetTxt : eqArtKo;
    t = esc((H[c.c]?H[c.c].name:c.c))+' '+(c.f==='sets'?'1순위 세트':'1순위 아티팩트')+' '+esc(f(c.from))+' → '+esc(f(c.to));
  } else t = esc(t);
  return ic+' '+t+' <small>('+esc(String(c.d).slice(5))+')</small>';
}
