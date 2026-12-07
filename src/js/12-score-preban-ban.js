function scorePreban(code, opts){
  const h=H[code];
  const partner = (opts && opts.partner) || null;   // 같은 팀 프리밴 반대 칸에 이미 넣은 카드
  /* v4.5.4 : 선픽 팀 / 후픽 팀 프리밴을 분리 반영 — 내가 선픽이면 선픽 팀 통계를 쓴다.
     (선픽은 리안나·하르세티·노토스 / 후픽은 리제트가 압도적이라 순위가 크게 달라진다) */
  const split = preSplitFor('my');
  const sn = preSplitName(split);
  const firstMode = (split === 'first');    // 내가 선픽인가
  const pr = preBanPct(h, split);           // 랭커가 실제로 프리밴한 비율(%) — 내 선후픽 기준
  /* ── v4.24 : 프리밴의 1차 축은 '내 선후픽 기준 랭커 프리밴율(pr)' ──
     v4.5.4는 선픽(최고 36.6%)·후픽(리제트 84.7%)을 같은 60% 포화선에 넣어 선픽 상위권이 눌렸고,
     v4.22의 전체 픽 승률(tv, 최대 +4.4)이 그 위에 그대로 더해져 선픽에서도 후픽용 카드가 1위로 올라왔다.
     (사용자 #15016 "프리밴도 선픽인데 저렇게 프리밴 하는게 맞아?" — 선픽 1순위 리안나 36.6%가 5위,
      후픽용 리제트(선픽 18.5% · 후픽 84.7%)가 1위로 떠 있었다.)
     → 포화선을 선픽 42%(최고 36.6%)·후픽 60%로 나눠 선픽 상위권 간격을 점수 간격으로 살리고,
       전체 메타 보조 신호는 선픽에서 합계 2.0점으로 묶어 프리밴율 순위를 뒤집지 못하게 한다. */
  const SAT = firstMode ? 42 : 60;
  let sc = 9.0*Math.min(1, pr/SAT);
  let aux = 0;                              // 메타 보조 신호 합(선픽에서는 상한 적용)
  const why=[];
  const rp=recentPickPct(h), rw=recentWin(h), rb=recentBanPct(h);

  const prd = Math.min(100, pr);
  if(pr>=60){
    why.push({w:4.2, hot:1, m:1, t:sn+' 랭커 프리밴 <b>'+pc(prd)+'%</b> — 사실상 매 판 먼저 잘리는 카드'});
  } else if(pr>=30){
    why.push({w:3.4, hot:1, m:1, t:sn+' 랭커 프리밴 <b>'+pc(prd)+'%</b> — 세 판에 한 번꼴로 먼저 잘립니다'});
  } else if(pr>=10){
    why.push({w:3.0, hot:1, m:1, t:sn+' 랭커 프리밴 <b>'+pc(prd)+'%</b> — 자주 먼저 잘립니다'});
  } else if(pr>=3){
    why.push({w:2.4, m:1, t:sn+' 랭커 프리밴 '+pc(prd)+'%'});
  }
  if(rb>=20) why.push({w:2.4, m:1, t:'실전 후밴 '+fmt(rb)+'% — 상위권이 실제로 잘라내는 카드'});
  if(rp>=12) why.push({w:2.2, hot:1, t:'최근 실전 픽률 <b>'+pc(rp)+'%</b> — 상대가 먼저 가져가면 게임이 기웁니다'});
  else if(rp>0) why.push({w:1.4, t:'최근 실전 픽률 '+pc(rp)+'%'});
  if(rw!=null && rw>=53) why.push({w:1.8, t:'실전 승률 <b>'+pc(rw)+'%</b>'});
  if(h.rank<=8 && h.pick>0) why.push({w:1.5, t:'통합 픽률 TOP'+h.rank+' ('+fmt(h.pick)+'%)'});
  if(h.tag.length) why.push({w:1.0, t:'기믹 <b>'+h.tag.slice(0,3).join('·')+'</b>'+(h.note?' — '+h.note:'')});
  if(!why.length) why.push({w:1, t:statLine(h)});

  aux += 1.0*Math.min(1, rp/20);
  if(rw!=null) aux += 1.2*winAdj(rw);
  aux += 0.5*normBan(h.ban,h.pick);
  // ── v4.3 : 내 주력 덱을 실제로 잡는 카운터 (내 전적 맞춤) ──
  //    두 신호(주력 덱 위협 + 롤모델 프리밴)가 겹쳐도 합계 5.5점까지만 — 메타 신호를 덮지 않게
  /* v4.22 : 개인 전적(내 주력 덱·롤모델)은 '내 전적 맞춤'을 켰을 때만 — 기본은 전체 19,438판만 */
  const rmn = rmPrebanN(code);
  const dt = fitOn() ? deckThreat(code) : null;
  let fitB = 0;
  if(fitOn() && rmn>=30){
    fitB += Math.min(2.6, rmn/60);
    why.push({w:4.6, hot:1, fit:1, rm:1, t:'<b>롤모델 프리밴</b> · VLSI형 레전드 고수가 가장 많이 함께 자르는 카드 ('+rmn+'회)'});
  }
  if(dt){
    fitB += dt.bonus;
    why.push({w:4.8, hot:1, fit:1, t:'<b>내 주력 덱 위협</b> — <b>'+esc(dt.best.name)+'</b> '+dt.best.t
      + (dt.cnt>1? ' · 내 주력 '+dt.cnt+'명을 동시에 잡는 카드' : '')});
  }
  /* 개인 전적(내 전적 맞춤 ON)은 사용자가 직접 켠 축이라 위 상한 밖에서 더한다 */
  const fitPart = Math.min(5.5, fitB);
  /* ── v4.22 : 전체 19,438판 '상대가 가져가면 이기는 카드' ──
     ㉠ 그 카드가 뽑힌 팀의 실제 승률(픽 승률) ㉡ 승리 팀 등장 lift ㉢ 메타 픽·밴률(위에서 반영) */
  const pwf = pickWin(code), lft = winLift(code);
  let tv = 0;
  if(pwf) tv += 2.6*Math.max(-0.6, Math.min(1, (pwf.wr-52)/6))*Math.min(1, pwf.n/600);
  if(lft) tv += 1.8*Math.max(-0.4, Math.min(1, (lft.lift-1.03)/0.10));
  if(tv > 0.25){
    aux += Math.min(4.4, tv);
    why.push({w:4.3, hot:1, m:1, tot:1,
      t:'전체 19,438판 — 이 카드가 뽑히면 그 팀 승률 <b>'+pc(pwf?pwf.wr:50)+'%</b>'
        + (pwf? ' ('+pwf.n.toLocaleString()+'판)' : '')
        + (lft? ' · 승리 팀에 <b>x'+lft.lift.toFixed(2)+'</b> 자주' : '')});
  }
  // ── v4.5.2 : 내 다른 프리밴 칸과 실제로 '같이' 잘린 짝꿍 조합 ──
  //    랭커 프리밴 2인 조합 빈도(MATCH.pre.pair)를 6.4점까지 포화 가산.
  //    짝 기록이 없는 카드는 개별 점수 그대로 — 혼자서도 잘리는 카드의 가치는 유지한다.
  /* v4.21 : 실전 프리밴 — 내가 실제로 가장 많이 진 카드(68판). v4.22 : '내 전적 맞춤' ON일 때만 */
  const eb = fitOn() ? EBEAT[code] : null;
  if(eb){
    const ebWr = eb[1]/eb[0];
    const nb = 3.2 * Math.min(1, eb[0]/10) * Math.max(0, Math.min(1, (0.42 - ebWr)/0.17));
    if(nb > 0.2){
      fitB += nb;
      why.push({w:4.4, hot:1, beat:1, t:'<b>역대 내 전적</b> '+eb[0]+'판 '+eb[1]+'승('+pc(100*ebWr)+'%) — 상대 팀에 이 카드가 있으면 가장 많이 졌습니다'});
    }
  }
  /* ── v4.24 : 보조 신호 상한 + 상대가 어차피 자르는 카드 ── */
  sc += firstMode ? Math.min(2.0, aux) : aux;
  if(fitB>0) sc += Math.min(5.5, fitB);
  /* 반대 선후픽 팀이 먼저 잘라 주는 카드는 내 프리밴 칸이 중복이다.
     프리밴은 동시에 고르므로, 상대(후픽)가 리제트를 84.7% 자르면 내가 그 칸을 쓸 이유가 없다.
     선픽 모드에서 후픽 랭커 프리밴이 40%를 넘는 카드에만 걸린다(현재 리제트 84.7% · 천칭 37.2%는 미해당). */
  const oSplit = preSplitFor('opp');
  const opr = preBanPct(h, oSplit);
  if(opr >= 40){
    const dup = Math.min(3.2, 0.6 + 3.0*Math.min(1, (opr-40)/40));
    sc -= dup;
    why.push({w:5.2, hot:1, m:1, dup:1,
      t:'상대('+preSplitName(oSplit)+')가 <b>'+pc(Math.min(100,opr))+'%</b>로 먼저 자르는 카드 — 상대가 잘라 주니 내 프리밴 칸은 중복입니다'});
  }
  const pn = partner ? prePairN(partner, code, split) : 0;   // v4.5.4 : 같은 선후픽 팀의 짝꿍 조합
  if(pn > 0){
    const pb = 6.4 * (1 - Math.exp(-pn/2600));
    sc += pb;
    const pname = H[partner] ? H[partner].name : partner;
    why.push({w: pb>=3 ? 4.7 : 2.9, hot: pb>=3 ? 1 : 0, pair:1,
      t:'<b>'+esc(pname)+'</b>'+josa(pname,'과','와').slice(pname.length)+' 함께 프리밴 짝꿍 <b>'+pn.toLocaleString()+'회</b> — '+sn+' 랭커가 두 장을 같이 자른 조합'});
  }
  return {code:code, sc:sc, why:sortWhy(why), pairN:pn, pairWith:partner};
}
function scoreBan(code, opts){
  const e=H[code]; let sc = value(e)*4; const why=[];
  /* v4.6.1 : 위협 요소를 따로 집계(parts)해 최종 밴 정렬(banThreat)이 재사용한다.
     sc 자체는 v4.6과 동일 — 상대 위협 패널 등 기존 화면 값은 그대로 둔다. */
  const T = {ctrHits:0, tagV:0, tagSum:0, extraHits:0, muBest:0, muWith:null, roleKey:0, synN:0, rb:0, skl:0, skFix:0, skCar:0};
  const rp=recentPickPct(e), rw=recentWin(e), rb=recentBanPct(e);
  T.rb = rb || 0;
  if(rp>=12) why.push({w:2.2, m:1, t:'최근 실전 픽률 <b>'+pc(rp)+'%</b>'+(rw!=null?' · 승률 '+pc(rw)+'%':'')});
  let hit=null;
  mineState().forEach(function(m){
    const M=H[m];
    if(ctrOffHit(M, code)){ sc+=5; T.ctrHits++; if(!hit) hit='내 <b>'+M.name+'</b>'+josa(M.name,'을','를').slice(M.name.length)+' 공식 지표상 직접 카운터'; }
    const te=tagEdges(e,M);
    if(te.v>0){ sc+=Math.min(4, te.v*1.6); T.tagSum+=te.v; if(te.v>T.tagV) T.tagV=te.v;
      if(!hit) hit='내 <b>'+M.name+'</b>의 <b>'+josa(te.msgs[0].def,'을','를')+'</b> 무력화 — '+te.msgs[0].t; }
    if((EXTRA[code]||[]).indexOf(m)>=0){ sc+=2.5; T.extraHits++; }
  });
  if(hit) why.push({w:3.4, hot:1, t:hit});
  /* v4.38 : 내 픽 다수가 이 카드에게 열세 — 압도적 카드를 최종 밴 1순위로 */
  const twW = teamWideWeak(code);
  if(twW.n >= 2){
    T.wideN = twW.n; T.wideAvg = twW.avg;
    why.push({w:9.4, hot:1, warn:1, wide:1,
      t:'내 픽 <b>'+twW.n+'명</b>이 이 카드에게 실전 열세(평균 <b>'+pc(twW.avg)+'%</b>) — 남기면 내 조합 전체를 잡아먹는 카드'
        + (twW.n>=4 ? ' · <b>최종 밴 1순위</b>' : '') });
  }
  /* ══ v4.39 : 조합 붕괴(속도·행게 / 투지) — 2026-12-05 16:42 패배
     하르세티는 내 속도·행게 의존 카드의 첫 전개를 묶고, 미폴은 강화 전부 해제+쿨 +1로
     첫 턴을 늦추며, 엘비라는 투지 획득을 100% 막는다. 1:1 승률만으로는 안 잡히는
     '조합을 막는 정도'를 밴 우선도에 반영한다. */
  if(code === 'c1153' || code === 'c5112'){
    let tN = 0; const tpl = [];
    mineState().forEach(function(m){ const t = tempoDep(m); if(t){ tN += (t.w||0); if(tpl.length<3) tpl.push(m); } });
    T.tempoN = Math.round(tN*10)/10;
    if(tN >= 0.4){
      const nm = tpl.map(function(c){ return esc(H[c].name); }).join('·');
      why.push({w: code==='c1153'?11.0:7.6, hot:1, warn:1, hgt:1,
        t:(code==='c1153'
            ? '내 <b>속도·행게 의존 '+tpl.length+'명</b>('+nm+')의 첫 전개를 <b>하르세티</b>가 묶습니다 — 모든 영웅 속도를 자신의 90%로 제한·자기 턴 행게 증가 봉인'
            : '내 <b>첫 전개 카드 '+tpl.length+'명</b>('+nm+')에게 <b>미폴</b> 3스가 강화효과 전부 해제 + 쿨타임 1턴을 넣습니다')});
    }
  }
  if(code === 'c1148'){
    const dep = mineState().filter(function(m){ return fzDep(m) > 0; });
    const wk = dep.filter(fzWeak1148);
    if(wk.length){
      why.push({w:9.4, hot:1, warn:1, fz:1,
        t:'내 <b>투지 의존 '+wk.length+'명</b>('
          + wk.slice(0,3).map(function(c){ return esc(H[c].name)+' '+pc(fzVs1148(c).wr)+'%'; }).join('·')
          + ')에게 <b>적 투지 획득량 100% 감소</b> — 남기면 투지 순환·감소·추가 행동이 아예 안 됩니다'});
    }
  }
  /* v4.7 : 상대 카드의 스킬·패시브가 '내 픽'을 직접 무력화하는 위협 */
  let skl=0, sklMsg='';
  mineState().forEach(function(m){
    const M=H[m]; if(!M) return;
    if(skHas(code,'a1') && skSkill(m,'ao')){ skl += 2.4;
      if(!sklMsg) sklMsg='내 <b>'+esc(M.name)+'</b> '+skSkillLabel(m,'ao')+'를 상대 패시브(광역 피격 반응)가 받아침'; }
    if(skHas(code,'ai') && skHas(m,'im')){ skl += 3.4;
      if(!sklMsg) sklMsg='내 <b>'+esc(M.name)+'</b> 불사를 상대가 해제(효저 무시)'; }
    if(skHas(code,'ar') && skHas(m,'rv')){ skl += 2.8;
      if(!sklMsg) sklMsg='내 <b>'+esc(M.name)+'</b> 부활을 상대가 소멸/부활불가로 차단'; }
    if(skHas(code,'nn') && skSkill(m,'na')){ skl += 0.8;
      if(!sklMsg) sklMsg='내 <b>'+esc(M.name)+'</b> '+skSkillLabel(m,'na')+' 비타격에 상대가 반응'; }
  });
  if(skl){ T.skl=Math.min(5, skl); sc += T.skl; if(sklMsg) why.push({w:3.8, hot:1, sk:1, t:sklMsg}); }
  let muHit=null, muBest=0;
  mineState().forEach(function(m){
    const q=muWR(code,m);
    if(q && q.n>=25 && q.wr-50>muBest){ muBest=q.wr-50; T.muWith=m; muHit='내 <b>'+esc(H[m].name)+'</b> 상대로 실전 <b>'+pc(q.wr)+'%</b> ('+q.n+'판) — 실제로 내 픽을 잡아먹는 카드'; }
  });
  T.muBest = muBest;
  if(muHit){ sc += Math.min(4, muBest*0.3); why.push({w:3.8, hot:1, m:1, t:muHit}); }
  /* v4.32 : 조합 단위 치명 상성 — 이 카드를 자르면 내 조합의 구멍이 얼마나 메워지는가
     (헤카테처럼 부활·불사를 전장에서 막는 카드, 화영처럼 광속 다수를 찌르는 카드는
      1:1 위협 점수보다 '조합을 막는 정도'가 큰데 예전엔 그 축이 없어 에스텔 뒤로 밀렸다) */
  if(true){
    const cur = compMatchup(mineState(), enemiesState());
    const wth = compMatchup(mineState(), enemiesState().filter(function(c){ return c!==code; }));
    /* gain > 0 이면 이 카드를 잘라서 내 조합 구멍이 메워진다 */
    const gain = wth.pen - cur.pen;
    if(gain > 0.15){
      T.compGain = Math.round(gain*100)/100;
      sc += Math.min(9, 4.2*gain);
      const m = (cur.msgs||[]).filter(function(x){ return x.code===code; })[0];
      why.push({w:5.0+gain, hot:1, comp:1,
        t:'<b>조합을 막는 카드</b> — 이 카드를 자르면 '+(m ? String(m.t).replace(/<[^>]+>/g,'') : '내 조합 상성 구멍이 메워집니다')
          +' (조합 상성 +'+pc(gain)+'p)'});
    }
  }
  /* ── v4.36 : c2148 밴 우선도 — 내 픽에 28,225판 실측 45.5% 이하 카드가 겹치면 자체를 밴 1순위로 ──
     (2026-12-04 22:06 패배: 4:4에 율하·하루·아룬카가 남아 1스 봉인·패시브 관통에 같이 묶임) */
  if(code === ELVIRA_CODE && enemiesState().indexOf(ELVIRA_CODE) >= 0){
    const team = mineState().filter(Boolean);
    const wk = team.filter(elvWeak);
    T.elvBan = wk.length;
    if(wk.length >= 1){
      const v = wk.length >= 2 ? (3.4 + 1.4*Math.min(2, wk.length-2)) : 1.2;
      sc += v;
      why.push({w:9.0+v, hot:1, warn:1, elv:1,
        t:'내 조합에 <b>파도의 균열 엘비라</b> 열세 카드 <b>'+wk.length+'명</b>('
          + wk.slice(0,3).map(function(c){ return esc(H[c].name)+' '+pc(elvVs(c).wr)+'%'; }).join('·')
          + ') — 남기면 <b>1스 2턴 봉인</b>·패시브 <b>방어력 관통</b>·뒤틀린 일격(공포)에 같이 묶입니다'
          + (wk.length>=2 ? ' · <b>최종 밴 1순위</b>' : '')});
    }
  }
  const foes=enemiesState().filter(x=>x!==code);
  const roles=foes.map(x=>roleOf(H[x]));
  const r=roleOf(e);
  const isKey = (r==='힐' && !roleLabelLite(roles,'힐')) || (r==='오프너' && !roleLabelLite(roles,'오프너')) || (r==='딜러' && !roleLabelLite(roles,'딜러'));
  if(isKey){ sc+=4.2; T.roleKey=1; why.push({w:3, gold:1, t:'상대 조합의 유일한 <b>'+roleLabel(r)+'</b> 축 — 끊으면 상대 플랜이 무너짐'}); }
  let synN=0; foes.forEach(function(f){ if(H[f].syn.indexOf(code)>=0||e.syn.indexOf(f)>=0) synN++; });
  T.synN = synN;
  if(synN){ sc+=1.4*synN; why.push({w:1.9, t:'상대 '+(synN>=2?'조합':'픽')+'과 공식 시너지 상위 — 함께 쓰이면 시너지가 큼'}); }
  if(rb>=20) why.push({w:1.6, m:1, t:'실전 후밴 '+fmt(rb)+'% — 상위권이 실제로 자주 자르는 카드'});
  /* ── v4.25 : 실전 표본이 없어도 스킬 메커니즘으로 위협을 읽는다 ──
     c5002(바니걸 메이드 세실리아)는 픽률 0·태그 ['서포터']라 '표본 적음'만 남았다.
     스킬 원문의 명중 무관 추가피해·쿨초기화·투지 순환을 위협 사유로 올린다. */
  const mf = skif(code), mFix = fixedScore(mf), mCar = carryScore(mf);
  T.skFix = mFix; T.skCar = mCar;
  if(mCar >= 4){
    why.push({w:4.4, hot:1, skm:1, t:'<b>1:1 후반 캐리</b> — '+carryBits(mf).slice(0,4).join('·')
      + ' → 길게 끌면 역전(봉인·상처·회복불가·쿨밀기로 먼저 차단)'});
  } else if(mFix >= 0.8){
    why.push({w:3.6, hot:1, skm:1, t:'<b>명중 무관 추가피해</b> — 회피·역속성으로 막히지 않는 고정딜'
      + (carryBits(mf).length ? ' ('+carryBits(mf).slice(0,3).join('·')+')' : '')});
  }
  let elBadN = 0;
  mineState().forEach(function(m){
    if(!H[m]) return; const fm = skif(m);
    if(!(fm && fm.noElem) && H[m].el && e.el && elDiff(H[m].el, e.el) < 0) elBadN++;
  });
  if(elBadN && mFix >= 0.5){
    why.push({w:3.2, hot:1, skm:1, t:'내 픽 <b>'+elBadN+'명</b>이 <b>'+elName(e.el)+'</b>에 역속성 — 명중 무관 추가피해는 역속성으로도 막히지 않습니다'});
  }
  /* v4.35 : 일일 실전 표(RMDB→MDB) 근거 — 월간 표에 없던 신캐도 실제 픽·승으로 */
  const eDa = dstAll(e.code), eDw = dstWin(e.code), eDp = dstPick(e.code);
  if(eDa && eDa.pun >= 60){
    const vs = (RCN && RCN.ctr && RCN.ctr.c5002 && e.code === 'c5002') ? RCN.ctr.c5002 : null;
    let extra = '';
    if(vs && vs.length){
      /* 승률 높은 순(50% 이상, 25판 이상) — 델타가 큰 소표본 카드가 '카운터'로 보이지 않게 */
      const top = vs.filter(function(x){ return x[2] >= 52; }).sort(function(a,b){ return b[2]-a[2]; }).slice(0,3)
        .map(function(x){ const q=H[x[0]]; return (q?q.name:x[0])+' <b>'+(+x[2]).toFixed(1)+'%</b>('+x[1]+'판)'; });
      if(top.length) extra = '<br>· 실전 카운터 — '+top.join(' · ');
    }
    why.push({w:4.2, hot:1, m:1, t:'실전 <b>'+eDa.pun.toLocaleString()+'픽</b> — 픽률 <b>'+pc(eDa.pick)+'%</b> · 승률 <b>'
      +(eDw?pc(eDw.pct):'-')+'%</b>'
      +(eDp && eDp.src==='recent' ? ' · 최근 '+DST.rn.toLocaleString()+'판 기준' : '')
      +(recentBanPct(e)>0 ? ' · 밴 '+fmt(recentBanPct(e))+'%' : '')+extra});
  }
  if(e.note) why.push({w:1.2, note:1, t:e.note});
  if(!why.length) why.push({w:1, t:statLine(e)});
  return {code:code, sc:sc, why:sortWhy(why), parts:T};
}
function roleLabelLite(roles,r){ return roles.indexOf(r)>=0; }

