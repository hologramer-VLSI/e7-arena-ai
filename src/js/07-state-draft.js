/* ---------------- state ---------------- */
const KEY='e7rta.v3';
function fresh(){ return {first:'me', myPre:[null,null], oppPre:[null,null], my:[null,null,null,null,null], opp:[null,null,null,null,null], myBan:null, oppBan:null, noOppBan:false, missing:{}, owned:{}, ownMode:'missing'}; }
let S = fresh();
let ACTIVE = null;            // {t:'pre'|'pick'|'ban', s:'my'|'opp', i}
let HISTVIEW = null;         // v4.11 : 복기 중인 칸 {t,s,i} — 채워진 슬롯 본체 클릭
let HIST = [];                // undo stack
let FILTER = {el:'', job:'', q:''};
let TAB='board';
let COMPACT=false;            // v4.5.3 : 모바일 분할 화면(높이 560px 이하) — 카드 전체 탭 = 적용
let OWNF = {filter:'all'};    // 영웅함 모달 내부 보기 필터

/* 미보유 계산 —— 두 가지 모드를 하나의 MISSING 집합으로 모아 쓴다
   · 기본(ownMode='missing'): 전체 보유에서 내가 지정한 미보유(missing)만 제외
   · 보유만(ownMode='owned')  : 내가 담은 보유(owned)만 사용 가능 */
let MISSING = {};
function rebuildMissing(){
  if(S.ownMode==='owned'){
    const m={};
    LIST.forEach(function(h){ if(!S.owned[h.code]) m[h.code]=1; });
    MISSING = m;
  } else {
    if(!S.missing) S.missing = {};
    MISSING = S.missing;
  }
}
function isMissing(code){ return !!MISSING[code]; }
function missCount(){ let n=0; LIST.forEach(function(h){ if(MISSING[h.code]) n++; }); return n; }
function ownCount(){ return LIST.length - missCount(); }

/* v4.5.3 : 기본 미보유를 메모리에만 적용하고 저장하지 않으면, 그 뒤 새로고침에서 기본값이 사라진다.
   부팅 때 한 번 확실히 기록해 두고(applyDefaultUnowned 결과 포함) 이후 변경도 같은 경로로 저장한다. */
function savePrefs(){
  try{ localStorage.setItem(KEY, JSON.stringify({first:S.first, missing:S.missing, owned:S.owned, ownMode:S.ownMode})); }catch(e){}
}
function save(){
  savePrefs();
  saveDraft();
}

/* ---------------- v4.5.3 : 진행 중 밴픽 자동 저장 / 복원 ----------------
   모바일에서 홈을 눌렀다가 돌아오거나 페이지가 다시 열려도, 방금 올린 프리밴·픽과 커서·탭이 그대로 남는다.
   저장 위치는 prefs(KEY)와 분리한 DKEY. 읽을 때는 try/catch + 규칙 검증(중복·프리밴된 카드 픽 등)을 거친다. */
