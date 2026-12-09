/* ---------------- actions ---------------- */
let toastT=null;
function toast(msg){
  const t=$('toast'); t.textContent=msg; t.classList.add('show');
  clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('show'), 2400);
}
function snapshot(){
  HIST.push(JSON.stringify({myPre:S.myPre,oppPre:S.oppPre,my:S.my,opp:S.opp,myBan:S.myBan,oppBan:S.oppBan,first:S.first,noOppBan:S.noOppBan}));
  if(HIST.length>60) HIST.shift();
}
function undo(){
  HISTVIEW=null;
  if(!HIST.length) return toast('되돌릴 단계가 없습니다');
  const st=JSON.parse(HIST.pop());
  S.myPre=st.myPre; S.oppPre=st.oppPre; S.my=st.my; S.opp=st.opp; S.myBan=st.myBan; S.oppBan=st.oppBan; S.first=st.first; S.noOppBan=!!st.noOppBan;
  ACTIVE=null; renderAll(); save();
}
function reset(){
  HISTVIEW=null;
  snapshot();
  const miss=S.missing, first=S.first, owned=S.owned, ownMode=S.ownMode;
  S=fresh(); S.missing=miss; S.first=first; S.owned=owned; S.ownMode=ownMode;
  rebuildMissing();
  ACTIVE=null; clearDraft(); renderAll(); save(); toast('새 밴픽을 시작합니다');
}
/* v4.5.3 : 방금 넣은 자리와 다음 단계를 한 줄로 보여준다 */
function slotLabel(st){
  if(!st) return '—';
  if(st.t==='pre')  return (st.s==='my'?'내':'상대')+' 프리밴 '+(st.i+1);
  if(st.t==='pick') return (st.s==='my'?'내 ':'상대 ')+(st.i+1)+'픽'+(st.i===2?'(🛡️ 밴가드)':'');
  return (st.s==='my'?'내 ':'상대 ')+'최종 밴';
}
function appliedToast(a, name){
  const nx=nextStep();
  toast('✓ ['+slotLabel(a)+'] '+name+' 입력'+(nx?' → 다음: '+slotLabel(nx):' → 4:4 완료'));
}
function applyCode(code, silent){
  if(HISTVIEW){ toast('복기 중입니다 — [현재로 돌아가기]를 누른 뒤 영웅을 고르세요'); return false; }
  const a=activeStep();
  if(!a){ toast('밴픽이 끝났습니다 — 초기화하거나 되돌리기를 눌러주세요'); return false; }
  const h=H[code];
  if(!h) return false;
  if(a.t==='ban'){
    if(a.s==='my'){
      const idx=S.opp.indexOf(code);
      if(idx<0){ toast('최종 밴은 상대 픽에서 골라야 합니다'); return false; }
      if(idx===2){ toast('3픽은 밴가드 — 최종 밴할 수 없습니다'); return false; }
      snapshot(); S.myBan=code; ACTIVE=null;
      save(); renderAll();
      if(!silent) appliedToast(a, h.name);
      return true;
    } else {
      const idx=S.my.indexOf(code);
      if(idx<0){ toast('상대가 밴한 내 영웅을 골라주세요'); return false; }
      if(idx===2){ toast('내 3픽은 밴가드 — 밴될 수 없습니다'); return false; }
      snapshot(); S.oppBan=code; ACTIVE=null;
      save(); renderAll();
      if(!silent) appliedToast(a, h.name);
      return true;
    }
  }
  const blocked=blockedForStep(a);
  if(blocked[code]){
    toast(a.t==='pre' ? '같은 팀 프리밴 두 칸에는 같은 영웅을 넣을 수 없습니다 (상대 프리밴과는 겹칠 수 있음)' : '이미 프리밴·픽에 들어간 영웅입니다');
    return false;
  }
  snapshot(); slotSet(a,code); ACTIVE=null;
  save(); renderAll();
  if(!silent){ appliedToast(a, h.name); ensureActiveVisible(); }
  return true;
}
function clearSlot(st){
  if(!st) return;
  if(slotGet(st)){
    snapshot(); slotSet(st,null);
    if(st.t==='ban'){ if(st.s==='my') S.myBan=null; else S.oppBan=null; }
    if(HISTVIEW && sameStep(HISTVIEW, st)) HISTVIEW=null;
    ACTIVE=null; renderAll(); save();
  }
}
function setActive(st){
  HISTVIEW=null;                // v4.11 : 편집 모드로 들어가면 복기 화면은 닫는다
  ACTIVE=st;
  saveDraft();
  renderBoard(); renderRecs(); renderStrip(); renderGrid();
}

