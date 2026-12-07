/* ════════════════ v4.27 : 🔐 비공격 드래프트 기록 동기화 ════════════════
   사용자 요청(2026-11-29): "깃허브 링크에서 내가 고른 걸 너(피클)와 나만 볼 수 있게.
     매번 사진을 주기보다 고른 걸 피클도 볼 수 있어서 보완해 달라고 하면 바로 이해."
   · hologramer-VLSI/epic7-rta 는 Public → 여기에는 아무것도 올리지 않는다.
   · 사용자가 만든 '비공개' 저장소 + Fine-grained PAT(Contents: Read and write)만 쓴다.
   · 토큰은 이 브라우저 localStorage에만 저장 — HTML·레포·기록 JSON에 절대 넣지 않는다.
   · 기록 JSON에는 픽·밴·추천만 들어가고 계정 정보는 없다. */
const LOGKEY = {repo:'e7rta.log.repo', pat:'e7rta.log.pat', auto:'e7rta.log.auto'};
const LOG_DEFAULT_REPO = 'hologramer-VLSI/epic7-rta-logs';
let LOG_LAST_SIG = '';
let LOG_LIST = [];

function logCfg(){
  let repo='', pat='', auto=null;
  try{ repo = localStorage.getItem(LOGKEY.repo)||''; pat = localStorage.getItem(LOGKEY.pat)||''; auto = localStorage.getItem(LOGKEY.auto); }catch(e){}
  return {repo: repo || LOG_DEFAULT_REPO, custom: !!repo, pat: pat, auto: auto !== '0'};
}
function logSaveCfg(repo, pat, auto){
  try{
    if(repo != null) localStorage.setItem(LOGKEY.repo, repo);
    if(pat != null) localStorage.setItem(LOGKEY.pat, pat);
    localStorage.setItem(LOGKEY.auto, auto ? '1' : '0');
  }catch(e){}
}
function logMsg(t, cls){ const el=$('logMsg'); if(!el) return; el.textContent = t||''; el.className = 'logMsg'+(cls?' '+cls:''); }
function updateLogBadge(n){
  const b = $('logBadge'); if(!b) return;
  const cfg = logCfg();
  if(!cfg.pat){ b.textContent=''; return; }
  b.textContent = (typeof n==='number' && n>0) ? String(n) : 'ON';
}
function logRepoParts(str){
  const s = String(str||'').trim().replace(/^https?:\/\/github\.com\//,'').replace(/\.git$/,'').replace(/\/+$/,'');
  const p = s.split('/');
  if(p.length<2 || !p[0] || !p[1]) return null;
  return {owner:p[0], repo:p[1], full:p[0]+'/'+p[1]};
}
function b64enc(str){
  const bytes = new TextEncoder().encode(str);
  let bin=''; for(let i=0;i<bytes.length;i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function b64dec(b64){
  const bin = atob(String(b64||'').replace(/\s/g,''));
  const bytes = new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function logFileName(d){
  const p = n => String(n).padStart(2,'0');
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())+'.json';
}
function logHeaders(pat){ return {'Accept':'application/vnd.github+json','Authorization':'Bearer '+pat,'X-GitHub-Api-Version':'2022-11-28'}; }
async function ghApi(method, path, pat, body){
  const opt = {method: method, headers: logHeaders(pat)};
  if(body){ opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
  const res = await fetch('https://api.github.com'+path, opt);
  let j = null; try{ j = await res.json(); }catch(e){}
  if(!res.ok){
    const err = new Error(((j && j.message) ? j.message : ('HTTP '+res.status)) + ' ('+res.status+')');
    err.status = res.status; throw err;
  }
  return j;
}
/* ── 저장할 기록 ── (사진 대신 이 JSON 하나로 피클이 복기한다) */
function logPayload(){
  const nm = c => (c && H[c]) ? H[c].name : null;
  const out = {
    version: 'v4.41',
    savedAt: new Date().toISOString(),
    mode: S.first==='me' ? '선픽' : '후픽',
    vlsiPersonal: !!fitOn(),
    myPre: S.myPre.filter(Boolean).map(c=>({code:c, name:nm(c)})),
    opPre: S.oppPre.filter(Boolean).map(c=>({code:c, name:nm(c)})),
    myPicks: S.my.map(c=>c?{code:c, name:nm(c)}:null),
    opPicks: S.opp.map(c=>c?{code:c, name:nm(c)}:null),
    myFinalBan: S.myBan ? {code:S.myBan, name:nm(S.myBan)} : null,
    opFinalBan: S.oppBan ? {code:S.oppBan, name:nm(S.oppBan)} : null,
    estWinRate: null, estModel: null, h2h: null, compSyn: null,
    final4: {mine: myFinal4().map(nm), foe: oppFinal4().map(nm)},
    topRecsByStep: []
  };
  try{
    const t = teamEstimate();
    if(t){ out.estWinRate = t.cal!=null ? Math.round(t.cal*10)/10 : null;
           out.estModel = t.est!=null ? Math.round(t.est*10)/10 : null;
           out.h2h = t.h2h!=null ? Math.round(t.h2h*10)/10 : null;
           out.compSyn = t.mySyn!=null ? Math.round(t.mySyn*10)/10 : null; }
  }catch(e){}
  for(let i=0;i<5;i++){
    const row = {step:i+1, chosenCode:S.my[i]||null, chosen:nm(S.my[i]), top:[]};
    try{
      const rec = computeRecsAt({t:'pick', s:'my', i:i});
      if(rec && rec.arr) row.top = rec.arr.slice(0,5).map(function(x,j){
        return {rank:j+1, code:x.code, name:nm(x.code), sc:Math.round(x.sc*10)/10};
      });
    }catch(e){}
    out.topRecsByStep.push(row);
  }
  return out;
}
/* ── 업로드 / 테스트 / 목록 / 불러오기 ── */
async function uploadDraft(manual){
  const cfg = logCfg(), rp = logRepoParts(cfg.repo);
  if(!rp){ if(manual) logMsg('저장소를 owner/repo 형식으로 넣어 주세요.', 'err'); return false; }
  if(!cfg.pat){ if(manual) logMsg('GitHub 토큰을 먼저 넣어 주세요.'); return false; }
  if(!S.my.filter(Boolean).length){ if(manual) logMsg('아직 고른 카드가 없습니다.'); return false; }
  const name = logFileName(new Date());
  try{
    if(manual) logMsg('저장 중…');
    await ghApi('PUT', '/repos/'+rp.full+'/contents/drafts/'+name, cfg.pat,
      {message:'draft '+name, content: b64enc(JSON.stringify(logPayload(), null, 1))});
    logMsg('저장 완료 — drafts/'+name, 'ok');
    updateLogBadge(LOG_LIST.length+1);
    if($('logOv') && $('logOv').classList.contains('show')) logList();
    return true;
  }catch(e){
    logMsg('저장 실패 — '+e.message
      + (e.status===403 ? ' · 토큰 권한(Contents: Read and write)과 저장소 선택을 확인하세요' : '')
      + (e.status===404 ? ' · 저장소 이름·토큰 권한(Contents)을 확인하세요' : ''), 'err');
    return false;
  }
}
async function logTest(){
  const cfg = logCfg(), rp = logRepoParts(cfg.repo);
  if(!rp){ logMsg('저장소를 owner/repo 형식으로 넣어 주세요.', 'err'); return false; }
  if(!cfg.pat){ logMsg('GitHub 토큰을 먼저 넣어 주세요.'); return false; }
  try{
    logMsg('연결 확인 중…');
    const info = await ghApi('GET', '/repos/'+rp.full, cfg.pat);
    if(!info.private){
      logMsg('연결됐지만 이 저장소는 공개입니다 — 내 기록이 공개되므로 비공개 저장소를 쓰세요.', 'err');
      return false;
    }
    let folder = '아직 drafts 폴더 없음(첫 저장 때 자동 생성)';
    try{ const arr = await ghApi('GET', '/repos/'+rp.full+'/contents/drafts', cfg.pat);
         folder = Array.isArray(arr) ? ('저장된 기록 '+arr.filter(function(x){ return /\.json$/.test(x.name||''); }).length+'개') : folder; }catch(e){ if(e.status!==404) throw e; }
    logMsg('연결 OK — '+rp.full+' (비공개) · '+folder, 'ok');
    updateLogBadge();
    logList();
    return true;
  }catch(e){
    logMsg('연결 실패 — '+e.message
      + (e.status===401 ? ' · 토큰이 만료됐거나 잘못됐습니다' : '')
      + (e.status===404 ? ' · 저장소 이름 또는 토큰의 저장소 선택을 확인하세요' : ''), 'err');
    return false;
  }
}
async function logList(){
  const cfg = logCfg(), rp = logRepoParts(cfg.repo);
  const box = $('logList'); if(!box) return;
  if(!rp || !cfg.pat){ box.innerHTML = '<div class="sub" style="font-size:10.5px">저장소·토큰을 넣고 연결 테스트를 하세요.</div>'; return; }
  try{
    const arr = await ghApi('GET', '/repos/'+rp.full+'/contents/drafts', cfg.pat);
    LOG_LIST = (Array.isArray(arr) ? arr : []).filter(x=>x && /\.json$/.test(x.name||''));
    LOG_LIST.sort((a,b)=> (b.name||'').localeCompare(a.name||''));
    updateLogBadge(LOG_LIST.length);
    if(!LOG_LIST.length){ box.innerHTML = '<div class="sub" style="font-size:10.5px">아직 저장된 기록이 없습니다.</div>'; return; }
    box.innerHTML = LOG_LIST.slice(0,30).map(function(f,i){
      const nm = (f.name||'').replace('.json','');
      return '<div class="logItem" data-logopen="'+i+'"><b>'+esc(nm)+'</b><span class="sub">'+(f.size? Math.round(f.size/102.4)/10+'KB':'')+'</span></div>';
    }).join('');
  }catch(e){
    box.innerHTML = '<div class="sub" style="font-size:10.5px">목록을 못 읽었습니다 — '+esc(e.message)+'</div>';
  }
}
async function logLoad(idx){
  const cfg = logCfg(), rp = logRepoParts(cfg.repo);
  const f = LOG_LIST[idx]; if(!rp || !cfg.pat || !f) return;
  try{
    logMsg('불러오는 중…', '');
    const j = await ghApi('GET', '/repos/'+rp.full+'/contents/drafts/'+encodeURIComponent(f.name), cfg.pat);
    const data = JSON.parse(b64dec(j.content||''));
    const okLoad = applyRecord(data);
    if(okLoad){ logMsg('불러왔습니다 — '+f.name, 'ok'); closeLog(); }
    else logMsg('기록 형식을 읽을 수 없습니다.', 'err');
  }catch(e){ logMsg('불러오기 실패 — '+e.message, 'err'); }
}
/* 코드·이름 어느 쪽으로 저장돼도 보드에 올린다 */
function logCodeOf(x){
  if(!x) return null;
  if(typeof x === 'string') return H[x] ? x : null;
  if(x.code && H[x.code]) return x.code;
  if(x.name){ const hh = LIST.filter(function(y){ return y.name===x.name; })[0]; return hh ? hh.code : null; }
  return null;
}
function logPad(arr, n){
  const out = new Array(n).fill(null);
  (arr||[]).slice(0,n).forEach(function(x,i){ out[i] = logCodeOf(x); });
  return out;
}
function applyRecord(d){
  if(!d || typeof d !== 'object') return false;
  const myPre = logPad(d.myPre, 2), opPre = logPad(d.opPre, 2);
  const my = logPad(d.myPicks, 5), opp = logPad(d.opPicks, 5);
  const used = {};
  myPre.concat(opPre).forEach(function(c){ if(c) used[c]=1; });
  [my,opp].forEach(function(t){ for(let i=0;i<5;i++){ const c=t[i]; if(!c) continue; if(used[c]) t[i]=null; else used[c]=1; } });
  let myBan = logCodeOf(d.myFinalBan), opBan = logCodeOf(d.opFinalBan);
  if(myBan && (opp.indexOf(myBan)<0 || opp.indexOf(myBan)===2)) myBan = null;
  if(opBan && (my.indexOf(opBan)<0 || my.indexOf(opBan)===2)) opBan = null;
  S.first = d.mode==='선픽' ? 'me' : 'opp';
  S.myPre = myPre; S.oppPre = opPre; S.my = my; S.opp = opp;
  S.myBan = myBan; S.oppBan = opBan; S.noOppBan = false;
  ACTIVE = null; HISTVIEW = null;
  try{ FIT.on = !!d.vlsiPersonal; localStorage.setItem('e7rta.fit', FIT.on?'1':'0'); renderFit(); }catch(e){}
  try{ save(); }catch(e){}
  LOG_LAST_SIG = '';
  renderAll();
  return !!my.some(Boolean);
}
/* 밴픽이 끝나면 자동 저장 — 같은 조합은 한 번만 */
function logAutoMaybe(){
  try{
    if(!S.myBan || !S.oppBan) return;
    const sig = [S.first, S.myPre.join(','), S.oppPre.join(','), S.my.join(','), S.opp.join(','), S.myBan, S.oppBan].join('|');
    if(sig === LOG_LAST_SIG) return;
    LOG_LAST_SIG = sig;
    const cfg = logCfg();
    if(!cfg.auto || !cfg.pat) return;
    uploadDraft(false);
  }catch(e){}
}
/* ── 모달 열기/닫기 ── */
function openLog(){
  const cfg = logCfg();
  const r = $('logRepo'); if(r) r.value = cfg.repo;
  const p = $('logPat'); if(p) p.value = cfg.pat;
  const a = $('logAuto'); if(a) a.checked = cfg.auto;
  const ov = $('logOv'); if(ov) ov.classList.add('show');
  logMsg(cfg.pat ? '저장된 토큰으로 연결할 수 있습니다.' : '토큰은 이 브라우저(localStorage)에만 저장됩니다 — HTML·레포·기록 파일에 남지 않습니다.');
  if(cfg.pat) logList();
}
function closeLog(){ const ov = $('logOv'); if(ov) ov.classList.remove('show'); }
(function(){
  const b = $('btnLog'); if(b) b.addEventListener('click', openLog);
  const c = $('logClose'); if(c) c.addEventListener('click', closeLog);
  const ov = $('logOv'); if(ov) ov.addEventListener('click', function(e){ if(e.target===ov) closeLog(); });
  const sv = $('logSave'); if(sv) sv.addEventListener('click', function(){
    logSaveCfg($('logRepo').value.trim(), $('logPat').value, $('logAuto').checked);
    logMsg('저장했습니다.', 'ok'); updateLogBadge();
  });
  const t = $('logTest'); if(t) t.addEventListener('click', function(){
    logSaveCfg($('logRepo').value.trim(), $('logPat').value, $('logAuto').checked); logTest();
  });
  const now = $('logNow'); if(now) now.addEventListener('click', function(){
    logSaveCfg($('logRepo').value.trim(), $('logPat').value, $('logAuto').checked); uploadDraft(true);
  });
  const rf = $('logRefresh'); if(rf) rf.addEventListener('click', function(){
    logSaveCfg($('logRepo').value.trim(), $('logPat').value, $('logAuto').checked); logList();
  });
  const fg = $('logForget'); if(fg) fg.addEventListener('click', function(){
    try{ localStorage.removeItem(LOGKEY.pat); }catch(e){}
    const p = $('logPat'); if(p) p.value='';
    updateLogBadge(); logMsg('토큰을 지웠습니다 — 자동 저장도 멈춥니다.');
  });
  const ls = $('logList'); if(ls) ls.addEventListener('click', function(e){
    const it = e.target.closest('[data-logopen]');
    if(it) logLoad(+it.getAttribute('data-logopen'));
  });
  const ro = $('logRepo'), pa = $('logPat'), au = $('logAuto');
  [ro,pa].forEach(function(el){ if(el) el.addEventListener('change', function(){
    logSaveCfg(ro.value.trim(), pa.value, au.checked); updateLogBadge(); }); });
  if(au) au.addEventListener('change', function(){ logSaveCfg(ro.value.trim(), pa.value, au.checked); });
  updateLogBadge();
})();

