(function(){
"use strict";
const META = JSON.parse(document.getElementById('meta-data').textContent);
const MATCH = (function(){ try{ return JSON.parse(document.getElementById('match-data').textContent); }catch(e){ return null; } })();
const PLAYER = (function(){ try{ return JSON.parse(document.getElementById('player-data').textContent); }catch(e){ return null; } })();
const playerStats = (PLAYER && PLAYER.playerStats) ? PLAYER.playerStats : null;
const roleModel = (PLAYER && PLAYER.roleModel) ? PLAYER.roleModel : null;
/* 내가 없는 영웅 기본 목록 — 코드를 넣어두면 앱을 처음 열 때 자동으로 '없는 영웅'으로 잡힙니다.
   현재 기본값: 내가 없는 영웅 4명 (보검의 군주 이세리아·바니걸 명탐정 모로·살로메·파도의 균열 엘비라)
   ※ 노토스(c2181)는 2026-11 안에 뽑기로 해서 기본 '보유'로 바꿨습니다(v4.5.2, 사용자 지시).
   예) const DEFAULT_UNOWNED = ['c6024','c2187'];  (빈 배열이면 아무 것도 제외하지 않음) */
/* v4.7 : 사용자가 "내 보유 풀은 생각하지마, 픽 추천에 맞출거야"라고 지시 → 기본 미보유 없음(392/392).
   필요하면 영웅함에서 직접 '✕ 없는 영웅'으로 뺄 수 있다. */
const DEFAULT_UNOWNED = [];
const LEGACY_UNOWNED = ['c6024','c2187','c2184','c2148'];   // v4.6.1까지의 기본 미보유
/* v4.5.2 : 예전 기본값 때문에 이미 '없는 영웅'으로 저장된 카드를 1회 되돌린다.
   localStorage에는 예전 기본값이 그대로 남아 있으므로, 자동 적용 기록(e7rta.unownedApplied)에
   남아 있는 카드만 골라 되돌리고, 사용자가 직접 만진 값은 건드리지 않는다. */
const DEFAULT_OWNED_FIX = ['c2181'];   // 노토스 — 기본 보유 전환
function migrateDefaultOwned(){
  let done = false;
  try{ done = localStorage.getItem('e7rta.ownedFix.v452') === '1'; }catch(e){ return; }
  if(done) return;
  try{
    let applied = JSON.parse(localStorage.getItem('e7rta.unownedApplied') || '[]');
    if(!Array.isArray(applied)) applied = [];
    const j = JSON.parse(localStorage.getItem(KEY) || '{}');
    let touched = false;
    DEFAULT_OWNED_FIX.forEach(function(c){
      if(applied.indexOf(c) < 0) return;              // 자동 적용된 적 없음 = 사용자가 정한 값 → 그대로 둔다
      if(j.ownMode === 'owned'){                       // '보유만' 모드: 보유 목록에 되돌려 넣는다
        if(!j.owned) j.owned = {};
        if(!j.owned[c]){ j.owned[c] = 1; touched = true; }
      } else if(j.missing && j.missing[c]){            // 기본 모드: 미보유 표시를 지운다
        delete j.missing[c]; touched = true;
      }
      applied = applied.filter(function(x){ return x !== c; });
      touched = true;
    });
    if(touched){
      localStorage.setItem(KEY, JSON.stringify(j));
      localStorage.setItem('e7rta.unownedApplied', JSON.stringify(applied));
    }
    localStorage.setItem('e7rta.ownedFix.v452', '1');
  }catch(e){}
}
const EL = {fire:['화염','#ff6b4a'],ice:['냉기','#57c8ff'],wind:['자연','#3ee08a'],light:['빛','#ffd75e'],dark:['어둠','#b98cff'],aether:['에테르','#e8e3ff']};
/* v5.1 : 2026-12-10 업데이트 신규 속성 '에테르' — 공식 코드 표기가 확정되지 않아 aether/ether 류는 모두 aether 로 맞춘다 */
function normEl(e){ const s=String(e||'').toLowerCase(); return (s.indexOf('aeth')>=0 || s.indexOf('ether')>=0 || s==='에테르') ? 'aether' : (e||''); }
const JOB = {warrior:'전사',knight:'기사',assassin:'도적',ranger:'사수',mage:'마법사',manauser:'정령사'};
