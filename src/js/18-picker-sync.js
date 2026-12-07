/* ---------------- hero picker grid ---------------- */
const CHOSUNG='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function chosung(str){
  let out='';
  for(const ch of str){
    const c=ch.charCodeAt(0);
    if(c>=0xAC00 && c<=0xD7A3){ out += CHOSUNG[Math.floor((c-0xAC00)/588)]; }
    else out += ch;
  }
  return out;
}
LIST.forEach(h=>{ h._cs = chosung(h.name); h._low = h.name.toLowerCase(); });
function matchQ(h,q){
  if(!q) return true;
  q=q.trim(); if(!q) return true;
  const low=q.toLowerCase().replace(/\s+/g,'');
  if(h._low.replace(/\s+/g,'').indexOf(low)>=0) return true;
  if(h._cs.indexOf(q.replace(/\s+/g,''))>=0) return true;
  return false;
}
function renderGrid(){
  const arr = LIST.filter(h=>{
    if(FILTER.el && h.el!==FILTER.el) return false;
    if(FILTER.job && h.job!==FILTER.job) return false;
    if(!matchQ(h,FILTER.q)) return false;
    return true;
  });
  const blocked = blockedForStep();
  const a = activeStep();
  const oppTurn = !!(a && a.s==='opp');
  $('heroGrid').innerHTML = arr.map(function(h){
    // 상대 차례에는 내 미보유 여부로 흐리게 표시하지 않는다 (v4.18)
    const gone=!oppTurn && isMissing(h.code);
    let cls='tile'; if(gone) cls+=' gone'; if(blocked[h.code]) cls+=' blocked';
    return '<button class="'+cls+'" data-hero="'+h.code+'" title="'+esc(h.name)+' · '+elName(h.el)+' '+jobName(h.job)+' · '+statLine(h)+(h.noteFull?' · '+esc(String(h.noteFull).slice(0,140)):'')+(gone?' (내가 없는 영웅)':'')+(blocked[h.code]?' (지금은 선택 불가)':'')+'">'
      + '<span class="ini">'+esc(h.name.slice(0,1))+'</span>'
      + '<img src="'+IMG(h.code)+'" loading="lazy" onerror="this.style.display=\'none\'">'
      + elIcon(h.el) + jobIcon(h.job)
      + '<span class="cap">'+esc(h.name)+'</span></button>';
  }).join('');
  $('gridCount').textContent = arr.length+' / '+LIST.length+'명';
  $('gridNote').textContent = oppTurn ? '누르면 상대 기록 · 흐린 칸은 선택 불가' : '흐린 칸은 이미 뽑혀 선택 불가';
  $('pickHint').textContent = oppTurn ? '누르면 상대 밴픽 기록' : '누르면 지금 칸에 들어감';
}

/* ---------------- sync ----------------
   공식 엔드포인트는 CORS 허용 출처가 https://epic7.onstove.com 뿐이라
   file://(origin null)·일반 웹 출처에서는 브라우저가 응답을 읽을 수 없습니다.
   → ① 직접 호출 시도(정확한 실패 사유 기록) ② 로컬 프록시가 설정돼 있으면 자동 사용
      ③ 둘 다 안 되면 내장 스냅샷으로 동작 (자동 갱신은 서버측 새로고침 스크립트 담당) */