/* ---------------- v4.11 : 채워진 슬롯 클릭 = 당시 추천 복기 ---------------- */
function openHist(st){
  if(!st || !slotGet(st)) return false;
  HISTVIEW={t:st.t, s:st.s, i:(st.i||0)};
  ACTIVE=null;
  document.body.classList.add('histmode');
  renderAll();
  const rl=$('recList'); if(rl) rl.scrollTop=0;
  if(isNarrow()) setTab('rec');
  return true;
}
function exitHist(toBoard){
  if(!HISTVIEW) return;
  HISTVIEW=null;
  document.body.classList.remove('histmode');
  const bar=$('histBar'); if(bar){ bar.style.display='none'; bar.innerHTML=''; }
  renderAll();
  if(toBoard && isNarrow()) setTab('board');
}
function slotOfCode(code, except){
  if(!code) return null;
  const all=steps();
  for(let k=0;k<all.length;k++){
    const st=all[k];
    if(except && sameStep(st,except)) continue;
    if(slotGet(st)===code) return st;
  }
  return null;
}
function histApply(code){
  const st=HISTVIEW;
  if(!st) return false;
  if(!H[code]) return false;
  const cur=slotGet(st);
  if(code===cur){ toast('이미 이 자리에 있는 영웅입니다'); return false; }
  const clash=slotOfCode(code, st);
  if(clash){ toast(H[code].name+' — 이미 ['+slotLabel(clash)+']에 있습니다. 그 자리를 ✕로 비운 뒤 교체하세요'); return false; }
  if(st.t==='ban'){
    const idx=(st.s==='my'?S.opp:S.my).indexOf(code);
    if(idx<0 || idx===2){ toast('최종 밴으로 쓸 수 없는 카드입니다'); return false; }
  }
  const label=slotLabel(st), before=cur?H[cur].name:'빈 칸';
  snapshot();
  slotSet(st, code);
  HISTVIEW=null;
  document.body.classList.remove('histmode');
  const bar=$('histBar'); if(bar){ bar.style.display='none'; bar.innerHTML=''; }
  save(); renderAll();
  if(isNarrow()) setTab('board');
  toast('✓ ['+label+'] '+before+' → '+H[code].name+' 교체 (되돌리기 가능)');
  return true;
}