const DKEY='e7rta.draft.v453';
let DRAFT_READY=false;
function draftCodeOK(c){ return typeof c==='string' && !!H[c]; }
function saveDraft(){
  if(!DRAFT_READY) return;
  try{
    localStorage.setItem(DKEY, JSON.stringify({
      v:1, at:Date.now(), first:S.first,
      myPre:S.myPre, oppPre:S.oppPre, my:S.my, opp:S.opp,
      myBan:S.myBan, oppBan:S.oppBan, noOppBan:!!S.noOppBan,
      active:ACTIVE ? {t:ACTIVE.t, s:ACTIVE.s, i:(ACTIVE.i||0)} : null,
      tab:TAB
    }));
  }catch(e){}
}
function clearDraft(){ try{ localStorage.removeItem(DKEY); }catch(e){} }
function validStep(st){
  if(!st || typeof st!=='object') return null;
  const t=st.t, s=st.s, i=Number(st.i)||0;
  if(t!=='pre' && t!=='pick' && t!=='ban') return null;
  if(s!=='my' && s!=='opp') return null;
  if(t==='pre')  return (i>=0 && i<=1) ? {t:'pre',  s:s, i:i} : null;
  if(t==='pick') return (i>=0 && i<=4) ? {t:'pick', s:s, i:i} : null;
  return {t:'ban', s:s, i:0};
}
function loadDraft(){
  let j=null;
  try{ j=JSON.parse(localStorage.getItem(DKEY)||'null'); }catch(e){ j=null; }
  DRAFT_READY=true;
  if(!j || typeof j!=='object') return false;
  function arr(a,n){
    const r=new Array(n).fill(null);
    if(!Array.isArray(a)) return r;
    for(let i=0;i<n;i++){ const c=a[i]; if(draftCodeOK(c) && r.indexOf(c)<0) r[i]=c; }
    return r;
  }
  const myPre=arr(j.myPre,2), oppPre=arr(j.oppPre,2);
  const my=arr(j.my,5), opp=arr(j.opp,5);
  /* 규칙 검증: 프리밴된 영웅은 1~5픽 불가 · 같은 팀 안 중복 불가 · 두 팀 픽 간 중복 불가 */
  const used={};
  myPre.concat(oppPre).forEach(function(c){ if(c) used[c]=1; });
  [my,opp].forEach(function(team){
    for(let i=0;i<5;i++){ const c=team[i]; if(!c) continue; if(used[c]) team[i]=null; else used[c]=1; }
  });
  let myBan = draftCodeOK(j.myBan) ? j.myBan : null;
  if(myBan && (opp.indexOf(myBan)<0 || opp.indexOf(myBan)===2)) myBan=null;   // 상대 픽만·3픽(밴가드) 제외
  let oppBan = draftCodeOK(j.oppBan) ? j.oppBan : null;
  if(oppBan && (my.indexOf(oppBan)<0 || my.indexOf(oppBan)===2)) oppBan=null;
  S.first  = j.first==='opp' ? 'opp' : 'me';
  S.myPre  = myPre;  S.oppPre = oppPre;
  S.my     = my;     S.opp    = opp;
  S.myBan  = myBan;  S.oppBan = oppBan;
  S.noOppBan = !!j.noOppBan;
  ACTIVE = validStep(j.active);
  if(j.tab==='rec'||j.tab==='board'||j.tab==='pick'||j.tab==='check') TAB=j.tab;
  return !!(myPre.some(Boolean)||oppPre.some(Boolean)||my.some(Boolean)||opp.some(Boolean)||myBan||oppBan);
}
/* 내가 없는 영웅 기본값 — 최초 1회만 적용해 사용자가 나중에 바꾼 값을 덮어쓰지 않는다. */
function applyDefaultUnowned(){
  if(!DEFAULT_UNOWNED || !DEFAULT_UNOWNED.length) return;
  let applied = [];
  try{ applied = JSON.parse(localStorage.getItem('e7rta.unownedApplied')||'[]'); }catch(e){ applied = []; }
  if(!Array.isArray(applied)) applied = [];
  // 아직 적용하지 않은 기본 미보유 코드만 1회 적용 → 나중에 목록에 추가해도 그때 반영되고,
  // 사용자가 영웅함에서 직접 '있음'으로 바꾼 카드는 다시 덮어쓰지 않는다.
  const pending = DEFAULT_UNOWNED.filter(function(c){ return H[c] && applied.indexOf(c)<0; });
  if(!pending.length) return;
  pending.forEach(function(c){
    if(S.ownMode==='owned'){ delete S.owned[c]; }
    else { S.missing[c]=1; }
  });
  try{ localStorage.setItem('e7rta.unownedApplied', JSON.stringify(applied.concat(pending))); }catch(e){}
}
/* v4.7 : 예전 기본 미보유 4명이 저장된 브라우저를 392/392로 1회 되돌린다.
   자동 적용 기록(e7rta.unownedApplied)에 남은 카드만 되돌리고, 사용자가 직접 누른 ✕ 는 건드리지 않는다. */