/* ---------------- 상대 시점 스코어 ----------------
   상대 턴에는 '내 조합' 기준이 아니라 '상대가 지금 고르기 좋은 카드'를 계산한다. */
function scoreOppPre(code){
  const h=H[code];
  /* v4.5.4 : 상대는 나와 반대 선후픽 — 내가 선픽이면 상대(후픽 팀) 통계를 쓴다. */
  const split = preSplitFor('opp');
  const sn = preSplitName(split);
  const pr = preBanPct(h, split);
  let sc = 6.0*Math.min(1, pr/60);   // v4.5.4 : 분리 집계 프리밴율 우선
  const why=[];
  const rp=recentPickPct(h), rw=recentWin(h), rb=recentBanPct(h);
  const prd = Math.min(100, pr);
  if(pr>=60) why.push({w:4.4, hot:1, m:1, t:'상대도 이 카드를 먼저 자릅니다 — '+sn+' 랭커 프리밴 <b>'+pc(prd)+'%</b>'});
  else if(pr>=20) why.push({w:4.0, hot:1, m:1, t:'상대도 이 카드를 먼저 자릅니다 — '+sn+' 랭커 프리밴 <b>'+pc(prd)+'%</b>'});
  else if(pr>=5) why.push({w:2.4, m:1, t:sn+' 랭커 프리밴 '+pc(prd)+'%'});
  if(rp>=12) why.push({w:2.4, hot:1, t:'최근 실전 픽률 <b>'+pc(rp)+'%</b> — 상대가 가져가면 위험한 카드'});
  if(rw!=null && rw>=53) why.push({w:1.8, t:'실전 승률 '+pc(rw)+'%'});
  if(rb>=20) why.push({w:1.6, m:1, t:'실전 후밴 '+fmt(rb)+'%'});
  if(h.tag.length) why.push({w:1.0, t:'기믹 <b>'+h.tag.slice(0,3).join('·')+'</b>'});
  if(!why.length) why.push({w:1, t:statLine(h)});
  sc += 1.0*Math.min(1, rp/20);
  if(rw!=null) sc += 1.2*winAdj(rw);
  sc += 0.5*normBan(h.ban,h.pick);
  return {code:code, sc:sc, why:sortWhy(why)};
}