/* ---------------- 실시간 메타 ---------------- */
function topBy(key, n, minPick){
  // 표본이 지나치게 적은 영웅(픽률 0%대)의 밴률·승률은 목록에서 제외
  return LIST.filter(function(h){ return h.pick>=minPick; })
    .sort(function(a,b){ return key==='ban'? b.ban-a.ban : key==='win'? b.win-a.win : b.pick-a.pick; })
    .slice(0,n);
}
function comboPairs(){
  // 공식 '함께 사용된 영웅' + 두 영웅의 통합 승률로 고승률 축 계산
  const top = LIST.slice(0,60).map(h=>h.code);
  const set = {};
  LIST.slice(0,120).forEach(function(h){
    h.ctr.forEach(function(){});
    h.syn.forEach(function(o){
      if(!H[o]) return;
      const a=h.code, b=o;
      const key = a<b? a+'|'+b : b+'|'+a;
      set[key]=(set[key]||0)+1;
    });
  });
  const arr=Object.keys(set).map(function(k){
    const p=k.split('|'); const A=H[p[0]], B=H[p[1]];
    if(!A||!B) return null;
    const wr=(A.win*Math.min(1,A.pick/6)+B.win*Math.min(1,B.pick/6))/Math.max(0.01,(Math.min(1,A.pick/6)+Math.min(1,B.pick/6)));
    const score = wr*1.0 + Math.min(12,set[k])*0.6 + (A.rank+B.rank<40?1.2:0);
    return {a:A,b:B,wr:wr,n:set[k],score:score};
  }).filter(Boolean);
  arr.sort(function(x,y){ return y.score-x.score; });
  const seen={}, out=[];
  for(const c of arr){
    const k1=c.a.code, k2=c.b.code;
    if(seen[k1]||seen[k2]) continue;
    seen[k1]=1; seen[k2]=1; out.push(c);
    if(out.length>=6) break;
  }
  return out;
}
/* ---------------- 📊 실전 매치 통계 (v4) ---------------- */
function matchMetaHTML(){
  if(!MS) return '<div class="sub" style="padding:10px">실전 매치 데이터가 없습니다 — epic7_rta_refresh.py --matches 로 수집하세요.</div>';
  const have = LIST.filter(h=>h.m && h.m.pun>=120);
  const wins = have.slice().sort((a,b)=> (b.m.puw/b.m.pun)-(a.m.puw/a.m.pun)).slice(0,8);
  const pairs = (MATCH.pair||[]).filter(p=>p[2]>=60).slice().sort((a,b)=> b[3]-a[3] || b[2]-a[2]).slice(0,8);
  const preP = (MATCH.pre&&MATCH.pre.pair||[]).slice(0,8);
  const bans = have.filter(h=>h.m.bn>=80).sort((a,b)=> (a.m.bnw/a.m.bn)-(b.m.bnw/b.m.bn)).slice(0,8);
  function nm(c){ return H[c]?H[c].name:c; }
  function col(title, arr, val){
    return '<div class="mcol"><h4>'+title+'</h4><ol>'+arr.map(function(h,i){
      return '<li><i>'+(i+1)+'</i><span class="n">'+esc(h.name)+'</span><b>'+val(h)+'</b></li>';
    }).join('')+'</ol></div>';
  }
  const seasonTxt = Object.keys(MS.seasons||{}).map(k=>k.replace('pvp_rta_','')+' '+MS.seasons[k]+'판').join(' · ');
  return '<div style="border-top:1px solid #1e2c44;margin-top:10px;padding-top:9px">'
    + '<div class="phead" style="border:0;padding:0 0 6px"><h2>🏆 실전 매치 통계</h2>'
    +   '<span class="sub">실제 전투 기록 '+MS.matches.toLocaleString()+'판 · 랭커 '+MS.players+'명</span></div>'
    + '<div class="anRow" style="grid-template-columns:78px 1fr"><b>수집</b><div class="v">'
    +   '<b>'+MS.matches.toLocaleString()+'판</b> (원본 '+MS.raw.toLocaleString()+'판) · '+MS.dateMin+' ~ '+MS.dateMax
    +   ' · '+esc(seasonTxt)+'<br><span style="color:#8fa3c2">출처: '+esc(MS.source)+' · 갱신 '+esc(MS.built)
    +   ' · 표본 '+MS.minN+'판 이상만 계산에 사용</span></div></div>'
    + '<div class="mtab">'
    +   col('실전 생존픽 승률 TOP 8', wins, h=>pc(100*h.m.puw/h.m.pun)+'%')
    +   col('후밴 손익 TOP 8 (상대 승률 낮은 순)', bans, h=>pc(100*h.m.bnw/h.m.bn)+'%')
    + '</div>'
    + '<div class="phead" style="border:0;padding:10px 0 6px"><h2>실전 고승률 2인 조합</h2><span class="sub">같은 팀에서 실제로 함께 이긴 조합 (60판 이상)</span></div>'
    + '<div class="combo">'+pairs.map(function(p){
        return '<div class="c"><div><div class="pair">'+esc(nm(p[0]))+' <em>+</em> '+esc(nm(p[1]))+'</div>'
          + '<div class="why">실제 동반 출전 '+p[2]+'판</div></div><div class="sc">승률 '+pc(p[3])+'%</div></div>';
      }).join('')+'</div>'
    + '<div class="phead" style="border:0;padding:10px 0 6px"><h2>랭커 최다 프리밴 페어</h2><span class="sub">v4.5.4 — 선픽 팀 / 후픽 팀을 나눠 집계한 2인 조합</span></div>'
    + ['first','second'].map(function(k){
        const rows=((MATCH.pre[k]||{}).pair||[]).slice(0,5);
        const lab=(k==='first'?'선픽':'후픽');
        return '<div class="phead" style="border:0;padding:6px 0 3px"><h4 style="font-size:11px">'+lab+' 팀 TOP 5</h4>'
          + '<span class="sub">'+(k==='first'?'내가 선픽일 때 추천에 반영':'내가 후픽일 때 추천에 반영')+'</span></div>'
          + '<div class="combo">'+rows.map(function(p){
              return '<div class="c"><div><div class="pair">'+esc(nm(p[0]))+' <em>+</em> '+esc(nm(p[1]))+'</div>'
                + '<div class="why">'+lab+' 프리밴 '+p[2].toLocaleString()+'회 · '+lab+' 팀 프리밴율 '+pc(((MATCH.pre[k].hero||{})[p[0]]||0))+'% / '+pc(((MATCH.pre[k].hero||{})[p[1]]||0))+'%</div></div>'
                + '<div class="sc">'+(p[2]>=1000?'고정 밴':'주요 밴')+'</div></div>';
            }).join('')+'</div>';
      }).join('')
    + '<div class="anRow" style="grid-template-columns:78px 1fr"><b>해석</b><div class="v" style="font-size:10.5px;line-height:1.6;color:#9aabc9">'
    +   '실전 승률은 <b>출전한 4명</b> 기준(후밴된 영웅 제외). 후밴 손익은 그 영웅이 잘린 팀의 승률 — 낮을수록 밴 가치가 큽니다. 3픽(밴가드)은 실제 기록에서도 후밴 0건으로 확인되었습니다.</div></div>'
    + '</div>';
}
/* ---------------- v4.3+ : 메타 모달 — VLSI형 레전드 롤모델 ---------------- */
function roleModelHTML(){
  if(!roleModel || !roleModel.models) return '';
  const ms = roleModel.models || [];
  const nm = function(c){ return H[c] ? H[c].name : c; };
  const gname = {legend:'레전드', emperor:'엠퍼러', warlord:'워로드', challenger:'챌린저', champion:'챔피언', master:'마스터'};
  const eqTxt = function(eq){
    const sn = (MATCH && MATCH.setn) ? MATCH.setn : {};
    return (eq||[]).map(function(k){ return sn[k]||k; }).join('+');
  };
  const artTxt = function(a){
    const an = (MATCH && MATCH.artn) ? MATCH.artn : {};
    return a ? (an[a]||a) : '';
  };
  const rows = ms.map(function(m){
    const g = (m.grades||[])[0] || '';
    const g2 = (m.grades||[])[1] || '';
    return '<div class="rmRow"><div class="rmTop"><b>'+esc(m.nick)+'</b>'
      + '<span class="rmTag'+(m.wr>=65?' hi':'')+'">'+(gname[g]||g)+(g2?'·'+(gname[g2]||g2):'')+'</span>'
      + '<span class="sub">'+(m.world||'').replace('world_','')+' · '+m.games+'판 '+fmtPct(m.wr)+'% · 유사도 '+m.sim+'</span></div>'
      + '<div class="rmShare">공유 영웅 '+(m.shared||[]).slice(0,5).map(function(x){ return esc(x[1]); }).join(' · ')+'</div>'
      + '<div class="rmPre">프리밴 '+(m.prebans||[]).slice(0,2).map(function(p){ return esc(nm(p[0]))+'+'+esc(nm(p[1]))+' '+p[2]+'회'; }).join(' · ')+'</div>'
      + '</div>';
  }).join('');
  const combos = (roleModel.combos||[]).slice(0,8).map(function(c){
    return '<div class="c"><div><div class="pair">'+esc(nm(c[0]))+' <em>+</em> '+esc(nm(c[1]))+'</div>'
      + '<div class="why">롤모델 동반 '+c[2]+'판</div></div><div class="sc">승률 '+pc(c[3])+'%</div></div>';
  }).join('');
  const pre = (roleModel.prebans||[]).slice(0,6).map(function(p){
    return '<div class="c"><div><div class="pair">'+esc(nm(p[0]))+' <em>+</em> '+esc(nm(p[1]))+'</div>'
      + '<div class="why">함께 자른 횟수</div></div><div class="sc">'+p[2]+'회</div></div>';
  }).join('');
  const sc = roleModel.sets || {};
  const setCodes = myCore().filter(function(c){ return sc[c]; }).slice(0,5);
  const sets = setCodes.map(function(c){
    return '<span class="tg">'+esc(H[c].name)+' · '+esc(eqTxt(sc[c].eq))+(sc[c].art?' · '+esc(artTxt(sc[c].art)):'')+'</span>';
  }).join(' ');
  return '<div style="border-top:1px solid #1e2c44;margin-top:10px;padding-top:9px">'
    + '<div class="phead" style="border:0;padding:0 0 6px"><h2>🏅 VLSI형 레전드 롤모델</h2>'
    +   '<span class="sub">같은 영웅 풀 · 승률 55%+ · 실제 '+roleModel.matches.toLocaleString()+'판 분석</span></div>'
    + '<div class="anRow" style="grid-template-columns:78px 1fr"><b>선정 기준</b><div class="v" style="font-size:10.5px;line-height:1.55">'
    +   'VLSI 영웅 풀 유사도 <b>0.45+</b> · <b>60판+</b> · <b>승률 55%+</b> · 레전드/엠퍼러 경험 → <b>'+ms.length+'명</b>'
    +   '<br><span style="color:#8fa3c2">'+roleModel.period[0]+' ~ '+roleModel.period[1]+' · 표본이 충분한 이들의 2인 동반 승률과 프리밴을 그대로 결합합니다.</span></div></div>'
    + '<div class="rmList">'+rows+'</div>'
    + '<div class="phead" style="border:0;padding:10px 0 5px"><h2>롤모델 고승률 동반 조합</h2><span class="sub">내 픽 추천에 가산 · 카드에 🏅 배지</span></div>'
    + '<div class="combo">'+combos+'</div>'
    + '<div class="phead" style="border:0;padding:10px 0 5px"><h2>롤모델 3인 조합</h2><span class="sub">함께 쓸 때 실제 승률 (8판+)</span></div>'
    + '<div class="combo">'+(roleModel.triples||[]).slice(0,6).map(function(t){
        return '<div class="c"><div><div class="pair">'+esc(nm(t[0]))+' <em>+</em> '+esc(nm(t[1]))+' <em>+</em> '+esc(nm(t[2]))+'</div>'
          + '<div class="why">롤모델 3인 동반 '+t[3]+'판</div></div><div class="sc">승률 '+pc(t[4])+'%</div></div>';
      }).join('')+'</div>'
    + '<div class="phead" style="border:0;padding:10px 0 5px"><h2>롤모델 공통 프리밴</h2><span class="sub">프리밴 추천에 결합</span></div>'
    + '<div class="combo">'+pre+'</div>'
    + (sets? '<div class="anRow" style="grid-template-columns:78px 1fr;margin-top:7px"><b>롤모델 세팅</b><div class="v"><div class="setChips" style="display:flex;gap:4px;flex-wrap:wrap">'+sets+'</div></div></div>' : '')
    + '<div class="anRow" style="grid-template-columns:78px 1fr"><b>반영</b><div class="v" style="font-size:10.5px;line-height:1.55;color:#9aabc9">'
    +   '내 전적 맞춤이 ON일 때, 내 고승률 카드에 더해 <b>이 고수들이 실제로 함께 써서 이긴 2인 조합</b>에 보너스를 주고 '
    +   '근거로 <b>롤모델 고수 추천 · 동반 승률</b>을 표시합니다. 프리밴에도 이들이 가장 많이 함께 자른 카드를 올립니다.</div></div>'
    + '</div>';
}


