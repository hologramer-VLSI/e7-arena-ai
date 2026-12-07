/* ---------------- v4.3m 모바일 : 미니 상황 바 · 점검 탭 · 탭 전환 ---------------- */
function measureMob(){
  const top=document.querySelector('.top'), bar=$('mobBar');
  if(top) document.documentElement.style.setProperty('--topH', Math.round(top.getBoundingClientRect().height)+'px');
  if(bar) document.documentElement.style.setProperty('--barH', Math.round(bar.getBoundingClientRect().height||0)+'px');
}
/* v4.5.3 : 분할 화면(짧은 높이) 감지 — CSS 미디어 쿼리와 같은 조건 */
const MQ_COMPACT = (window.matchMedia ? window.matchMedia('(max-width:920px) and (max-height:560px)') : {matches:false});
function syncCompact(){ COMPACT = !!MQ_COMPACT.matches; measureMob(); }
function setTab(name){
  TAB=name; document.body.dataset.tab=TAB;
  document.querySelectorAll('.mobTabs button').forEach(function(b){ b.classList.toggle('on', b.dataset.tab===TAB); });
  saveDraft();
  measureMob();
  try{ window.scrollTo(0,0); }catch(e){}
  if(name==='check') renderMobCheck();
  renderMobBar();
  if(name==='board') setTimeout(focusActiveSlot, 40);
}
function mobTurn(){
  const a=activeStep();
  if(!a) return ['밴픽 완료','4:4 점검'];
  if(a.t==='pre') return [(a.s==='my'?'내 ':'상대 ')+'프리밴',(a.i+1)+'/2'];
  if(a.t==='pick') return [(a.s==='my'?'내 ':'상대 ')+(a.i+1)+'픽', a.i===2 ? '밴가드' : ''];
  return [(a.s==='my'?'내 ':'상대 ')+'최종 밴',''];
}
/* v4.5.3 : 어느 탭에 있든 상단에 항상 보이는 현재 단계 배지 (내 턴=파랑 / 상대 턴=빨강 / 최종 밴=금) */
function stageBadge(){
  const a=activeStep();
  if(HISTVIEW && slotGet(HISTVIEW)) return {cls:'done', ic:'📌', txt:slotLabel(HISTVIEW)+' 복기 중', note:'현재로 돌아가기로 복귀'};
  if(!a) return {cls:'done', ic:'✅', txt:'밴픽 완료', note:'4:4 점검'};
  const me = a.s==='my';
  if(a.t==='pre') return {cls:me?'me':'op', ic:me?'🔵':'🔴',
    txt:(me?'내 ':'상대 ')+'프리밴 '+(a.i+1)+'/2 선택 중', note:(a.i===0?'첫 칸':'마지막 칸')};
  if(a.t==='pick'){
    const guard = a.i===2;
    return {cls:(me?'me':'op')+(guard?' guard':''), ic: guard?'🛡️':(me?'🔵':'🔴'),
      txt:(me?'내 ':'상대 ')+(a.i+1)+'픽'+(guard?'(밴가드)':'')+' 선택 중',
      note: guard?'최종 밴 면제':pickOrderText(a.i)};
  }
  return {cls:'ban '+(me?'me':'op'), ic:'⚔️',
    txt:(me?'내 ':'상대 ')+'최종 밴 선택', note:me?'상대 4명 중 1명':'내 4명 중 1명'};
}
function stepNav(dir){
  HISTVIEW=null;
  const all=steps().filter(function(st){ return !(st.t==='ban' && st.s==='opp' && S.noOppBan); });
  const cur=activeStep();
  let idx = cur ? all.findIndex(function(st){ return st.t===cur.t && st.s===cur.s && (st.i||0)===(cur.i||0); }) : -1;
  if(idx<0) idx = all.length-1;
  const k = Math.max(0, Math.min(all.length-1, idx+dir));
  if(k===idx && ACTIVE===null){ return; }
  ACTIVE = all[k];
  saveDraft();
  renderBoard(); renderRecs(); renderGrid(); renderStrip(); renderMobCheck();
  const bb=stageBadge();
  toast('칸 이동 — '+bb.txt.replace(' 선택 중',''));
}
/* v4.5.3 : 모바일 보드 탭에서 '지금 고르는 칸'이 화면에 바로 보이도록 자동 스크롤 */
function focusActiveSlot(){
  if(!(window.matchMedia && window.matchMedia('(max-width:920px)').matches)) return;
  if(TAB!=='board') return;
  const a=activeStep();
  let el=null;
  if(a && a.t==='ban'){
    el = document.querySelector(a.s==='my' ? '#sideOpp' : '#sideMy') || $('strip');
  } else if(a){
    el = document.querySelector('.slot.active');
  }
  if(!el) el = $('strip') || $('comp');
  if(!el) return;
  try{ el.scrollIntoView({block:'center', behavior:'instant'}); }
  catch(e){ try{ el.scrollIntoView(); }catch(e2){} }
}
/* 영웅을 넣은 뒤 다음 칸이 화면 밖이면 그때만 다시 맞춘다 (매번 튀지 않게) */
function ensureActiveVisible(){
  if(!(window.matchMedia && window.matchMedia('(max-width:920px)').matches)) return;
  if(TAB!=='board') return;
  const a=activeStep();
  const el = (a&&a.t!=='ban') ? document.querySelector('.slot.active') : null;
  if(!el) return;
  const r=el.getBoundingClientRect();
  const top=(document.querySelector('.top')||{getBoundingClientRect:function(){return {height:0};}}).getBoundingClientRect().height;
  const bar=(document.querySelector('#mobBar')||{getBoundingClientRect:function(){return {height:0};}}).getBoundingClientRect().height;
  if(r.top < top+bar+6 || r.bottom > window.innerHeight - 56) focusActiveSlot();
}
function mobAvatars(list, ban){
  let out='';
  for(let i=0;i<5;i++){
    const c=list[i];
    if(!c){ out+='<span class="a e"></span>'; continue; }
    const bn=(ban && ban===c)?' bn':'';
    out+='<span class="a'+bn+'"><span class="i">'+esc(H[c].name.slice(0,1))+'</span>'
      + '<img src="'+IMG(c)+'" loading="lazy" alt="" onerror="this.style.display=\'none\'"></span>';
  }
  return out;
}
function renderMobBar(){
  const bar=$('mobBar'); if(!bar) return;
  const b=stageBadge();
  const editing = !!(ACTIVE && slotGet(ACTIVE));
  const myN=S.my.filter(Boolean).length, opN=S.opp.filter(Boolean).length;
  const all=steps().filter(function(st){ return !(st.t==='ban' && st.s==='opp' && S.noOppBan); });
  const cur=activeStep();
  const curIdx = cur ? all.findIndex(function(st){ return st.t===cur.t && st.s===cur.s && (st.i||0)===(cur.i||0); }) : -1;
  bar.innerHTML =
      '<div class="mbRow1">'
    +   '<div class="mbTurn '+b.cls+(editing?' edit':'')+'" title="'+esc(b.note)+'"><span class="ic">'+b.ic+'</span><b>'+esc(b.txt)+'</b></div>'
    +   '<div class="mbProg">내 <b>'+myN+'</b>/5 · 상대 <b>'+opN+'</b>/5</div>'
    +   '<div class="mbNav">'
    +     '<button class="mbArrow" id="mbPrev" aria-label="이전 칸" '+(curIdx<=0?'disabled':'')+'>◀</button>'
    +     '<button class="mbArrow" id="mbNext" aria-label="다음 칸" '+(curIdx<0||curIdx>=all.length-1?'disabled':'')+'>▶</button>'
    +   '</div>'
    + '</div>'
    + '<div class="mbRow2">'
    +   '<div class="mbSide me"><i>내</i><div class="mbAv">'+mobAvatars(S.my,S.oppBan)+'</div></div>'
    +   '<div class="mbVs">VS</div>'
    +   '<div class="mbSide op"><i>상대</i><div class="mbAv">'+mobAvatars(S.opp,S.myBan)+'</div></div>'
    +   '<div class="mbGo">▾</div>'
    + '</div>';
  bar.setAttribute('aria-label', esc(b.txt)+' — 눌러서 보드 열기');
  measureMob();
}
/* v4.37 : 판수 표기 — 매일 누적되는 recent-db(11,512판)를 화면 문구에도 그대로 반영한다 */
function dataTotTxt(){ const a=(typeof MS!=='undefined'&&MS&&MS.matches)?MS.matches:19438;
  const b=(typeof RMDB!=='undefined'&&RMDB&&RMDB.n)?RMDB.n:0;
  return a.toLocaleString()+'+'+b.toLocaleString(); }