function scoreOppPick(code, step){
  const h=H[code]; let sc = value(h)*10; const why=[]; let danger=0;
  const idx = (step && step.t==='pick') ? step.i : 0;
  const rp=recentPickPct(h), rw=recentWin(h), rb=recentBanPct(h);
  if(rp>0) why.push({w:1.8, m:1, t:'최근 실전 픽률 <b>'+pc(rp)+'%</b>'+(rw!=null?' · 승률 '+pc(rw)+'%':'')+' ('+(h.m?h.m.rpun:0)+'판)'});
  else if(h.pick>0) why.push({w:1.2, t:'<b>'+statLine(h)+'</b>'});

  // 상대도 그 자리에서 실제로 쓰는 카드를 노린다 (같은 픽순서 분포, 위험도 맥락이라 가중치는 낮게)
  if(step && step.t==='pick'){
    const po2 = pickOrderFit(code, idx, oppMode());
    if(po2){
      const scale2 = idx===0 ? 14 : 9;
      sc += scale2*Math.pow(po2.share, 0.65) + (scale2*0.25)*Math.max(0, Math.min(1, (po2.ded-0.2)/0.6));
      if(po2.thin) sc -= 3*(1-po2.on/30);
      if(po2.share>=0.35) why.push({w:2.6, m:1, t:'최근 3주 '+(idx+1)+'번째 픽 <b>'+po2.on.toLocaleString()+'판</b> — 상대가 이 자리에서 실제로 쓰는 카드'});
    }
  }
  const o = slotStat(code, idx, true, oppMode()) || slotStat(code, idx, false);
  if(o && o.n>=15){
    const d=o.wr-50;
    sc += Math.max(-1.6, Math.min(2.0, d*0.07))*Math.min(1,o.n/120);
    if(d>=3) why.push({w:3.4, hot:1, m:1, t:'상대가 '+(idx+1)+'번째 픽에서 쓸 때 실전 <b>'+pc(o.wr)+'%</b> ('+o.n+'판) — 위험'});
    else why.push({w:1.2, m:1, t:'상대 '+(idx+1)+'번째 픽 실전 '+pc(o.wr)+'% ('+o.n+'판)'});
  }

  const foe = enemiesState();
  const mine = mineState();

  let synHit=0, synName=null;
  foe.forEach(function(a){
    if(a===code) return; const A=H[a];
    if(A.syn.indexOf(code)>=0 || h.syn.indexOf(a)>=0){ synHit++; if(!synName) synName=A.name; }
  });
  if(synHit){ sc += 2.6*synHit; why.push({w:2.4, t:'상대 조합 <b>'+esc(synName)+'</b>과 공식 시너지 — 상대가 이어 붙이기 좋은 카드'}); }
  foe.forEach(function(a){
    if(a===code) return; const A=H[a]; const r=tagSyn(h,A);
    if(r.v>0){ sc+=r.v; if(r.m) why.push({w:1.4, t:'상대 <b>'+esc(A.name)+'</b>과 '+r.m}); }
  });

  let best=null, bw=0;
  mine.forEach(function(m){
    const M=H[m]; let w=0, txt='';
    const ow2 = ctrOffHit(M, code) ? 1 : ctrW(M.ctr, code);
    if(ow2 > 0){
      w=4.6*ow2; txt='내 <b>'+esc(M.name)+'</b>'+josa(M.name,'을','를').slice(M.name.length)+' 공식 지표로 잡는 카드 — 상대가 고르면 위험';
    }
    const ex=(EXTRA[code]||[]);
    if(ex.indexOf(m)>=0 && w<3.4){ w=3.4; txt='내 <b>'+esc(M.name)+'</b>의 기믹 카운터 — 상대가 노리는 카드'; }
    const te=tagEdges(h,M);
    if(te.v>0 && te.v*1.5>w){
      w=Math.min(4.2, te.v*1.5);
      txt='내 <b>'+esc(M.name)+'</b>의 <b>'+te.msgs[0].def+'</b> 무력화 — 상대 픽 위험';
    }
    if(w>=3 && w>bw){ bw=w; best=txt; }
    sc += w;
    const te2=tagEdges(M,h);
    if(te2.v>0){
      sc -= Math.min(3, te2.v*1.2);
      why.push({w:-1.0, t:'내 <b>'+esc(M.name)+'</b>'+josa(M.name,'이','가').slice(M.name.length)+' 상대로 우세 — 상대 픽 매력 낮음'});
    }
  });
  foe.forEach(function(a){
    if(a===code || !H[a]) return;
    const p = pairWR(code, a);
    if(p && p.n>=25 && p.wr-50>=3){
      sc += Math.min(2.2, (p.wr-50)*0.06)*Math.min(1,p.n/90);
      why.push({w:3.2, hot:1, m:1, t:'상대 <b>'+esc(H[a].name)+'</b>'+josa(H[a].name,'과','와').slice(H[a].name.length)+' <b>실전 동반 '+pc(p.wr)+'%</b> ('+p.n+'판) — 상대가 노리는 조합'});
    }
  });
  mine.forEach(function(m){
    const q = muWR(code, m);
    if(q && q.n>=25 && q.wr-50>=4){
      sc += Math.min(2.6, (q.wr-50)*0.08)*Math.min(1,q.n/60);
      why.push({w:3.6, hot:1, m:1, danger:1, t:'내 <b>'+esc(H[m].name)+'</b> 상대 <b>실전 '+pc(q.wr)+'%</b> ('+q.n+'판) — 상대가 고르면 실제로 밀림'});
      danger=1;
    }
  });
  if(best){ why.push({w:3.4,hot:1, t:best}); danger=1; }
  else if(mine.length) why.push({w:1.4, t:'내 픽 '+mine.length+'명을 직접 견제하는 상성은 없음'});

  const roles = foe.map(x=>roleOf(H[x]));
  const myRole = roleOf(h); const need=[];
  if(roles.filter(r=>r==='힐').length===0) need.push('힐');
  if(roles.filter(r=>r==='오프너').length===0) need.push('오프너');
  if(roles.filter(r=>r==='탱').length===0) need.push('탱');
  if(roles.filter(r=>r==='딜러').length<2) need.push('딜러');
  if(need.indexOf(myRole)>=0){ sc += 2.4; why.push({w:1.9, t:'상대 조합에 비어 있는 <b>'+roleLabel(myRole)+'</b> 축 — 상대가 채우기 좋은 자리'}); }

  if(step && step.t==='pick' && step.i===2){
    sc += 2;
    why.push({w:1.7,gold:1, t:'상대 3픽 = <b>밴가드</b> — 내 최종 밴에서 보호되는 자리라 상대 핵심이 올 만함'});
  }
  if(h.note) why.push({w:1.2,note:1, t:h.note});
  return {code:code, sc:sc, why:sortWhy(why), danger:danger};
}