/* ---------------- v4.3 : 메타 모달 — 내 계정 전적 (VLSI) ---------------- */
function playerMetaHTML(){
  if(!playerStats) return '';
  const p = playerStats;
  const rows = Object.keys(p.heroes).map(function(c){ return {c:c, ps:pStat(c)}; })
    .filter(function(x){ return x.ps && H[x.c] && x.ps.wr!=null; })
    .sort(function(a,b){ return (b.ps.n-a.ps.n) || (b.ps.wr-a.ps.wr); });
  function cell(x){
    const h = H[x.c];
    const cls = x.ps.wr>=55 ? ' good' : (x.ps.wr<40 ? ' bad' : '');
    return '<div class="pcell'+cls+'"><b>'+esc(h.name)+'</b><span>'+x.ps.n+'판 '+fmtPct(x.ps.wr)+'%</span></div>';
  }
  const aces = rows.filter(function(x){ return x.ps.n>=5 && x.ps.wr>=55; });
  const traps = rows.filter(function(x){ return x.ps.n>=5 && x.ps.wr<40; });
  return '<div style="border-top:1px solid #1e2c44;margin-top:10px;padding-top:9px">'
    + '<div class="phead" style="border:0;padding:0 0 6px"><h2>👤 내 계정 전적 (VLSI)</h2>'
    +   '<span class="sub">최근 '+p.battles+'판 · '+p.wins+'승 '+p.losses+'패 ('+fmtPct(p.wr)+'%)</span></div>'
    + '<div class="anRow" style="grid-template-columns:78px 1fr"><b>수집</b><div class="v">'
    +   p.from+' ~ '+p.to+' · '+esc(p.seasonText||'')
    +   '<br><span style="color:#8fa3c2">출처: '+esc(p.source)+' · 닉 '+esc(p.nick)+' (한국 '+p.nickNo+') · 표본 '+p.minSample+'판 이상만 보정</span></div></div>'
    + '<div class="phead" style="border:0;padding:8px 0 5px"><h2>내 전적 고승률 에이스</h2><span class="sub">내 픽 추천 가산 · 3픽 밴가드 우선</span></div>'
    + '<div class="pwrap">'+aces.map(cell).join('')+'</div>'
    + '<div class="phead" style="border:0;padding:8px 0 5px"><h2>내 전적 저승률 함정 픽</h2><span class="sub">내 픽 추천 감산 경고</span></div>'
    + '<div class="pwrap">'+traps.map(cell).join('')+'</div>'
    + '<div class="phead" style="border:0;padding:8px 0 5px"><h2>많이 쓴 영웅 TOP 12</h2><span class="sub">판수 순</span></div>'
    + '<div class="pwrap">'+rows.slice(0,12).map(cell).join('')+'</div>'
    + '<div class="anRow" style="grid-template-columns:78px 1fr;margin-top:7px"><b>반영 방식</b><div class="v" style="font-size:10.5px;line-height:1.6;color:#9aabc9">'
    +   '내 픽 추천은 랭커 11,913판 점수에 <b>내 계정 승률</b>을 더합니다 — 5판 이상에서 <b>55%+ 가산 / 40% 미만 감산</b>. '
    +   '프리밴은 <b>내 주력 덱('+myCore().map(function(c){return esc(H[c].name);}).join('·')+')</b>을 실제로 잡는 카운터를 랭커 프리밴과 함께 올립니다. '
    +   '4·5픽에서는 1픽 밴을 대비해 <b>딜러/브루저 2명 확보</b>를 자동 보정합니다.</div></div>'
    + '</div>';
}