const API = {
  season: 'https://e7api.onstove.com/gameApi/getSeasonList',
  heroes: 'https://static-pubcomm.onstove.com/gameRecord/epic7/epic7_hero.json',
  popular: function(season, grade, page){
    return 'https://e7api.onstove.com/gameApi/getPopularHero?season_code=' + season + '&grade_code=' + grade + '&current_page=' + page + '&lang=ko';
  }
};
let PROXY = '';
try{ PROXY = localStorage.getItem('e7rta.proxy') || ''; }catch(e){}
function target(u){
  if(!PROXY) return u;
  const sep = PROXY.indexOf('?') >= 0 ? '&' : '?';
  return PROXY + sep + 'url=' + encodeURIComponent(u);
}
let SYNC = {state:'idle', items:[], season:null, at:null, liveHeroes:0, mode:'snapshot'};
function syncChip(){
  const c=$('syncChip'); if(!c) return;
  if(SYNC.state==='busy'){ c.className='chip'; c.textContent='⟳ 최신화 확인 중…'; }
  else if(SYNC.state==='live'){
    c.className='chip ok';
    c.textContent='🟢 실시간 동기화 완료 · '+(SYNC.season||META.season.name)+' · '+(SYNC.at||'')+' · '+SYNC.liveHeroes+'명';
  }
  else if(SYNC.state==='blocked'){ c.className='chip warn'; c.textContent='저장된 최신 데이터 · '+fvDate(); }
  else { c.className='chip'; c.textContent='스냅샷 '+fvDate(); }
  renderSyncList();
}
function fvDate(){ return (META.season.built||META.season.updated||'').slice(0,10); }
function renderSyncList(){
  const box=$('syncList'); if(!box) return;
  const rows = SYNC.items.map(function(it){
    return '<div class="it"><div><b>'+esc(it.name)+'</b><br><span>'+esc(it.detail)+'</span></div><span class="chip '+(it.ok?'ok':'bad')+'" style="height:22px">'+(it.ok?'200 OK':'차단')+'</span></div>';
  }).join('');
  const mode = SYNC.mode==='live' ? '프록시 경유 실시간' : '내장 스냅샷';
  box.innerHTML = (rows||'<div class="sub">아직 확인 전입니다.</div>')
    + '<div class="it"><div><b>현재 모드</b><br><span>'+mode+' · 스냅샷 '+fvDate()+' 생성</span></div>'
    + '<button class="btn" id="btnSync2" style="height:24px">🔄 지금 최신화</button></div>'
    + '<div class="it" style="grid-template-columns:1fr"><div><b>프록시(선택)</b><br><span>로컬 프록시 주소를 넣으면 공식 API를 실시간으로 받아옵니다. (예: http://127.0.0.1:8765/fetch)</span>'
    + '<div style="display:flex;gap:5px;margin-top:5px"><input id="proxyIn" value="'+esc(PROXY)+'" placeholder="http://127.0.0.1:8765/fetch" style="flex:1;height:26px;border-radius:7px;border:1px solid #26395c;background:#0a1322;color:#e9effc;padding:0 8px;font-size:11px">'
    + '<button class="btn" id="proxySave" style="height:26px">저장</button></div></div></div>';
  const b1=$('btnSync2'); if(b1) b1.onclick=function(){ trySync(true); };
  const b2=$('proxySave'); if(b2) b2.onclick=function(){
    const v=($('proxyIn').value||'').trim();
    PROXY=v; try{ localStorage.setItem('e7rta.proxy', v); }catch(e){}
    toast(v?'프록시 저장 — 최신화를 다시 시도합니다':'프록시 해제 — 내장 스냅샷 사용');
    trySync(true);
  };
}
async function jfetch(u, method){
  const opt = method==='POST'
    ? {method:'POST', headers:{'Content-Type':'application/json'}, body:'{}'}
    : {method:'GET'};
  const res = await fetch(target(u), Object.assign({mode:'cors', cache:'no-store'}, opt));
  if(!res.ok) throw new Error('HTTP '+res.status);
  return res.json();
}
async function allPages(season, grade){
  let rows=[], page=1, total=0;
  for(;;){
    const d = await jfetch(API.popular(season, grade, page), 'POST');
    if(!d || d.code!==0) throw new Error('API code '+((d&&d.code)||'?'));
    const v=d.value||{}; total=v.total_count||0;
    const body=v.result_body||[];
    rows=rows.concat(body);
    if(!body.length || rows.length>=(total||0) || page>=60) break;
    page++;
  }
  return rows;
}
async function trySync(manual){
  SYNC.state='busy'; SYNC.items=[]; SYNC.at=null; syncChip();
  const items=[];
  let season=null, heroCount=0, tiers={};
  try{
    const sl = await jfetch(API.season, 'POST');
    const list = (sl.value&&sl.value.result_body)||[];
    const now = list.filter(s=>s.is_now_season===1)[0] || list[0];
    season = now;
    items.push({name:'getSeasonList', ok:true,
      detail:(now? (now.name+' ('+now.season_code+') '+now.startDate.slice(0,10)+'~'+now.endDate.slice(0,10)) : '시즌 목록 수신')+' · '+list.length+'개 시즌'});
  }catch(e){
    items.push({name:'getSeasonList', ok:false, detail:errText(e)});
  }
  try{
    const hj = await jfetch(API.heroes, 'GET');
    const ko = hj.ko||[];
    heroCount = ko.length;
    items.push({name:'epic7_hero.json (전체 영웅)', ok:true, detail:'한국어 영웅 '+heroCount+'명 수신'});
  }catch(e){
    items.push({name:'epic7_hero.json (전체 영웅)', ok:false, detail:errText(e)});
  }
  if(season){
    for(const g of ['master','champion','legend']){
      try{
        const rows = await allPages(season.season_code, g);
        tiers[g] = rows;
        items.push({name:'getPopularHero · '+g, ok:true, detail:rows.length+'행 · 픽/승/밴·상성·시너지'});
      }catch(e){
        items.push({name:'getPopularHero · '+g, ok:false, detail:errText(e)});
      }
    }
  }
  SYNC.items=items;
  const live = items.filter(x=>x.name.indexOf('getPopularHero')===0 && x.ok).length;
  if(live && season){
    applyLive(season, tiers, heroCount);
    SYNC.state='live'; SYNC.mode='live'; SYNC.season=season.name; SYNC.liveHeroes=HEROCOUNT();
    SYNC.at=new Date().toTimeString().slice(0,5);
    try{ localStorage.setItem('e7rta.live', JSON.stringify({at:Date.now(), season:season, heroCount:heroCount, tiers:tiers})); }catch(e){}
    toast('실시간 동기화 완료 — '+season.name+' ('+SYNC.at+')');
  } else {
    SYNC.state='blocked'; SYNC.mode='snapshot';
    if(manual) toast('브라우저에서는 공식 사이트 응답을 직접 읽을 수 없어 저장된 최신 데이터로 계산합니다');
  }
  syncChip(); renderAll();
}
function errText(e){
  const m=(e&&e.message)||String(e);
  if(m.indexOf('Failed to fetch')>=0 || m==='TypeError: Failed to fetch') return 'CORS/네트워크 차단 — 응답 헤더에 Access-Control-Allow-Origin 없음';
  if(m.indexOf('HTTP 403')>=0) return 'HTTP 403 — 서버가 이 출처를 허용하지 않음';
  return m;
}
function HEROCOUNT(){ return LIST.length; }