function migrateOwnedV47(){
  let done = false;
  try{ done = localStorage.getItem('e7rta.ownedMig.v47') === '1'; }catch(e){ return; }
  if(done) return;
  try{
    const j = JSON.parse(localStorage.getItem(KEY) || '{}');
    let applied = [];
    try{ applied = JSON.parse(localStorage.getItem('e7rta.unownedApplied') || '[]'); }catch(e){ applied = []; }
    if(!Array.isArray(applied)) applied = [];
    const legacy = LEGACY_UNOWNED.filter(function(c){ return applied.indexOf(c) >= 0; });
    legacy.forEach(function(c){
      if(j.ownMode === 'owned'){ if(!j.owned) j.owned = {}; if(!j.owned[c]) j.owned[c] = 1; }
      else if(j.missing && j.missing[c]) delete j.missing[c];
      applied = applied.filter(function(x){ return x !== c; });
    });
    /* 기록 없이 옛 기본값 4명만 그대로 남아 있는 경우(수동 조작 흔적 없음)도 한 번 비운다 */
    if(!legacy.length && j.missing && j.ownMode !== 'owned'){
      const keys = Object.keys(j.missing).filter(function(c){ return j.missing[c]; });
      if(keys.length === LEGACY_UNOWNED.length && LEGACY_UNOWNED.every(function(c){ return j.missing[c]; })){
        LEGACY_UNOWNED.forEach(function(c){ delete j.missing[c]; });
        applied = applied.filter(function(x){ return LEGACY_UNOWNED.indexOf(x) < 0; });
      }
    }
    localStorage.setItem(KEY, JSON.stringify(j));
    localStorage.setItem('e7rta.unownedApplied', JSON.stringify(applied));
    localStorage.setItem('e7rta.ownedMig.v47', '1');
  }catch(e){}
}
function load(){
  migrateDefaultOwned();
  migrateOwnedV47();
  try{
    const j = JSON.parse(localStorage.getItem(KEY)||'{}');
    if(j.missing) S.missing = j.missing;
    if(j.owned) S.owned = j.owned;
    if(j.ownMode==='owned') S.ownMode = 'owned';
    if(j.first) S.first = j.first;
  }catch(e){}
  if(!S.missing) S.missing={};
  if(!S.owned) S.owned={};
  applyDefaultUnowned();
  rebuildMissing();
  savePrefs();     // v4.5.3 : 기본 미보유를 포함한 현재 값을 즉시 기록 (새로고침에서 사라지지 않게)
  loadDraft();
}

/* ---------------- draft order ---------------- */
// A = 선픽. 실제 순서: A1 · B1 B2 · A2 A3 · B3 B4 · A4 A5 · B5
const ORDER = ['A','B','B','A','A','B','B','A','A','B'];
function pickSeq(){
  const m = S.first==='me';
  return ORDER.map(x => x==='A' ? (m?'my':'opp') : (m?'opp':'my'));
}
function steps(){
  const out=[{t:'pre',s:'my',i:0},{t:'pre',s:'my',i:1},{t:'pre',s:'opp',i:0},{t:'pre',s:'opp',i:1}];
  const cnt={my:0,opp:0};
  pickSeq().forEach(function(side){ out.push({t:'pick',s:side,i:cnt[side]++}); });
  out.push({t:'ban',s:'my'});
  out.push({t:'ban',s:'opp'});
  return out;
}
function slotGet(st){
  if(st.t==='pre') return S[st.s+'Pre'][st.i];
  if(st.t==='pick') return S[st.s][st.i];
  if(st.t==='ban') return st.s==='my' ? S.myBan : S.oppBan;
  return null;
}
/* v4.15 : 보드 조합(프리밴 · 1~5픽)이 바뀌면 최종 밴은 무효 — 다시 골라야 한다.
   2026-11-26 사용자 제보: 밴픽을 끝낸 뒤 ✕로 내/상대 픽을 지우고 다시 채우면
   예전 최종 밴(S.myBan·S.oppBan)이 그대로 남아 nextStep()이 밴 단계를 건너뛰고
   '밴픽 끝' 화면이 떠서 최종 밴 추천(renderBanPanel)이 사라졌다.
   조합이 달라졌으니 밴도 무효로 보고, 마지막 픽을 채우면 밴 단계가 다시 열린다.
   · 밴 칸 자체의 ✕(st.t==='ban')는 그 밴만 지우는 기존 동작을 그대로 둔다. */