/* ---------------- v5.1 : 업데이트 공지 학습(예정·적용) ---------------- */
function updatesHTML(){
  if(!PATD || !PATD.updates || !PATD.updates.length) return '';
  const today = new Date(); today.setHours(0,0,0,0);
  const KIND = {rule:'규칙', hero:'영웅', balance:'밸런스', artifact:'아티팩트', equip:'장비', system:'시스템'};
  const list = PATD.updates.filter(function(u){
    const ad = new Date((u.apply||'') + 'T00:00:00');
    return !ad.getTime() || (today - ad) <= 28*864e5;          // 적용 4주 지난 공지는 숨김
  }).slice(-4).reverse();
  if(!list.length) return '';
  const rows = list.map(function(u){
    const ad = new Date((u.apply||'') + 'T00:00:00');
    let dd = '';
    if(ad.getTime()){
      const k = Math.round((ad - today)/864e5);
      dd = k>0 ? 'D-'+k : (k===0 ? '오늘 적용' : '적용 '+(-k)+'일째');
    }
    return '<div style="padding:6px 8px;border:1px solid #1e2c44;border-radius:7px;background:#0d1626;margin-bottom:4px">'
      + '<div style="display:flex;gap:6px;align-items:baseline;flex-wrap:wrap"><b style="font-size:11.5px">'+esc(u.title||'')+'</b>'
      +   '<span style="font-size:9.5px;color:#ffd75e">'+esc((u.apply||'')+' '+dd)+'</span></div>'
      + (u.items||[]).map(function(it){
          return '<div style="font-size:9.5px;color:#9aabc9;line-height:1.45;margin-top:2px">· <b style="color:#cfe0ff">'
            + esc(KIND[it.kind]||it.kind||'') + '</b> ' + esc(it.text||'') + '</div>';
        }).join('')
      + '</div>';
  }).join('');
  return '<div id="updSec" style="border-top:1px solid #1e2c44;margin-top:10px;padding-top:9px">'
    + '<div class="phead" style="border:0;padding:0 0 6px"><h2>📢 업데이트 공지 학습</h2>'
    +   '<span class="sub">공식 공지·사전 예고를 매일 확인해 적용일에 맞춰 반영</span></div>'
    + rows + '</div>';
}

