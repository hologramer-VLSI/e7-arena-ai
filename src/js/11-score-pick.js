function scorePick(code, opts){
  opts = opts || {};
  const h=H[code];
  const step = opts.step || null;
  const idx = (step && step.t==='pick') ? step.i : 0;
  const mine = mineState();
  const foe = enemiesState();
  /* v4.6 : 상대 픽이 있는 2~5픽에서는 고정 기본점(메타·픽순·패치·화력)을 압축하고,
     상대 조합에 대한 상성·실전 매치업·'유사 상대를 이긴 실전 덱' 신호가 순위를 뒤집게 한다.
     1픽은 선픽 메타·안전성 중심을 그대로 유지한다. */
  /* v4.13 : 1픽은 선픽·후픽 모두 '범용 메타' 중심을 유지한다(사용자 확인: 초반 순서는 그게 맞다).
     대신 상대가 이미 뚜렷한 기믹 카드를 꺼낸 초반에는 카운터 가산을 키운다(EARLY). */
  /* v4.14 : 후픽 1픽은 상대 1픽을 이미 본 뒤 내 1·2픽을 연속으로 뽑는 자리 — 반응 점수를 끄지 않는다. */
  const MY_FIRST = (S.first==='me');
  const REACT = (foe.length > 0 && (idx >= 1 || !MY_FIRST));
  let sc = 0, meta = 0; const why=[]; const P={};
  /* 고정 기본점(메타·픽순·패치·픽자리·화력)은 meta 에 모아 두었다가 마지막에 한 번 압축한다.
     상위 30~40명이 6~10점 안에 모여야 상대 반응 점수가 순위를 실제로 뒤집는다. */
  /* v4.14 : 픽 순서 적합도는 압축(MK) 밖에서 계산한다 — 2~5픽에서도 순서 정보가 뭉개지지 않게. */
  const MK = {base:1, order:0, patch:1, slot:1, fire:1};
  const add = function(k,v){ if(MK[k]) meta += v; else sc += v; P[k]=(P[k]||0)+v; };

  add('base', value(h)*(REACT ? 6.0 : 10));

  // ── 일일 실전 지표 (매일 23시 갱신되는 recent-db 중심 · 가장 중요한 근거) ──
  const rp=recentPickPct(h), rw=recentWin(h);   // 밴률은 1픽 추천에서 감점으로 쓰지 않는다
  const _dp = dstPick(h.code), _dw = dstWin(h.code);
  if(_dp){
    why.push({w:2.0, m:1, t:srcLabel(_dp.src)+' 실전 <b>픽률 '+pc(rp)+'%</b>'+(rw!=null?' · 승률 <b>'+pc(rw)+'%</b>':'')
      +' ('+_dp.n.toLocaleString()+'픽'+(recentBanPct(h)>0?' · 밴 '+pc(recentBanPct(h))+'%':'')+')'});
  } else if(h.pick>0){
    why.push({w:1.2, t:'<b>'+statLine(h)+'</b>'+(h.rank<=10?' · 통합 TOP'+h.rank:'')});
  } else if(h.m && h.m.pun){
    why.push({w:1.2, m:1, t:'최근 실전 표본 '+h.m.pun+'판 — 공식 통계에는 아직 없는 신규 카드'});
  }

  // ── 11/19 밸런스 패치(7종 상향) — v4.6 : 2~5픽에서는 최대 3.5점으로 압축 ──
  const _pt = patOf(code);
  if(_pt && _pt.post){
    const pp=_pt.post.pick||0, pw=_pt.post.win, pn=_pt.post.n||0;
    if(pn>=60){
      add('patch', (REACT?0.44:1)*(6*Math.min(1, pp/10) + 2*Math.max(0, Math.min(1, (pp-(_pt.pre.pick||0))/4))));
      why.push({w:1.6, pat:1, t:'<b>11/19 상향</b> — 패치 후 픽률 <b>'+pc(pp)+'%</b>'+(pw!=null?' · 승률 '+pc(pw)+'%':'')+' ('+pn+'판)'});
    } else if(pn>0){
      why.push({w:0.4, pat:1, t:'11/19 상향 대상 — 패치 후 표본 '+pn+'판'});
    }
  }

  // ── 지금 이 자리(1~5픽)에서 실제로 몇 % 이겼는가 ──
  const o = slotStat(code, idx, true, myMode()) || slotStat(code, idx, false);
  if(o && o.n>=15){
    add('slot', (REACT?0.8:1)*5*winAdj(o.wr)*Math.min(1, o.n/120));
    if(o.wr-50>=3) why.push({w:3.4, hot:1, m:1, t:'실전 '+(idx+1)+'번째 픽 승률 <b>'+pc(o.wr)+'%</b> ('+o.n+'판) — 이 자리 승률 상위'});
    else if(o.wr-50<=-3) why.push({w:-0.5, m:1, t:'실전 '+(idx+1)+'번째 픽 '+pc(o.wr)+'% ('+o.n+'판) — 이 자리에서는 약함'});
  }

  // ── v4.14 : 이 자리(1~5픽)에서 실제로 쓰이는 카드인가 — 선픽/후픽 분리 실전 통계 ──
  const po = (step && step.t==='pick' && step.s==='my') ? pickOrderFit(code, idx) : null;
  if(po){
    const OW = (idx===0) ? 26 : (idx<=2 ? 16 : 12);   // 자리 비중
    const DW = (idx===0) ? 6  : (idx<=2 ? 6  : 5);    // 자리 집중도(ded)
    const MW = (idx===0) ? 12 : (idx<=2 ? 9  : 6);    // 주력 자리 이탈 감점
    /* v4.38 : 자리 점유는 '프리밴 가용률'로 나눈 값 — 살아 있을 때 실제로 이 자리에서 쓰는가 */
    add('order', OW*Math.pow(po.shareAv!=null?po.shareAv:po.share, 0.55));
    add('order', DW*Math.max(0, Math.min(1, (po.ded-0.18)/0.55)));
    /* 이 카드의 실전 픽이 다른 자리에 몰려 있으면(예: 프리렌 = 4·5픽 76%) 이 자리에서는 크게 감점 */
    if(po.tot>=120 && idx!==po.bestSlot){
      let pen = MW*Math.max(0, Math.min(1, (0.20-po.ownShare)/0.20));
      pen += 0.6*MW*Math.max(0, Math.min(1, po.bestShare-po.ownShare));
      if(po.on < 25) pen += 0.5*MW;
      add('order', -Math.min(MW*1.6, pen));
      /* v4.14 : 1~2픽은 이 자리 전용 카드로만 — 4·5픽 전용 카드가 초반에 올라오지 않게 한 번 더 누른다 */
      if(idx<=1 && po.bestSlot>=3 && po.tot>=150) add('order', -6*(1-Math.min(1, po.ownShare/0.15)));
    }
    if(po.thin) add('order', -3*(1-po.on/30));
    const fw = (po.on>=25 && po.wr!=null) ? po.wr : null;
    const msg = (myMode()==='f'?'선픽 ':'후픽 ')+(idx+1)+'픽 <b>'+po.on.toLocaleString()+'판</b>('+pc(po.pct)+'%)'
      + (fw!=null? ' · 승 <b>'+pc(fw)+'%</b>' : '')
      + (po.rank? ' · 이 자리 '+po.rank+'위' : '');
    if(po.share>=0.35 || (fw!=null && fw>=53) || po.ded>=0.45){
      why.push({w:4.6+2.4*po.share, hot:(po.share>=0.55||(fw!=null&&fw>=56))?1:0, m:1, ord:1, t:msg});
    } else if(po.on>=40){
      why.push({w:1.6, m:1, ord:1, t:msg});
    }
    if(po.share<0.12 && po.tot>=200 && idx!==po.bestSlot){
      why.push({w:2.6, warn:1, ord:1,
        t:'이 카드는 실전에서 <b>'+(po.bestSlot+1)+'픽</b>에 가장 많이 나옵니다('+pc(po.bestShare*100)+'%) — '+(idx+1)+'픽에서는 '+(po.rank?po.rank+'위':'거의 안 나옴')});
    }
  }
  /* ── v4.14 : 프리밴 환경 보정 — 잘린 카운터 / 자리를 비운 선봉 ── */
  if(step && step.t==='pick' && step.s==='my'){
    const pbe = prebanEffect(code, idx);
    if(pbe){
      if(Math.abs(pbe.v) >= 0.1) add('preban', pbe.v);
      pbe.bits.forEach(function(b){ why.push(b); });
    }
  }
  /* ── v4.14 : 상대 프리밴이 예고하는 덱 — 상대 픽이 0개인 1픽에서도 읽는 유일한 상대 신호 ── */
  if(step && step.t==='pick' && step.s==='my' && (S.oppPre||[]).filter(Boolean).length){
    const pl = oppPlan();
    if(pl && pl.list.length){
      const decay = [1, 0.8, 0.6, 0.45, 0.4][idx] || 0.4;
      const pbN = pl.pb.map(function(c){ return H[c]?H[c].name:c; }).join('·');
      const aNm = ARCH_NM[pl.archA] || '특정';
      let agg = 0, ws = 0, deny = 0, best = null, bad = null;
      pl.list.forEach(function(x){
        if(x.c===code){ deny = x.w; return; }
        const q = muWR(code, x.c); if(!q || q.n<20) return;
        agg += Math.max(-1, Math.min(1, (q.wr-50)/10)) * x.w; ws += x.w;
        if(!best || q.wr > best.q.wr) best = {x:x, q:q};
        if(!bad || q.wr < bad.q.wr) bad = {x:x, q:q};
      });
      if(deny > 0){
        const v = 5.4*deny*decay;
        add('plan', v);
        why.push({w:6.0, hot:1, plan:1, deny:1,
          t:'상대 프리밴 <b>'+esc(pbN)+'</b> → 상대가 노리는 <b>'+aNm+'</b> 축의 핵심 파츠 — 지금 선점'});
      } else if(ws > 0.3){
        const v = 3.4*agg*decay;
        if(Math.abs(v) >= 1.0) add('plan', v);
        if(v >= 1.0 && best)
          why.push({w:4.8, hot:1, plan:1,
            t:'상대 프리밴 <b>'+esc(pbN)+'</b> → <b>'+aNm+'</b> 덱 경향'+(pl.maxLift>=1.25?'':' <small>(신호 약함)</small>')+' — <b>'+esc(H[best.x.c].name)+'</b> 등에 실전 <b>'+pc(best.q.wr)+'%</b>'});
        else if(v <= -1.0 && bad)
          why.push({w:2.8, warn:1, plan:1,
            t:'상대 프리밴 <b>'+esc(pbN)+'</b>가 예고하는 <b>'+esc(H[bad.x.c].name)+'</b>에 실전 '+pc(bad.q.wr)+'% — 이 픽은 뚫립니다'});
      } else if(idx<=1 && pl.archA && pl.archV > 0.3){
        why.push({w:2.0, plan:1, t:'상대 프리밴 <b>'+esc(pbN)+'</b> → <b>'+aNm+'</b> 경향(신호 약함)'});
      }
      /* 예고된 아키타입을 받아치는 태그 */
      if(pl.archA && pl.archV > 0.35){
        const need = pl.archA==='speed' ? ['게이지감소','행게면역','반격','피해분배','봉인','소울차단']
                  : pl.archA==='ctrl'  ? ['해제','면역']
                  : pl.archA==='stall' ? ['부상','회복불가','고정피해','강화무효','관통','소멸','분배무시']
                  : ['봉인','비반격','도발','기절'];
        let hit = '';
        for(let i2=0;i2<need.length && !hit;i2++){ if(tagHas(h, need[i2])) hit = need[i2]; }
        if(hit){
          add('plan', 3.0*decay);
          why.push({w:4.4, hot:1, plan:1, t:'상대 프리밴이 예고한 <b>'+aNm+'</b> 대응 — <b>'+hit+'</b> 보유'});
        }
      }
    }
  }
  /* ── v4.14 : 상대 다음 픽 순서 예측 — 그 자리에서 상대가 실제로 쓰는 카드로 미리 검증 ── */
  if(step && step.t==='pick' && step.s==='my' && foe.length){
    const th = oppThreats(idx);
    if(th && th.top.length){
      let agg = 0, ws = 0, best = null, bad = null, deny = 0;
      th.top.forEach(function(t){
        if(t.c===code){ deny = Math.max(deny, t.share); return; }
        const q = muWR(code, t.c);
        if(!q || q.n<20) return;
        const v = Math.max(-1, Math.min(1, (q.wr-50)/10)) * t.w;
        agg += v; ws += t.w;
        if(!best || q.wr > best.q.wr) best = {t:t, q:q};
        if(!bad || q.wr < bad.q.wr) bad = {t:t, q:q};
      });
      if(ws > 0.25){
        const v = 3.6*agg;
        if(Math.abs(v) >= 1.2) add('oppNx', v);
        if(v >= 1.2 && best)
          why.push({w:4.6, hot:1, nx:1, t:'상대 다음 '+(th.idx+1)+'픽 예상(<b>'+esc(H[best.t.c].name)+'</b> 등 '+th.top.length+'명)에 실전 <b>'+pc(best.q.wr)+'%</b> — 먼저 받아치는 카드'});
        else if(v <= -1.2 && bad)
          why.push({w:2.6, warn:1, nx:1, t:'상대 다음 '+(th.idx+1)+'픽에서 나올 <b>'+esc(H[bad.t.c].name)+'</b>에 실전 '+pc(bad.q.wr)+'% — 이 픽은 뚫립니다'});
      }
      if(deny > 0){
        add('deny', 6.0*deny);
        why.push({w:5.2, hot:1, deny:1,
          t:'상대가 다음 '+(th.idx+1)+'픽에서 가장 많이 쓰는 카드(이 자리 비중 <b>'+pc(deny*100)+'%</b>) — 지금 선점하지 않으면 상대가 가져갑니다'});
      }
    }
  }
  /* ── v4.14 : 더블 픽(연속 두 장) 짝 적합도 — 후픽 1·2픽, 선픽 2·3픽 / 4·5픽 ── */
  if(step && step.t==='pick' && step.s==='my'){
    const dp = myDoublePos(idx);
    if(dp && dp.role==='open'){
      const b = dpPartnerBest(code, dp.sp, myMode());
      if(b){
        const v = Math.max(0, Math.min(3.0, (b.wr-50)*0.30*Math.min(1, b.n/80)));
        if(v>=0.4) add('dbl', v);
        why.push({w:3.6+v, hot:v>=1.5?1:0, dbl:1,
          t:'이어서 뽑을 <b>'+(dp.other+1)+'픽</b> 짝 <b>'+esc(H[b.p].name)+'</b> — 함께 뽑은 실전 <b>'+pc(b.wr)+'%</b> ('+b.n+'판)'});
      }
    } else if(dp && dp.role==='close'){
      const prev = S.my[dp.other];
      if(prev && prev!==code){
        const q = dpPairStat(prev, code, dp.sp, myMode());
        if(q && q.n>=20){
          const v = Math.max(-2.0, Math.min(2.6, (q.wr-50)*0.30*Math.min(1, q.n/80)));
          if(Math.abs(v)>=0.5) add('dbl', v);
          why.push({w:3.4+Math.abs(v), hot:v>=1.5?1:0, warn:v<=-1?1:0, dbl:1,
            t:'이번 더블 <b>'+esc(H[prev].name)+'</b>+<b>'+esc(h.name)+'</b> — 함께 뽑은 실전 <b>'+pc(q.wr)+'%</b> ('+q.n+'판)'});
        }
      }
    }
  }

  // ── 공식 시너지 ──
  let synHit=0;
  mine.forEach(function(a){
    if(a===code) return; const A=H[a];
    if(A.syn.indexOf(code)>=0 || h.syn.indexOf(a)>=0){ synHit++; }
  });
  if(synHit){
    add('syn', 2.6*synHit);
    const a=H[mine.find(x=>x!==code&&(H[x].syn.indexOf(code)>=0||h.syn.indexOf(x)>=0))];
    why.push({w:2.4, t:'내 <b>'+a.name+'</b>'+ (josa(a.name,'과','와').slice(a.name.length)) +' 공식 시너지 상위(함께 쓴 영웅)'});
  }
  // ── 태그 시너지 ──
  mine.forEach(function(a){
    if(a===code) return; const A=H[a]; const r=tagSyn(h,A);
    if(r.v>0){ add('syn', r.v); if(r.m) why.push({w:1.4, t:'내 <b>'+A.name+'</b>'+josa(A.name,'과','와').slice(A.name.length)+' '+r.m}); }
  });

  /* ── v4.13 : 프리밴 해제 가치 ──
     프리밴율이 높은 최상위 카드(노토스 등)는 '밴을 먹어서' 픽률이 낮게 잡힌다.
     아직 살아 있다는 것 자체가 '상대가 자르지 못한 카드'라는 신호이므로 픽 가치를 되돌려 준다. */
    /* v4.38 : 내 선후픽 쪽 프리밴율만 보면, 상대(반대 선후픽)가 거의 매 판 자르는 카드의
       '살아 있음' 가치를 놓칩니다. 리제트는 내가 선픽일 때 후픽 팀이 84.7% 자르는데
       내 쪽 프리밴율은 18.5%라 천칭(29.7%)보다 낮게 잡혀 1픽에서 밀렸습니다.
       → 양 팀 중 높은 프리밴율을 생봅니다(어느 팀이든 그 카드를 가장 경계한다는 신호). */
  const preOwn = Math.max(preBanPct(h, preSplitFor('my')), preBanPct(h, preSplitFor('opp')));
  if(preOwn >= 12){
    const wr0 = (recentWin(h)!=null ? recentWin(h) : h.win) || 50;
    /* 초반(1~2픽)에는 프리밴 해제 가치를 조금 더 — 프리밴에 먹혀 픽률이 눌린 최상위 카드가
       아직 살아 있는 상태가 가장 큰 신호다 */
    const earlyBoost = (opts.step && opts.step.t==='pick' && opts.step.i<=1) ? 1.3 : 1;
    const bv = 8.4 * earlyBoost * Math.min(1, preOwn/45) * Math.max(0.7, Math.min(1.3, 0.7 + (wr0-50)/14));
    add('banv', bv);
    why.push({w:bv+1.6, hot:1, banv:1,
      t:'프리밴율 <b>'+pc(preOwn)+'%</b>인데 아직 살아 있습니다 — 상대가 자르지 못한 최상위 픽(실전 승률 '+pc(wr0)+'%)'});
  }
  /* ── v4.13 : 내 노토스와 궁합 — 투쟁의 성역에서도 딜이 나오는 패시브/고유효과 축 ── */
  if(mine.indexOf('c2181') >= 0 && code !== 'c2181'){
    const sc0 = sanctCarrier(code);
    if(sc0){
      const qp = pairWR(code, 'c2181');
      const pw0 = (qp && qp.n >= 60) ? Math.max(0, Math.min(1, (qp.wr-51)/8)) : 0;
      const v0 = 2.0 + 3.2*pw0;
      add('syn2', v0);
      why.push({w:3.4+v0, hot:1, sync:1,
        t:'내 <b>노토스</b>와 궁합 — '+sc0+': <b>투쟁의 성역</b>(버프·디버프 무효)에서도 딜이 나옵니다'
          + ((qp && qp.n>=60) ? ' · 동반 실전 <b>'+pc(qp.wr)+'%</b> ('+qp.n+'판)' : '')});
    }
  }
  /* v4.13 : 초반(1~2픽) 균형 — 범용 메타가 상위를 지키되, 상대가 이미 '전용 대응이 필요한'
     기믹 카드(노토스·하르세티·아룬카·헤카테·리안나·에스텔 등)를 꺼냈으면 그 카운터를 키운다. */
  const EARLY = (idx <= 1 && foe.length > 0 && foe.some(function(e){ return !!GIMMICK_LEAD[e]; }));
  if(EARLY && P.counter > 0) add('counter', P.counter * 0.45);
  // ── v4.6 : 상대 픽 상성 — 여러 상대에 걸쳐 누적(1명 100% · 2명 75% · 3명~ 50%) ──
  const CK = [1, 0.75, 0.5, 0.5, 0.5];
  let bestFoe=null, bestW=0;
  foe.forEach(function(e, fi){
    const E=H[e]; if(!E) return;
    /* v4.14 : 상대가 몇 번째 픽에서 꺼냈는지로 위협도를 나눈다.
       3픽(밴가드)은 최종 밴으로 지울 수 없어 더 무겁게, 4·5픽은 내 조합을 보고 꺼낸 대응 카드라 매치업을 조금 더 본다. */
    const slotK = (fi===2) ? 1.18 : (fi>=3 ? 1.06 : 1);
    const k = (REACT ? (CK[fi]!==undefined?CK[fi]:0.5) : 1) * slotK;
    let w=0, txt='';
    /* v4.10 : 8명 카운터를 순위별로 — 1순위는 그대로 6.5, 8순위는 2.3 */
    const cwRaw = ctrWA(E, code);
    /* v4.38 : 카운터 표와 실전이 반대인 카운터는 가산하지 않는다 —
       메이린은 우피네의 '1순위 카운터'로 적혀 있지만 실전 35.0%(277판),
       리제트 44.8%(531판)로 지고 있었는데 +6.5·+3.8을 받아 4픽 1위(40.3)였습니다. */
    const cw = cwRaw > 0 ? cwRaw * ctrRealScale(code, e) : 0;
    if(cw > 0){
      const ci = E.ctr.indexOf(code);
      w = 6.5 * cw;
      txt = '상대 <b>'+E.name+'</b>'+josa(E.name,'이','가').slice(E.name.length)+' 어려워하는 카운터'+(ctrOffHit(E, code) ? ' <b>공식 지표</b>' : (ci === 0 ? ' <b>1순위</b>' : ' '+(ci+1)+'순위'));
    } else if(cwRaw > 0){
      const _cq = muWR(code, e);
      if(_cq) why.push({w:3.2, warn:1, ctr:1,
        t:'상대 <b>'+esc(E.name)+'</b>의 카운터로 적혀 있지만 <b>실전 '+pc(_cq.wr)+'%</b> ('+_cq.n+'판) — 카운터 가산 제외'});
    }
    const ex=(EXTRA[code]||[]);
    if(ex.indexOf(e)>=0 && w<5.5){ w=5.5; txt='상대 <b>'+E.name+'</b>의 기믹 카운터'; }
    const te=tagEdges(h,E);
    if(te.v>0){
      const tv=Math.min(6.0, te.v*1.8);
      if(tv>w){ w=tv; txt='상대 <b>'+E.name+'</b>의 <b>'+te.msgs[0].def+'</b> 무력화 — '+te.msgs[0].t; }
    }
    if(w>=3 && w>bestW){ bestW=w; bestFoe=txt; }
    add('counter', w*k);
    const hw = ctrWA(h, e);
    if(hw > 0){ add('counter', -5.5*hw*k); why.push({w:-1.8, t:'상대 <b>'+E.name+'</b>에게 약한 상성('+(ctrOffHit(h, e) ? '공식 지표 하드 카운터' : '카운터 '+(h.ctr.indexOf(e)+1)+'순위')+')'}); }
    const te2=tagEdges(E,h);
    if(te2.v>0){
      add('counter', -Math.min(5.0, te2.v*1.7)*k);
      if(!te.v) why.push({w:-1.2, t:'상대 <b>'+E.name+'</b>이 내 <b>'+josa(te2.msgs[0].def,'을','를')+'</b> 무력화'});
    }
  });
  /* v4.26 : 상대 세실리아 — 최근 실전에서 실제로 이긴 카드에 가산 */
  const v5 = vsC5002Bonus(code);
  if(v5){
    add('vs', v5.v);
    why.push({w:3.6, hot:1, m:1, t:'최근 실전 <b>바니걸 메이드 세실리아</b> 상대로 <b>'+pc(v5.wr)+'%</b> ('+v5.n+'판) — 실제로 이긴 카드'});
  }
  /* ── v4.10 : 상대 대응 태그 — 상대가 어려워하는 대응 기믹을 내 카드가 갖췄는가 ──
     상대 영웅의 ctags(예: 에스텔 = 피해분배무시·소멸·봉인·회복불가) 중
     내가 실제로 가진 것을 앞에서부터 하나 골라 가산한다. */
  if(REACT && foe.length){
    let ctMsg = '';
    foe.forEach(function(e, fi){
      const E = H[e]; if(!E || !E.ctag || !E.ctag.length) return;
      const k = CK[fi] !== undefined ? CK[fi] : 0.5;
      let hitTag = '';
      for(let i=0;i<Math.min(3, E.ctag.length);i++){
        const need = CTAG_MAP[E.ctag[i]] || [E.ctag[i]];
        if(need.some(function(t){ return hasGimmick(code, t); })){ hitTag = E.ctag[i]; break; }
      }
      if(hitTag){
        add('counter', 2.4*k);
        if(!ctMsg) ctMsg = '상대 <b>'+E.name+'</b> 대응 — <b>'+hitTag+'</b> 기믹 보유';
      }
    });
    if(ctMsg) why.push({w:4.6, hot:1, ctr:1, t:ctMsg});
  }
  if(bestFoe) why.push({w:5.6, hot:1, ctr:1, t:bestFoe});
  if(foe[2] && H[foe[2]] && ctrWA(H[foe[2]], code) > 0)
    why.push({w:3.2, warn:1, ctr:1, t:'상대 3픽 <b>'+esc(H[foe[2]].name)+'</b>는 밴가드 — 최종 밴으로 못 지우니 인게임 카운터로 받아쳐야 합니다'});
  if(foe.length && !bestFoe){
    const bad = foe.some(function(e){ return h.ctr.indexOf(e)>=0 || tagEdges(H[e],h).v>0; });
    if(!bad) why.push({w:1.6, t:'상대 픽 '+foe.length+'명에게 약한 상성이 없음'});
  }

  /* ── v4.9 : 상대 노토스 — 투쟁의 성역/행게면역/신성한 희생을 깨는 카드 가산 ──
     성역이 켜지면 디버프·버프가 전부 무효이므로,
     (1) 부활 자체를 막는 소멸·부활불가 (2) 개전으로 1턴에 준비되는 3스를 쿨밀기로 밀기(첫 전개 지연)·봉인
     (3) 성역에서도 유지되는 패시브 회피  를 실제로 가진 카드에 점수를 준다. */
  if(foe.indexOf('c2181') >= 0){
    const cur = NOTOS_CTR[code];
    if(cur){
      add('counter', cur[0]);
      why.push({w:5.6, hot:1, ctr:1, t:'노토스 대응 — '+cur[1]});
      /* 내 조합에 대응 카드가 아직 한 장도 없으면 확보를 앞당긴다(3스 켜지면 늦다) */
      if(!mine.some(function(c){ return NOTOS_CTR[c]; })){
        add('counter', 3.5);
        why.push({w:4.0, hot:1, ctr:1, t:'내 조합에 아직 노토스 대응(부활차단·쿨밀기·소멸) 카드가 없습니다 — 1~2장 안에 확보'});
      }
    } else {
      let nv = 0, nmsg = '';
      if(skHas(code,'ar') || tagHas(h,'소멸')){
        nv += 3.0;
        nmsg = '<b>소멸·부활 불가</b> — 노토스 신성한 희생 부활까지 차단';
      }
      if(findSlot(code,'쿨밀기')){
        nv += 2.2;
        if(!nmsg) nmsg = '<b>쿨밀기</b>로 개전으로 1턴에 준비된 3스(투신)를 밀어 첫 전개를 늦춤';
      }
      if(tagHas(h,'회피')){
        nv += 1.4;
        if(!nmsg) nmsg = '<b>회피</b> — 성역에서도 유지되는 패시브로 버티기';
      }
      if(nv){
        add('counter', Math.min(6.0, nv));
        why.push({w:5.4, hot:1, ctr:1, t:'노토스 대응 — '+nmsg});
      }
    }
  }

  /* ── v4.39 : 상대 보호막 전환(바사르) — 내 보호막 카드 전수 ─────────────
     2026-12-05 17:03 : 바사르·세실리아 앞에서 보호막을 까는 후미르가 4픽 1순위였다.
     내가 스킬을 쓸 때마다 보호막이 뒤집히고 행게 20%가 깎이는 구조는 말리기 쉽다. */
  if(foe.length){
    const bf = barrierFlipFoe(foe);
    if(bf && barrierCard(code)){
      add('brf', -2.2);
      const extra = (foe.indexOf('c5002') >= 0) ? ' · 상대 세실리아 3스도 강화효과 2개 해제 + 행게 20~40% 감소' : '';
      why.push({w:6.8, warn:1, brf:1,
        t:'상대 <b>'+esc(H[bf].name)+'</b> 패시브 <b>보호막 전환</b> — 내가 스킬을 쓸 때 보호막이 적에게 뒤집히고 행게 20%가 깎입니다. 보호막에 기대는 카드입니다'+extra});
    }
  }
  /* ── v4.13 : 상대 하르세티 — 속도 상한(90%)으로 선턴 가정이 무너진 판 ──
     (1) 속도·선턴 의존 픽은 감점·경고  (2) 하르세티를 뚫는 카드는 가산
     (3) 표본이 있는 카드는 실전 승률 강도로, 이론만 있는 카드는 theoryScale 로 눌러서 */
  if(foe.indexOf(HARS_CODE) >= 0){
    const hw = harsWhy(code, foe);
    if(hw){ add('hars', hw.v); why.push({w:2.8, warn:1, hars:1, t:hw.t}); }
    /* v4.39 : 역할·태그가 선턴이 아니어도 '2·3스 아군 행게 증가'로 첫 전개를 여는 카드는
       하르세티 상한·턴 고정에 같이 걸린다 — 전수 판정(tempoDep)으로 감점 */
    const tp = tempoDep(code);
    if(!hw && tp){
      const pv = -4.6 * tp.w;
      add('hgt', pv);
      why.push({w:3.2, warn:1, hgt:1,
        t:'상대 <b>하르세티</b> — '+tp.why+'인 카드라 <b>속도 상한('+HARS_MECH.replace('패시브: ','')+')</b>·자기 턴 행게 봉인에 첫 전개가 묶입니다'});
    }
    const cur = HARS_CTR[code];
    if(cur){
      const q = muWR(code, HARS_CODE);
      const datW = (q && q.n >= 25) ? Math.max(0, Math.min(1, (q.wr-50)/12)) : 0;
      const v = cur[0] * (0.5 + 0.5*datW) * (datW ? 1 : theoryScale(code, foe));
      add('hars', v);
      why.push({w:4.6+v, hot:1, hars:1,
        t:'하르세티 대응 — '+cur[1]+((q && q.n>=25) ? ' · 실전 <b>'+pc(q.wr)+'%</b> ('+q.n+'판)' : '')});
    }
  }
  /* ── v4.39 : 상대 미지의 개척자 폴리티스(c5112) — 3스 '종언을 가르는 빛'이
     강화효과를 전부 해제한 뒤 스킬 쿨타임을 1턴 늘리고, S1은 명중 무관 고정피해를 준다.
     → 행게·버프로 첫 전개를 여는 카드는 시작부터 한 턴 늦어진다(자원 50% 감소 포함). */
  if(foe.indexOf('c5112') >= 0){
    const tp = tempoDep(code);
    if(tp){
      const pv = -2.4 * tp.w;
      add('hgt', pv);
      why.push({w:3.4, warn:1, hgt:1,
        t:'상대 <b>미지의 개척자 폴리티스</b> — '+tp.why+'인 카드입니다. 3스가 <b>강화효과 전부 해제 + 스킬 쿨타임 +1턴</b>이라 첫 전개가 한 턴 늦어집니다'});
    }
  }
  /* ── v4.39 : 상대 엘비라(c1148) 투지 봉인 — 패시브 '적의 투지 획득량 100% 감소'
     투지로 버티는 카드는 시작 투지·매 턴 획득이 0이 된다. 다만 실전이 우위인 카드는
     깎지 않는다(유피네 53.2%·406판) — 60판 이상 48% 미만인 카드만 감점. */
  if(foe.indexOf('c1148') >= 0){
    const fz = fzDep(code);
    if(fz > 0){
      const q = fzVs1148(code), weak = fzWeak1148(code);
      if(weak){
        const pv = -(1.6 + Math.min(1.4, (48 - weak.wr)/8)) * fz;
        add('fz', pv);
        why.push({w:6.2, warn:1, m:1, fz:1,
          t:'상대 <b>엘비라</b> 패시브가 <b>적 투지 획득량을 100% 감소</b> — 투지 의존 카드입니다. 실전 <b>'+pc(weak.wr)+'%</b> ('+weak.n+'판)로 실제로 밀립니다'});
      } else if(q){
        why.push({w:2.6, m:1, fz:1,
          t:'상대 <b>엘비라</b>가 <b>적 투지 획득량 100% 감소</b> — 투지 의존이지만 실전 <b>'+pc(q.wr)+'%</b> ('+q.n+'판)로 버티는 카드입니다'});
      } else {
        why.push({w:2.2, fz:1,
          t:'상대 <b>엘비라</b>가 <b>적 투지 획득량 100% 감소</b> — 투지 의존 카드라 시작 투지·매 턴 획득이 0이 됩니다'});
      }
    }
  }

  /* ── v4.36 : 상대 파도의 균열 엘비라(c2148) ──────────────────────────
     1스 '균열 가르기' 75% 2턴 봉인 + 40% 뒤틀린 일격(광역·흡혈·35% 1턴 공포, 잠식이면 확률 2배),
     패시브 '갈구는 애정' 공격 시 방어력 관통(치명·강타 없음), 3스 '저주의 파도' 저주·행게 50%.
     → 남기면 내 1~2명이 스킬을 못 쓰고 관통딜에 누우므로, 28,225판 실측으로 가립니다.
       열세(45.5% 이하)는 감점 + 내 팀에 이미 열세 카드가 있으면 추가 감점(봉인·관통이 겹침),
       강세(52% 이상)는 가점(공식 하드 카운터 3장은 counter 축에서 이미 +6.5) */
  if(foe.indexOf(ELVIRA_CODE) >= 0){
    const eq = elvVs(code);
    if(elvWeak(code)){
      const sev = Math.min(1, (45.5 - eq.wr) / 12);            /* 34%까지 갈수록 무겁게 */
      const already = elvWeakN(mine.filter(function(c){ return c !== code; }));
      const pen = 1.6 + 1.0*sev + (already >= 1 ? 1.1 + 0.7*Math.min(2, already-1) : 0);
      add('elv', -pen);
      why.push({w:6.4+pen, warn:1, m:1, elv:1,
        t:'상대 <b>파도의 균열 엘비라</b> 상대 <b>실전 '+pc(eq.wr)+'%</b> ('+eq.n+'판) — <b>1스 2턴 봉인</b>·패시브 <b>방어력 관통</b>에 누는 카드'
          + (already ? ' · 내 열세 카드가 이미 <b>'+already+'명</b>이라 봉인·관통이 겹칩니다' : '')});
    } else if(elvStrong(code)){
      const hi = eq.wr >= 56;
      add('elv', hi ? 2.2 : 1.5);
      why.push({w: hi?6.0:4.6, hot:1, m:1, elv:1,
        t:'상대 <b>파도의 균열 엘비라</b> 상대 <b>실전 '+pc(eq.wr)+'%</b> ('+eq.n+'판) — 실제로 이긴 카드'});
    } else if(isOpenerCard(code)){
      add('elv', -0.8);
      why.push({w:2.6, warn:1, elv:1,
        t:'상대 <b>파도의 균열 엘비라</b> 1스 <b>2턴 봉인</b> — 선턴 스킬을 여는 오프너라 첫 턴이 잠기면 밀립니다'});
    }
  }

  /* ── v4.37 : 지속피해 조건부 카드 — 슈니엘(c1060) 해독은 중독·맹독에서만 켜진다 ──
     상대에 매 턴 독 공급원이 있으면 해독(전체 약화 해제)이 계속 켜져 강점 그대로,
     조건부 3스 한 번뿐이면 절반, 없으면 3스 고정피해·보호막만 남아 4·5픽 1순위 값이 아니다. */
  if(REACT && foe.length){
    const dg = dotGateOf(code, foe);
    if(dg){
      if(dg.kind === 'full'){
        add('dot', 1.2);
        why.push({w:5.8, hot:1, dot:1,
          t:'상대 <b>독 공급원 '+dg.press.list.length+'명</b>('
            + dg.press.list.slice(0,3).map(function(x){ return esc(H[x.c].name)+' '+x.slot; }).join('·')
            + ') — <b>해독</b>이 매 턴 켜져 아군 약화를 전부 지웁니다'
            + (dg.real!=null ? ' · 이 독원 상대 실전 <b>'+pc(dg.real)+'%</b> ('+dg.n+'판)' : '')});
      } else {
        add('dot', -dg.pen);
        const wk = dg.press.list.filter(function(x){ return x.po > 0; })[0];
        why.push({w:6.8, warn:1, m:1, dot:1,
          t:(dg.kind==='none'
              ? '상대에 <b>중독·맹독을 거는 영웅이 없습니다</b>'
              : '상대 독은 <b>'+esc(H[wk.c].name)+' '+wk.slot+' 한 번뿐</b>(조건부)')
            + ' — 슈니엘 <b>해독</b> 패시브가 켜지지 않아 보호막·3스 고정피해만 남습니다'
            + (dg.real!=null ? ' · 이 독원 상대 실전 <b>'+pc(dg.real)+'%</b> ('+dg.n+'판)' : '')});
      }
    }
  }

  /* ── v4.37 : 4·5픽 화력 공백 — 브루저 화력(fireOf)과 별도로 '캐리 딜(누커·딜러)'을 센다 ──
     2026-12-04 22:58 판: 에스텔(탱)·율하(힐)·하루(브루저 탱)까지 브루저 1명뿐인데
     슈니엘이 4픽 1위로 뽑혀 최종 4인이 목디에네 1딜 3탱/서포터가 됐다 — fireOf 는 하루를
     화력으로 세므로 딜러 공백이 보이지 않았다. 최종 4인에 캐리 딜 2명이 남도록 채운다. */
  if(step && step.t==='pick' && step.s==='my' && step.i>=2){
    const prePicks = (S.my||[]).filter(function(c){ return c && c!==code; });
    const mPts = prePicks.reduce(function(a,c){ return a + (fireGrade(c)===2 ? 1 : fireGrade(c)===1 ? 0.5 : 0); }, 0);
    const mCarry = prePicks.filter(function(c){ return fireGrade(c)===2; }).length;
    const mBru = prePicks.filter(function(c){ return fireGrade(c)===1; }).length;
    const gap = FIRE_TARGET - mPts;
    const lateSt = step.i >= 3;
    const gNow = fireGrade(code);                                   /* v4.41 : 캐리 2 · 브루저 1 */
    if(gap > 0 && gNow === 2){
      add('dps', lateSt ? 2.2 : 1.4);
      why.push({w:4.8, hot:1, dps:1,
        t:'<b>화력 보강</b> — 캐리 딜(누커·딜러)이 내 픽에 <b>'+mCarry+'명</b>('+mPts+'점/2)뿐입니다'
          + (lateSt ? ' · 최종 밴 1명이 들어와도 딜러 2명이 남아야 상대 유지력을 뚫습니다' : '')});
    } else if(gap > 0 && gNow === 1){
      add('dps', lateSt ? 1.1 : 0.7);
      why.push({w:3.4, dps:1,
        t:'<b>화력 보강(브루저)</b> — 캐리 딜 <b>'+mCarry+'명</b>'
          + (mBru ? '·브루저 '+mBru+'명' : '')+'('+mPts+'점/2)이라 브루저 0.5점으로는 공백을 다 메우지 못합니다'});
    } else if(gap > 0 && lateSt && roleOf(h)==='힐'){
      add('dps', -3.0);
      why.push({w:5.2, warn:1, dps:1,
        t:'<b>화력 공백</b> — 캐리 딜 <b>'+mPts+'점</b>/2뿐인데 힐·서포터를 한 장 더 얹으면 '
          + '최종 4인이 <b>1딜 3탱/서포터</b>가 됩니다 (상대 회복·보호막을 뚫을 딜이 없습니다)'});
    }
  }

  /* ── v4.20 : 상대 다중 속덱(선턴 압박 2명 이상) — 3~5픽에서 턴 탈취·반격·면역·정화 확보 ──
     느린 눕덱으로 속덱을 받을 때 필요한 카드가 후반 픽에서 딜러·메타 카드에 밀리지 않게 한다. */
  if(REACT && foe.length >= 2 && idx >= 2){
    const tsp = speedProfile(foe);
    if(tsp.threats.length >= 2){
      const need = tsp.threats.length >= 3 ? 1 : 0.7;
      let hit = 0, lab = '';
      if(findSlot(code,'약화해제')){ hit += 1.0; lab = lab || '정화(약화해제)'; }
      if(anyTag(h,['면역','행게면역'])){ hit += 0.9; lab = lab || '면역'; }
      if(tagHas(h,'반격')){ hit += 0.9; lab = lab || '반격'; }
      if(findSlot(code,'봉인') || findSlot(code,'쿨밀기')){ hit += 1.0; lab = lab || '오프너 봉인·쿨밀기'; }
      if(tagHas(h,'피해분배') || tagHas(h,'보호막')){ hit += 1.0; lab = lab || '받아내기(분배·보호막)'; }
      if(isPureOpener(code) || effSpd(code) >= 120){ hit += 0.8; lab = lab || '턴 탈취'; }
      if(hit){
        const v = Math.min(5.5, 2.0*hit) * need;
        add('tempo', v);
        why.push({w:4.4+v, hot:1, tempo:1,
          t:'상대 선턴 압박 <b>'+tsp.threats.length+'명</b>('+tsp.threats.slice(0,3).map(nmOf).join('·')
            +') — <b>'+lab+'</b>로 턴을 끊고 버팁니다'});
      } else if(roleOf(h)==='딜러' && effSpd(code) < 110 && !isDurableFront(code)){
        add('tempo', -1.4*need);        // 대응도 없이 느린 유리몸은 후반 픽에서 먼저 세우지 않는다
      }
    }
  }
  /* ── v4.13 : 아군 안티 시너지 (피아 구분 없는 필드 효과) ── */
  const asg = antiSynergy(code, mine);
  if(asg){
    add('anti', asg.v);
    why.push({w:4.6, warn:1, anti:1, t:'<b>아군 안티 시너지</b> — '+asg.t});
  }
  /* ── v4.13 : 의존축 × 상대 대응 (프리렌 등 약점이 뚜렷한 카드 과대 추천 방지) ── */
  /* 내 픽이 하나도 없으면 조합 맥락이 없다 — 약점 감점은 조합이 잡힌 뒤에만 */
  const wk0 = (!mine.length || (foe && foe.some(function(e){ return (H[e] && H[e].ctr || []).indexOf(code) >= 0; })))
    ? null : weakRisk(code, foe);
  const lateP = !!(opts.step && opts.step.t==='pick' && opts.step.s==='my' && opts.step.i>=3);
  if(wk0){
    add('weak', wk0.v);
    why.push({w:2.8 + Math.abs(wk0.v)*0.5, warn:1, weak:1,
      t:'<b>약점 노출</b> — 내 의존축('+wk0.deps.slice(0,2).join('·')+')을 끊는 상대: '+wk0.t
        +' · 실전 전적까지 반영'});
  } else if(lateP && depProfile(code).length){
    add('weak', 1.4);
    why.push({w:1.6, weak:1, t:'상대에 내 의존축을 끊는 카드가 없습니다 — 막픽으로 각이 열린 카드'});
  }

  // ── v4.6 : 실전 매치업 승률 — 상대 1명당 최대 ±5.5점, 여러 명 합산(총 ±8) ──
  const muVals = [];
  foe.forEach(function(e){
    const q = muWR(code, e);
    if(!q || q.n<20) return;
    const d=q.wr-50;
    muVals.push({v:Math.max(-5.5, Math.min(5.5, d*0.32*Math.min(1, q.n/45))), d:d, q:q, e:e});
  });
  muVals.sort(function(a,b){ return Math.abs(b.v)-Math.abs(a.v); });   // 강한 상성부터 100%·75%·50%
  let muSum=0;
  muVals.forEach(function(x, xi){
    muSum += x.v * (REACT ? (CK[xi]!==undefined?CK[xi]:0.5) : 1);
    if(Math.abs(x.d)>=3){
      if(x.d>0) why.push({w:5.9, hot:1, m:1, mu:1, t:'상대 <b>'+esc(H[x.e].name)+'</b> 상대 <b>실전 '+pc(x.q.wr)+'%</b> ('+x.q.n+'판) — 실제 매치업 우위'});
      else why.push({w:-0.9, m:1, mu:1, t:'상대 <b>'+esc(H[x.e].name)+'</b> 상대 실전 '+pc(x.q.wr)+'% ('+x.q.n+'판) — 실제로 밀림'});
    }
  });
  add('mu', Math.max(-8, Math.min(8, muSum)));

  // ── v4.6 : 내 앞선 픽과의 실전 시너지 — 최대 ±3.5점/명, 총 ±7 ──
  let pairSum=0;
  mine.forEach(function(a){
    if(a===code || !H[a]) return;
    const p = pairWR(code, a);
    if(p && p.n>=25 && Math.abs(p.wr-50)>=2){
      const d = p.wr-50;
      pairSum += Math.max(-3.5, Math.min(3.5, d*0.18*Math.min(1, p.n/60)));
      why.push({w: d>=4?4.6:(d>0?3.3:1.0), hot: d>=4?1:0, m:1,
        t:'내 <b>'+esc(H[a].name)+'</b>'+josa(H[a].name,'과','와').slice(H[a].name.length)+' <b>실전 동반 '+pc(p.wr)+'%</b> ('+p.n+'판)'});
    }
  });
  add('pair', Math.max(-7, Math.min(7, pairSum)));

  // ── v4.16 : 실전에서 지금 상대를 이긴 덱이 실제로 쓴 카드 — 추천 순위의 1순위 축 ──
  const cs = foe.length ? caseDraft() : null;
  /* v4.23 : 희소/미출현 상대 조합 — 스킬·수치 기반 판단 축.
     실전 '이긴 덱' 표본이 얇을수록(caseThinness↑) 이 축의 가중을 키운다.
     예) 상대가 데이터에 없는 조합 → 행게·제어·눕·패시브·관통·광역 압박을 스킬 수치로 계산해
     내 카드가 무엇으로 받아치는지 점수화한다. */
  let skxV = 0, skxMsgs = [], caseThin = 0;
  if(foe.length){
    const sm = skillMatch(code, foe, {idx:idx});
    caseThin = caseThinness(cs, foe);
    skxV = sm.v;
    skxMsgs = sm.msgs;
    const skW = 0.15 + 1.75*caseThin;
    if(Math.abs(skxV) >= 0.8){
      why.push({w: 4.2 + Math.abs(skxV)*0.55 + 1.6*caseThin, hot: skxV>0?1:0, warn: skxV<0?1:0, skx:1,
        t: (caseThin>=0.55 ? '<b>스킬·수치 상성 '+(skxV>0?'+':'')+skxV.toFixed(1)+'</b> ' : '<b>스킬 상성 '+(skxV>0?'+':'')+skxV.toFixed(1)+'</b> ')
          + '— ' + (sm.head || '')});
      if(skxMsgs[1]) why.push({w: 2.0+1.2*caseThin, skx:1, hot: skxV>0?1:0, t:skxMsgs[1]});
    }
    P.skx = Math.round(skxV*skW*100)/100;
    P.skxThin = Math.round(caseThin*100)/100;
  }
  if(cs){
    const gate = caseGate(code, foe, cs.n, cs);
    let caseV = caseScoreOf(code, cs) * (idx===0 ? 0.9 : 1) * gate.f;
    /* v4.39 : 느슨한 폴백에서 표본이 얇은 카드의 '이긴 덱' 가산은 상한까지만(12판 이상만). */
    {
      const cap = caseSampleCap(code, cs);
      if(caseV > cap) caseV = cap;
    }
    P.caseGate = Math.round(gate.f*100)/100;
    add('case', caseV);
    const fn = cs.foe.slice(0,3).map(function(c){ return esc(H[c].name); }).join('·');
    if(gate.f <= 0.6 && gate.rev){
      why.push({w:8.4, warn:1, case:1,
        t:'<b>실전 이긴 덱 근거 축소</b> — 상대 <b>'+esc(H[gate.rev].name)+'</b>의 <b>공식 하드 카운터 대상</b>인 카드입니다'
          + (gate.real!=null ? ' (실제 맞대결 <b>'+pc(gate.real)+'%</b> · '+gate.n+'판)' : '')
          + '. 이 상대를 이긴 덱의 선택 빈도는 다른 카드가 만든 것이라 그대로 믿지 않습니다'});
    }
    if(caseV >= 3){
      const lfTxt = (cs.lift[code] || 1) >= 1.25 ? ' · 이 상대에게 <b>x'+pc(cs.lift[code])+'</b> 자주 등장'
                  : ((cs.lift[code] || 1) <= 0.8 ? ' · 이 상대엔 평소보다 적음' : '');
      why.push({w:10.0, hot:1, case:1,
        t:'<b>실전 이긴 덱</b> — <b>'+fn+'</b> 상대를 이긴 '+cs.n+'판 중 <b>'+(cs.cntRaw[code]||0)+'회</b> 선택('
          + Math.round(100*(cs.cntRaw[code]||0)/Math.max(1,cs.n)) + '%)'+lfTxt
          + (cs.n < 6 ? ' <b>· 표본 '+cs.n+'판 — 참고</b>' : '')
          + (cs.mine.length ? ' · 내 픽 동반 가중' : '')});
    } else if(caseV <= -2.5){
      why.push({w:9.0, warn:1, case:1,
        t:'<b>이 상대를 이긴 덱에 없음</b> — <b>'+fn+'</b> 조합을 이긴 실전 '+cs.n+'판에 이 카드는 한 번도 나오지 않았습니다'});
    }
  }
  /* ── v4.22 : 3~5픽 — 이 카드까지 채운 내 팀이 지금 상대 픽을 이기는 실전 승률.
     '이긴 덱의 픽 빈도'만 보면 후반 픽에서 조합 완성도가 빠지므로,
     19,438판 실제 팀 맞대결(h2h)과 조합 동반 승률로 완성 승률을 직접 계산해 축으로 쓴다. */
  let wpV = 0;
  if(step && step.t==='pick' && step.s==='my' && foe.length && (idx >= 1 || S.first !== 'me')){
    const wp = winAdd(code);
    if(wp && wp.n >= 150){
      const d = wp.p - 50;
      const wStep = (idx>=3) ? 0.80 : (idx>=2 ? 0.55 : 0.40);
      wpV = Math.max(-3.8, Math.min(3.8, d*wStep*Math.min(1, wp.n/500)));
      /* v4.22 : 후반 픽은 '이 상대를 이긴 덱' 표본이 얇다(5픽 중앙값 5판). 그때는 판 단위 근거 대신
         쌍 단위(전체 19,438판) 완성 승률의 비중을 키워, 소표본 한 판이 순위를 정하지 않게 한다. */
      const thin = (cs && cs.n < 12) ? Math.min(1, (12-cs.n)/9) : 0;
      if(thin > 0) wpV = Math.max(-4.6, Math.min(4.6, wpV*(1 + 0.9*thin)));
      if(Math.abs(wpV) >= 0.8){
        why.push({w: wpV>0?9.2:6.0, hot: wpV>=1.6?1:0, warn: wpV<0?1:0, wp:1,
          t:'이 카드까지 <b>'+(mineState().length+1)+'인</b> 완성 시 상대 조합 상대 <b>실전 '+pc(wp.p)+'%</b>'
            + ' ('+wp.n.toLocaleString()+'판 · '+(idx+1)+'픽 자리)'
            + (thin>0 ? ' · 이 상대를 이긴 덱 표본 '+(cs?cs.n:0)+'판으로 얇아 전체 전적으로 보완' : '')});
      }
    }
  }

  /* ── v4.29 : '개전' 주력 상대 전수 — 쿨밀기는 헛카운터가 아니라 유효 카운터 ─────
     S3가 '첫 전투 시작 시 스킬 쿨타임이 최대로 증가된 상태로 시작'하는 카드는 개전 4세트가
     그 시작 쿨(최대)을 0으로 되돌려 1턴부터 3스가 준비된다. 그래서 선턴 쿨타임 증가(쿨밀기)는
     '잠글 수 없다'가 아니라 그 준비된 3스를 1턴에 못 쓰게 미는 실제 카운터다(v4.28 반대 해석 정정).
     같은 세팅을 쓰는 카드 전수(비밴 픽 채용률): 노토스 99.9 · 어둠의 코르부스 99.9 · 메이린 99.3 ·
     헤카테 98.0 · 페른 51.4 · 타마린느 50.0 · 라이아 36.8 (사자왕 체르미아는 개전 미채용).
     신성한 희생(1회 부활) 상대는 소멸·부활차단이 카운터(노토스 92.2 · 모르트 68.6 · 에스텔 53.8 · 율하 49.2).
     노토스(c2181)는 아래 큐레이션(NOTOS_CTR)이 담당하므로 여기서는 제외해 중복을 막는다. */
  const gOpenFoes = [];   /* 이미 '개전' 사유를 띄운 상대 — 세트 축과 문구 중복을 막는다 */
  const gRevFoes = [];    /* 이미 '신성한 희생(부활)' 사유를 띄운 상대 */
  if(foe.length && EQB){
    const gThin = caseThinness(cs, foe);    const gW = 0.55 + 0.45*Math.max(gThin, 0.3);      /* 실전 데이터가 두꺼우면 약하게(실전 덱 1순위 유지) */
    const myCdG = cdUpSkill(code), myNrG = noReviveSkill(code);
    const teamCd = mine.some(function(c){ return c && cdUpSkill(c); });
    foe.forEach(function(e){
      if(e === 'c2181') return;
      const b = EQB[e]; if(!b || !b.fx) return;
      const X = b.fx, nm = nmOf(e), opR = (X['쿨초기화']||0), revR = (X['부활']||0);
      /* 표본 신뢰도 — 비밴 픽이 적은 카드(타마린느 6판·라이아 19판)는 채용률을 그대로 믿지 않는다 */
      const sRel = Math.max(0.35, Math.min(1, (b.n||0)/60));
      if(opR >= 35 && myCdG && !cdImmuneKey(e)){
        gOpenFoes.push(e);
        add('counter', 2.4*gW*sRel*(opR >= 80 ? 1 : 0.75));
        why.push({w:5.2, hot:1, ctr:1, t:'<b>'+esc(nm)+'</b> 개전 <b>'+Math.round(opR)+'%</b> — 3스가 1턴부터 준비되므로 <b>내 쿨밀기로 그 3스를 밀어 첫 전개를 늦춥니다</b>'});
        if(!teamCd){
          add('counter', 2.0*gW*sRel);
          why.push({w:4.2, hot:1, ctr:1, t:'내 조합에 아직 쿨밀기 카드가 없습니다 — <b>'+esc(nm)+'</b> 개전 3스를 밀 1~2장 확보'});
        }
      }
      if(revR >= 40 && myNrG){
        gRevFoes.push(e);
        add('counter', 2.0*gW*sRel);
        why.push({w:4.8, hot:1, ctr:1, t:'<b>'+esc(nm)+'</b> 신성한 희생 <b>'+Math.round(revR)+'%</b>(1회 부활) — <b>내 소멸·부활차단으로 부활을 끊습니다</b>'});
      }
    });
  }
  /* ── v4.28 : 상대 실전 세팅(장비 세트·아티팩트) 판단 ─────────────────────
     원칙: 실전 데이터가 우선이다. '이 상대를 이긴 덱'(caseDraft)·상대 카운터·1:1 승률이
     충분한 판에서는 이 축의 가중을 0에 가깝게(0.05) 두고 안내만 한다. 표본이 얇아
     자체 판단이 필요한 구간(thin↑)에서만 스킬 원문과 함께 세트/아티 효과로 점수를 만든다.
     예) 노토스 — 개전 4세트(전투 시작 쿨 초기화, 99.9%) + 신성한 희생(1회 부활, 92.2%)
         → 개전이 S3의 시작 쿨(최대)을 0으로 되돌려 3스가 1턴부터 준비되므로 '쿨밀기로 그 3스를 미는 것'이
           실제 카운터고(v4.28의 반대 해석 정정), 부활 1회는 소멸·부활차단으로 끊는다. */
  let eqRaw = 0, eqMsgs = [], eqThinV = 0;
  if(foe.length && EQD && H[code]){
    const f = skif(code), h2 = H[code];
    const cThin = caseThinness(cs, foe);
    eqThinV = cThin;
    /* 쿨타임 증가(쿨밀기) 판정은 cdUpSkill() 공용 헬퍼 — 태그가 아니라 스킬 원문으로 본다. */
    const myCdUp = cdUpSkill(code);
    const myNoRevive = noReviveSkill(code);
    const myDispel = !!findSlot(code,'해제');
    const myPen = !!(findSlot(code,'관통') || (f && f.pen));
    const myAntiCounter = !!(tagHas(h2,'비반격') || (f && f.antiCounter));
    const myShareIgnore = !!(tagHas(h2,'분배무시') || (f && f.shareIgnore));
    const myHealBlock = !!findSlot(code,'회복불가');
    const myAoE = !!(f && f.aoe);
    const myDebuffOpener = !!(f && (f.stun || f.sleep || f.provoke || f.seal || f.silence || f.bind));
    const addEq = function(v, msg){ eqRaw += v; if(msg && eqMsgs.indexOf(msg) < 0) eqMsgs.push(msg); };
    foe.forEach(function(e){
      const b = EQB[e]; if(!b || !b.fx) return;
      const X = b.fx, rel = Math.min(1, (b.n||0)/120), nm = nmOf(e);
      const at = function(k, th){ return (X[k]||0) >= (th||25) ? (X[k]||0)/100 : 0; };
      const pOp = Math.min(1.5, at('쿨초기화', 35)), pRev = Math.min(1.5, at('부활', 40)), pImm = Math.min(1.5, at('면역', 40)),
            pShr = Math.min(1.5, at('피해분배', 35)), pCtr = Math.min(1.5, at('반격', 35)), pBar = Math.min(1.5, at('보호막', 45)),
            pStl = Math.min(1.5, at('은신', 40)), pStun = Math.min(1.5, at('기절', 35)), pVamp = Math.min(1.5, at('흡혈', 35)),
            pHeal = Math.min(1.5, at('회복', 40)), pPen = Math.min(1, at('관통', 40)), pShrIg = Math.min(1.5, at('분배무시', 40)),
            pScar = Math.min(1.5, at('상처', 40)), pCd = Math.min(1.5, at('쿨타임', 40)), pShrRed = Math.min(1.5, at('분배감소', 40));
      /* v4.29 : 개전은 쿨밀기의 헛카운터가 아니다 — 개전이 S3의 시작 쿨(최대)을 0으로 되돌려
         1턴부터 3스가 준비되므로, 쿨타임 증가가 그 준비된 3스를 1턴에 못 쓰게 미는 유효 카운터다. */
      if(pOp && myCdUp){
        addEq(1.1*pOp*rel);
        if(gOpenFoes.indexOf(e) < 0) eqMsgs.push(nm+' <b>개전 세트</b>(3스 1턴 준비) — 내 쿨밀기로 그 3스를 밀어 첫 전개를 늦춥니다');
      }
      if(pRev){
        if(myNoRevive){
          addEq(1.0*pRev*rel);
          if(gRevFoes.indexOf(e) < 0) eqMsgs.push(nm+' <b>신성한 희생</b>(1회 부활) — 내 소멸·부활차단으로 끊깁니다');
        }
        else if(mainFire(code) && (roleOf(h)==='딜러' || burstPoint(code))) addEq(-0.6*pRev*rel, nm+' <b>신성한 희생</b> — 1회 부활·보호막 때문에 한 번에 죽이기 어긋납니다');
      }
      if(pImm && myDebuffOpener && !myDispel) addEq(-0.5*pImm*rel, nm+' <b>면역 2세트</b> — 첫 턴 디버프 오프너가 씻깁니다');
      if(pShr){
        if(myShareIgnore) addEq(0.8*pShr*rel, nm+' <b>피해분배 세팅</b> — 내 피해분배 무시로 그대로 관통합니다');
        else if(!myAoE && mainFire(code) && burstPoint(code)) addEq(-0.45*pShr*rel, nm+' <b>피해분배</b> — 단일 점사 피해가 나뉩니다');
      }
      if(pCtr){
        if(myAntiCounter) addEq(0.7*pCtr*rel, nm+' <b>반격 세트·엘브리스</b> — 내 비반격으로 반격 자체를 막습니다');
        else if(myAoE) addEq(-0.4*pCtr*rel, nm+' <b>반격 세트</b> — 광역·다중타는 반격을 되받습니다');
      }
      if(pBar && myPen) addEq(0.5*pBar*rel, nm+' <b>수호·보호막</b> 세팅 — 내 관통·보호막역전으로 뚫습니다');
      if(pStl){
        if(myAoE) addEq(0.3*pStl*rel, '');
        else if(isPureOpener(code) || (mainFire(code) && roleOf(h)==='딜러')) addEq(-0.3*pStl*rel, nm+' <b>인도하는 빛</b> 은신 — 첫 턴 단일 지정이 막힙니다');
      }
      if(pStun && !(tagHas(h2,'면역') || myDispel)) addEq(-0.15*pStun*rel, '');
      if(pVamp && myHealBlock) addEq(0.6*pVamp*rel, nm+' <b>시구르사이스</b> 흡혈 — 내 회복불가로 흡혈을 끊습니다');
      /* v4.29 : v4.28에 빠져 있던 세트·아티 상호작용 전수 보완(회복·관통·분배무시·상처·쿨감) */
      if(pHeal && myHealBlock) addEq(0.55*pHeal*rel, nm+' <b>회복 세팅</b> — 내 회복불가로 회복을 끊습니다');
      if(pPen && (tagHas(h2,'보호막') || tagHas(h2,'피해분배'))) addEq(-0.35*pPen*rel, nm+' <b>관통 세팅</b> — 내 보호막·피해분배를 뚫고 들어옵니다');
      if(pShrIg && tagHas(h2,'피해분배')) addEq(-0.4*pShrIg*rel, nm+' <b>피해분배 무시</b> — 내 분배 탱커가 피해를 나눠 받지 못합니다');
      if(pScar && (roleOf(h)==='힐' || tagHas(h2,'회복'))) addEq(-0.35*pScar*rel, nm+' <b>상처 세팅</b> — 내 회복량·최대 생명력을 깎습니다');
      if(pCd && myCdUp && !cdImmuneKey(e)) addEq(-0.3*pCd*rel, nm+' <b>쿨감 세팅</b> — 내 쿨밀기 효율이 떨어집니다');
      if(pShrRed && myShareIgnore) addEq(-0.35*pShrRed*rel, nm+' <b>피해분배 감소</b> 세팅 — 내 분배무시 효율이 떨어집니다');
    });
    const eqW = 0.05 + 1.35*cThin;
    const eqAdd = Math.max(-3.4, Math.min(3.4, eqRaw*eqW));
    if(eqMsgs.length && Math.abs(eqAdd) >= 0.3){
      add('eq', eqAdd);
      why.push({w: 5.0 + Math.abs(eqAdd), hot: eqAdd>0?1:0, warn: eqAdd<0?1:0, eq:1,
        t:'<b>세팅 판단 '+(eqAdd>0?'+':'')+eqAdd.toFixed(1)+'</b>'
          +(cThin>=0.55?' (표본 얇음 → 스킬·세팅 기준)':' (실전 데이터 보조)')+' — '+eqMsgs[0]});
      if(eqMsgs[1] && cThin >= 0.3) why.push({w:2.4, eq:1, t:eqMsgs[1]});
    } else if(eqMsgs.length && cThin >= 0.55){
      why.push({w:2.0, eq:1, t:'세팅 참고 — '+eqMsgs[0]});
    }
    P.eq = Math.round(eqAdd*100)/100;
    P.eqThin = Math.round(cThin*100)/100;
  }
  // ── v4.6 : 상대 조합 아키타입 대응 (합계 6점 상한) ──
  if(REACT){
    const arch = {speed:0, ctrl:0, stall:0, pasv:0};
    foe.forEach(function(e){
      const E=H[e]; if(!E) return;
      const tg=E.tag, rl=roleOf(E), r=E.role||'';
      if(rl==='오프너' || tg.indexOf('속도')>=0) arch.speed += 1;
      else if(tg.indexOf('게이지증가')>=0) arch.speed += 0.5;
      if(r.indexOf('디버프')>=0 || tg.indexOf('기절')>=0 || tg.indexOf('봉인')>=0
         || tg.indexOf('수면')>=0 || tg.indexOf('도발')>=0) arch.ctrl += 1;
      else if(tg.indexOf('침묵')>=0 || tg.indexOf('회복불가')>=0) arch.ctrl += 0.5;
      if(rl==='탱' || rl==='힐') arch.stall += 1;
      if(tg.indexOf('피해분배')>=0 || tg.indexOf('보호막')>=0 || tg.indexOf('부활')>=0 || tg.indexOf('회복')>=0) arch.stall += 0.5;
      if(tg.indexOf('반격')>=0 || tg.indexOf('추가공격')>=0) arch.pasv += 1;
    });
    const hasTag = function(list){ for(let i=0;i<list.length;i++){ if(h.tag.indexOf(list[i])>=0) return list[i]; } return ''; };
    let archSum = 0;
    if(arch.speed>=2){
      const tg = hasTag(['게이지감소','행게면역','반격','피해분배','봉인','소울차단']);
      if(tg){ archSum += 3.0; why.push({w:5.4, hot:1, arch:1, t:'상대 <b>속덱·선턴</b> 조합 — <b>'+tg+'</b>으로 선턴을 끊는 카드'}); }
    }
    if(arch.ctrl>=2){
      const tg = hasTag(['해제','면역']);
      if(tg){ archSum += 3.0; why.push({w:5.4, hot:1, arch:1, t:'상대 <b>디버프·제어</b> 조합 — <b>'+tg+'</b>으로 기절·봉인을 씻는 카드'}); }
    }
    if(arch.stall>=2.5){
      const tg = hasTag(['부상','회복불가','고정피해','강화무효','관통','소멸','분배무시']);
      if(tg){ archSum += 3.6; why.push({w:5.5, hot:1, arch:1, t:'상대 <b>탱·힐 눕덱</b> — <b>'+tg+'</b>으로 회복·분배를 뚫는 카드'}); }
    }
    if(arch.pasv>=2){
      const tg = hasTag(['봉인','비반격','도발','기절']);
      if(tg){ archSum += 3.0; why.push({w:5.3, hot:1, arch:1, t:'상대 <b>반격·추가타</b> 의존 — <b>'+tg+'</b>으로 패시브를 끊는 카드'}); }
    }
    add('arch', Math.min(5.0, archSum));
  }

  /* ── v4.7 : 속성 상성 · 스킬/패시브 상호작용 ──
     전적 신호(실전 픽률·매치업·유사 덱)는 그대로 두고, 속성·패시브 상성만 더한다.
     · 역속성은 디버프·관통이 50% 확률로 빗나가므로 감점 폭을 우위보다 크게 둔다. */
  if(foe.length){
    let elSum=0, elGood=0, elBad=0, goodName='', badName='';
    foe.forEach(function(e, fi){
      const E=H[e]; if(!E) return;
      const k = REACT ? (CK[fi]!==undefined?CK[fi]:0.5) : 1;
      const d = elDiff(h.el, E.el);
      if(d>0){ elSum += 1.7*k; elGood++; if(!goodName) goodName=E.name+'('+elKo(E.el)+')'; }
      else if(d<0){ elSum -= 1.9*k; elBad++; if(!badName) badName=E.name+'('+elKo(E.el)+')'; }
    });
    add('el', Math.max(-5, Math.min(5, elSum)));
    if(elGood) why.push({w:3.2, elx:1, hot:elGood>=2?1:0, t:'<b>속성 우위</b> — 상대 '+esc(goodName)+' 등 '+elGood+'명에게 유리(적중·디버프 안정)'});
    if(elBad) why.push({w:0.7, t:'<b>역속성</b> '+elBad+'명('+esc(badName)+') — 빗나가면 디버프·관통이 무효, 주의'});

    let skSum=0, hitMsg='', goodMsg='';
    foe.forEach(function(e){
      const E=H[e]; if(!E) return;
      const myAo = skSkill(code,'ao');
      if(skHas(e,'a1')){
        if(myAo){ skSum -= 3.4; if(!hitMsg) hitMsg='상대 <b>'+esc(E.name)+'</b> 패시브가 광역 피격에 발동 — 내 <b>'+myAo+'스(광역)</b> 감점'; }
        else if(skSkill(code,'sn')){ skSum += 2.2; if(!goodMsg) goodMsg='상대 <b>'+esc(E.name)+'</b>의 광역 피격 패시브를 피하는 <b>단일 딜</b>'; }
        if(skSkill(code,'sl')) skSum += 1.4;
      }
      /* v4.27 : 병합 플래그(패시브 포함) 대신 '액티브 비타격'만 센다.
         19,438+8,787판에서 '내 비타격 액티브 vs 상대 비타격 반응' 구도는 56.8%(865판)로
         오히려 우위였다 — 셀린형 반응은 만능 감점이 아니다(전투 #92608453 검증). */
      if(skHas(e,'nn') && skSkill(code,'na')){ skSum -= 1.2;
        if(!hitMsg) hitMsg='상대 <b>'+esc(E.name)+'</b>'+josa(E.name,'이','가').slice(E.name.length)+' 비공격 스킬에 반응 — 내 <b>'+skSkillLabel(code,'na')+'</b> 비타격 사용 때만 발동(패시브는 해당 없음)'; }
      /* v4.30 : '상대 불사 해제 × 내 불사 의존'은 아래 전용 블록으로 옮겼다 —
         스킬 합산 상한(±6.5)에 묶여 -4.0밖에 되지 않아 어목디가 4픽 1순위로 남았다. */
      if(skHas(e,'ar') && (skHas(code,'rv')||skHas(code,'im'))){ skSum -= 2.8; if(!hitMsg) hitMsg='상대 <b>'+esc(E.name)+'</b>가 부활/불사를 차단(소멸·부활불가) — 부활 의존 위험'; }
      if((skHas(e,'im')||skHas(e,'rv')) && (skHas(code,'ai')||skHas(code,'ar'))){
        skSum += 3.2; if(!goodMsg) goodMsg='상대 <b>'+esc(E.name)+'</b> 불사/부활 — <b>'+(skHas(code,'ai')?'불사해제':'소멸')+'</b>로 차단';
      }
      if(skHas(e,'ds') && skHas(code,'pn')) skSum += 1.3;
    });
    add('skill', Math.max(-6.5, Math.min(6.5, skSum)));
    if(goodMsg) why.push({w:5.0, hot:1, sk:1, t:goodMsg});
    if(hitMsg) why.push({w: skSum<=-2.5 ? 3.0 : 1.2, hot: skSum<=-2.5 ? 1 : 0, warn:1, sk:1, t:hitMsg});
  }

  /* ══ v4.30 : 불사 의존 카드 × 상대 불사 해제(효저 무시) ══════════════
     2026-12-01 실레나 재발 방지 — 상대 3픽(밴가드) 이바나가 있는데
     4픽 1순위로 어둠의 목자 디에네가 떴다. 이바나 S2 '안식의 빛'은
     턴 시작마다 적 전체 불사를 해제(효저 무시)하므로 디에네의
     '불사 중 효저 200%·불사 중 확정 치명·생존'이 전부 깨진다.
     · 상대 3픽(밴가드)은 최종 밴으로 지울 수 없으니 감점을 풀가중한다.
     · 4·5픽은 내 조합을 보고 꺼내는 대응 카드 자리라 매치업을 더 본다.
     · 대상은 특정 영웅이 아니라 392명 전수 판정(immDep). */
  if(foe.length){
    const dep = immDep(code);
    if(dep > 0){
      let worst = null;
      foe.forEach(function(e, fi){
        if(!stripImmortal(e)) return;
        /* 밴가드(3픽)는 밴으로 못 지우니 풀가중, 그 외에도 한 번 불사가 끊기면
           카드의 몸통이 깨지므로 가중을 크게 둔다(0.9). */
        const kk = (fi === 2) ? 1.0 : 0.9;
        const pen = (4.2 + 7.0*dep) * kk;
        if(!worst || pen > worst.pen) worst = {code:e, pen:pen, guard:(fi===2)};
      });
      if(worst){
        add('imm', -worst.pen);
        /* 과거엔 '이 상대를 이긴 덱'의 표본이 어목디를 밀어올렸지만, 그 판들은
           불사가 살아 있던 판이다. 상대에 불사 해제가 깔린 지금 구도로는 옮길 수 없다. */
        const caseBefore = P['case'] || 0;
        if(caseBefore > 0){
          P['case'] = Math.round(caseBefore * (worst.guard ? 0.30 : 0.45) * 100) / 100;
          if(caseBefore >= 4) why.push({w:3.4, warn:1, case:1,
            t:'이 상대를 이긴 과거 덱은 <b>불사가 살아 있던 판</b> — 상대 '+esc(H[worst.code].name)+' 불사 해제 앞에서는 그대로 쓸 수 없습니다'});
        }
        why.push({w: 4.0 + worst.pen, warn:1, ctr:1,
          t:'상대 <b>'+esc(H[worst.code].name)+'</b>'+(worst.guard?'(3픽 밴가드)':'')+josa(H[worst.code].name,'이','가').slice(H[worst.code].name.length)
            +' <b>턴 시작마다 불사 해제</b>(효저 무시) — <b>'+esc(h.name)+'</b>의 불사 생존·불사 조건 효과가 성립하지 않습니다'
            +(worst.guard?' · 최종 밴으로도 못 지웁니다':'')});
      }
    }
  }

  /* ══ v4.41 : 전역 부활·불사 봉쇄(헤카테 등) × 내 부활 의존 ═══════════════
     2026-12-07 09:41 : 5픽에서 집행관 빌트레드(부활 패시브 의존)가 comp −2.42만 받고
     3위(22.0)에 남았고, 실제 4:4(헤카테 5픽·디에네 밴)에서도 −1.1로 끝나 47.9%로 졌다.
     불사 해제(immDep)는 전용 블록으로 크게 깎고 있는데, 전장 단위 '부활·불사 봉쇄'는
     조합 상성 델타(×2.2)에만 기대고 있어 부활 의존 카드가 거의 그대로 추천됐다.
     · 대상은 392명 전수 — revDep>0 (부활 스킬·사망 시 부활·신성한 약속 등)
     · 상대 봉쇄 강도 globalReviveBlock : 2.0(부활+불사 모두) / 1.4 / 1.0
     · 밴가드(3픽)는 최종 밴으로 못 지우니 풀가중, 나머지는 0.85 */
  if(foe.length){
    const dep = revDep(code);
    if(dep > 0){
      let worst = null;
      foe.forEach(function(e, fi){
        const gr = globalReviveBlock(e); if(!gr) return;
        const kk = (fi === 2) ? 1.0 : 0.85;
        const pen = (1.4 + 2.0*dep) * (gr >= 1.4 ? 1.25 : 1.0) * kk;
        if(!worst || pen > worst.pen) worst = {code:e, pen:pen, guard:(fi===2), gr:gr};
      });
      if(worst){
        add('revb', -worst.pen);
        /* '이 상대를 이긴 과거 덱' 중에는 부활이 살아 있던 판이 섞여 있다 — 그 근거를 깎는다 */
        const caseBefore = P['case'] || 0;
        if(caseBefore > 0){
          P['case'] = Math.round(caseBefore * (1 - 0.30*Math.min(1, dep)) * 100) / 100;
          if(caseBefore >= 4) why.push({w:3.2, warn:1, case:1,
            t:'이 상대를 이긴 과거 덱은 <b>부활이 살아 있던 판</b> — 상대 '+esc(H[worst.code].name)+' 부활 봉쇄 앞에서는 그대로 쓸 수 없습니다'});
        }
        why.push({w: 4.4 + worst.pen, warn:1, ctr:1,
          t:'상대 <b>'+esc(H[worst.code].name)+'</b>'+(worst.guard?'(3픽 밴가드)':'')
            +josa(H[worst.code].name,'이','가').slice(H[worst.code].name.length)
            +' <b>전장 부활·불사 봉쇄</b>(패시브) — <b>'+esc(h.name)+'</b>'+(dep>=1?'가':'(부활 의존도 '+dep+')가')
            +' 부활이 아예 발생하지 않습니다 · 부활 생존·부활 조건 효과가 전부 무효'});
      }
    }
  }

  /* ══ v4.32 : 조합 단위 치명 상성 + 상대가 앞으로 낼 카운터 각(노출 리스크) ══
     사용자 지시(2026-12-04) : "상대가 카운터 낼 것도 고려를 항상 해서 픽 추천해주고 조합도 항상 잘 고려해줘".
     2026-12-04 02:12 패배 : 상대 헤카테(전역 부활·불사 봉쇄)가 이미 나온 4픽에서
     부활 의존 기원의 라스가 1순위, 이후 빛속 2명을 유지한 채 방관자 화영(광속 추가피해·처치 시 소멸)까지 맞았습니다.
     · (a) 이 카드가 조합에 더해졌을 때 compMatchup() 이 얼마나 나빠지는가를 그대로 감점.
     · (b) 상대가 아직 픽이 남았고, 내 조합(이 카드 포함)이 노출한 축을 받아치는 카드가
          풀에 살아 있으면 실제 픽률로 기대 노출을 계산해 감점하고 경고를 답니다. */
  if(foe.length){
    const withMe = mineState().filter(function(c){ return c && c!==code; }).concat([code]);
    const compNow = compMatchup(withMe, foe);
    const compBefore = compMatchup(mineState().filter(function(c){ return c && c!==code; }), foe);
    /* v4.37 : '화력 공백'(dps)은 이 카드가 딜러냐로 갈리는 축이라 조합 상성 델타에서 빼고
       픽 단계의 dps 축에서 따로 계산한다(같은 감점을 두 번 주지 않는다).
       v4.41 : '전역 부활 봉쇄'(rev)도 위 전용 블록이 맡는다 — 여기서는 빼고 센다. */
    const dComp = (compNow.pen + (compNow.parts.dps||0) + (compNow.parts.role||0) + (compNow.parts.rev||0))
                - (compBefore.pen + (compBefore.parts.rev||0));   // 이 카드가 더한 위험만(parts 는 양수 크기)
    if(dComp < -0.2){
      add('comp', dComp*2.2);
      const m0 = (compNow.msgs||[]).filter(function(m){ return m.pen > 0 && m.kind !== 'dps'; })[0];
      why.push({w:5.2, warn:1, comp:1,
        t:'<b>조합 상성 감점</b> — '+(m0 ? m0.t : esc(h.name)+'까지 더하면 상대 조합 상성이 더 나빠집니다')});
    }
    /* (b) 노출 리스크 — 상대 남은 픽 수 */
    const exp = exposureRisk(code, mineState(), foe, opts.step);
    if(exp && exp.v < 0){
      add('exp2', exp.v);
      why.push({w:5.0, warn:1, exp:1, t:exp.t});
    }
  }
  // ── 3픽 = 밴가드 ──
  const st = opts.step;
  // ── v4.3 : 내 계정 실제 승률 보정 (VLSI, 표본 5판 이상) ──
  const psFit = (fitOn() && st && st.t==='pick' && st.s==='my') ? pStat(code) : null;
  if(psFit && psFit.n>=5 && psFit.wr!=null){
    const w8 = Math.min(1, psFit.n/16);
    const adj = 50 + (psFit.wr-50) * (psFit.n/(psFit.n+12));
    const b = Math.max(-5, Math.min(5, (adj-50)*0.75*w8));
    add('fit', b);
    if(b>=1.5) why.push({w:3.6, hot:1, fit:1, t:'내 전적 <b>'+fmtPct(psFit.wr)+'%</b> ('+psFit.n+'판) — 내 손에서 실제로 이기는 카드'});
    else if(b<=-1.5) why.push({w:1.2, fit:1, warn:1, t:'내 전적 저조 <b>'+fmtPct(psFit.wr)+'%</b> ('+psFit.n+'판) — 실제로 계속 지고 있는 함정 픽'});
    else if(psFit.n>=10) why.push({w:1.5, fit:1, t:'내 전적 '+fmtPct(psFit.wr)+'% ('+psFit.n+'판)'});
  }
  // ── v4.3 : 롤모델(VLSI형 레전드 고수) 고승률 동반 조합 ──
  let rmHit = false;
  if(fitOn() && st && st.t==='pick' && st.s==='my'){
    mineState().forEach(function(a){
      if(a===code) return;
      const q = rmCombo(code, a);
      if(q && q.n>=15 && q.wr>=60){
        add('fit', Math.min(4.0, (q.wr-50)*0.15) * Math.min(1, q.n/25));
        rmHit = true;
        why.push({w:6.2, hot:1, rm:1, t:'<b>롤모델 고수 추천</b> · '+esc(H[a].name)+josa(H[a].name,'과','와').slice(H[a].name.length)+' 동반 승률 <b>'+pc(q.wr)+'%</b> ('+q.n+'판)'});
      }
    });
    const ms2 = mineState().filter(function(x){ return x!==code; });
    let triHit = null;
    for(let i2=0;i2<ms2.length && !triHit;i2++){
      for(let j2=i2+1;j2<ms2.length && !triHit;j2++){
        const t3 = rmTriple(code, ms2[i2], ms2[j2]);
        if(t3 && t3.n>=8 && t3.wr>=65) triHit = {a:ms2[i2], b:ms2[j2], t:t3};
      }
    }
    if(triHit){
      add('fit', Math.min(2.8, (triHit.t.wr-50)*0.10));
      rmHit = true;
      why.push({w:6.4, hot:1, rm:1, t:'<b>롤모델 3인 조합</b> · '+esc(H[triHit.a].name)+'·'+esc(H[triHit.b].name)+'과 함께 승률 <b>'+pc(triHit.t.wr)+'%</b> ('+triHit.t.n+'판)'});
    }
  }
  /* v4.8 : 상대 주력 아티팩트 대응 — 상대가 실제로 끼는 아티팩트(타그헬·인도하는 빛·엘브리스·아우리우스 등)를
     깨는 카드에 가산. 화면에는 🏺 배지와 사유로 표시된다. */
  if(foe && foe.length){
    const artB=artPick(code, foe);
    if(artB && artB.v){ add('art', Math.min(2.2, artB.v)); why.push({w:3.8, hot:1, art:1, t:artB.msg}); }
  }
  /* ── v4.19 : 상대 기믹 벽 — 단일 지정 불가(아룬카 인왕서기) + 반격 벽 ──
     이 판에서 필요한 건 '1:1 승률이 좋은 카드'가 아니라 '실제로 벽을 뚫는 메인 딜러'다.
     봉인(패시브 차단)·바반격(반격 면역)·강화해제(보호막)·고정피해·관통 보유 딜러를 올리고,
     파훼 기믹이 없는 딜러는 광역 반격을 맞으므로 내린다.
     4~5픽에서는 '최종 밴 1명이 들어와도 파훼 메인 딜러가 2명 남는가'까지 본다. */
  const WALL = foe.length ? gimmickWall(foe) : null;
  if(WALL && st && st.t==='pick' && st.s==='my' && st.i>=2){
    const bp = bypassOf(code, foe);
    const isMain = mainFire(code);
    const isFireCard = !!fireOf(h);
    const late = st.i >= 3;
    const picks = (S.my||[]).filter(Boolean);
    const mainN = picks.filter(function(c){ return mainFire(c); }).length;
    const wpN = picks.filter(function(c){ return mainFire(c) && !!bypassOf(c, foe); }).length;
    const needMain = mainN < 2;                // 최종 밴 1명을 빼고도 메인 딜러 2명이 남는가
    const needW = wpN < 3;                     // 그 2명이 벽을 뚫는 딜러인가
    if(isMain && bp){
      const v = (WALL.lock ? 3.2 : 2.2) + (late ? 1.4 : 0.4) + (needMain ? 2.6 : 0) + (needW ? 1.2 : 0);
      add('wall', v);
      why.push({w:6.0+v, hot:1, wall:1,
        t:'<b>기믹 벽 파훼 메인 딜러</b> — '+(WALL.lock ? '인왕서기(단일 지정 불가)·' : '')
          + '반격 벽 앞에서 <b>'+bp+'</b> 기믹으로 딜이 들어갑니다'
          + (late&&needMain ? ' · 밴 1명 뒤에도 메인 딜러 '+(mainN+1)+'명 유지' : '')});
    } else if(isMain){
      add('wall', -((WALL.lock ? 3.4 : 2.4) + (late ? 1.4 : 0) + (needMain ? 1.6 : 0)));
      why.push({w:3.6, warn:1, wall:1,
        t:'파훼 기믹 없음 — '+(WALL.lock ? '아룬카가 살아 있는 동안 단일 점사가 막히고 ' : '')
          + '광역은 반격을 맞습니다(봉인·비반격·강화해제·관통 필요)'});
    } else if(isFireCard){
      /* 브루저·서포터 화력으로는 이 벽을 뚫지 못한다 — 지금은 메인 딜러가 필요 */
      if(needMain){
        add('wall', -2.8);
        why.push({w:3.4, warn:1, wall:1,
          t:'지금 필요한 건 <b>메인 딜러</b>입니다 — '+(WALL.lock ? '아룬카·' : '')+'반격 벽 앞에서 브루저·서포터 화력으로는 밴 뒤 딜이 남지 않습니다'});
      } else if(bp && needW){
        add('wall', 1.2);
        why.push({w:3.0, hot:1, wall:1, t:'<b>'+bp+'</b>로 '+(WALL.lock ? '아룬카 인왕서기' : '반격 벽')+'을 끄는 카드'});
      }
    } else if(bp && WALL.lock && needW){
      add('wall', 1.0);
      why.push({w:2.8, hot:1, wall:1,
        t:'<b>'+bp+'</b>로 아룬카 인왕서기(단일 지정 차단)를 끄는 카드 — 딜러의 점사 길을 엽니다'});
    }
  }
  // ── 4:4 화력(딜러/브루저) 확보 ──
  //  v4.13 : 4~5픽은 '최종 밴 1명이 딜러에 들어와도 남는 화력(worst)' 기준.
  //  탱·힐·서폿을 한 장 더 얹으면 밴 뒤 화력 1명으로 말라붙는 조합이 된다(에스텔 5픽 버그).
  const fst = fireStatus();
  const lateSc = !!(st && st.t==='pick' && st.s==='my' && st.i>=3);
  const needCnt = lateSc ? fst.deficitWorst : fst.deficit;
  let needFire = false;
  if(st && st.t==='pick' && st.s==='my' && st.i>=2 && needCnt>0){
    /* 4~5픽의 조합 균형은 메타 압축(MK) 밖에서 계산한다 — 압축되면 -14 감점이 -3으로 줄어
       탱커가 여전히 1~2순위에 남는다(사용자 5픽 에스텔 버그). */
    const FK = lateSc ? 'bal' : 'fire';
    const g = fireGrade(code);                    /* v4.41 : 캐리 딜 2 · 브루저 1 */
    if(g > 0){
      const base = lateSc ? 7.4 : (REACT?5.5:8.0);
      const full = base + (lateSc?2.4:1.8)*Math.min(2, needCnt);
      /* v4.41 : 브루저는 '딜러 확보'가 아니라 화력 보조(0.5점) — 4:4 화력 공백 판정과 같은 척도.
         살로메(브루저)가 bal +9.8로 엘비라(캐리 딜)를 제치던 2026-12-07 09:41 판 교정. */
      if(g === 2){
        needFire = true;
        add(FK, full);
        why.push({w: lateSc?5.6:4.4, hot:1, fire:1,
          t:'<b>딜러 확보</b> — '+(lateSc
            ? '최종 밴 1명이 내 딜러에게 들어와도 화력이 남아야 합니다 (지금 확실한 화력 <b>'+fst.worst+'점</b>/2)'
            : '1픽이 밴당해도 화력을 유지하려면 딜러/브루저가 한 명 더 필요합니다')});
      } else {
        add(FK, full*0.5);
        why.push({w: lateSc?3.4:2.6, fire:1,
          t:'<b>브루저 화력 보조</b> — 캐리 딜(누커·딜러)은 아니지만 4:4 화력에 0.5점을 보탭니다'
            + ' (지금 화력 <b>'+fst.worst+'점</b>/2 · 캐리 딜이 '+fst.carry+'명이라 딜러 자리는 따로 남습니다)'});
      }
    } else if(roleOf(h)==='탱' || roleOf(h)==='힐'){
      /* 이미 탱·힐이 2명 이상인데 화력이 1명뿐이면 한 장 더 얹는 건 조합을 버리는 선택 */
      const supN = mine.filter(function(c){ const r=roleOf(H[c]); return r==='탱'||r==='힐'; }).length;
      add(FK, lateSc ? (-9.0 - 2.5*supN) : (REACT?-3.5:-6.0));
      why.push({w: lateSc?3.2:0.6, warn: lateSc?1:0,
        t: lateSc
          ? '<b>탱·힐·서폿 추가는 손해</b> — 확실한 화력이 <b>'+fst.worst+'점</b>/2뿐입니다. 최종 밴 1명이 들어오면 캐리 딜 1명으로 말라붙습니다 (탱·힐 이미 '+supN+'명)'
          : '지금은 탱·서폿보다 <b>딜러/브루저</b>가 급합니다'});
    } else {
      add(FK, lateSc ? -3.0 : (REACT?-1.5:-2.5));
      why.push({w:0.6, t:'지금은 탱·서폿보다 <b>딜러/브루저</b>가 급합니다'});
    }
  }
  /* ── v4.13 : 4~5픽 — 최종 밴 뒤 '0명이 되는 축'을 메운다 ──
     ① 유일한 딜러가 밴당하면 화력 0 → 딜러 필요(위 fire 블록과 함께 작동)
     ② 유일한 힐·해제(케어)가 밴당하면 케어 0 → 해제·회복 카드 필요
     사용자 2번 판: 4픽 디에네가 밴 → 힐·해제 0명 → 하르세티+미폴+비브리스에 말림. */
  if(st && st.t==='pick' && st.s==='my' && st.i>=3){
    const ax = myAxisRisk();
    if(ax.careRisk){
      if(isCareCard(h)){
        add('axis', ax.careZero ? 7.0 : 6.0);
        why.push({w:5.4, hot:1, axis:1,
          t:'<b>힐·해제 케어 확보</b> — '+(ax.careZero
            ? '내 조합에 케어(회복·해제)가 0명입니다. 하르세티·미폴처럼 계속 갉는 상대엔 케어 없이 말립니다'
            : '내 유일한 케어 '+esc(ax.careName)+'가 최종 밴당하면 케어 0명이 됩니다')});
      } else if(roleOf(h)==='딜러' || roleOf(h)==='탱') {
        add('axis', -1.4);
      }
    }
  }
  /* ── v4.24 : 4·5픽 단독 선턴 카운터 — 상대 최종 밴이 지우면 오프너가 풀린다 ──
     상대 3픽(밴가드)이나 이미 뽑힌 상대 오프너를 막는 카드가 '선턴을 잡는 이 카드' 하나뿐이면,
     4·5픽은 최종 밴 면제가 아니라 상대가 이 한 장을 지우고 오프너를 살린다.
     내 3픽(밴가드)·다른 픽이 이미 선턴을 잡고 있으면(동반 위협) 감점하지 않는다. */
  if(st && st.t==='pick' && st.s==='my' && st.i>=3 && foe.length && turnAnchor(code) >= TURN_SOLO){
    const foes = foe.filter(function(c){ return c !== S.oppBan; });
    const oi = oppOpenerInfo(foes);
    const mates = mine.filter(function(c){ return c && c !== code; });
    const mateTurn = mates.some(function(c){ return turnAnchor(c) >= TURN_SOLO; });
    if(oi.any && !mateTurn){
      const g = oi.guard;
      const nm = g ? H[g].name : (oi.list[0] ? H[oi.list[0]].name : '상대 오프너');
      const pen = 4.2 + (g ? 1.2 : 0);
      add('banrisk', -pen);
      why.push({w:7.6, warn:1, banrisk:1,
        t:'<b>최종 밴 위험</b> — 상대 '+(g?'3픽 밴가드 ':'')+'<b>'+esc(nm)+'</b>를 막는 선턴 카드가 내 팀에 이 카드뿐입니다. '
          + '4·5픽은 <b>밴 면제가 아니라</b> 상대가 최종 밴으로 지우면 오프너가 그대로 풀립니다 — '
          + '정화·봉인·피해분배처럼 밴 뒤에도 남는 대응을 함께 확보하세요'});
    }
  }
  // ── v4.3 : 3픽(밴가드) — 내 에이스 딜러 보호 ──
  let isAce = false;
  if(st && st.t==='pick' && st.s==='my' && st.i===2){
    const ace = aceInfo(code);
    if(ace){
      isAce = !!ace.top;
      /* v4.13 : 3픽(밴가드)은 상대 최종 밴에서 지켜지는 자리 — 내가 실제로 이기는 에이스 가치를 더 준다 */
      /* v4.14 : 밴가드 가치는 '이 자리에서 실제로 쓰는 카드'일 때만 — 3픽에 거의 안 나오는 카드(프리렌 0.33%)는 0 */
      const aceKeep = (st.i===2 && po) ? (po.rank<=30 ? Math.max(0.6, Math.min(1, 0.6+0.4*Math.min(1, po.share/0.05))) : 0) : 1;
      add('ace', ace.bonus * (st && st.i===2 ? 1.5 : 1) * aceKeep);
      /* 3픽은 상대 최종 밴에서 지켜지는 자리 — 내가 실제로 이기는 에이스가 이 자리에서도 쓰이면 한 번 더 */
      if(st.i===2 && ace.top && po && po.rank<=30) add('ace', 3.5);
      why.push({w:5.4, gold:1, ace:ace.top?1:0, fire:ace.fire?1:0,
        t:'<b>3픽 밴가드</b> — 상대 최종 밴에서 지켜지는 자리, 내 '+(ace.fire?'핵심 딜러':'에이스')+' <b>'+h.name+'</b> 보호 픽'+(ace.why?' ('+ace.why+')':'')});
    }
  }

  if(st && st.t==='pick' && st.i===2){
    add('role', 2);
    why.push({w:1.5, gold:1, t:'<b>3픽 = 밴가드</b> — 상대 최종 밴에서 지켜집니다'});
  }
  // ── 역할 밸런스 ──
  const roles = mine.map(x=>roleOf(H[x]));
  const need = [];
  if(st && st.t==='pick'){
    if(roles.filter(r=>r==='오프너').length===0 && st.i>=1) need.push('오프너');
    if(roles.filter(r=>r==='힐').length===0 && st.i>=1) need.push('힐');
    if(roles.filter(r=>r==='탱').length===0 && st.i>=1) need.push('탱');
    if(roles.filter(r=>r==='딜러').length<2) need.push('딜러');
  }
  const myRole = roleOf(h);
  if(need.indexOf(myRole)>=0){ add('role', 2.4); why.push({w:1.9, t:'내 조합에 없는 <b>'+roleLabel(myRole)+'</b> 축 보강'}); }
  /* v4.12 : 4:4 위치 시너지 + 상대 조건 대응 — 내가 뽑은 카드의 전열/후열 조건을 받아먹는가 */
  if(st && st.t==='pick' && st.s==='my' && mine.length){
    const fs = theoryScale(code, foe);
    /* v4.13 : 3픽(밴가드)에서도 상대 조건 대응을 켠다(가중 0.65).
       기존에는 guardW=0 으로 꺼 둬서, 상대가 노토스·하르세티·아룬카를 뽑아도
       3픽 추천이 상대와 무관하게 고정됐다(사용자 지적). */
    const guardW = (st.i===2 ? 0.65 : 1);
    const ff = formationFit(code, mine, foe);
    if(ff && ff.v){
      const fv = ff.v < 0 ? ff.v*guardW : Math.min(2.6, ff.v * (0.55 + 0.45*fs)) * guardW;
      add('form', fv);
      why.push({w:fv<0?ff.w:1.0+fv, hot:(fv>=1.8||fv<0)?1:0, form:1, warn:fv<0?1:0, t:ff.t});
    }
    const cp = condPick(code, mine, foe);
    if(cp && cp.v){
      add('cond', cp.v * guardW * (EARLY ? 1.4 : 1));
      why.push({w:cp.w, hot:(cp.v>=2.4||cp.warn)?1:0, cond:1, warn:cp.warn?1:0, t:cp.t});
    }
  }

  // ── 선픽 노출도 (v4.10 : 카운터가 3→8명이 되어 3명 기준으로 환산해 임계값을 유지) ──
  if(st && st.t==='pick' && st.i<=1){
    const expRaw = topCounters(code);
    const exposed = Math.round(expRaw*3/8);
    if(exposed<=6){ add('exp', 1.6); why.push({w:1.5, t:'선픽 안전 — 상위권이 지목한 카운터 '+expRaw+'명'}); }
    else if(exposed>=11){ add('exp', -1.6); why.push({w:-1.1, t:'카운터 노출 '+expRaw+'명 — 초반 픽은 위험'}); }
  }
  /* ── v4.40 : 슬롯 역할 적합도 · 최종 밴 내성 ────────────────────────── */
  if(st && st.t==='pick' && st.s==='my'){
    const sf = slotRoleFit(code, idx);
    if(sf){ add('slotfit', sf.v); why.push({w:6.6, warn:1, slotfit:1, t:sf.t}); }
    const br = banResilience(code);
    if(br){ add('bres', br.v); why.push({w:5.8, warn:1, bres:1, t:br.t}); }
  }
  if(h.note) why.push({w:1.2, note:1, t:h.note});
  /* v4.6 : 고정 기본점 압축 — 상위 30~40명 기본점 차이를 6~10점대로 모은다(순서는 유지).
     2~5픽+상대 픽이 있는 국면에서만 적용하고, 1픽은 기존 스케일을 그대로 쓴다. */
  const metaSc = REACT ? 16*Math.pow(Math.max(0, meta)/30, 0.55) : meta;
  /* ── v4.16 : '이긴 덱' 우선 집계 ──
     상대 픽이 있는 국면(CF)에서는 case 점수가 결론을 만들고, 나머지 지표는
     가중치를 낮춰 합산한 뒤 tanh 로 압축한다(±8) — 1:1 매치업·카운터·픽순은
     동점·표본 부족을 가르는 보조 지표로만 작용한다.
     단, 4:4 밸런스(딜러/케어)와 안티 시너지처럼 '조합을 버리는' 감점은 압축 없이 그대로 둔다. */
  const CF = !!(cs && step && step.t==='pick' && step.s==='my');
  if(CF){
    const WP = {'base':0.30,'order':0.26,'slot':0.40,'patch':0.45,'fire':0.45,
                'counter':0.34,'mu':0.36,'pair':0.42,'arch':0.36,'el':0.38,'skill':0.38,
                'syn':0.50,'syn2':0.50,'preban':0.52,'plan':0.45,'oppNx':0.36,'deny':0.50,
                'dbl':0.42,'banv':0.38,'fit':0.50,'exp':0.50,'art':0.50,'cond':0.50,'form':0.50,
                'role':0.50,'ace':0.18};
    let light = 0, hard = 0, lightT = 0, hardT = 0;
    Object.keys(P).forEach(function(k){
      const v = P[k]; if(!v || k==='case') return;
      const theo = !!THEO_K[k];
      if(k==='fire' || k==='bal' || k==='axis' || k==='anti' || k==='weak' || k==='hars' || k==='wall' || k==='banrisk' || k==='imm' || k==='revb' || k==='comp' || k==='exp2' || k==='elv' || k==='dot' || k==='dps' || k==='hgt' || k==='fz' || k==='brf' || k==='bres' || k==='slotfit'){
        const hv = (v < 0) ? v : v*0.55;             // 밸런스·안티 시너지·불사 해제·조합 상성(v4.32) 감점은 그대로
        hard += hv;
        if(theo && hv > 0) hardT += hv;
        return;
      }
      const _w = ((WP[k]!==undefined) ? WP[k] : 0.45);
      light += _w * v;
      if(theo) lightT += _w * v;
    });
    const CAP = 8.0;
    const lightS = CAP*Math.tanh(light/CAP);
    sc = (P['case']||0) + lightS + hard;
    if(wpV) P['wp'] = Math.round(wpV*100)/100;   // v4.22 : 완성 승률 축(압축 밖)
    sc += wpV;
    /* v4.23 : 표본이 얇을수록 스킬·수치 축을 압축 밖에서 직접 더한다 */
    const skxAdd = skxV * (0.15 + 1.75*caseThin);
    sc += skxAdd;
    /* v4.16 : 이 자리(1~5픽) 실전 비중이 극히 낮은 카드의 안전장치 */
    if(po && po.tot>=200 && po.share<0.03 && idx!==po.bestSlot) sc -= 3.0;
    /* ── v4.40 : 표본 게이트 — 이론 보정이 실제로 더한 점수에 상한 ──
       tanh는 단조함수라, '이론 축을 뺀 light'와의 차이 = 이론 보정의 순기여분이다.
       여기에 hard 버킷의 양수 기여·압축 밖 skx 기여를 더해, 표본 상한을 넘는 만큼만 깎는다. */
    {
      const evN = dataEvidence(code);
      const tcap = theoryCap(evN);
      if(tcap !== Infinity){
        const theoFinal = (lightS - CAP*Math.tanh((light - lightT)/CAP))
                        + hardT + Math.max(0, skxAdd);
        if(theoFinal > tcap){
          const cut = theoFinal - tcap;
          sc -= cut;
          P.bcap = -Math.round(cut*100)/100;
          P.theo = Math.round(theoFinal*100)/100;
          P.evn = evN;
          why.push({w:6.8, warn:1, bcap:1,
            t:'<b>표본 게이트</b> — 실전 <b>'+evN+'픽</b>뿐인 카드입니다. 태그·역할·시너지 보정이 '
              + '<b>+'+Math.round(theoFinal*10)/10+'점</b>인데, 표본 '+evN+'픽에 허용되는 상한은 '
              + '<b>+'+Math.round(tcap*10)/10+'점</b>이라 '+Math.round(cut*10)/10+'점을 깎았습니다'
              + ' (스킬·수치 판단은 유지, 1순위 제한)'});
        } else if(opts.dbg){ P.theo = Math.round(theoFinal*100)/100; P.evn = evN; }
      } else if(opts.dbg){ P.evn = evN; }
    }
    if(opts.dbg){ P.metaRaw = Math.round(meta*100)/100; P.metaSc = Math.round(metaSc*100)/100;
                  P.lightS = Math.round(lightS*100)/100; P.hardK = Math.round(hard*100)/100; }
  } else {
    sc += metaSc + wpV + skxV * (0.30 + 0.75*caseThin);
    /* v4.40 : 1픽(상대 픽 없음)도 같은 표본 게이트를 적용한다.
       이 국면은 압축(tanh)이 없어 점수 스케일이 2배 이상 크므로 상한을 ×2.2로 환산한다. */
    {
      const evN = dataEvidence(code);
      const tcap = theoryCap(evN) * 2.2;
      if(tcap !== Infinity && evN < 600){
        let th1 = 0;
        Object.keys(P).forEach(function(k){
          const v = P[k]; if(!v || !THEO_K[k] || v <= 0) return;
          if(k==='case'||k==='bcap') return;
          th1 += v;
        });
        const skxAdd1 = Math.max(0, skxV * (0.30 + 0.75*caseThin));
        const theoFinal1 = th1 + skxAdd1;
        if(theoFinal1 > tcap){
          const cut = theoFinal1 - tcap;
          sc -= cut;
          P.bcap = -Math.round(cut*100)/100; P.theo = Math.round(theoFinal1*100)/100; P.evn = evN;
          why.push({w:6.8, warn:1, bcap:1,
            t:'<b>표본 게이트</b> — 실전 <b>'+evN+'픽</b>뿐인 카드입니다. 태그·역할·시너지 보정이 '
              + '<b>+'+Math.round(theoFinal1*10)/10+'점</b>이라 표본 상한(+'+Math.round(tcap*10)/10+'점)까지만 반영했습니다'});
        } else if(opts.dbg){ P.theo = Math.round(theoFinal1*100)/100; P.evn = evN; }
      } else if(opts.dbg){ P.evn = evN; }
    }
    if(opts.dbg){ P.metaRaw = Math.round(meta*100)/100; P.metaSc = Math.round(metaSc*100)/100; }
  }
  /* v4.13 : 학습 근거 줄 — '왜 이 픽인지' 스킬·패시브·전적을 카드에 그대로 보여준다 */
  const basis = (opts.noBasis ? '' : pickBasis(code, mine, foe));
  return {code:code, sc:sc, wp:wpV, skx:skxV, thin:caseThin, why:sortWhy(why), needFire:needFire, ace:isAce, rm:rmHit, basis:basis,
          ord: po ? {on:po.on, pct:po.pct, wr:po.wr, rank:po.rank, share:po.share, bestSlot:po.bestSlot, mode:po.mode} : null,
          caseN:(cs && cs.cnt[code]) ? cs.n : 0,
          caseM:(cs && cs.cntRaw[code]) ? cs.cntRaw[code] : 0, parts:P};
}
function sortWhy(list){
  // 중요도 순 정렬 — 화면 카드에서는 앞 3개만 보여준다.
  // v4.12 : '이 카드는 상대 조건에 무력화' 경고는 항상 맨 위에 남긴다.
  return list.slice().sort((a,b)=>(b.warn?1:0)-(a.warn?1:0) || (b.hot?1:0)-(a.hot?1:0) || (b.gold?1:0)-(a.gold?1:0) || (b.w||0)-(a.w||0)).slice(0,8);
}
function roleLabel(r){ return {힐:'힐러·서포터',오프너:'오프너',탱:'탱커',디버퍼:'디버퍼',딜러:'딜러',브루저:'브루저'}[r]||r; }
function roleShort(r){ return {힐:'힐',오프너:'오프너',탱:'탱',디버퍼:'디버퍼',딜러:'딜러',브루저:'브루저'}[r]||r; }
let TOP40=null;
function topCounters(code){
  if(!TOP40) TOP40 = LIST.slice(0,45).map(h=>h.code);
  let n=0;
  TOP40.forEach(function(c){ if(c!==code && H[c].ctr.indexOf(code)>=0) n++; });
  return n;
}