function dataTotAll(){ const a=(typeof MS!=='undefined'&&MS&&MS.matches)?MS.matches:19438;
  const b=(typeof RMDB!=='undefined'&&RMDB&&RMDB.n)?RMDB.n:0; return a+b; }
function renderMobCheck(){
  const body=$('mobChkBody'); if(!body) return;
  const t=teamEstimate();
  const mine=S.my.filter(Boolean), foe=S.opp.filter(Boolean);
  const tn=mobTurn();
  let html='<div class="mobTurnRow"><span class="pb warn">'+esc(tn[0])+'</span>'+(tn[1]?'<span class="sub">'+esc(tn[1])+'</span>':'')
    + '<span class="sub" style="margin-left:auto">내 '+mine.length+'/5 · 상대 '+foe.length+'/5</span></div>';
  html+='<div class="mv">'
    + '<div class="mvHead"><b class="'+(t.cal<48?'low':'')+'">'+pc(t.cal)+'%</b><span>4:4 실전 확률 · '+dataTotTxt()+'판 캘리브레이션 · '+t.calLabel+'</span></div>'
    + '<div class="mvBar"><i style="width:'+Math.max(0,Math.min(100,t.cal))+'%"></i></div>'
    + '<div class="mvNote">모델 '+pc(t.est)+'% → <b>실전 캘리브레이션 '+pc(t.cal)+'%</b> (랭커 인플레·저표본·조합 상성 보정)'
    + ' · 상호 매치업 '+pc(t.muAvg||0)+'% / 실전 맞대결 '+pc(t.h2h||0)+'%'
    + ' · 동반 승률 내 '+(t.mySyn!=null?pc(t.mySyn)+'%':'—')+' / 상대 '+(t.opSyn!=null?pc(t.opSyn)+'%':'—')+'</div>'
    + (t.compPen? '<div class="mvRow bad">⚠ 조합 상성 '+pc(t.compPen)+'p — '+((t.compMsgs||[]).slice(0,2).map(function(m){ return esc(String(m.t).replace(/<[^>]+>/g,'')); }).join(' / ')||'상대 카운터')+'</div>' : '')
    + (t.best?'<div class="mvRow good">▲ '+esc(H[t.best.a].name)+' vs '+esc(H[t.best.b].name)+' '+pc(t.best.wr)+'% <small>('+t.best.n+'판)</small></div>':'')
    + (t.worst&&t.worst.wr<50?'<div class="mvRow bad">▼ '+esc(H[t.worst.a].name)+' vs '+esc(H[t.worst.b].name)+' '+pc(t.worst.wr)+'% <small>('+t.worst.n+'판)</small></div>':'')
    + '</div>';
  /* v4.7 : 점검 탭 맨 위에 4:4 운영(스킬 금기·속성·타겟) 카드
     v4.9 : ⚡ 3초 실전 브리핑이 항상 맨 위 — 승률·조합 점검보다 먼저 읽힌다.
            anBody가 운영 카드를 이미 담고 있으면 그 카드만 빼고 나머지만 아래에 붙인다. */
  const anHtml = $('anBody') ? $('anBody').innerHTML : '';
  let anRest = anHtml;
  if(anHtml.indexOf('class="planBox') >= 0){
    const tmp = document.createElement('div'); tmp.innerHTML = anHtml;
    const pb = tmp.querySelector('.planBox'); if(pb && pb.parentNode) pb.parentNode.removeChild(pb);
    anRest = tmp.innerHTML;
  }
  html = battlePlanHTML() + html + anRest;
  body.innerHTML=html;
}