/* ---------------- v4.3p : 11/19 밸런스 패치 7종 ---------------- */
function patchHTML(){
  if(!PATD || !PATD.heroes) return '';
  const W = PATD.windows || {};
  const postN = (W.post && W.post[2]) || 0;
  const preN = (W.pre && W.pre[2]) || 0;
  // 3주 이상 지난 패치 스냅샷은 숨긴다(다음 빌드에서 새 패치로 교체됨)
  try{
    const pd = new Date((W.post && W.post[0] || '').slice(0,10) + 'T00:00:00');
    if(pd.getTime() && (Date.now() - pd.getTime()) > 21*864e5) return '';
  }catch(e){}
  const num = function(v, dec){
    if(v==null) return '—';
    const f = Math.pow(10, dec||0);
    return (Math.round(v*f)/f).toFixed(dec||0);
  };
  const cell = function(label, pre, post, d, n){
    const thin = (n||0) < 20;
    let dl = '<span style="color:#7d8aa0">—</span>';
    if(d!=null && !thin){
      const c = d>0? '#8ff0b8' : d<0? '#ffb3c0' : '#9aabc9';
      dl = '<span style="color:'+c+'">'+(d>0?'▲':'')+num(d,1)+'%p</span>';
    } else if(thin){
      dl = '<span style="color:#8fa3c2">표본 부족</span>';
    }
    return '<div style="text-align:right;line-height:1.25">'
      + '<div style="font-size:8.5px;color:#7d8aa0">'+label+'</div>'
      + '<div style="font-size:10.5px;white-space:nowrap"><b>'+num(pre,1)+'%</b> <span style="color:#5f6d82">→</span> <b style="color:#cfe0ff">'+(n? num(post,1)+'%' : '0%')+'</b></div>'
      + '<div style="font-size:8.5px;white-space:nowrap">'+dl+'<span style="color:#5f6d82"> · '+(n||0)+'판</span></div>'
      + '</div>';
  };
  const rows = Object.keys(PATD.heroes).map(function(code){
    const p = PATD.heroes[code];
    const nm = H[code] ? H[code].name : p.name;
    return '<div style="display:grid;grid-template-columns:minmax(0,1fr) 92px 92px;gap:8px;align-items:center;'
      + 'padding:6px 8px;border:1px solid #1e2c44;border-radius:7px;background:#0d1626;margin-bottom:4px">'
      + '<div style="min-width:0"><b style="font-size:11.5px">'+esc(nm)+'</b>'
      +   '<div style="font-size:9px;color:#8fa3c2;line-height:1.35;margin-top:2px">'+esc(p.note)+'</div></div>'
      + cell('픽률', p.pre.pick, p.post.pick, p.d?p.d.pick:null, p.post.n)
      + cell('승률', p.pre.win, p.post.win, p.d?p.d.win:null, p.post.n)
      + '</div>';
  }).join('');
  return '<div id="patchSec" style="border-top:1px solid #1e2c44;margin-top:10px;padding-top:9px">'
    + '<div class="phead" style="border:0;padding:0 0 6px"><h2>🔥 11/19 밸런스 패치 7종</h2>'
    +   '<span class="sub">패치 후 랭커 실전 '+(postN||0).toLocaleString()+'판 · 전 '+(preN||0).toLocaleString()+'판</span></div>'
    + '<div class="anRow" style="grid-template-columns:78px 1fr"><b>기간</b><div class="v" style="font-size:10.5px;line-height:1.6">'
    +   '패치 전 '+(W.pre?W.pre[0]:'')+' ~ '+(W.pre?W.pre[1]:'')+' (2주) · 패치 후 '
    +   '<b>'+(W.post?W.post[0]:'')+' ~ '+(W.post?W.post[1]:'')+'</b> (점검 종료 직후 6시간)<br>'
    +   '<span style="color:#8fa3c2">'+esc(PATD.note)+'</span></div></div>'
    + rows
    + '<div class="anRow" style="grid-template-columns:78px 1fr"><b>해석</b><div class="v" style="font-size:10.5px;line-height:1.6;color:#9aabc9">'
    +   '패치 후 표본이 6시간치라 승률 변화는 참고용입니다. 픽률은 <b>진혼의 로앤나 13배·소악마 루아 70배</b>로 즉시 반응했고, '
    +   '추천 엔진도 패치 후 픽률이 오른 카드에 소폭 가점을 줍니다. 새 시즌이 열리면 매주 목요일 자동 갱신에서 표본이 다시 쌓입니다.</div></div>'
    + '</div>';
}

