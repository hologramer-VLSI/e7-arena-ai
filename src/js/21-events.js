/* ---------------- events ---------------- */
document.addEventListener('click', function(ev){
  const t=ev.target;
  if(t.closest('[data-skview],[data-skslot],[data-skpanel]')) return;
  const clearBtn = t.closest('[data-clear]');
  if(clearBtn){
    ev.stopPropagation();
    const sl=clearBtn.closest('.slot');
    clearSlot({t:sl.dataset.kind, s:sl.dataset.side, i:+sl.dataset.i});
    return;
  }
  const slot=t.closest('.slot');
  if(slot){
    const st={t:slot.dataset.kind, s:slot.dataset.side, i:+slot.dataset.i};
    // 최종 밴 단계에서 상대 픽 클릭 → 밴
    const a=activeStep();
    const code=slot.dataset.code||null;
    if(a && a.t==='ban' && a.s==='my' && st.t==='pick' && st.s==='opp'){
      if(!code) return;
      if(st.i===2){ toast('3픽은 밴가드 — 최종 밴 불가'); return; }
      snapshot(); S.myBan=code; ACTIVE=null; save(); renderAll(); appliedToast({t:'ban',s:'my'}, H[code].name); return;
    }
    if(a && a.t==='ban' && a.s==='opp' && st.t==='pick' && st.s==='my' && code){
      snapshot(); S.oppBan=code; S.skipOppBan=false; ACTIVE=null; save(); renderAll(); appliedToast({t:'ban',s:'opp'}, H[code].name); return;
    }
    /* v4.11 : 채워진 슬롯 본체 클릭 = 그 픽 차례의 '당시 추천' 복기.
       영웅은 지우지 않는다 — 삭제는 오직 ✕(data-clear). */
    if(code){ openHist(st); return; }
    if(st.t==='ban') return;
    setActive(st);
    return;
  }
  /* v4.11 : 복기 패널의 [이 카드로 교체] */
  const happ=t.closest('[data-histapply]');
  if(happ){ histApply(happ.dataset.histapply); return; }
  const apply=t.closest('[data-apply]');
  if(apply){ applyCode(apply.dataset.apply); return; }
  const miss=t.closest('[data-miss]');
  if(miss){
    const c=miss.dataset.miss;
    if(S.ownMode==='owned') delete S.owned[c]; else S.missing[c]=1;
    rebuildMissing(); save(); renderAll(); renderOwn(); toast(H[c].name+' — 내가 없는 영웅으로 표시(추천에서 제외)');
    return;
  }
  const hero=t.closest('[data-hero]');
  if(hero){ applyCode(hero.dataset.hero); return; }
  const act=t.closest('[data-act]');
  if(act){
    const k=act.dataset.act;
    if(k==='histexit'){ exitHist(true); return; }
    if(k==='histedit'){ if(HISTVIEW){ const hp={t:HISTVIEW.t,s:HISTVIEW.s,i:HISTVIEW.i}; exitHist(false); setActive(hp); } return; }
    if(k==='reset') reset();
    if(k==='undo') undo();
    if(k==='finish'){ snapshot(); S.noOppBan=true; ACTIVE=null; save(); renderAll(); toast('상대 최종 밴 기록 없이 마쳤습니다'); }
    return;
  }
  /* v4.5.3 : 분할 화면(초압축)에서는 카드 전체를 누르면 바로 적용 */
  const rcard=t.closest('[data-reccard]');
  if(rcard && COMPACT){
    if(HISTVIEW){ toast('복기 중 — 카드의 [이 카드로 교체]를 눌러야 이 칸이 바뀝니다'); return; }
    applyCode(rcard.dataset.reccard); return;
  }
  /* v4.5.3 : 단계 배지의 이전/다음 칸 이동 */
  const mnav=t.closest('.mbArrow');
  if(mnav){ if(mnav.id==='mbPrev') stepNav(-1); else stepNav(1); return; }

  if(t.closest('#segFirst')){
    const b=t.closest('button'); if(!b) return;
    if(b.dataset.first!==S.first){ snapshot(); S.first=b.dataset.first; ACTIVE=null; save(); renderAll(); }
    return;
  }
  const barTap=t.closest('#mobBar');
  if(barTap){ setTab('board'); try{ window.scrollTo({top:0,behavior:'smooth'}); }catch(e){ window.scrollTo(0,0); } return; }
  const tabBtn=t.closest('.mobTabs button');
  if(tabBtn){ setTab(tabBtn.dataset.tab); return; }
  const elc=t.closest('#elChips button');
  if(elc){ FILTER.el = FILTER.el===elc.dataset.el?'':elc.dataset.el; renderChips(); renderGrid(); return; }
  const jobc=t.closest('#jobChips button');
  if(jobc){ FILTER.job = FILTER.job===jobc.dataset.job?'':jobc.dataset.job; renderChips(); renderGrid(); return; }
});