function renderAll(){
  $('segFirst').querySelectorAll('button').forEach(b=>b.classList.toggle('on', b.dataset.first===S.first));
  renderBoard(); renderRecs(); renderGrid();
  $('btnOwn').innerHTML = '<span class="lg">👥 내 영웅함 '+ownCount()+'/'+LIST.length+'</span>'
    + '<span class="sm">👥 '+ownCount()+'/'+LIST.length+'</span><span class="xs">👥</span>';
  document.body.dataset.tab = TAB;
  measureMob();
  $('subTitle').textContent = (fitOn()? 'VLSI 맞춤 · ':'')+(MS? '실전 '+MS.matches.toLocaleString()+'판' : '')+(RMDB? ' + 최근 '+RMDB.n.toLocaleString()+'판(합 '+((MS?MS.matches:0)+RMDB.n).toLocaleString()+'판)':'')+' · 조합 상성 · '+META.season.name;
  const hasPre = !!(MS && MS.seasons && MS.seasons['pvp_rta_ss21f']);
  $('seasonChip').textContent = META.season.name + (hasPre? ' + 프리시즌' : ' · '+String(META.season.code||'').replace('pvp_rta_',''));
  const dc=$('dataChip');
  if(dc) dc.innerHTML = MS? ('🏆 실전 <b>'+((MS.matches)+ (RMDB?RMDB.n:0)).toLocaleString()+'</b>판') : '🏆 실전 데이터 없음';
  $('iSeason').textContent = META.season.name+' ('+META.season.code+') · '+META.season.start+' ~ '+META.season.end+' · '+META.season.state;
  $('iData').textContent = LIST.length+'명 영웅 · 실제 매치 '+MS.matches.toLocaleString()+'판('+MS.players+'명 랭커, '+MS.dateMin+'~'+MS.dateMax+')'
    + (MS.recent? ' · 최근 3주 '+MS.recent.toLocaleString()+'판 우선 반영' : '')
    + (MS.droppedText? ' · 오래된 시즌 '+MS.droppedText+' 제외' : '');
  try{ logAutoMaybe(); }catch(e){}
}