function renderMeta(){
  const body=$('metaBody'); if(!body) return;
  const picks=topBy('pick',8,1.5), bans=topBy('ban',8,1.0), wins=topBy('win',8,3.0);
  function col(title, arr, key){
    return '<div class="mcol"><h4>'+title+'</h4><ol>'+arr.map(function(h,i){
      const v = key==='ban'? fmt(h.ban)+'%' : key==='win'? fmt(h.win)+'%' : fmt(h.pick)+'%';
      return '<li><i>'+(i+1)+'</i><span class="n">'+esc(h.name)+'</span><b class="'+(key==='ban'?'b':key==='pick'?'p':'')+'">'+v+'</b></li>';
    }).join('')+'</ol></div>';
  }
  const combos=comboPairs();
  body.innerHTML =
    '<div class="anRow" style="grid-template-columns:78px 1fr"><b>시즌</b><div class="v"><b>'+esc(META.season.name)+'</b> ('+META.season.code+') · '+META.season.start+' ~ '+META.season.end+' · '+esc(META.season.state)+
      '<br><span style="color:#8fa3c2">'+LIST.length+'명 영웅 · 데이터 '+(SYNC.mode==='live'?'실시간(프록시)':'내장 스냅샷 '+fvDate())+' · 전 등급 가중 통합</span></div></div>'
    + '<div class="mtab">'+col('픽률 TOP 8',picks,'pick')+col('밴률 TOP 8',bans,'ban')+col('승률 TOP 8',wins,'win')+'</div>'
    + '<div><div class="phead" style="border:0;padding:0 0 6px"><h2>고승률 조합 · 공식 시너지 축</h2><span class="sub">상위 영웅의 함께 사용된 영웅 + 통합 승률</span></div>'
    + '<div class="combo">'+combos.map(function(c){
        return '<div class="c"><div><div class="pair">'+esc(c.a.name)+' <em>+</em> '+esc(c.b.name)+'</div>'
          + '<div class="why">'+c.a.tag.slice(0,2).join('·')+' × '+c.b.tag.slice(0,2).join('·')+' · 공식 시너지 지목 '+c.n+'회</div></div>'
          + '<div class="sc">평균 승률 '+fmt(c.wr)+'%</div></div>';
      }).join('')+'</div></div>'
    + '<div class="anRow" style="grid-template-columns:78px 1fr"><b>프리밴 1순위</b><div class="v">'+bans.slice(0,3).map(function(h){return '<b>'+esc(h.name)+'</b>('+fmt(h.ban)+'%)';}).join(' · ')+' — 상대도 같은 카드를 노립니다.</div></div>'
    + playerMetaHTML()
    + updatesHTML()
    + patchHTML()
    + roleModelHTML()
    + matchMetaHTML();
}

/* ---------------- render all ---------------- */