function invalidateBans(){
  const had = !!(S.myBan || S.oppBan || S.noOppBan);
  S.myBan = null; S.oppBan = null; S.noOppBan = false;
  return had;
}
function slotSet(st,code){
  if(st.t!=='ban' && (slotGet(st)||null) !== (code||null)) invalidateBans();
  if(st.t==='pre') S[st.s+'Pre'][st.i]=code;
  else if(st.t==='pick') S[st.s][st.i]=code;
  else if(st.t==='ban'){ if(st.s==='my') S.myBan=code; else S.oppBan=code; }
}

/* ---------------- v4.11 : '그 픽 차례의 당시 추천' 재계산 ----------------
   보드의 실제 밴픽 순서(steps)에서 대상 칸과 그 뒤 칸을 모두 비운 상태 = 그 차례 직전 보드.
   이 상태로 scorePick/scorePreban/banCandidates 를 다시 돌리면 당시 화면과 같은 목록이 나온다.
   (스냅샷을 따로 저장하지 않으므로 새로고침·localStorage 복원 뒤에도 그대로 동작한다) */
const sameStep = function(a,b){ return !!(a && b && a.t===b.t && a.s===b.s && (a.i||0)===(b.i||0)); };
function boardSnapshotState(){
  return {first:S.first, myPre:S.myPre.slice(), oppPre:S.oppPre.slice(),
          my:S.my.slice(), opp:S.opp.slice(), myBan:S.myBan, oppBan:S.oppBan,
          noOppBan:!!S.noOppBan, missing:S.missing, owned:S.owned, ownMode:S.ownMode};
}
function setSlotOn(stt, st, code){
  if(st.t==='pre'){ if(st.s==='my') stt.myPre[st.i]=code; else stt.oppPre[st.i]=code; }
  else if(st.t==='pick'){ if(st.s==='my') stt.my[st.i]=code; else stt.opp[st.i]=code; }
  else { if(st.s==='my') stt.myBan=code; else stt.oppBan=code; }
}
function stepOrderIndex(st){
  const all=steps();
  for(let k=0;k<all.length;k++){ if(sameStep(all[k],st)) return k; }
  return -1;
}
function stateBeforeStep(st){
  const all=steps(), idx=stepOrderIndex(st);
  const T=boardSnapshotState();
  all.forEach(function(x,k){ if(k>=idx) setSlotOn(T,x,null); });
  return T;
}
function computeRecsAt(st){
  if(!st) return null;
  const prevS=S, prevA=ACTIVE;
  let rec=null;
  try{ S=stateBeforeStep(st); ACTIVE=null; rec=computeRecs(); }
  catch(e){ rec=null; }
  S=prevS; ACTIVE=prevA;
  return rec;
}
function isNarrow(){ return !!(window.matchMedia && window.matchMedia('(max-width:920px)').matches); }
const pickIdxOf = (st)=> st.t==='pick' ? st.i : -1;
function nextStep(){
  const all = steps();
  for(let k=0;k<all.length;k++){
    const st=all[k];
    if(st.t==='ban' && st.s==='opp' && S.noOppBan) continue;   // 상대 최종 밴을 기록하지 않고 마친 상태
    if(!slotGet(st)) return st;
  }
  return null;
}
function activeStep(){ return ACTIVE || nextStep(); }
function mySlotsLeft(){ return S.my.filter(x=>!x).length; }