/* 실시간 수신 데이터(시즌·영웅·통계)를 현재 앱 데이터에 병합 */
function applyLive(season, tiers, heroCount){
  // 1) 시즌
  META.season.name = season.name;
  META.season.code = season.season_code;
  META.season.start = (season.startDate||'').slice(0,10);
  META.season.end = (season.endDate||'').slice(0,10);
  META.season.state = season.is_now_season===1 ? '진행 중' : '종료(프리시즌)';
  META.season.updated = new Date().toISOString().slice(0,10);
  // 2) 통계(전 등급 가중 통합) — 서버 응답 형식 그대로 사용
  const W={master:.5, champion:.3, legend:.2};
  const byCode={};
  ['master','champion','legend'].forEach(function(g){
    (tiers[g]||[]).forEach(function(r){
      const c=r.hero_code; if(!c || c[0]!=='c') return;
      (byCode[c]=byCode[c]||{})[g]=r;
    });
  });
  Object.keys(byCode).forEach(function(c){
    const rec=byCode[c]; let pw=0, p=0, w=0, b=0;
    ['master','champion','legend'].forEach(function(g){
      const r=rec[g]; if(!r) return;
      const wt=W[g]; pw+=wt;
      p+=(r.pick_rate||0)*wt; w+=(r.win_rate||0)*wt; b+=(r.ban_rate||0)*wt;
    });
    let h=H[c];
    if(!h){ return; }  // 영웅 마스터 목록에 없는 코드는 3)에서 처리
    h.pick=p/pw; h.win=w/pw; h.ban=b/pw;
    h.ctr=(rec.legend||rec.champion||rec.master).hard_heroes||h.ctr;
    h.syn=(rec.legend||rec.champion||rec.master).with_heroes||h.syn;
  });
  /* v4.10 : 실시간 수신값도 공식 hard_heroes(3명)라 392명 DB로 다시 덮어 병합한다 */
  applyFullData(); syncHeroMeta();
  // 3) 신규 영웅(마스터 목록 기준) — 예전에 받아둔 목록과 비교
  //    (영웅 이름/속성/직업은 프록시 경유 시 epic7_hero.json으로 갱신)
  LIST.sort(function(a,b){ return (b.pick*1.3+b.ban*0.9+Math.max(0,b.win-50)*0.4) - (a.pick*1.3+a.ban*0.9+Math.max(0,a.win-50)*0.4); });
  LIST.forEach(function(h,i){ h.rank=i+1; });
  $('iSeason').textContent = META.season.name+' ('+META.season.code+') · '+META.season.start+' ~ '+META.season.end+' · '+META.season.state;
  $('iData').textContent = LIST.length+'명 영웅 · 실시간 수신 '+new Date().toLocaleString('ko-KR')+' · 통합 가중 마스터 50/챔피언 30/레전드 20';
}