function renderChips(){
  $('elChips').innerHTML = Object.keys(EL).map(function(e){
    return '<button data-el="'+e+'" class="'+(FILTER.el===e?'on':'')+'" style="--c:'+elColor(e)+'">'+elIcon(e)+'<span>'+elName(e)+'</span></button>';
  }).join('');
  $('jobChips').innerHTML = Object.keys(JOB).map(function(j){
    return '<button data-job="'+j+'" class="'+(FILTER.job===j?'on':'')+'">'+jobIcon(j)+'<span>'+JOB[j]+'</span></button>';
  }).join('');
}

$('q').addEventListener('input', function(){ FILTER.q=this.value; $('qClr').style.display=this.value?'grid':'none'; renderGrid(); });
$('qClr').addEventListener('click', function(){ $('q').value=''; FILTER.q=''; this.style.display='none'; renderGrid(); });
$('btnUndo').addEventListener('click', undo);
$('btnReset').addEventListener('click', reset);
$('stripClear').addEventListener('click', function(){ if(ACTIVE) clearSlot(ACTIVE); });
$('stripDone').addEventListener('click', function(){ ACTIVE=null; renderAll(); });
$('btnInfo').addEventListener('click', function(){ $('infoOv').classList.add('show'); renderSyncList(); });
$('syncChip').addEventListener('click', function(){ trySync(true); });
$('btnMeta').addEventListener('click', function(){ renderMeta(); $('metaOv').classList.add('show'); });
$('metaClose').addEventListener('click', function(){ $('metaOv').classList.remove('show'); });
$('metaSync').addEventListener('click', function(){ trySync(true); });
$('metaOv').addEventListener('click', function(e){ if(e.target===this) this.classList.remove('show'); });
$('infoClose').addEventListener('click', function(){ $('infoOv').classList.remove('show'); });
$('infoSync').addEventListener('click', trySync);
$('infoOv').addEventListener('click', function(e){ if(e.target===this) this.classList.remove('show'); });
$('btnOwn').addEventListener('click', function(){ $('ownOv').classList.add('show'); renderOwn(); });
$('ownClose').addEventListener('click', function(){ $('ownOv').classList.remove('show'); });
$('ownOv').addEventListener('click', function(e){ if(e.target===this) this.classList.remove('show'); });
$('ownAll').addEventListener('click', function(){
  if(S.ownMode==='owned'){ S.owned={}; LIST.forEach(h=>S.owned[h.code]=1); } else { S.missing={}; }
  rebuildMissing(); save(); renderAll(); renderOwn(); toast('전체 있음으로 설정 — 추천에 모두 나올 수 있습니다');
});
$('ownNone').addEventListener('click', function(){
  if(S.ownMode==='owned'){ S.owned={}; } else { S.missing={}; LIST.forEach(h=>S.missing[h.code]=1); }
  rebuildMissing(); save(); renderAll(); renderOwn(); toast('전체 없음으로 설정');
});
$('oq').addEventListener('input', renderOwn);
$('ownMode').addEventListener('click', function(ev){
  const b=ev.target.closest('[data-ownmode]'); if(!b) return;
  setOwnMode(b.dataset.ownmode);
});
$('ownTabs').addEventListener('click', function(ev){
  const b=ev.target.closest('[data-ownf]'); if(!b) return;
  OWNF.filter=b.dataset.ownf; renderOwn();
});
function setOwnMode(mode){
  if(mode!==S.ownMode){
    if(mode==='owned'){
      // 지금 미보유 상태를 그대로 '보유 목록'으로 옮긴다 (정보 손실 없이 모드 전환)
      S.owned={}; LIST.forEach(function(h){ if(!S.missing[h.code]) S.owned[h.code]=1; });
    } else {
      const m={}; LIST.forEach(function(h){ if(!S.owned[h.code]) m[h.code]=1; });
      S.missing=m;
    }
    S.ownMode=mode;
    rebuildMissing(); save(); renderAll();
  }
  renderOwn();
}
function renderOwn(){
  const mode=S.ownMode;
  const q=($('oq').value||'').trim();
  const total=LIST.length, miss=missCount(), have=total-miss;
  $('ownMode').querySelectorAll('button').forEach(function(b){
    b.classList.toggle('on', b.dataset.ownmode===mode);
  });
  $('ownStat').innerHTML =
      (mode==='missing'
        ? '<span>✕ 없는 영웅만 체크</span><span class="dim">— 지정하지 않은 '+(total-miss)+'명은 가진 것으로 계산</span>'
        : '<span>✓ 가진 영웅만 체크</span><span class="dim">— 체크한 '+have+'명만 추천 후보</span>')
    + '<span style="flex:1"></span>'
    + '<span class="warn">없는 영웅 <b>'+miss+'</b>명</span>'
    + '<span>· 사용 가능 <b>'+have+'</b>명</span>'
    + '<span class="dim">/ 전체 '+total+'명</span>';
  $('ownTabs').querySelectorAll('button').forEach(function(b){
    b.classList.toggle('on', b.dataset.ownf===OWNF.filter);
    if(b.dataset.ownf==='miss') b.textContent='없는 영웅만 보기 ('+miss+')';
    if(b.dataset.ownf==='have') b.textContent='가진 영웅 ('+have+')';
    if(b.dataset.ownf==='all') b.textContent='전체 ('+total+')';
  });
  const arr=LIST.filter(function(h){
    const m=isMissing(h.code);
    if(OWNF.filter==='miss' && !m) return false;
    if(OWNF.filter==='have' && m) return false;
    if(!matchQ(h,q)) return false;
    return true;
  });
  $('ownGrid').innerHTML = arr.map(function(h){
    const m=isMissing(h.code);
    return '<button class="'+(m?'miss':'own-yes')+'" data-own="'+h.code+'" title="'+esc(h.name)+' · '+(m?'없음':'있음')+'">'
      + '<img src="'+IMG(h.code)+'" loading="lazy" onerror="this.style.visibility=\'hidden\'">'
      + '<span>'+esc(h.name)+'</span><span class="chk">'+(m?'✕':'✓')+'</span></button>';
  }).join('') || '<div class="sub" style="padding:10px">조건에 맞는 영웅이 없습니다.</div>';
}
document.addEventListener('click', function(ev){
  const b=ev.target.closest('[data-own]');
  if(b){
    const c=b.dataset.own;
    if(S.ownMode==='owned'){ if(S.owned[c]) delete S.owned[c]; else S.owned[c]=1; }
    else { if(S.missing[c]) delete S.missing[c]; else S.missing[c]=1; }
    rebuildMissing(); save(); renderOwn(); renderGrid(); renderAll();
  }
});
document.addEventListener('keydown', function(e){
  const typing = /^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||'');
  if(e.key==='Escape'){
    ['infoOv','ownOv','metaOv'].forEach(id=>$(id).classList.remove('show'));
    if(HISTVIEW){ exitHist(false); toast('복기를 닫았습니다'); return; }
    if(ACTIVE){ ACTIVE=null; renderBoard(); renderRecs(); renderStrip(); renderGrid(); toast('슬롯 수정을 취소했습니다'); }
    return;
  }
  if(e.key==='/' && !typing){ e.preventDefault(); $('q').focus(); $('q').select(); return; }
  if((e.ctrlKey||e.metaKey) && e.key==='z'){ e.preventDefault(); undo(); return; }
  if(e.key==='Enter' && !typing && !ACTIVE && !HISTVIEW){ const r=RECS&&RECS.arr&&RECS.arr[0]; if(r) applyCode(r.code); return; }
});

/* ---------------- v4.3 : 내 전적 맞춤 이벤트 ---------------- */
$('btnFit').addEventListener('click', toggleFit);
document.addEventListener('click', function(ev){
  const f=ev.target.closest('[data-fit]');
  if(f){ ev.preventDefault(); toggleFit(); }
});


