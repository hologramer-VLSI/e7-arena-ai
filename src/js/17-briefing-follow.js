/* ════════════════════════════════════════════════════════════════════
   v4.9 : ⚡ 3초 실전 브리핑
   픽이 끝나면 게임은 거의 바로 시작된다 — 긴 분석을 읽을 시간이 없다.
   그래서 최상단에 4줄만 남긴다.
     ① 오프닝(선턴·첫 스킬) ② 소울번 대상·이유 ③ 킬 1·2순위 ④ 핵심 금기
   나머지 상세 분석(1턴 오프닝·위협·점사 루트·연계·턴별·규칙)은
   <details> '상세 분석 보기' 안으로 접어 화면을 짧게 유지한다.

   SOULB = 영웅별 실제 소울번 데이터 (work/skills 원문의 "(-N souls)" 표기에서 추출)
     [스킬번호, 소울 비용, 효과]   예) 카웨릭 [2, -20, '효저 무시'], 레테 [3, -20, '추가 턴']
   ════════════════════════════════════════════════════════════════════ */
const SOULB = {"c0002":[2,-10,"추가 공격"],"c1001":[2,-10,"아군 협공"],"c1002":[2,-10,"쿨타임 감소"],"c1003":[3,-10,"쿨타임 감소"],"c1004":[1,-20,"추가 턴"],"c1006":[1,-10,"피해량 증가"],"c1007":[3,-10,"피해량 증가"],"c1008":[3,-10,"효과 강화"],"c1009":[3,-10,"효과 강화"],"c1011":[3,-10,"피해량 증가"],"c1014":[3,-10,"피해량 증가"],"c1015":[2,-10,"피해량 증가"],"c1016":[2,-20,"효저 무시"],"c1017":[3,-10,"회복량 증가"],"c1018":[2,-10,"회복량 증가"],"c1019":[1,-20,"아군 협공"],"c1020":[3,-20,"추가 턴"],"c1021":[1,-20,"추가 턴"],"c1022":[1,-20,"아군 협공"],"c1023":[1,-10,"아군 협공"],"c1024":[1,-10,"아군 협공"],"c1027":[3,-10,"효과 강화"],"c1029":[2,-10,"효과 확률 100%"],"c1030":[1,-10,"피해량 증가"],"c1031":[3,-20,"행게 증가"],"c1034":[2,-10,"쿨타임 감소"],"c1035":[3,-10,"피해량 증가"],"c1037":[1,-10,"효과 확률 100%"],"c1038":[3,-20,"피해량 증가"],"c1039":[2,-10,"효과 강화"],"c1040":[2,-10,"피해량 증가"],"c1042":[1,-10,"효과 확률 100%"],"c1043":[2,-10,"쿨타임 감소"],"c1044":[2,-20,"효과 확률 100%"],"c1046":[2,-10,"효저 무시"],"c1047":[2,-20,"추가 턴"],"c1048":[3,-20,"효저 무시"],"c1050":[2,-10,"효과 확률 100%"],"c1053":[3,-20,"효저 무시"],"c1054":[3,-10,"효과 강화"],"c1055":[1,-10,"추가 공격"],"c1060":[1,-10,"효과 강화"],"c1062":[3,-20,"보호막 강화"],"c1065":[2,-20,"추가 턴"],"c1067":[1,-20,"아군 협공"],"c1069":[2,-20,"효저 무시"],"c1070":[3,-20,"추가 턴"],"c1073":[2,-20,"효저 무시"],"c1074":[1,-10,"효과 확률 100%"],"c1076":[3,-20,"보호막 강화"],"c1079":[3,-10,"피해량 증가"],"c1080":[2,-20,"추가 턴"],"c1081":[2,-20,"효저 무시"],"c1083":[3,-20,"추가 턴"],"c1086":[2,-20,"추가 턴"],"c1087":[3,-10,"피해량 증가"],"c1089":[1,-20,"추가 턴"],"c1090":[3,-10,"회복량 증가"],"c1091":[1,-20,"효과 강화"],"c1092":[3,-10,"효저 무시"],"c1094":[3,-20,"추가 턴"],"c1095":[3,-10,"피해량 증가"],"c1096":[3,-20,"효저 무시"],"c1097":[3,-10,"효과 강화"],"c1099":[3,-10,"효과 확률 100%"],"c1100":[1,-10,"효과 확률 100%"],"c1101":[1,-20,"추가 턴"],"c1102":[1,-20,"효과 강화"],"c1103":[3,-10,"피해량 증가"],"c1104":[1,-10,"효저 무시"],"c1106":[3,-10,"쿨타임 감소"],"c1107":[1,-10,"효과 강화"],"c1109":[3,-20,"추가 턴"],"c1110":[3,-20,"추가 턴"],"c1111":[2,-20,"추가 턴"],"c1112":[1,-20,"추가 턴"],"c1113":[2,-10,"효과 강화"],"c1114":[1,-10,"추가 공격"],"c1115":[1,-10,"아군 협공"],"c1117":[1,-10,"효과 강화"],"c1118":[3,-10,"효저 무시"],"c1119":[1,-10,"피해량 증가"],"c1121":[3,-10,"쿨타임 감소"],"c1122":[1,-20,"추가 턴"],"c1123":[1,-10,"추가 공격"],"c1124":[1,-10,"효과 강화"],"c1125":[1,-10,"효과 확률 100%"],"c1126":[3,-20,"효저 무시"],"c1127":[1,-10,"효과 강화"],"c1128":[1,-10,"피해량 증가"],"c1129":[1,-20,"추가 턴"],"c1130":[1,-10,"효과 확률 100%"],"c1131":[3,-10,"피해량 증가"],"c1132":[1,-10,"효과 확률 100%"],"c1133":[3,-10,"강화 전부 해제"],"c1134":[3,-10,"쿨타임 감소"],"c1135":[1,-20,"추가 턴"],"c1137":[1,-10,"효과 확률 100%"],"c1138":[1,-10,"피해량 증가"],"c1139":[1,-10,"효과 확률 100%"],"c1140":[1,-10,"효과 확률 100%"],"c1141":[3,-10,"강화 2개 해제"],"c1142":[3,-20,"효저 무시"],"c1143":[1,-10,"행게 증가"],"c1144":[1,-10,"행게 증가"],"c1145":[2,-10,"보호막 강화"],"c1146":[1,-10,"피해량 증가"],"c1147":[3,-20,"효저 무시"],"c1148":[1,-20,"추가 턴"],"c1150":[3,-20,"효저 무시"],"c1151":[3,-20,"효저 무시"],"c1152":[3,-10,"쿨타임 감소"],"c1153":[1,-10,"방어력 감소"],"c1154":[1,-10,"효과 확률 100%"],"c1155":[1,-20,"추가 턴"],"c1156":[3,-10,"쿨타임 감소"],"c1157":[1,-10,"피해량 증가"],"c1158":[1,-10,"피해량 증가"],"c1159":[3,-10,"피해량 증가"],"c1160":[3,-20,"효저 무시"],"c1161":[1,-10,"아군 협공"],"c1162":[1,-10,"아군 협공"],"c1163":[1,-20,"효과 강화"],"c1168":[2,-20,"효저 무시"],"c1169":[3,-10,"추가 턴"],"c1170":[1,-10,"회복량 증가"],"c1171":[1,-20,"아군 협공"],"c1172":[1,-10,"피해량 증가"],"c1173":[1,-10,"아군 협공"],"c1174":[3,-10,"피해량 증가"],"c1176":[1,-10,"피해량 증가"],"c1178":[3,-10,"쿨타임 감소"],"c1179":[1,-20,"아군 협공"],"c1180":[3,-20,"효저 무시"],"c1182":[1,-10,"회복량 증가"],"c1183":[3,-10,"쿨타임 감소"],"c1192":[3,-10,"명중 100%"],"c2001":[2,-10,"효저 무시"],"c2002":[1,-10,"효과 강화"],"c2003":[2,-10,"효과 확률 100%"],"c2004":[3,-20,"효저 무시"],"c2005":[2,-20,"효과 확률 100%"],"c2006":[2,-20,"효저 무시"],"c2007":[3,-10,"피해량 증가"],"c2008":[3,-10,"쿨타임 감소"],"c2009":[3,-10,"추가 턴"],"c2010":[3,-20,"효저 무시"],"c2011":[3,-10,"피해량 증가"],"c2012":[3,-10,"피해량 증가"],"c2013":[3,-10,"효저 무시"],"c2014":[3,-10,"피해량 증가"],"c2015":[3,-20,"쿨타임 감소"],"c2016":[1,-10,"피해량 증가"],"c2017":[2,-20,"추가 턴"],"c2019":[1,-20,"아군 협공"],"c2020":[3,-10,"쿨타임 감소"],"c2021":[3,-20,"추가 턴"],"c2022":[1,-20,"아군 협공"],"c2023":[1,-10,"피해량 증가"],"c2024":[3,-20,"효저 무시"],"c2027":[3,-10,"피해량 증가"],"c2028":[2,-20,"효저 무시"],"c2029":[3,-20,"추가 턴"],"c2031":[3,-20,"추가 턴"],"c2033":[3,-20,"피해량 증가"],"c2035":[3,-10,"쿨타임 감소"],"c2037":[1,-20,"피해량 증가"],"c2038":[2,-10,"피해량 증가"],"c2039":[1,-10,"효저 무시"],"c2042":[3,-10,"쿨타임 감소"],"c2043":[3,-20,"추가 턴"],"c2046":[3,-20,"효저 무시"],"c2047":[1,-10,"피해량 증가"],"c2048":[1,-10,"효과 강화"],"c2049":[1,-20,"추가 턴"],"c2050":[1,-20,"추가 턴"],"c2053":[1,-20,"회복량 증가"],"c2054":[1,-10,"효과 확률 100%"],"c2062":[1,-10,"아군 협공"],"c2065":[1,-10,"피해량 증가"],"c2066":[3,-20,"효저 무시"],"c2069":[1,-20,"추가 턴"],"c2070":[3,-10,"쿨타임 감소"],"c2071":[1,-10,"피해량 증가"],"c2072":[3,-10,"효과 강화"],"c2073":[3,-10,"쿨타임 감소"],"c2074":[1,-20,"추가 턴"],"c2076":[1,-20,"아군 협공"],"c2079":[1,-10,"피해량 증가"],"c2080":[3,-10,"피해량 증가"],"c2082":[3,-10,"피해량 증가"],"c2085":[1,-20,"추가 턴"],"c2086":[1,-10,"피해량 증가"],"c2087":[2,-10,"효과 강화"],"c2088":[1,-10,"아군 협공"],"c2089":[2,-10,"효과 강화"],"c2090":[1,-10,"아군 협공"],"c2091":[3,-20,"효저 무시"],"c2095":[1,-10,"효과 확률 100%"],"c2099":[2,-20,"효저 무시"],"c2101":[1,-10,"피해량 증가"],"c2102":[1,-10,"효과 확률 100%"],"c2103":[1,-20,"추가 턴"],"c2106":[3,-10,"피해량 증가"],"c2109":[1,-10,"효과 확률 100%"],"c2110":[1,-20,"추가 턴"],"c2111":[3,-20,"추가 턴"],"c2112":[3,-20,"효저 무시"],"c2113":[1,-10,"아군 협공"],"c2124":[1,-10,"아군 협공"],"c2125":[1,-10,"아군 협공"],"c2126":[3,-20,"효저 무시"],"c2127":[3,-20,"효저 무시"],"c2128":[3,-10,"피해량 증가"],"c2129":[3,-10,"피해량 증가"],"c2131":[1,-10,"추가 공격"],"c2132":[1,-10,"효과 확률 100%"],"c2148":[1,-10,"효과 확률 100%"],"c2165":[3,-10,"쿨타임 감소"],"c2181":[2,-10,"피해량 증가"],"c2184":[3,-10,"효저 무시"],"c2185":[2,-20,"효저 무시"],"c3002":[3,-10,"피해량 증가"],"c3003":[3,-20,"효저 무시"],"c3004":[1,-10,"효과 확률 100%"],"c3006":[2,-10,"쿨타임 감소"],"c3011":[3,-10,"추가 턴"],"c3012":[2,-20,"효저 무시"],"c3013":[3,-20,"추가 턴"],"c3014":[3,-10,"효과 강화"],"c3021":[3,-20,"추가 턴"],"c3022":[3,-10,"효과 확률 100%"],"c3023":[3,-10,"행게 증가"],"c3024":[3,-10,"피해량 증가"],"c3025":[2,-10,"쿨타임 감소"],"c3026":[3,-10,"피해량 증가"],"c3031":[2,-20,"효저 무시"],"c3032":[3,-10,"아군 협공"],"c3033":[3,-20,"추가 턴"],"c3042":[3,-20,"효과 강화"],"c3045":[3,-10,"쿨타임 감소"],"c3051":[3,-20,"추가 턴"],"c3052":[2,-20,"추가 턴"],"c3053":[3,-10,"효과 강화"],"c3054":[3,-10,"효과 강화"],"c3062":[2,-20,"추가 턴"],"c3064":[2,-10,"피해량 증가"],"c3065":[3,-20,"효저 무시"],"c3071":[3,-10,"쿨타임 감소"],"c3073":[3,-20,"효저 무시"],"c3074":[3,-20,"피해량 증가"],"c3075":[3,-10,"피해량 증가"],"c3084":[3,-10,"피해량 증가"],"c3092":[3,-10,"피해량 증가"],"c3094":[1,-20,"효과 강화"],"c3095":[1,-20,"효과 강화"],"c3101":[1,-10,"효과 확률 100%"],"c3102":[3,-10,"피해량 증가"],"c3103":[2,-10,"피해량 증가"],"c3105":[1,-10,"효과 확률 100%"],"c3113":[1,-10,"효과 확률 100%"],"c3122":[1,-10,"행게 증가"],"c3123":[3,-10,"쿨타임 감소"],"c3124":[1,-10,"아군 협공"],"c3125":[1,-10,"피해량 증가"],"c3131":[3,-10,"피해량 증가"],"c3133":[3,-10,"쿨타임 감소"],"c3134":[3,-10,"보호막 강화"],"c3135":[1,-20,"추가 턴"],"c3143":[3,-20,"효저 무시"],"c3152":[3,-10,"피해량 증가"],"c3153":[1,-10,"효과 확률 100%"],"c3154":[3,-20,"효저 무시"],"c3155":[1,-10,"효과 확률 100%"],"c3156":[1,-10,"효과 확률 100%"],"c3157":[1,-10,"효과 확률 100%"],"c3158":[3,-10,"피해량 증가"],"c3160":[3,-10,"피해량 증가"],"c3162":[1,-10,"회복량 증가"],"c3163":[1,-20,"효저 무시"],"c3164":[3,-20,"추가 턴"],"c3165":[1,-10,"아군 협공"],"c4003":[3,-20,"효저 무시"],"c4004":[1,-10,"효과 확률 100%"],"c4005":[3,-10,"보호막 강화"],"c4013":[3,-20,"추가 턴"],"c4023":[3,-10,"행게 증가"],"c4025":[2,-10,"쿨타임 감소"],"c4034":[2,-10,"효과 확률 100%"],"c4035":[3,-20,"추가 턴"],"c4041":[3,-10,"효과 강화"],"c4042":[3,-20,"효과 강화"],"c4044":[2,-10,"효과 강화"],"c4051":[3,-20,"추가 턴"],"c4052":[2,-20,"추가 턴"],"c4062":[2,-20,"추가 턴"],"c4065":[3,-20,"효저 무시"],"c4071":[3,-10,"쿨타임 감소"],"c4073":[3,-20,"효저 무시"],"c4103":[2,-10,"피해량 증가"],"c4105":[1,-10,"효과 확률 100%"],"c4123":[3,-10,"쿨타임 감소"],"c4144":[1,-10,"효과 확률 100%"],"c4158":[3,-10,"피해량 증가"],"c5001":[2,-10,"아군 협공"],"c5004":[1,-10,"효저 무시"],"c5009":[1,-10,"아군 협공"],"c5016":[3,-10,"쿨타임 감소"],"c5024":[1,-20,"추가 턴"],"c5033":[1,-10,"효과 강화"],"c5046":[1,-10,"효과 확률 100%"],"c5050":[1,-20,"추가 턴"],"c5069":[3,-10,"보호막 강화"],"c5070":[3,-10,"피해량 증가"],"c5071":[3,-20,"효저 무시"],"c5072":[2,-10,"효저 무시"],"c5082":[1,-10,"행게 증가"],"c5089":[1,-10,"회복량 증가"],"c5110":[3,-10,"효저 무시"],"c5111":[1,-20,"추가 턴"],"c5112":[3,-20,"효저 무시"],"c5128":[3,-10,"피해량 증가"],"c5147":[1,-10,"효과 확률 100%"],"c5149":[3,-20,"추가 턴"],"c5154":[1,-10,"아군 협공"],"c5175":[1,-10,"효과 확률 100%"],"c5190":[3,-10,"효저 무시"],"c6003":[1,-20,"추가 턴"],"c6005":[1,-10,"아군 협공"],"c6008":[3,-10,"효과 강화"],"c6011":[1,-10,"피해량 증가"],"c6014":[1,-10,"효과 확률 100%"],"c6017":[1,-10,"효과 확률 100%"],"c6020":[1,-10,"효과 강화"],"c6024":[1,-10,"피해량 증가"],"c6037":[1,-10,"아군 협공"],"c6050":[1,-10,"추가 턴"],"c6062":[1,-10,"효과 확률 100%"],"c6065":[3,-20,"효과 강화"]};
const SOULFREE = {c5149:1};    // 레테 패시브: 첫 소울번은 소울 소모 없음
/* v4.10 : SOULB(339명)에 없는 53명은 full DB 소울번 팁에서 채운다 — 392명 전원 안내.
   팁 표기 예) "3스 소울번 10소울 — 쿨타임 2턴 감소" / "소울번 없음(…)" */
function soulFromTip(code){
  if(!FULL || !FULL.soul) return null;
  const t = FULL.soul[code]; if(!t) return null;
  if(t.indexOf('소울번 없음') === 0)                          // 소울번이 없는 영웅은 그 사실을 안내한다
    return {i: 0, cost: 0, eff: '소울번 없음', none: true};
  const m = /^(?:([123])스\s*)?소울번\s*(?:(\d+)소울)?\s*[—\-:]\s*(.+)$/.exec(t.trim());
  if(!m) return null;
  return {i: m[1] ? (+m[1] - 1) : 0, cost: m[2] ? +m[2] : 0, eff: (m[3] || '').trim()};
}
function soulOf(code){
  const x = SOULB[code];
  if(x) return {i:x[0], cost:Math.abs(x[1]), eff:x[2]};
  return soulFromTip(code);
}
/* 그 스킬을 한 줄로 부르는 핵심 효과 (브리핑용) */
function keyWord(code, i){
  const k = slotK(code, i);
  const order = ['쿨밀기','봉인','강화해제','도발','광역','보호막','피해분배','불사','회복','관통','단일딜'];
  for(let j=0;j<order.length;j++){ if(k.indexOf(order[j])>=0) return order[j]; }
  return k[0] || '';
}
function briefTxt(x, n){
  const t = String(x||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
  return t.length>n ? t.slice(0,n-1).trim()+'…' : t;
}
/* ③ 킬 순서에 붙는 짧은 이유 — v4.13 : 역할 라벨을 실제 역할·스킬로 확정
   (버그: 슈니엘(서포터·보호막)이 '딜러'로 찍혔다. 화력이 아닌 카드는 절대 '딜러'가 되지 않는다) */
function killTag(code){
  const h = H[code];
  /* ① 이 판의 특수 조건 — 붙는 이유가 명확한 것부터 */
  if(code==='c2181') return '성역 전';
  if(code==='c1153') return '속도고정';
  if(hasCond(code,'target_lock')) return '인왕서기';        // v4.19 : '광역 필요'가 아니라 '아룬카만 단일 가능'
  if(hasCond(code,'revive_block')) return '부활봉쇄';
  if(hasCond(code,'share_ignore')||hasCond(code,'ignore_share2')) return '분배무시';
  if(hasCond(code,'dmg_share')) return '분배';
  if(hasCond(code,'ally_death')) return '사망트리거';
  if(hasCond(code,'nonattack_ally')) return '비공격 반응';
  /* ② 실제 스킬 구성 — 역할 텍스트보다 스킬 근거를 먼저 */
  const L = foeLabs(code);
  if(L['불사해제']) return '불사해제';
  if(L['소멸']) return '소멸';
  if(L['부활']) return '부활';
  if(L['불사']) return '불사';
  if(L['반응:광역피격 반응']) return '광역패시브';
  if(L['피해분배']) return '분배';
  if(L['반격']) return '반격';
  if(L['고정피해']) return (h && roleOf(h)==='힐') ? '서포터·고정피해' : '고정피해';
  if(L['회복']) return '힐·케어';
  if(L['지속피해']) return '지속피해';
  if(isPureOpener(code)) return '선턴';
  /* ③ 역할 라벨 — 화력(누커·딜러·브루저)만 '딜러' */
  const r = h ? roleOf(h) : '딜러';
  if(r==='힐')    return (h && String(h.role||'').indexOf('보호')>=0) ? '서포터·보호' : '힐·케어';
  if(r==='탱')    return '탱커';
  if(r==='오프너') return '선턴';
  if(r==='디버퍼') return '디버퍼';
  if(fireOf(h))   return '딜러';
  const rl = h ? String(h.role||'') : '';
  return rl ? rl.split('·')[0] : '서포터';
}
/* v4.17 : 이 판의 '개전 소울' 공급원 판정 — 1턴 소울번이 실제로 가능한가
   · SOULFREE(레테) : 첫 소울번 무료 — 단 그 카드 자신의 소울번만 해당
   · 타그헬의 고서(efm03)를 낀 마도사 : 전투 시작 소울 확보 → 아무 카드나 1턴 소울번 가능
   하르세티처럼 마도사여도 타그헬이 아니라 심연의 왕관(efm01)을 끼는 카드는 공급원이 아니다. */
function soulOpening(mine){
  const out = {free:null, tagehel:null, ok:false};
  (mine||[]).forEach(function(c){
    const h = H[c]; if(!h) return;
    if(SOULFREE[c] && !out.free) out.free = c;
    if(out.tagehel) return;
    const t = topArt(c);
    if(t && t.id === 'efm03' && (t.pct||0) >= 30 && h.job === 'mage') out.tagehel = c;
  });
  out.ok = !!(out.tagehel || out.free);
  return out;
}
/* ② 소울번 — 영웅별 실제 효과를 보고, 지금 상대에게 가장 값어치 있는 한 명을 고른다 */
function briefSoul(mine, foe, t1){
  const notos = foe.indexOf('c2181')>=0;
  const cands = [];
  mine.forEach(function(c){
    const s = soulOf(c); if(!s || !H[c] || s.none) return;   // v4.10 : 소울번이 없는 영웅은 권하지 않는다
    const k = slotK(c, s.i);
    let v = 0;
    if(s.eff==='효저 무시'){
      v = 4.0;
      if(k.indexOf('쿨밀기')>=0 || k.indexOf('봉인')>=0 || k.indexOf('강화해제')>=0) v += 2.2;
      if(notos) v += 0.4;                     // 성역 전에 넣어야 하므로 가치가 크다
    } else if(s.eff==='추가 턴') v = 3.9;
    else if(s.eff==='아군 협공') v = 3.2;
    else if(s.eff==='피해량 증가') v = 2.8;
    else if(s.eff==='효과 확률 100%') v = 2.4;
    else if(s.eff==='회복량 증가') v = 2.0;
    else v = 1.6;
    if(fireOf(H[c])) v += 0.5;
    if(SOULFREE[c]) v += 1.0;                 // 첫 소울번 무료(레테)는 같은 턴에 다른 카드 소울번을 남긴다
    if(t1 && elBad(c, t1)) v -= 1.2;          // 역속성 상대에게 거는 소울번은 빗나간다
    cands.push({c:c, s:s, k:k, v:v});
  });
  cands.sort(function(a,b){ return b.v-a.v; });
  if(!cands.length) return (t1 ? '점사 1순위 '+nmOf(t1)+' 칠 때 딜러 턴에' : '점사 딜러 턴에 소울번');
  const b = cands[0], s = b.s, k = b.k;
  const free = !!SOULFREE[b.c];
  /* v4.13 : 소울번은 '누가 몇 스(N소울) → 누구에게'까지 짚는다 */
  const cost = Math.abs(s.cost || 10);
  const tgt0 = t1 || (foe.length ? foe[0] : null);
  /* v4.17 : 개전 소울이 없으면 1턴 소울번은 불가능하다 — 권하지 않고 현실적인 타이밍을 준다.
     (전투 #92547414: 하르세티는 마도사지만 심연의 왕관 세팅이라 타그헬이 없는데도
      1턴 소울번을 권했다. 그 판은 실제로 소울 0에서 시작한다.) */
  const src = soulOpening(mine);
  const canNow = free || !!src.tagehel;
  if(!canNow){
    const when = cost >= 20 ? '3턴' : '2턴';
    const who = nmOf(b.c)+' '+s.i+'스'+(tgt0 ? '→'+nmOf(tgt0) : '');
    /* 3초 브리핑은 40자에서 ' · ' 뒤를 잘라낸다 — 구분자는 '—'만 쓰고 이유를 앞에 둔다 */
    if(src.free && src.free !== b.c)
      return '1턴은 '+nmOf(src.free)+' 첫 소울번만 무료—'+who+'는 '+when;
    const why = '개전 소울 없음(타그헬 미착용)—'+when+' '+nmOf(b.c)+' '+s.i+'스';
    const full = why+(tgt0 ? '→'+nmOf(tgt0) : '');
    return full.length > 40 ? why : full;
  }
  const head = (src.tagehel && !free ? '타그헬 개전 소울—' : '')
    + nmOf(b.c)+' '+s.i+'스 '+cost+(free?'(첫 소울번 무료)':'')
    + (tgt0 ? ' → '+nmOf(tgt0) : '') + ' · ';
  let tail = '효과 강화';
  if(s.eff==='효저 무시'){
    /* v4.13 : 소울번 효과는 '효과저항 무시' 자체다. 스킬에 붙은 디버프(봉인 등)는
       '이 스킬의 효과'로 따로 표기한다 — 소울번이 봉인을 만든다는 오해 방지. */
    const what = k.indexOf('쿨밀기')>=0 ? '쿨밀기' : (k.indexOf('봉인')>=0 ? '봉인' : (k.indexOf('강화해제')>=0 ? '강화해제' : ''));
    const whatJ = what ? josa(what,'이','가').slice(what.length) : '';
    tail = '효저 무시'+(what ? '·'+what : '')+(notos?'·성역 전':'');
  } else if(s.eff==='추가 턴') tail = '추가 턴으로 한 번 더';
  else if(s.eff==='아군 협공') tail = '아군 협공으로 점사';
  else if(s.eff==='피해량 증가') tail = '점사 화력';
  else if(s.eff==='효과 확률 100%') tail = '디버프 확률 100%';
  else if(s.eff==='회복량 증가') tail = '회복량 증가';
  else tail = s.eff;
  return head + tail;
}
/* ④ 핵심 금기 — 이 판에서 가장 크게 다치는 한 가지 */
function briefTaboo(p, mine, foe){
  /* v4.12 : 392명 조건 DB — 위치·발동 조건이 이 판의 금기를 바꾸는 경우 먼저 */
  const cf = function(k){ return foe.some(function(c){ return hasCond(c,k); }); };
  const firstFoe = function(k){ return foe.filter(function(c){ return hasCond(c,k); })[0]; };
  /* v4.20 : 다중 속덱 판정은 여기서 한 번만 — 아래 금기 분기들이 같은 값을 재사용한다 */
  const spdFoe = (foe||[]).filter(function(c){ return speedThreat(c)>=2; });
  const spdSil = spdFoe.filter(function(c){ return findSlot(c,'침묵') || findSlot(c,'쿨밀기'); })[0];
  const spdFB  = spdFoe.filter(function(c){ return c==='c1133' || c==='c1153'; })[0];
  if(cf('target_lock')){
    /* v4.19 : '광역으로만' 권하면 아래 반격 주의와 충돌한다 — 아룬카 자체를 끄는 순서로 정리 */
    const c = firstFoe('target_lock');
    const cntN = (foe||[]).filter(function(x){ return H[x] && (hasCond(x,'counter') || (H[x].tag||[]).indexOf('반격')>=0); }).length;
    const seal = (mine||[]).some(function(x){ return findSlot(x,'봉인') || hasCond(x,'seal'); });
    return nmOf(c)+' 인왕서기 — 나머지 단일 지정 불가 → '
      + (seal ? '봉인·처치 먼저' : '처치 먼저(봉인 없음)')
      + (cntN ? ' · 광역은 반격' : ' · 광역으로만');
  }
  if(cf('revive_block') && mine.some(function(c){ return tagHas(H[c],'부활') || hasCond(c,'revive'); }))
    return nmOf(firstFoe('revive_block'))+' 부활·불사 봉쇄 — 되살리기 금지';
  if(cf('share_ignore') || cf('ignore_share2')){
    const c = firstFoe('share_ignore') || firstFoe('ignore_share2');
    const share = mine.some(function(x){ return hasCond(x,'dmg_share') || (fKit(x) && /분담|제물/.test(fKit(x).g||'')); });
    if(share) return nmOf(c)+' 피해 분배 무시 — 전열 분담이 뚫립니다';
  }
  if(cf('no_counter') && mine.some(function(c){ return tagHas(H[c],'반격'); }))
    return nmOf(firstFoe('no_counter'))+' 반격 봉쇄 — 반격 세팅 무력';
  /* v4.34 : 상대 '추가 턴 반응' 패시브 + 내 추가턴 스킬 — 오프닝 순서를 바꾸는 금기 */
  {
    const xtL = xtTabooLine(mine, foe);
    if(xtL) return xtL;
  }
  if(cf('foe_nonattack_react') && mine.some(function(c){ return hasNonAttack(c); }))
    return '비공격 스킬 자제 — '+nmOf(firstFoe('foe_nonattack_react'))+' 반응';
  if(foe.indexOf('c2181')>=0){
    return (mine.indexOf('c5149')>=0)
      ? '노토스 3스 후 버프·디버프 무효 · 고유효과(징조)'
      : '노토스 3스 후 버프·디버프 무효';
  }
  /* v4.13 : 상대가 자원을 말리는 카드(미폴·바다 유령 폴리티스·벨리안)면 소울번 타이밍이 함정 */
  const denyC = (foe||[]).filter(function(c){ return FIELD_FX[c] && FIELD_FX[c].deny === 'soul'; })[0];
  if(denyC) return nmOf(denyC)+' '+FIELD_FX[denyC].why+' — 20소울 소울번은 한 번뿐, 초반에 몰아쓰기';
  const a1 = foe.filter(function(c){ return foeLabs(c)['반응:광역피격 반응']; });
  const ao = pickSlot(mine,['광역']);
  if(a1.length && ao) return '광역기 금지 — '+nmOf(a1[0])+' 패시브';
  const ai = foe.filter(function(c){ return foeLabs(c)['불사해제']; });
  if(ai.length && mine.some(function(c){ return skHas(c,'im'); }))
    return '불사 금지 — '+nmOf(ai[0])+' 해제'
      + (spdFoe.length>=2 && spdSil ? ' · '+nmOf(spdSil)+' 침묵·쿨밀기 대비' : '');
  const cnt = foe.filter(function(c){ return foeLabs(c)['반격']; });
  if(cnt.length && !pickSlot(mine,['비반격'])) return nmOf(cnt[0])+' 반격 — 광역·다단히트 자제';
  const na = foe.filter(function(c){ return foeLabs(c)['반응:비타격 반응']; });
  if(na.length && pickSlot(mine,['비타격'])) return '비타격 금지 — '+nmOf(na[0])+' 패시브';
  /* v4.20 : 상대 다중 속덱 — 확정 선턴과 선턴 침묵·쿨밀기를 금기로 짚는다(#92554006).
     더 강한 금기(인왕서기·노토스·광역·불사·역속성)가 없을 때만 쓴다. */
  if(spdFoe.length >= 2){
    const bits = [];
    if(spdFB) bits.push(nmOf(spdFB)+(spdFB==='c1133' ? ' 확정 선턴(행게 +20%)' : ' 턴 고정'));
    if(spdSil) bits.push(nmOf(spdSil)+' 침묵·쿨밀기 대비 — 정화·면역 먼저');
    if(bits.length) return bits.join(' · ');
  }
  const t1 = p.targets && p.targets[0];
  if(t1 && mine.length && mine.every(function(c){ return elBad(c, t1.code); })) return '내 딜러 역속성 — 50% 빗나감';
  const syn = p.guide && p.guide.synergy;
  if(syn && syn.taboo && syn.taboo.length) return briefTxt(syn.taboo[0], 26);
  if(foe.length) return '상대 '+nmOf(foe[0])+' 3스 쿨 확인 · 쿨밀기 타이밍';
  return '상대 핵심기 쿨 확인 · 쿨밀기 타이밍';
}
/* v4.28 : 3초 브리핑 '세팅' — 상대 주력 세트·아티팩트에서 실제로 조심할 것만 짧게 */
function eqWarnLine(foe){
  const rows = [];
  const mineB = (typeof myFinal4 === 'function') ? (myFinal4() || []) : [];
  const hasCd = mineB.some(function(c){ return c && cdUpSkill(c); });
  const hasNr = mineB.some(function(c){ return c && noReviveSkill(c); });
  (foe||[]).forEach(function(e){
    const b = EQB[e]; if(!b || !b.fx) return;
    const X = b.fx, nm = nmOf(e), bits = [];
    let w = 0;
    if((X['쿨초기화']||0) >= 50){ bits.push('개전(3스 1턴'+(hasCd?'→쿨밀':'')+')'); w = Math.max(w, 3); }
    if((X['부활']||0) >= 50){ bits.push('부활 1회'+(hasNr?'→소멸':'')); w = Math.max(w, 3); }
    else if((X['은신']||0) >= 50){ bits.push('시작 은신'); w = Math.max(w, 2); }
    if((X['피해분배']||0) >= 50){ bits.push('피해분배'); w = Math.max(w, 2); }
    if((X['반격']||0) >= 65){ bits.push('반격'); w = Math.max(w, 1.5); }
    if((X['기절']||0) >= 55){ bits.push('기절'); w = Math.max(w, 1.5); }
    if(bits.length) rows.push({w:w, t:nm+' '+bits.slice(0,2).join('·')});
  });
  rows.sort(function(a,b){ return b.w-a.w; });
  return rows.slice(0,2).map(function(x){ return x.t; }).join(' / ');
}
function briefFrom(p){
  const mine = myFinal4(), foe = oppFinal4();
  if(mine.length<3 || foe.length<3) return null;
  const t1 = p.targets && p.targets[0] ? p.targets[0].code : (foe[0]||null);
  const t2 = p.targets && p.targets[1] ? p.targets[1].code : null;
  const op = p.guide && p.guide.opener ? p.guide.opener : null;
  /* ① 오프닝 */
  let opener = '';
  if(op && op.lead && op.actM){
    const same0 = (op.actM === op.me);
    opener = nmOf(op.me)+' 선턴→'
      + (same0 ? '' : nmOf(op.actM)+' ')+op.actI+'스('+keyWord(op.actM, op.actI)+')→'+nmOf(op.actT);
    /* 3초 브리핑 — 40자가 넘으면 스킬 이름을 떼고 '누가 몇 스 → 누구'만 남긴다 */
    if(opener.length > 40)
      opener = nmOf(op.me)+' 선턴→'+(same0 ? '' : nmOf(op.actM)+' ')+op.actI+'스→'+nmOf(op.actT);
  } else if(op && op.lead){
    opener = nmOf(op.me)+' 선턴→1턴 준비 후 2턴부터';
  } else if(op){
    const guard = pickSlot(mine,['피해분배','보호막','회복','불사'],true);
    opener = '상대 '+nmOf(op.foeOpn)+' 선턴→'
      + (guard ? nmOf(guard.m)+' '+guard.i+'스로 받기' : '전열로 받아내기');
    if(op.actM && (!guard || op.actM!==guard.m)) opener += ' · '+nmOf(op.actM)+' '+op.actI+'스';
  } else {
    opener = nmOf(mine[0])+' 1턴부터';
  }
  /* ①-b v4.13 : 하르세티 — 속도 상한(90%) 패시브로 턴 순서가 고정된다.
     다른 오프너와의 속도 비교는 의미가 없고, 필드에 있으면 하르세티가 선턴이다.
     (예외: 내 팀의 지오 — 전투 시작 행게 20%로 상한과 별개로 선턴 경합) */
  const harsM = mine.indexOf('c1153') >= 0, harsF = foe.indexOf('c1153') >= 0;
  if(harsM || harsF){
    const geoM = mine.indexOf('c1133') >= 0;
    /* 3초 안에 읽히도록 짧게 — 패시브 원문은 카드 사유·금기에 있고, 여기엔 판정만 */
    let s2 = (harsM ? '내' : '상대')+' 하르세티 선턴';
    if(harsF){
      if(geoM) s2 += ' · 내 <b>지오</b>는 전투 시작 행게 20%로 상한을 넘어 선턴 경합';
      const guard = pickSlot(mine,['피해분배','보호막','회복','불사'],true);
      s2 += ' → '+(guard ? nmOf(guard.m)+' '+guard.i+'스로 받기' : '전열로 받아내기');
      if(op && op.actM && (!guard || op.actM !== guard.m)) s2 += ' · '+nmOf(op.actM)+' '+op.actI+'스';
    } else if(op && op.actM){
      s2 += ' → '+nmOf(op.actM)+' '+op.actI+'스('+keyWord(op.actM, op.actI)+') · 3스로 상대 버프 지속 감소';
    }
    opener = s2;
  }
  /* v4.34 : 달토끼 같은 '추가 턴 반응' 상대 — 오프닝은 추가턴 스킬이 아니라 은신·보호막부터.
     3초 브리핑은 40자 안으로: 순서는 여기서, 이유는 '주의·금기' 줄에서. */
  if(op && op.xt && op.actM){
    const keep = keepKeyword(op.actM, op.actI || 1);
    opener = nmOf(op.me) + (op.lead ? ' 선턴→' : ' 받아낸 뒤 ') + (op.actI || 1) + '스(' + keep + ')부터 — '
           + op.xt.blockedI + '스 추가턴 금지';
  }
  /* ② 소울번 */
  let soul = briefSoul(mine, foe, t1);
  /* ③ 킬 순서 */
  let kill = '';
  /* v4.20 : 상대 선턴 압박이 2명 이상이면 2순위에 '핵심 딜러'를 넣는다 —
     오프너만 두 명 나열하면 후계자 태유 같은 실제 화력이 킬 순서에서 빠진다(#92554006). */
  let t2k = t2;
  if(speedProfile(foe).threats.length >= 2){
    const dmg = foe.filter(function(c){ return c!==t1 && H[c] && roleOf(H[c])==='딜러'; })
                   .sort(function(a,b){ return targetScore(b, mine)-targetScore(a, mine); })[0];
    if(dmg) t2k = dmg;
  }
  if(t1) kill = '1 '+nmOf(t1)+'('+killTag(t1)+')';
  if(t2k) kill += ' → 2 '+nmOf(t2k)+'('+killTag(t2k)+')';
  if(!kill) kill = '상대 딜러부터';
  /* ③-b v4.13 : 아군 안티 시너지 — 내 팀 안에서 꺼진 축 */
  let anti = '';
  for(let i0=0;i0<mine.length && !anti;i0++){
    const a0 = antiSynergy(mine[i0], mine.filter(function(c){ return c!==mine[i0]; }));
    if(a0) anti = briefTxt(a0.t, 60);
  }

  /* ④ 금기 — 내 조합 안에서 꺼진 축(안티 시너지)이 있으면 그것이 이 판의 결정적 함정이다 */
  const taboo = anti ? anti : briefTaboo(p, mine, foe);
  /* ⑤ 배치 — 전열/후열을 펼치지 않고 바로 확인 (v4.12) */
  /* v4.13 : 3초 브리핑 — 오프닝/소울번이 40자를 넘으면 괄호 설명부터 떼어 한 줄에 맞춘다 */
  if(opener.length > 40) opener = opener.replace(/\([^)]*\)/g,'').replace(/\s+/g,' ').trim();
  if(opener.length > 40){ const ar0 = opener.split('→'); if(ar0.length > 2) opener = ar0[0]+'→'+ar0[ar0.length-1]; }
  if(opener.length > 40) opener = opener.slice(0,39)+'…';
  if(soul.length > 40){ soul = soul.replace(/\([^)]*\)/g,'').replace(/\s+/g,' ').trim(); }
  if(soul.length > 40){ soul = soul.split(' · ')[0]; }
  if(soul.length > 40){ soul = soul.replace(/·[^·]*$/,'').trim(); }
  const place = p.formation ? placeLine(p.formation) : '';
  /* ⑥ v4.13 : 최종 4:4 화력 점검 — 상대 밴 뒤에도 딜러가 2명인가 */
  const fs = fireStatus();
  const axF = myAxisRisk();
  const fireBits = [];
  if(fs.final < 2) fireBits.push('확실한 화력 '+fs.final+'명');
  /* v4.19 : 상대 기믹 벽(인왕서기·반격)이 있으면 '벽을 뚫는 메인 딜러' 수로 본다 */
  const WALLb = gimmickWall(foe);
  if(WALLb){
    const wf = myFinal4().filter(function(c){ return mainFire(c) && !!bypassOf(c, foe); }).length;
    if(wf < 2) fireBits.push((WALLb.lock ? '벽 파훼 딜러 ' : '반격 파훼 딜러 ')+wf+'명');
  }
  if(axF.careN === 0) fireBits.push('케어(회복·해제) 0명');
  const fire = fireBits.length ? (fireBits.join(' · ') + ' — 최종 밴에 한 축이 묶이면 말립니다') : '';
  /* ⑦ v4.22 : 실전 위험 — 전체 19,438판에서 상대 조합의 승리를 실제로 끌어낸 카드.
     그 카드를 뺐을 때 상대 조합의 동반 승률이 떨어지는 폭(teamContrib)으로 줄을 세운다. */
  let risk = '';
  const carF = foe.map(function(c){ return {c:c, t:teamContrib(c, foe), w:pickWin(c)}; })
                 .filter(function(x){ return x.t && x.t.drop >= 0.5; })
                 .sort(function(a,b){ return (b.t.drop + 0.2*((b.w?b.w.wr:50)-50))
                                            - (a.t.drop + 0.2*((a.w?a.w.wr:50)-50)); });
  if(carF.length){
    risk = '상대 핵심 기여 '+carF.slice(0, Math.min(2, carF.length)).map(function(x){
        const tag = (H[x.c].tag && H[x.c].tag.length) ? H[x.c].tag[0]+' ' : '';
        return nmOf(x.c)+'('+tag+'+'+pc(x.t.drop)+'p)'; }).join('·')
      + ' — 점사·최종 밴 1순위';
    if(carF.length === 1) risk = risk.replace(' — 점사·최종 밴 1순위', ' — 먼저 끊기');
  } else if(fitOn()){
    const car = foe.filter(function(c){ return ECARRY[c] && ECARRY[c][0] >= 5; })
                   .sort(function(a,b){ return ecarryIdx(b)-ecarryIdx(a); });
    if(car.length){
      risk = '적 캐리 '+car.slice(0,2).map(function(c){
          return nmOf(c)+'('+ECARRY[c][0]+'판·'+(ECARRY[c][1]/10000).toFixed(1)+'만)'; }).join('·')
        + ' — 점사·밴 우선';
    }
  } else {
    /* 전체 전적으로도 기여 카드가 없으면 — 상대 픽 중 실전 픽 승률이 가장 높은 카드 */
    const top = foe.map(function(c){ return {c:c, w:pickWin(c)}; })
                   .filter(function(x){ return x.w && x.w.wr >= 54; })
                   .sort(function(a,b){ return b.w.wr-a.w.wr; })[0];
    if(top) risk = '상대 최고 승률 픽 '+nmOf(top.c)+' '+pc(top.w.wr)+'%('+top.w.n+'판) — 견제 필요';
  }
  /* ⑧ v4.25 : 상대 1:1 후반 캐리 — 남기면 명중 무관 추가피해·쿨초기화로 역전.
     킬 순서에 넣고, 금기·실전 위험 줄에 '먼저 끊기'를 같이 띄운다(3초 안에 읽히게 짧게). */
  const lc = p.lateCarry;
  let tb2 = taboo;
  if(lc){
    const ansTxt = lc.ans ? (lc.ans+'·점사로 먼저 끊기') : '봉인·점사로 먼저 끊기';
    if(kill.indexOf(lc.name) < 0){
      kill = (t1 ? '1 '+nmOf(t1)+'('+killTag(t1)+') → ' : '') + '2 '+lc.name+'(1:1 캐리)';
    }
    /* 실전 위험 = 왜 위험한가(원인), 금기 = 그래서 무엇을 하나(행동) — 3초에 둘 다 읽히게 분리 */
    const head = lc.name+' 1:1 남기면 '+lc.short+'로 역전';
    risk = risk ? ((head.length + risk.length) > 88 ? head : head+' / '+risk) : head;
    if(!anti){
      /* v4.34 : 추가 턴 반응 금기가 있으면 그쪽이 먼저 — 1:1 경고는 '실전 위험' 줄에 이미 있다 */
      const xtLc = xtTabooLine(mine, foe);
      tb2 = xtLc ? xtLc : ('1:1 장기전 금지 — '+ansTxt);
    }
  }
  /* v4.36 : 상대 c2148 — 1스 봉인·뒤틀린 일격(공포)이 이 판의 결정적 함정이면 '주의·금기'에 먼저 */
  const elvT = elvTabooLine(mine, foe);
  if(elvT) tb2 = elvT;
  const eqSet = (typeof eqWarnLine === 'function') ? eqWarnLine(foe) : '';
  /* ⑨ v4.30 : 제물·불사 무력 경고 — 상대가 불사 해제·분배 무시를 가지고
     내 조합이 제물(피해 분배·불사 1회)이나 불사 위에 서 있으면 먼저 짚는다. */
  let immWarn = '';
  {
    const strip = foe.filter(stripImmortal), shar = foe.filter(shareIgnore);
    const myOffer = mine.filter(function(c){ return c === 'c6005' || hasCond(c,'offering'); });
    const myImm = mine.filter(function(c){ return immDep(c) >= 1.0; });
    const bits = [];
    if(myOffer.length && (shar.length || strip.length)){
      const nmC = shar.length ? shar[0] : strip[0];
      const why2 = (shar.length && strip.length) ? ' 분배 무시·불사 해제' : (shar.length ? ' 분배 무시' : ' 불사 해제');
      bits.push(nmOf(nmC) + why2 + ' → ' + nmOf(myOffer[0]) + ' 제물 무력');
    }
    if(myImm.length && strip.length && myOffer.indexOf(myImm[0]) < 0){
      bits.push(nmOf(strip[0]) + ' 불사 해제(효저 무시) → 내 불사 의존 ' + myImm.slice(0,2).map(nmOf).join('·'));
    }
    immWarn = bits.join(' / ');
    if(immWarn.length > 64) immWarn = bits[0] || immWarn.slice(0,63)+'…';
  }
  return {place:place, opener:opener, soul:soul, kill:kill, taboo:tb2, fire:fire, anti:anti, risk:risk, eqSet:eqSet, immWarn:immWarn,
          lateCarry:lc, notos:(foe.indexOf('c2181')>=0), lethe:(mine.indexOf('c5149')>=0)};
}
function briefHTML(p){
  const b = p && p.brief; if(!b) return '';
  const row = function(k, t, cls, tip){
    return '<div class="brow'+(cls?' '+cls:'')+'"><b>'+k+'</b><span title="'+esc(tip||t)+'">'+esc(t)+'</span></div>';
  };
  const fw = p.formation ? (p.formation.front.why+' / '+p.formation.back.why) : '';
  return '<div class="pbBrief"><div class="bh">⚡ 3초 실전 브리핑'
    + '<span class="bsub">'+(p.final?'최종 4:4':'밴 전 · 상대 조합 기준')+'</span></div>'
    + row('배치', b.place, 'place', fw)
    + (b.immWarn ? row('경고', b.immWarn, 'warn', b.immWarn) : '')
    + row('오프닝', b.opener)
    + row('소울번', b.soul)
    + row('킬 순서', b.kill)
    + row('주의·금기', b.taboo, 'warn')
    + (b.eqSet ? row('세팅', b.eqSet, 'warn', b.eqSet + ' — 상대 실전 착용률 기준') : '')
    + (b.risk ? row('실전 위험', b.risk, 'warn') : '')
    + (b.fire ? row('화력', b.fire, 'warn') : '')
    + '</div>';
}

/* ════════════════════════════════════════════════════════════════════
   v4.33 : 🎮 바로 따라 하기 — 소울번 & 상황별 킬 판단  (사용자 #18242)
   "3초 브리핑은 간단히, 대신 누가 따라 하기 좋게
    소울번을 켜라 / 소울번이 없으면 이렇게 / 체력 적은 애 먼저 /
    나보다 먼저 오는 위험한 애부터 — 이런 걸 따로 적어 달라."

   ⇒ 3초 브리핑(.pbBrief)은 손대지 않고, 그 아래 접힘 섹션 하나에
     '이 판의 내 픽·상대 픽'으로 계산한 지침만 모은다.
   근거 데이터
     · SOULB / soulOf / SOULFREE / soulOpening — 소울번 스킬 원문·비용·개전 공급원
     · SKKO / slotOf / slotK                   — 몇 스가 어떤 효과인지
     · FCOND (부활·불사·사망 트리거·CC·회복)   — 죽이면 손해인 카드
     · turnScore(실효 속도 + 확정 선턴)        — 8명 턴 순서
   ════════════════════════════════════════════════════════════════════ */
/* 소울번이 '자신·아군'에게 거는 효과인지(적 지정이 아님) */
const SOUL_SELF = {'추가 턴':1,'아군 협공':1,'효과 강화':1,'회복량 증가':1,'쿨타임 감소':1,
                   '보호막 강화':1,'행게 증가':1,'강화 2개 해제':1};
function soulSelf(s){ return !!(s && SOUL_SELF[s.eff]); }
/* 소울번 효과 → '이 판에서 왜 켜는지' 한 줄 */
function soulWhyLine(c, s, tgt, foe){
  const k = slotOf(c, s.i) ? slotK(c, s.i) : [];
  let why;
  if(s.eff === '효저 무시'){
    const lab = k.indexOf('쿨밀기') >= 0 ? '쿨밀기'
              : k.indexOf('봉인') >= 0 ? '봉인'
              : k.indexOf('강화해제') >= 0 ? '강화해제'
              : k.indexOf('기절') >= 0 ? '기절'
              : k.indexOf('도발') >= 0 ? '도발' : '';
    why = '효과저항 무시 — ' + (lab ? josa(lab, '이', '가') + ' 저항에 막히지 않고 확정' : '이 스킬의 효과가 저항에 막히지 않음');
    if(foe && foe.indexOf('c2181') >= 0) why += ' · 노토스 3스(성역) 켜지기 전에';
  }
  else if(s.eff === '추가 턴') why = '추가 턴 — 같은 턴에 한 번 더 움직여 점사 마무리';
  else if(s.eff === '아군 협공') why = '아군 협공 — 둘이 같이 때려 점사 화력이 두 배';
  else if(s.eff === '피해량 증가') why = '피해량 증가 — 점사 한 방에 화력 몰기';
  else if(s.eff === '효과 확률 100%') why = '효과 확률 100% — 디버프가 확률 실패 없이 들어감';
  else if(s.eff === '회복량 증가') why = '회복량 증가 — 버티는 턴에 힐량 확보';
  else if(s.eff === '쿨타임 감소') why = '쿨타임 감소 — 다음 핵심기를 당겨서';
  else if(s.eff === '행게 증가') why = '행게 증가 — 다음 턴을 앞당겨';
  else if(s.eff === '보호막 강화') why = '보호막 강화 — 한 턴 버티기';
  else if(s.eff === '강화 전부 해제' || s.eff === '강화 2개 해제') why = s.eff + ' — 상대 버프를 벗기고 점사';
  else if(s.eff === '명중 100%') why = '명중 100% — 회피·빗나감 없이 들어감';
  else why = s.eff;
  if(tgt && elBad(c, tgt)) why += ' · 단 역속성이라 피해·디버프가 50% 빗나감 → 다른 대상에게';
  return why;
}
/* 이 카드로 지금 1순위를 칠 수 있는가(역속성이면 다른 상대) */
function soulTgtOf(c, foe, t1){
  if(t1 && H[t1] && !elBad(c, t1)) return t1;
  const alt = (foe || []).filter(function(f){ return H[f] && !elBad(c, f); })[0];
  return alt || t1 || null;
}
/* 소울번 후보 점수 — briefSoul 과 같은 가치표 + '지금 1순위에게 바로 쓰는가' 가산 */
function soulScoreOf(c, s, foe, t1){
  const k = slotOf(c, s.i) ? slotK(c, s.i) : [];
  let v;
  if(s.eff === '효저 무시') v = 4.0;
  else if(s.eff === '추가 턴') v = 3.9;
  else if(s.eff === '아군 협공') v = 3.2;
  else if(s.eff === '피해량 증가') v = 2.8;
  else if(s.eff === '효과 확률 100%') v = 2.4;
  else if(s.eff === '회복량 증가') v = 2.0;
  else v = 1.6;
  if(s.eff === '효저 무시' && (k.indexOf('쿨밀기') >= 0 || k.indexOf('봉인') >= 0 || k.indexOf('강화해제') >= 0)) v += 2.2;
  if(t1 && !soulSelf(s)){ v += elBad(c, t1) ? -1.2 : 0.5; }
  if(foe && foe.indexOf('c2181') >= 0 && s.eff === '효저 무시') v += 0.4;
  if(SOULFREE[c]) v += 0.6;
  if(fireOf(H[c])) v += 0.3;
  return v;
}
/* ════════════════════════════════════════════════════════════════════
   v4.34 : 상대 패시브 반응 축 — 내 스킬이 상대 패시브를 깨우는 경우  (사용자 #18314)
   "달토끼가 나올 땐 심미르가 2→3스로 가는 걸 하면 안 돼 추가턴이니까.
    그래서 난 3스부터 썼고 그 뒤 2스 안 쓸지 말지 이런 것도 고려해야 해.
    은신 턴이 끝나면 타겟이 되니까"
   ⇒ 상대 패시브 원문(full-counter notes)과 스킬 원문(skill-ko)을 전수로 읽어
     같은 축 세 가지를 자동 판정한다.
       · xtReactFoe  : 내가 추가 턴을 시작하면 발동 (달토끼 도미니엘 c6037)
       · naReactFoe  : 내 비공격(정화·버프) 스킬에 발동 (폴리티스·셀린 …)
       · addReactFoe : 내 추가타·반격·협공 피격에 발동 (사자왕 체르미아 c2079 …)
     이 축이 있는 판에서만 ③ 블록을 그리고, 없는 판은 길어지지 않는다.
   ════════════════════════════════════════════════════════════════════ */
function noteOf(code){ return (FULL && FULL.notes && FULL.notes[code]) || ''; }
/* 상대 패시브 — '적이 추가 턴을 시작하면' 반응하는 카드 */
function xtReactFoe(foe){
  return (foe || []).filter(function(c){ return H[c] && /적이\s*추가\s*턴/.test(noteOf(c)); });
}
/* 상대 패시브 — 내 비공격(정화·버프) 스킬에 반응하는 카드 */
function naReactFoe(foe){
  return (foe || []).filter(function(c){
    return H[c] && (hasCond(c, 'foe_nonattack_react') || !!foeLabs(c)['반응:비타격 반응']);
  });
}
/* 상대 패시브 — 내 추가타·반격·협공 피격에 반응하는 카드 */
function addReactFoe(foe){
  return (foe || []).filter(function(c){
    if(!H[c]) return false;
    if(foeLabs(c)['반응:추가타 반응']) return true;
    const n = noteOf(c);
    return /추가타[^\n]{0,10}반격/.test(n) && n.indexOf('피격') >= 0;
  });
}
/* 내 팀의 추가 턴 수단 전수 — 액티브 스킬 슬롯 + 패시브 + 소울번 효과 */
function myXtraSkills(mine){
  const out = [];
  (mine || []).forEach(function(c){
    if(!H[c]) return;
    for(let i = 1; i <= 3; i++){
      const s = slotOf(c, i); if(!s) continue;
      if(s.k.indexOf('추가턴') < 0) continue;
      out.push({code:c, i:i, k:s.k, src: s.p ? 'passive' : 'skill'});
    }
    const sb = soulOf(c);
    if(sb && !sb.none && sb.eff === '추가 턴' && sb.i)
      out.push({code:c, i:sb.i, k:slotK(c, sb.i), src:'soul'});
  });
  /* 같은 영웅의 액티브를 먼저 — 패시브는 액티브가 없을 때만 한 줄 */
  const seen = {};
  return out.filter(function(x){
    const k = x.code + '|' + x.src;
    if(seen[k]) return false;
    seen[k] = 1;
    if(x.src === 'passive' && out.some(function(y){ return y.code === x.code && y.src !== 'passive'; })) return false;
    return true;
  });
}
/* 추가 턴 없이 먼저 켜 둘 같은 영웅의 스킬 — 은신·보호막처럼 버티는 효과를 우선 */
function xtAltSlot(code){
  const pref = [['은신'], ['보호막'], ['회복'], ['피해분배'], ['면역'], ['불사'], ['강화'], ['행게증가']];
  for(let p = 0; p < pref.length; p++){
    for(let i = 1; i <= 3; i++){
      const s = slotOf(code, i); if(!s || s.p) continue;
      if(s.k.indexOf('추가턴') >= 0) continue;
      if(pref[p].some(function(l){ return s.k.indexOf(l) >= 0; })) return i;
    }
  }
  for(let i = 1; i <= 3; i++){
    const s = slotOf(code, i); if(s && !s.p && s.k.indexOf('추가턴') < 0) return i;
  }
  return 0;
}
/* 3초 브리핑용 짧은 스킬 표기 — '켜 두는' 효과(은신·보호막)를 앞에 */
function keepKeyword(code, i){
  const k = slotK(code, i), hit = [];
  ['은신','보호막','회복','피해분배','면역','불사','강화','행게증가'].forEach(function(l){
    if(k.indexOf(l) >= 0 && hit.length < 2) hit.push(l);
  });
  if(hit.length) return hit.join('·');
  return keyWord(code, i);
}
/* 상대 추가 턴 반응 패시브 원문을 한 줄로 */
function xtPassiveWhy(code){
  const n = noteOf(code);
  const m = /패시브:\s*([^.]*)/.exec(n);
  return m ? m[1].trim() : '내가 추가 턴을 시작하면 반응하는 패시브';
}
/* 3초 브리핑 '주의·금기'용 한 줄 */
function xtTabooLine(mine, foe){
  const xtF = xtReactFoe(foe), xs = myXtraSkills(mine);
  if(!xtF.length || !xs.length) return '';
  return nmOf(xtF[0])+' 추가턴 반응 — '
    + xs.slice(0, 2).map(function(x){ return nmOf(x.code)+' '+(x.src === 'passive' ? '패시브' : x.i+'스'); }).join('·')+' 금지';
}
/* ════════════════════════════════════════════════════════════════════
   v4.36 : 상대 c2148(파도의 균열 엘비라) — 3초 브리핑·따라하기 가이드
   스킬 원문(skill-data c2148)
     · 1스 '균열 가르기' : 75% 2턴 봉인 후 공격, 자기 턴에 40% '뒤틀린 일격'(광역·피해 일부 회복·35% 1턴 공포),
       잠식 상태면 확률 2배 / 소울번(10) = 뒤틀린 일격 확률 100%
     · 2스·패시브 '갈구하는 애정' : 전투 시작 시 잠식, 공격 시 방어력 관통(치명·강타 없음),
       아군이 스킬 쓸 때마다 적 전체의 약화효과 수 x25% 확률로 자신 행게 10%
     · 3스·각성 '저주의 파도' : 대상을 제외한 적 전체 35% 2턴 저주 + 행게 50%
   ※ 적의 투지 획득 100% 감소('투지 봉인')는 같은 이름 다른 카드 c1148 엘비라 — 혼동 금지.
   ════════════════════════════════════════════════════════════════════ */
function elvCleansers(team){
  const out = [];
  (team||[]).forEach(function(c){
    if(!H[c] || out.indexOf(c) >= 0) return;
    if(findSlot(c,'약화해제') || findSlot(c,'해제') || hasCond(c,'cleanse')) out.push(c);
  });
  return out;
}
function elvTabooLine(mine, foe){
  if(!foe || foe.indexOf(ELVIRA_CODE) < 0) return '';
  const cl = elvCleansers(mine);
  return '엘비라 1스 봉인·뒤틀린 일격(공포) — '
    + (cl.length ? nmOf(cl[0])+' 약화해제로 풀기 · 먼저 자르기' : '정화 없음: 엘비라를 먼저 자르기');
}
/* 따라하기 가이드 — 엘비라가 있을 때만 그리는 블록 */
function elvFollow(mine, foe, p){
  if(!foe || foe.indexOf(ELVIRA_CODE) < 0) return null;
  const out = [];
  const cl = elvCleansers(mine);
  const clTxt = cl.length
    ? cl.slice(0, 2).map(function(c){
        const i = findSlot(c,'약화해제') || findSlot(c,'해제');
        return '<b>' + esc(nmOf(c)) + '</b>' + (i ? ' ' + i + '스(약화해제)' : ' 약화해제');
      }).join(' · ')
    : '';
  const wk = (mine||[]).filter(elvWeak);
  const wkTxt = wk.length
    ? wk.map(function(c){ return '<b>' + esc(nmOf(c)) + '</b> ' + pc(elvVs(c).wr) + '%(' + elvVs(c).n + '판)'; }).join(' · ')
    : '';
  /* 앱이 매긴 점사 순서에서 엘비라가 몇 순위인지 */
  const tg = (p && p.targets) ? p.targets : [];
  const ei = tg.map(function(x){ return x.code; }).indexOf(ELVIRA_CODE);
  const first = tg.length ? tg[0] : null;
  /* ① 1순위 점사 또는 약화해제 우선 */
  const ord = (ei === 0)
    ? '<b>점사 1순위</b> — 봉인이 다시 들어오기 전에 끊기'
    : (ei > 0 && first)
      ? '<b>점사 ' + (ei + 1) + '순위</b>(1순위 ' + esc(first.name) + ') — 1순위를 끊은 그 턴에 엘비라로'
      : '점사 순서에 넣어 먼저 끊기';
  out.push('<b>① 엘비라 점사 또는 봉인 정화</b> — ' + ord +
    (clTxt ? ' · 봉인 들어오면 ' + clTxt + '로 한 번에 해제(봉인·공포·저주)'
           : ' · <b>정화(약화해제) 카드가 없으니 점사가 유일한 길</b>입니다'));
  /* ② 1스 봉인 + 뒤틀린 일격 */
  out.push('<b>② 1스 경계</b> — 75% <b>2턴 봉인</b>(스킬 잠금) + 자기 턴 40% <b>뒤틀린 일격</b>(광역·흡혈·35% 1턴 공포), 잠식이면 확률 2배. 소울번(10)이면 뒤틀린 일격 100%');
  out.push('패시브 <b>방어력 관통</b>(치명·강타 없음) — 방어력으로는 못 버티니 보호막·불사·회복으로 받습니다');
  if(wkTxt) out.push('<b>내 열세 카드</b>('+dataTotAll().toLocaleString()+'판) ' + wkTxt + ' — 봉인·관통이 같이 들어오면 두 명이 동시에 멈춥니다');
  out.push('3스 <b>저주의 파도</b> — 대상을 제외한 광역 35% 2턴 저주 + 행게 50%, 그리고 <b>내가 건 약화효과 수만큼 엘비라 행게가 올라갑니다</b> — 디버프는 정화한 뒤에');
  out.push('<b>투지 봉인(적 투지 획득 100% 감소)은 c1148 엘비라</b> — 이름만 같은 다른 카드입니다(혼동 금지)');
  return {lines: out, weak: wk, cleansers: cl, rank: ei >= 0 ? ei + 1 : 0};
}
/* ① 소울번 분기 — 내 4장의 실제 소울번 스킬과 개전 소울 공급원으로 계산 */
function soulBranch(mine, foe, t1){
  const src = soulOpening(mine);
  const all = [];
  (mine || []).forEach(function(c){
    if(!H[c]) return;
    const s = soulOf(c); if(!s || s.none) return;
    const k = slotOf(c, s.i) ? slotK(c, s.i) : [];
    if(!k.length) return;
    const self = soulSelf(s);
    const tgt = self ? null : soulTgtOf(c, foe, t1);
    all.push({code:c, i:s.i, cost:Math.abs(s.cost || 10), eff:s.eff, self:self, tgt:tgt,
              free:!!SOULFREE[c], k:k, v:soulScoreOf(c, s, foe, t1),
              why:soulWhyLine(c, s, tgt, foe)});
  });
  all.sort(function(a, b){ return b.v - a.v; });
  const top = all.slice(0, 2);
  const srcTxt = src.tagehel ? (nmOf(src.tagehel) + ' 타그헬의 고서')
               : (src.free ? (nmOf(src.free) + ' 첫 소울번 무료') : '');
  return {ok:!!src.ok, src:src, srcTxt:srcTxt, top:top, all:all,
          cost:(top.length ? top[0].cost : 10)};
}
/* 소울번 한 줄 — '누가 몇 스(N소울) → 누구에게 — 왜' */
function soulRowTxt(x){
  const who = '<b>' + esc(nmOf(x.code)) + '</b>';
  const sk = x.i + '스(' + x.cost + '소울' + (x.free ? '·첫 1회 무료' : '') + ')';
  const dir = x.self ? ' → 자신·아군' : (x.tgt ? ' → <b>' + esc(nmOf(x.tgt)) + '</b>' : '');
  return who + ' ' + sk + dir + ' — ' + x.why;
}
/* ②-⑴ 죽이면 오히려 손해인 카드 — 부활·불사·사망 트리거·부활 아티팩트 */
function deathTrap(code){
  const h = H[code]; if(!h) return null;
  const t = [];
  if(findAnySlot(code, '부활') || hasCond(code, 'revive') || tagHas(h, '부활')) t.push('부활');
  if(findAnySlot(code, '불사') || hasCond(code, 'immortal')) t.push('불사');
  if(hasCond(code, 'ally_death') || hasCond(code, 'any_death') || hasCond(code, 'death_effect')) t.push('사망트리거');
  const b = EQB[code];
  if(b && b.fx && (b.fx['부활'] || 0) >= 50) t.push('신성한 희생');
  if(!t.length) return null;
  return t;
}
function trapWhy(code, tags){
  const out = [];
  if(tags.indexOf('신성한 희생') >= 0)
    out.push('주력 아티팩트 <b>신성한 희생</b>(1회 부활+보호막) — <b>소멸</b> 없이 마무리하면 한 번 더 살아납니다');
  else if(tags.indexOf('부활') >= 0)
    out.push('부활 보유 — 소멸·부활차단으로 끊고 마무리해야 다시 안 일어납니다');
  if(tags.indexOf('불사') >= 0)
    out.push('불사 — 불사 중엔 죽지 않으니 <b>강화해제·불사해제</b>로 벗긴 뒤에 마무리');
  if(tags.indexOf('사망트리거') >= 0)
    out.push('아군이 죽으면 발동하는 카드 — 그를 먼저 죽이면 남은 상대가 강화·반격으로 되받습니다');
  if(code === 'c2181') out.push('노토스는 실전 <b>92.2%</b>가 신성한 희생 — 두 번 잡을 계획으로');
  return out.join(' / ');
}
/* ②-⑵ 위험 카드 판정 — CC·쿨밀기·부활/정화 힐러·광역 폭딜·강화해제 */
function foeDanger(code){
  const h = H[code]; if(!h) return null;
  const L = foeLabs(code), bits = [], keys = [];
  const cc = ['기절','수면','도발','침묵','봉인','공포','속박'];
  const ccHit = cc.filter(function(l){ return L[l]; });
  if(ccHit.length || hasCond(code,'stun') || hasCond(code,'sleep') || hasCond(code,'provoke')
     || hasCond(code,'silence') || hasCond(code,'fear') || hasCond(code,'bind')){
    bits.push('CC(' + (ccHit[0] || '제어') + ')'); keys.push('CC');
  }
  if(L['쿨밀기'] || hasCond(code,'cd_inc')){ bits.push('쿨밀기'); keys.push('CD'); }
  if(L['부활'] || hasCond(code,'revive')){ bits.push('부활'); keys.push('CARE'); }
  else if(L['회복'] || hasCond(code,'heal') || hasCond(code,'cleanse')){ bits.push(L['약화해제'] ? '정화 힐러' : '힐러'); keys.push('CARE'); }
  if(L['광역'] && fireOf(h)){ bits.push('광역 폭딜'); keys.push('AOE'); }
  if(L['강화해제'] || L['불사해제']){ bits.push('강화해제'); keys.push('STRIP'); }
  if(!bits.length) return null;
  let w = 0;
  if(keys.indexOf('CC') >= 0) w = Math.max(w, 3.4);
  if(keys.indexOf('CARE') >= 0) w = Math.max(w, 3.0);
  if(keys.indexOf('CD') >= 0) w = Math.max(w, 2.8);
  if(keys.indexOf('AOE') >= 0) w = Math.max(w, 2.4);
  if(keys.indexOf('STRIP') >= 0) w = Math.max(w, 2.0);
  return {code:code, name:nmOf(code), bits:bits, keys:keys, w:w};
}
/* 8명 턴 순서 — 실효 속도 + 확정 선턴(지오 행게 +20% · 하르세티 턴 고정) */
function turnOrderAll(mine, foe){
  const all = [];
  (mine || []).forEach(function(c){ if(H[c]) all.push({code:c, side:'my', t:turnScore(c)}); });
  (foe || []).forEach(function(c){ if(H[c]) all.push({code:c, side:'foe', t:turnScore(c)}); });
  all.sort(function(a, b){ return b.t - a.t; });
  all.forEach(function(x, i){ x.pos = i + 1; });
  return all;
}
/* 안전하게 pickSlot 을 두 번 시도(액티브 → 패시브 포함) */
function pick2(mine, labels, avoid, vs){
  return pickSlot(mine, labels, true, avoid || null, vs) || pickSlot(mine, labels, false, avoid || null, vs);
}
/* ② 킬 판단 전체 */
function followKill(p){
  const mine = myFinal4(), foe = oppFinal4();
  const rank = (p && p.targets) ? p.targets : [];
  const t1 = rank.length ? rank[0].code : (foe[0] || null);
  const out = {base:'', low:[], turn:[], hold:[], order:rank.map(function(r){ return r.name; })};
  out.base = rank.length
    ? rank.map(function(r, i){ return (i + 1) + '순위 <b>' + esc(r.name) + '</b>'; }).join(' → ')
    : '기본 순서 없음';
  /* ⑴ 체력 적은 적 마무리 */
  const traps = [], worth = [];
  foe.forEach(function(c){
    if(!H[c]) return;
    const t = deathTrap(c);
    if(t) traps.push({code:c, tags:t});
    else {
      const d = foeDanger(c);
      if(d && (d.keys.indexOf('CARE') >= 0 || d.keys.indexOf('CD') >= 0)) worth.push({code:c, why:d.bits.join('·')});
    }
  });
  out.low.push('이번 턴 <b>단일기·평타로 확실히 끝나는 적(체력 30% 이하)</b>이 있으면 1순위를 건너뛰고 그 적부터 — 4:3이 되면 상대 턴이 한 번씩 줄어 다음 점사가 쉬워집니다');
  if(traps.length){
    out.low.push('<span class="pbWarn">딸피여도 그냥 마무리 금지 — '
      + traps.map(function(x){ return '<b>' + esc(nmOf(x.code)) + '</b>(' + x.tags.join('·') + ')'; }).join(', ') + '</span>');
    traps.slice(0, 2).forEach(function(x){ out.low.push('<b>' + esc(nmOf(x.code)) + '</b> — ' + trapWhy(x.code, x.tags)); });
  } else {
    out.low.push('<span class="pbOk">이 판 상대에 부활·불사·사망 트리거 카드가 없습니다 — 딸피는 확인되는 즉시 마무리해 머릿수 우위를 만드세요</span>');
  }
  if(worth.length){
    out.low.push('지금 마무리 가치가 큰 카드: '
      + worth.slice(0, 2).map(function(x){ return '<b>' + esc(nmOf(x.code)) + '</b>('
          + x.why.split('·').slice(0, 2).join('·') + ')'; }).join(' · '));
  }
  if(foe.indexOf('c2007') >= 0 && traps.every(function(x){ return x.code !== 'c2007'; }))
    out.low.push('<b>집행관 빌트레드</b>가 살아 있으면 다른 적을 처치할 때마다 그가 <b>집중</b>으로 강해집니다 — 4:3을 만들 때 이 점을 감안');
  /* ⑵ 나보다 먼저 오는 위험 카드 */
  const seq = turnOrderAll(mine, foe);
  const posOf = function(c){ const x = seq.filter(function(y){ return y.code === c; })[0]; return x ? x.pos : 0; };
  const tPos = t1 ? posOf(t1) : 0;
  const dgAll = foe.filter(function(c){ return H[c] && foeDanger(c); })
                   .map(function(c){ return {code:c, d:foeDanger(c), pos:posOf(c)}; })
                   .sort(function(a, b){ return (b.d.w - 0.12 * b.pos) - (a.d.w - 0.12 * a.pos); });
  const before = tPos ? dgAll.filter(function(x){ return x.pos < tPos; }) : dgAll.slice(0, 1);
  out.turn.push('이 판 턴 순서(빠른 순 · <span class="pbOk">초록=나</span> / <span class="pbWarn">주황=상대</span>): '
    + seq.map(function(x){ return '<span class="' + (x.side === 'my' ? 'pbOk' : 'pbWarn') + '">'
        + esc(nmOf(x.code)) + '</span>'; }).join(' ') );
  if(before.length){
    before.slice(0, 2).forEach(function(x){
      const cut = pick2(mine, ['쿨밀기','봉인'], null, x.code);
      const ext = pick2(mine, ['소멸'], null, x.code);
      const def = pick2(mine, ['보호막','피해분배','회복','약화해제','면역']);
      const defTxt = def ? '<b>' + esc(nmOf(def.m)) + '</b> ' + def.i + '스(' + def.lab
                        + (def.p ? '·패시브' : '') + ')로 받아내기' : '전열로 받아내기';
      let line = '<b>' + esc(nmOf(x.code)) + '</b>(' + x.d.bits.join('·') + ') 턴이 ' + x.pos + '번째'
        + (tPos ? ', 1순위 ' + esc(nmOf(t1)) + '(' + tPos + '번째)보다 먼저' : '') + ' → ';
      if(cut){
        const kl = slotK(cut.m, cut.i) || [];
        const lab = kl.indexOf('쿨밀기') >= 0 ? '쿨밀기' : kl.indexOf('봉인') >= 0 ? '봉인'
                  : kl.indexOf('기절') >= 0 ? '기절' : '차단';
        const cutPos = posOf(cut.m);
        if(cutPos && cutPos > x.pos)
          line += '내 <b>' + esc(nmOf(cut.m)) + '</b>는 ' + cutPos + '번째라 그 전엔 못 끊습니다 — 그 턴은 '
               + defTxt + ', <b>' + esc(nmOf(cut.m)) + '</b> 턴에 ' + cut.i + '스(' + lab + ')로 다음 사용을 잠그기';
        else
          line += '내 <b>' + esc(nmOf(cut.m)) + '</b>(' + (cutPos || '-') + '번째) ' + cut.i + '스(' + lab
               + ')로 그 턴 전에 먼저 끊기';
      } else if(ext){
        const extPos = posOf(ext.m);
        const reviver = !!deathTrap(x.code);
        if(extPos && extPos > x.pos)
          line += '내 <b>' + esc(nmOf(ext.m)) + '</b>는 ' + extPos + '번째라 그 전엔 못 끊습니다 — 그 턴은 '
               + defTxt + ', <b>' + esc(nmOf(ext.m)) + '</b> 턴에 ' + ext.i + '스(소멸)로 처치'
               + (reviver ? ' — 부활까지 차단' : '');
        else
          line += '<b>' + esc(nmOf(ext.m)) + '</b>(' + (extPos || '-') + '번째) ' + ext.i + '스(소멸)로 처치'
               + (reviver ? ' — 부활까지 차단' : ' — 되살아나지 않게 마무리');
      } else {
        line += def ? defTxt + ' — 끊을 수단이 없으니 그 턴 피해를 흘리고 내 딜러 턴에 점사'
                    : '끊을 수단이 없습니다 — 그 턴 피해를 흘리고 내 딜러 턴에 점사';
      }
      out.turn.push(line);
    });
    if(before.length >= 2)
      out.turn.push('두 장을 동시에 못 끊으면 <b>피해가 큰 쪽(' + esc(before[0].d.bits[0]) + ')</b>부터 — 한 명만 끊어도 그 턴 전개가 늦어집니다');
  } else {
    out.turn.push('<span class="pbOk">지금은 1순위보다 먼저 오는 위험 카드가 없습니다 — 기본 순서대로 점사</span>');
    if(dgAll.length){
      const same = dgAll.filter(function(x){ return tPos && x.pos === tPos; })[0];
      const after = dgAll.filter(function(x){ return !tPos || x.pos > tPos; });
      if(same) out.turn.push('<b>' + esc(nmOf(same.code)) + '</b>(' + same.d.bits.join('·') + ') 가 1순위 그 카드입니다 — 먼저 끊으면 상대 전개가 같이 늦어집니다');
      if(after.length) out.turn.push('위험 카드 ' + after.slice(0, 2).map(function(x){ return '<b>' + esc(nmOf(x.code)) + '</b>(' + x.d.bits.join('·') + ')'; }).join(' · ') + ' 는 1순위 뒤에 오니, 점사 후 바로 처리');
    }
  }
  /* ⑶ 킬각 부족 — 버티고 다음 턴 */
  const def = pick2(mine, ['보호막','피해분배','회복','약화해제','면역']);
  const carry = mine.slice().sort(function(a, b){
    return ((fireOf(H[b]) ? 1 : 0) - (fireOf(H[a]) ? 1 : 0)) || (turnScore(b) - turnScore(a));
  })[0];
  const tgtNm = t1 ? esc(nmOf(t1)) : '상대 핵심';
  out.hold.push('이번 턴 <b>누구도 못 잡는 각</b>(모두 체력 절반 이상 · 내 3스 쿨)이면 — '
    + (def ? '<b>' + esc(nmOf(def.m)) + '</b> ' + def.i + '스(' + def.lab + (def.p ? '·패시브' : '') + ')로' : '전열 카드로')
    + ' 한 턴 넘기고, <b>' + (carry ? esc(nmOf(carry)) : '내 딜러') + '</b> 턴에 <b>' + tgtNm + '</b> 점사 재개');
  out.hold.push('넘기는 턴에 할 일: 소울 모으기(다음 턴 소울번) · 상대 3스 쿨 확인 · 내 보호막은 상대 강화해제 뒤에');
  let fireN = 2;
  try{ fireN = fireStatus().final; }catch(e){}
  if(fireN < 2)
    out.hold.push('<span class="pbWarn">내 확실한 화력 ' + fireN + '명 — 한 번에 못 잡으니 두 턴에 나눠 깎는 계획으로</span>');
  return out;
}
/* ════════════════════════════════════════════════════════════════════
   ③ 스킬 순서·봉인 — 상대 패시브 피하기  (v4.34)
   상대 패시브를 깨우는 내 스킬을 이름으로 집어 '무엇을 먼저 쓰고 무엇을 보류하는지'를 준다.
   세 축이 모두 없으면 null — 섹션 자체를 그리지 않아 화면이 길어지지 않는다.
   ════════════════════════════════════════════════════════════════════ */
function followReact(p){
  const mine = myFinal4(), foe = oppFinal4();
  if(mine.length < 3 || foe.length < 3) return null;
  const out = [];
  /* ③-1 내 추가 턴 → 상대 '추가 턴 반응' 패시브 (달토끼 도미니엘) */
  const xtF = xtReactFoe(foe), xs = myXtraSkills(mine);
  if(xtF.length && xs.length){
    const lines = [], x0 = xtF[0], xnm = esc(nmOf(x0));
    lines.push('<b>' + xnm + '</b> 패시브 — ' + esc(xtPassiveWhy(x0)));
    xs.forEach(function(x){
      const alt = xtAltSlot(x.code);
      const keep = alt ? slotK(x.code, alt) : [];
      const hold = keep.indexOf('은신') >= 0 || keep.indexOf('보호막') >= 0;
      if(x.src === 'passive'){
        lines.push('<b>' + esc(nmOf(x.code)) + '</b> 패시브 — 추가 턴이 자동으로 켜져 ' + xnm
          + ' 패시브를 부릅니다(내가 막을 수 없음) — ' + xnm + '을 먼저 자르는 순서로');
      } else if(alt && hold){
        lines.push('<b>' + esc(nmOf(x.code)) + '</b> — <span class="pbWarn">' + x.i + '스→' + alt + '스 금지</span>: '
          + x.i + '스(추가턴)' + (x.src === 'soul' ? ' 소울번' : '') + '을 먼저 쓰면 그 추가 턴에 ' + xnm
          + ' 패시브가 켜져 방금 건 약화가 지워지고 면역이 붙습니다. <b>' + alt + '스('
          + esc(keepKeyword(x.code, alt)) + ')부터</b> 켜세요');
        if(keep.indexOf('은신') >= 0)
          lines.push('이후 턴 — <b>' + xnm + ' 생존 중 ' + x.i + '스는 신중</b>: 추가 턴이 <b>은신 지속 턴을 하나 소모</b>해 은신이 먼저 풀리고 타겟이 됩니다. '
            + esc(josa(nmOf(x0), '을', '를')) + ' 자르기 전에는 <b>1스 위주</b>로 버티고 ' + x.i + '스는 보류');
      } else {
        lines.push('<b>' + esc(nmOf(x.code)) + '</b> ' + x.i + '스(추가턴)' + (x.src === 'soul' ? ' 소울번' : '')
          + ' — ' + xnm + ' 앞에서는 마지막에: 먼저 쓰면 같은 패시브가 켜져 상대 약화가 지워지고 면역이 붙습니다'
          + (alt ? ' (추가 턴 없이 먼저 켤 스킬: ' + alt + '스)' : ''));
      }
    });
    out.push({h:'추가 턴 — ' + nmOf(x0) + ' 반응', lines:lines});
  }
  /* ③-2 내 비공격(정화·버프) → 상대 '비공격 반응' 패시브 (폴리티스·셀린 …) */
  const naF = naReactFoe(foe), naMine = [];
  mine.forEach(function(c){
    for(let i = 1; i <= 3; i++){
      const s = slotOf(c, i); if(!s || s.p) continue;
      if(s.k.indexOf('비공격') >= 0) naMine.push({code:c, i:i});
    }
  });
  if(naF.length && naMine.length){
    out.push({h:'비공격 스킬 — ' + nmOf(naF[0]) + ' 반응', lines:[
      '<b>' + esc(nmOf(naF[0])) + '</b> — 내가 비공격 스킬을 쓸 때마다 반응하는 패시브(정화·행게·반격)',
      '내 비공격: ' + naMine.slice(0, 3).map(function(x){ return '<b>' + esc(nmOf(x.code)) + '</b> ' + x.i + '스'; }).join(' · ')
        + ' — ' + esc(nmOf(naF[0])) + ' <b>제거·봉인 뒤</b>에만'
    ]});
  }
  /* ③-3 내 추가타·반격 → 상대 '추가타 반응·반격' 패시브 (사자왕 체르미아·로앤나 …) */
  const addF = addReactFoe(foe), addMine = [];
  mine.forEach(function(c){
    for(let i = 1; i <= 3; i++){
      const s = slotOf(c, i); if(!s || s.p) continue;
      if(s.k.indexOf('추가공격') >= 0 || s.k.indexOf('반격') >= 0) addMine.push({code:c, i:i, k:s.k});
    }
  });
  if(addF.length && addMine.length){
    const a0 = addF[0], anm = esc(nmOf(a0));
    const why = a0 === 'c2079'
      ? '아군이 추가타·반격·협공 피격 시 약화 전부 해제 + 샤인!(방어·효저 증가)'
      : '추가타·반격 피격에 반응해 정화·반격하는 패시브';
    out.push({h:'추가타·반격 — ' + nmOf(a0) + ' 반응', lines:[
      '<b>' + anm + '</b> — ' + esc(why),
      '내 ' + addMine.slice(0, 3).map(function(x){
        return '<b>' + esc(nmOf(x.code)) + '</b> ' + x.i + '스(' + (x.k.indexOf('반격') >= 0 ? '반격' : '추가공격') + ')';
      }).join(' · ') + ' — 먼저 켜고 때리면 그가 매번 정화·강화됩니다. <b>단일 딜 위주</b>로, '
        + anm + ' 제거 뒤에'
    ]});
  }
  return out.length ? out : null;
}
/* ①+② 묶음 */
function followPlan(p){
  if(!p || !p.ok) return null;
  const mine = myFinal4(), foe = oppFinal4();
  if(mine.length < 3 || foe.length < 3) return null;
  const rank = (p.targets && p.targets.length) ? p.targets : [];
  const t1 = rank.length ? rank[0].code : (foe[0] || null);
  const SB = soulBranch(mine, foe, t1);
  const soul = {ok:SB.ok, srcTxt:SB.srcTxt, top:SB.top, cost:SB.cost, yes:[], no:[]};
  const when = SB.cost >= 20 ? '3~4턴' : '2~3턴';
  const foe0 = t1 ? nmOf(t1) : (foe[0] ? nmOf(foe[0]) : '상대 핵심');
  if(SB.top.length){
    if(SB.ok){
      soul.yes.push('개전 소울 공급원: ' + esc(SB.srcTxt) + ' — <b>1턴부터 소울번 1회</b> 가능');
      soul.yes.push('먼저: ' + soulRowTxt(SB.top[0]));
      if(SB.top[1]) soul.yes.push((SB.top[1].cost > SB.top[0].cost ? '다른 선택지(소울 ' + (SB.top[1].cost - SB.top[0].cost) + ' 더 필요): ' : '다음 후보: ') + soulRowTxt(SB.top[1]));
      soul.yes.push(SB.top[0].free
        ? '이 1회는 <b>무료</b> — 다음 소울번부터 ' + SB.cost + '소울이 필요하니 <b>' + when + ' 뒤</b>로 잡으세요'
        : '한 번에 ' + SB.cost + '소울 — 쓴 직후엔 소울이 비니 2번째 소울번은 <b>' + when + ' 뒤</b>에 다시');
      if(SB.src.free){
        const fr = SB.src.free;
        if(SB.top[0] && SB.top[0].code === fr)
          soul.yes.push('<b>' + esc(nmOf(fr)) + '</b> 소울번은 <b>첫 1회만 무료</b> — 2번째부터는 소울 ' + SB.cost + ' 필요');
        else if(SB.top.slice(0, 2).some(function(x){ return x.code === fr; }))
          soul.yes.push('<b>' + esc(nmOf(fr)) + '</b> 무료 1회는 자기 소울번에만 — 다른 카드 소울번은 소울이 있어야');
        else
          soul.yes.push('<b>' + esc(nmOf(fr)) + '</b> 무료 1회가 남아 있음 — 소울 0이어도 이 카드 소울번 1회는 됩니다');
      }
    } else {
      soul.no.push('개전 소울 없음(타그헬의 고서를 낀 마도사 없음) — <b>1턴 소울번은 불가</b>');
      const poke = mine.slice().sort(function(a, b){ return turnScore(b) - turnScore(a); })[0];
      soul.no.push((poke ? '<b>' + esc(nmOf(poke)) + '</b>부터 ' : '') + '1스·2스로 <b>' + esc(foe0)
        + '</b> 견제하며 소울 수급 — 10소울까지 2턴 안');
      soul.no.push('<b>' + when + ' 확정 턴</b>에 ' + soulRowTxt(SB.top[0]));
      soul.no.push('그 전엔 소울을 아끼세요 — 반쪽 소울로 급하게 켜면 정작 확정 턴에 못 씁니다');
    }
  } else {
    soul.no.push('내 조합에 소울번 스킬이 없습니다 — 소울 대신 3스 쿨과 상대 핵심기 쿨만 보세요');
  }
  return {ok:true, soul:soul, kill:followKill(p), react:followReact(p), elv:elvFollow(mine, foe, p)};
}
/* ③ 렌더 — 접힌 섹션. 최종 4:4 확정이면 펼친 채로 맨 위에 둔다 */
function followHTML(p){
  const F = followPlan(p);
  if(!F) return '';
  const ul = function(arr){
    return '<ul class="pbFl">' + arr.map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul>';
  };
  return '<details class="pbDeep pbFollow"' + (p.final ? ' open' : '') + ' id="pbFollow">'
    + '<summary>🎮 바로 따라 하기 · 소울번 & 상황별 킬 판단'
    +   '<span class="pbSum">' + (p.final ? '4:4 확정 · 펼침' : '밴 전 기준') + '</span></summary>'
    + '<div class="pbFq">읽는 순서 — ' + (F.elv ? '⚠ 엘비라 대응 먼저 → ' : '') + '① 소울번을 켤 수 있는지 → ② 기본 킬 순서 → ⑴ 딸피 ⑵ 먼저 오는 위험 카드 ⑶ 버티기 중 해당하는 것 → ③ 상대 패시브를 깨우는 내 스킬(해당 시)</div>'
    + (F.elv ? ('<div class="pbF"><div class="pbFH">⚠ 파도의 균열 엘비라 대응 — 이 판 먼저</div>'
        + ul(F.elv.lines) + '</div>') : '')
    + '<div class="pbF"><div class="pbFH">① 소울번 — 켤까, 아낄까</div>'
    +   '<div class="pbFq">' + (F.soul.ok
          ? '✅ 이 판은 <b>1턴 소울번이 됩니다</b>'
          : '⏸ 이 판은 <b>1턴 소울번이 안 됩니다</b> — 대신 이렇게') + '</div>'
    +   ul(F.soul.ok ? F.soul.yes : F.soul.no)
    + '</div>'
    + '<div class="pbF"><div class="pbFH">② 누구부터 킬 — 기본 순서</div>'
    +   ul(['<b>' + F.kill.base + '</b> <span class="pbFq">— 아래 ⑴⑵⑶에 해당하면 이 순서를 바꿉니다</span>'])
    + '</div>'
    + '<div class="pbF"><div class="pbFH">⑴ 체력 적은 적 — 지금 끝낼 수 있으면 먼저</div>' + ul(F.kill.low) + '</div>'
    + '<div class="pbF"><div class="pbFH">⑵ 나보다 먼저 오는 위험 카드 — 먼저 자르기</div>' + ul(F.kill.turn) + '</div>'
    + '<div class="pbF"><div class="pbFH">⑶ 아무도 못 잡는 턴 — 버티고 다음 턴</div>' + ul(F.kill.hold) + '</div>'
    + (F.react ? '<div class="pbF"><div class="pbFH">③ 스킬 순서·봉인 — 상대 패시브 피하기</div>'
        + F.react.map(function(g){ return '<div class="pbFq">' + esc(g.h) + '</div>' + ul(g.lines); }).join('')
        + '</div>' : '')
    + '</details>';
}

/* v4.25 : 상대의 '1:1 후반 캐리' 카드 — 남겨 두면 명중 무관 추가피해·쿨초기화로 역전
   (세실리아 c5002 · 뒤틀린 망령 카일론 · 슈니엘 … 같은 메커니즘 전 영웅) */
function lateCarryOf(foe, mine){
  let best = null;
  (foe||[]).forEach(function(c){
    const f = skif(c), h = H[c]; if(!h) return;
    const cs = carryScore(f); if(cs < 4) return;
    if(!best || cs > best.v) best = {code:c, name:h.name, v:cs, el:h.el, f:f};
  });
  if(!best) return null;
  const ans = [];
  (mine||[]).forEach(function(m){ carryAnswer(m).forEach(function(a){ if(ans.indexOf(a) < 0) ans.push(a); }); });
  best.ans = ans.slice(0,2).join('·');
  best.why = carryBits(best.f).slice(0,3).join('·');
  /* 3초 브리핑용 짧은 표기 — 무엇이 막을 수 없는지 두 축만 */
  best.short = (best.f.hitless ? '명중무관 추가피해' : (best.f.fixed || best.f.extraHp ? '추가피해' : '추가피해'))
             + (best.f.cdReset ? '·쿨초기화' : '')
             + ((best.f.resSpend && best.f.resGain) && !best.f.cdReset ? '·투지 회복' : '');
  return best;
}
function battlePlan(){
  const mine=myFinal4(), foe=oppFinal4();
  if(mine.length<3 || foe.length<3) return {ok:false};
  /* v4.12 : 392명 위치 성분 데이터(전열/후열/중앙)로 배치 — 조건 보유자를 먼저 세운다 */
  const FP = formationPlan(mine, foe);
  const front = FP.front.code, back = FP.back.code;
  // 상대 1순위 공략 타겟 — 이미 있는 후밴 가치(scoreBan)를 그대로 활용
  let tgt = foe[0], tsc = -1e9;
  foe.forEach(function(c){ const r=scoreBan(c); if(r && r.sc>tsc){ tsc=r.sc; tgt=c; } });
  const fh=H[front], bh=H[back], th=H[tgt];
  const fWhy = FP.front.why;
  const bWhy = FP.back.why;
  const tWhy = (function(){
    if(tagHas(th,'부활')) return '부활 요원, 먼저 끊어 되살림 차단';
    if(tagHas(th,'opener')||tagHas(th,'speed')) return '속도 오프너, 선턴 먼저 차단';
    if(tagHas(th,'nuker')) return '핵심 딜러, 최우선 점사';
    if(tagHas(th,'heal')||tagHas(th,'support')) return '힐·서포트, 회복 차단';
    if(tagHas(th,'control')) return '디버퍼·CC, 먼저 제거';
    return '상대 조합 축, 먼저 제거';
  })();
  /* v4.20 : 태그 개수가 아니라 실제 선턴(확정 선턴 패시브·실효 속도)으로 판정 —
     태그만 세면 상대가 오프너 태그 2명일 때 내 124 디에네가 있어도 '속도 열세'로 찍혔다. */
  const myFB=mine.filter(function(c){ return c==='c1133'||c==='c1153'; })[0];
  const foeFB=foe.filter(function(c){ return c==='c1133'||c==='c1153'; })[0];
  const myMax=mine.reduce(function(m,c){ return Math.max(m, effSpd(c)); }, 0);
  const foeMax=foe.reduce(function(m,c){ return Math.max(m, effSpd(c)); }, 0);
  const speed = foeFB && !myFB ? '상대 확정 선턴 '+H[foeFB].name+', 받아내고 반각 노리기'
              : (myFB && !foeFB ? '내 확정 선턴 '+H[myFB].name+', 먼저 눌러 시작'
              : (myMax >= foeMax + 3 ? '오프너 우위, 선턴 잡고 시작'
              : (myMax + 3 <= foeMax ? '속도 열세, 버티며 반각 노리기' : '속도 반반, 상대 오프너 견제')));
  const WARN=[['부활','부활 차단'],['회복불가','회복 불가 주의'],['반격','반격 주의'],['추가공격','추가타 주의'],
              ['불사','불사 벗기기'],['기절','기절 CC'],['수면','수면 CC'],['침불','침불'],['침묵','침묵 주의'],
              ['관통','관통 딜'],['소멸','소멸 주의'],['고정피해','고정피해 주의'],
              ['강화무효','버프·디버프 무효(성역)'],['행게면역','행게 조작 면역']];
  const warns=[];
  foe.forEach(function(c){ WARN.forEach(function(w){ if(tagHas(H[c],w[0]) && warns.indexOf(w[1])<0) warns.push(w[1]); }); });
  /* v4.25 : 명중 무관 추가피해·1:1 캐리는 경고 줄 맨 앞에 */
  const lc = lateCarryOf(foe, mine);
  if(lc && warns.indexOf('명중무관 추가피해') < 0) warns.unshift('명중무관 추가피해');
  const plan = speed + (warns.length? ' · '+warns.slice(0,2).join(' · ') : '');
  /* v4.9 : 스킬 금기/순서 · 속성 상성 · 타겟 1·2순위 · 턴 운영 */
  const notes = skillClash(mine, foe);   /* v4.25 : 1:1 캐리 경고는 skillClash 안에서 한 번만 만든다 */
  const elem = elementClash(mine, foe);
  const rank = targetRank(mine, foe);
  const tgt2 = rank.length>1 ? rank[1] : null;
  const turn = turnPlan(mine, foe, notes);
  const team = mine.map(function(c){ return {code:c, name:H[c]?H[c].name:c, labels:skKeyLabels(c)}; });
  const pl = {ok:true, lateCarry:lc, front:{code:front, name:H[front].name, why:fWhy, tag:FP.front.tag},
          back:{code:back, name:H[back].name, why:bWhy, tag:FP.back.tag}, formation:FP,
          target:{code:tgt, name:H[tgt].name, why:tgt?targetReason(tgt, mine):tWhy},
          target2: tgt2, targets: rank.slice(0,3), notes:notes, elem:elem, turn:turn, plan:plan, team:team,
          final: (!!S.myBan && !!S.oppBan), guide: guidePlan(front)};
  pl.brief = briefFrom(pl);      // v4.9 : 픽 직후 바로 읽는 4줄 (+ v4.12 배치)
  return pl;
}
/* ---------------- v4.8 : 상세 운영 HTML ---------------- */
function guideHTML(p){
  const g=p.guide; if(!g) return '';
  const op=p.final ? ' open' : '';
  const nmE=function(t){
    return esc(t.name)+' <span class="pbEi">'+(EL[t.el]||['?'])[0]+'·'+t.role+(t.sp?'·'+t.sp:'')+'</span>';
  };
  /* ① 1턴 오프닝 */
  let l1='';
  g.opener.lines.forEach(function(l){ l1+='<li>'+l+'</li>'; });
  /* ② 상대 위협 · 대응 */
  let l2='';
  g.threats.forEach(function(t,i){
    const art=t.art ? '<div class="pbTar">🏺 '+esc(t.art.name)+' '+t.art.pct+'%'+(t.art.a?' — '+esc(t.art.a.warn):'')+'</div>' : '';
    l2+='<div class="pbT"><div class="pbTh">'+(i<2?'<span class="pbRk">위험</span>':'')+nmE(t)+'</div>'
      + '<div class="pbTw">위협 — '+esc(t.why)+'</div>'
      + art
      + '<div class="pbTa">대응 — '+t.ans+'</div></div>';
  });
  /* ③ 점사 루트 */
  let l3='';
  g.route.forEach(function(r){
    l3+='<li><b>'+r.rank+'순위 '+esc(r.name)+'</b>'
      + '<div class="pbRw">'+esc(r.why)+'</div>'
      + '<div class="pbRc">끊는 법 — '+r.cut+'</div>'
      + (r.kill?'<div class="pbRw '+(r.kill.k==='good'?'pbGood':(r.kill.k==='bad'?'pbWarn':''))+'">킬 각 — '+esc(r.kill.text)+'</div>':'')
      + (r.risk?'<div class="pbRw pbWarn">주의 — '+esc(r.risk)+'</div>':'')+'</li>';
  });
  g.taboo.forEach(function(t){
    l3+='<li class="pbX"><b>금기 '+esc(t.name)+'</b><div class="pbRw">'+esc(t.why)+'</div></li>';
  });
  /* ④ 아군 연계·금기 */
  let l4='';
  g.synergy.combo.forEach(function(c,i){ l4+='<li><b class="pbN">'+(i+1)+'</b> '+c+'</li>'; });
  g.synergy.taboo.forEach(function(c){ l4+='<li class="pbBad">금기 — '+c+'</li>'; });
  /* 턴별 */
  let l5='';
  g.steps.forEach(function(s){
    l5+='<div class="pbStep"><b>'+esc(s.t)+'</b><ul>';
    s.lines.forEach(function(x){ l5+='<li>'+x+'</li>'; });
    l5+='</ul></div>';
  });
  let l6='';
  (g.tips||[]).forEach(function(t){ l6+='<li>'+t+'</li>'; });
  return '<details class="pbSec"'+op+'><summary>⚡ 1턴 오프닝</summary><ul class="pbB">'+l1+'</ul></details>'
    + '<details class="pbSec"'+op+'><summary>🛡 상대 위협 · 대응</summary><div class="pbB">'+l2+'</div></details>'
    + '<details class="pbSec"'+op+'><summary>🎯 점사 루트</summary><ol class="pbB pbOrd">'+l3+'</ol></details>'
    + '<details class="pbSec"'+op+'><summary>🔗 아군 연계 · 금기</summary><ul class="pbB">'+l4+'</ul></details>'
    + '<details class="pbSec"'+op+'><summary>🔄 턴별 운영</summary><div class="pbB">'+l5+'</div></details>'
    + (l6?'<details class="pbSec"'+op+'><summary>⚙ 실전 규칙 (저항·소울·속도)</summary><ul class="pbB">'+l6+'</ul></details>':'');
}
function battlePlanHTML(){
  const p=battlePlan();
  if(!p.ok) return '';
  const nm=function(c){ return esc(H[c]?H[c].name:c); };
  /* v4.7 : 스킬 금기/순서 주의 — 상대 패시브와 내 스킬이 부딪히는 지점만 앞 3개 */
  let skRow='';
  if(p.notes && p.notes.length){
    const warn = p.notes.filter(function(n){ return n.k==='warn'; }).slice(0,2);
    const good = p.notes.filter(function(n){ return n.k==='good'; }).slice(0,1);
    const use = warn.concat(good);
    if(use.length){
      skRow = '<div class="pRow sk"><b class="'+(warn.length?'skw':'ok')+'">'+(warn.length?'주의':'상성')+'</b><span>'
        + use.map(function(n){ return (n.k==='good'?'✅ ':'⚠️ ')+n.t; }).join('<br>') + '</span></div>';
    }
  }
  /* v4.7 : 속성 상성 요약 */
  let elRow='';
  if(p.elem && (p.elem.good.length || p.elem.bad.length)){
    const g=p.elem.good.slice(0,2).map(function(x){ return nm(x.m)+'('+elKo(H[x.m].el)+')→'+nm(x.f)+'('+elKo(H[x.f].el)+')'; });
    const b=p.elem.bad.slice(0,2).map(function(x){ return nm(x.m)+'('+elKo(H[x.m].el)+')←'+nm(x.f)+'('+elKo(H[x.f].el)+')'; });
    const parts=[];
    if(g.length) parts.push('<b>유리</b> '+g.join(', ')+' (우위 '+p.elem.good.length+'건)');
    if(b.length) parts.push('<b>역속성</b> '+b.join(', ')+' (빗나감 주의 '+p.elem.bad.length+'건)');
    elRow = '<div class="pRow el"><b class="elw">속성</b><span>'+parts.join(' · ')+'</span></div>';
  }
  /* v4.7 : 타겟 1·2순위 */
  const t1=p.target, t2=(p.target2 && p.target2.code!==p.target.code)?p.target2:null;
  const tgRow = '<div class="pRow"><b class="tg3">타겟</b><span>'
    + '<i>1순위 '+esc(t1.name)+'</i> — '+esc(t1.why)
    + (t2 ? '<br><i>2순위 '+esc(t2.name)+'</i> — '+esc(t2.why) : '') + '</span></div>';
  /* v4.7 : 내 4:4 카드의 핵심 스킬 한 줄 (상대 패시브와 부딪히는 지점을 바로 보이게) */
  let teamRow='';
  if(p.team && p.team.length){
    teamRow = '<div class="pRow mine"><b class="myw">내팀</b><span>'
      + p.team.map(function(x){ return esc(x.name)+(x.labels.length?'<small>('+x.labels.join('·')+')</small>':''); }).join(' · ')
      + '</span></div>';
  }
  return '<div class="planBox'+(p.final?'':' pre')+'">'
    + briefHTML(p)
    + lmMatchupHTML()   /* v5.0 : 실전 학습 매치업 · 변수 · 점사/스킬 순서 */
    /* v4.33 : 3초 브리핑은 그대로 — 그 아래에 '따라 하기' 분기 지침을 따로 접어 둔다 */
    + followHTML(p)
    + '<details class="pbDeep"><summary>▶ 상세 분석 보기<span class="pbSum">'
    +   (p.final?'4:4 운영 · 최종 밴 반영':'4:4 운영 · 최종 밴 전 기준')+'</span></summary>'
    + '<div class="pbTop">🎯 4:4 운영</div>'
    + '<div class="pRow"><b class="fr">전열</b><span><i>'+esc(p.front.name)+'</i>'+(p.front.tag?' <span class="pbRk">'+esc(p.front.tag)+'</span>':'')+' — '+esc(p.front.why)+'</span></div>'
    + '<div class="pRow"><b class="bk">후열</b><span><i>'+esc(p.back.name)+'</i>'+(p.back.tag?' <span class="pbRk">'+esc(p.back.tag)+'</span>':'')+' — '+esc(p.back.why)+'</span></div>'
    + (p.formation && p.formation.mids.length ? '<div class="pRow"><b class="md">중앙</b><span>'+p.formation.mids.map(function(c){ return esc(H[c].name); }).join(' · ')+' — 위치 효과 없음(각인·보호 대상)</span></div>' : '')
    + (p.formation && p.formation.note ? '<div class="pRow"><b class="md">주의</b><span class="pbWarn">'+esc(p.formation.note)+'</span></div>' : '')
    + teamRow + skRow + elRow + tgRow
    + condRowHTML()
    + '<div class="pNote">'+esc(p.plan)+'</div>'
    + (p.turn ? '<div class="pNote" style="color:#cfe4ef;border-top:0;padding-top:0">↪ '+esc(p.turn)+'</div>' : '')
    + guideHTML(p)
    + '</details>'
    + '</div>';
}
function summaryHTML(){
  const t = teamEstimate();
  const mine = t.mine, foe = t.foe;
  const myBan = S.myBan?H[S.myBan]:null, oppBan=S.oppBan?H[S.oppBan]:null;
  const nm = c => esc(H[c].name);
  const chips = arr => arr.map(c=>'<span class="tg el">'+elIcon(H[c].el)+' '+nm(c)+'</span>').join(' ');
  const setRow = arr => arr.map(function(c){
    const s=setNames(c);
    return s&&s.eq ? '<span class="tg">'+nm(c)+' · '+esc(s.eq)+(s.art?' · '+esc(s.art):'')+'</span>' : '';
  }).filter(Boolean).slice(0,4).join(' ');
  return '<div style="padding:9px;display:grid;gap:8px">'
    + battlePlanHTML()
    + '<div class="mv">'
    +   '<div class="mvHead">4:4 실전 확률 <b class="'+(t.cal<48?'low':'')+'">'+pc(t.cal)+'%</b><span>'+dataTotTxt()+'판 기준 · '+t.calLabel+'</span></div>'
    +   '<div class="mvBar"><i style="width:'+t.cal+'%"></i></div>'
    +   '<div class="mvNote">모델 '+pc(t.est)+'% → <b>실전 캘리브레이션 '+pc(t.cal)+'%</b>'
    +     ' · 상호 매치업 '+pc(t.muAvg||0)+'%(랭커 평균 차감·50 기준)'+(t.h2h!=null? ' · 실전 맞대결 '+pc(t.h2h)+'%':'')+'</div>'
    +   (function(){ /* v4.32 : 조합 단위 치명 상성으로 까인 값과 이유 */
          if(!t.compPen) return '';
          return '<div class="mvRow bad">⚠ 조합 상성 '+pc(t.compPen)+'p — '
            + ((t.compMsgs||[]).slice(0,2).map(function(m){ return String(m.t).replace(/<[^>]+>/g,''); }).join(' / ') || '상대 조합 카운터') + '</div>';
        })()
    +   (t.best? '<div class="mvRow good">▲ '+nm(t.best.a)+' vs '+nm(t.best.b)+' '+pc(t.best.wr)+'% <small>('+t.best.n+'판)</small></div>' : '')
    +   (t.worst && t.worst.wr<50? '<div class="mvRow bad">▼ '+nm(t.worst.a)+' vs '+nm(t.worst.b)+' '+pc(t.worst.wr)+'% <small>('+t.worst.n+'판)</small></div>' : '')
    +   '<div class="mvNote">내 조합 동반 승률 '+(t.mySyn!=null?pc(t.mySyn)+'%':'—')+' · 상대 '+(t.opSyn!=null?pc(t.opSyn)+'%':'—')+'</div>'
    +   (function(){ /* v4.20 : 승률에 실제로 더해진 보정값을 그대로 보여 준다 */
          const a0=t.coAdj||0, b0=t.spdPen||0;
          if(!a0 && !b0) return '';
          return '<div class="mvNote">보정 — 조합 동반 '+(a0>=0?'+':'')+pc(a0)+'p(±6p 클램프)'
            + (b0? ' · 속도 압박 '+pc(b0)+'p':'')+'</div>';
        })()
    + '</div>'
    + '<div class="rc" style="gap:5px"><div style="font-size:11.5px;font-weight:900">최종 4:4</div>'
    +   (function(){ const fc=fireCount(mine);
          return fc<2 ? '<div class="mvRow bad">⚠ 딜러 부족 — 4:4 화력 '+fc+'명</div>'
                       : '<div class="mvRow good">딜러/브루저 '+fc+'명 확보</div>'; })()
    +   '<div style="font-size:10.5px;color:var(--dim)">내 최종 밴: <b style="color:#ffd97a">'+(myBan?nm(myBan.code):'미선택')+'</b> · 상대 최종 밴: <b style="color:#ffb3c0">'+(oppBan?nm(oppBan.code):'미기록')+'</b></div>'
    +   '<div style="font-size:11px;color:#a9bcd9;line-height:1.9"><b style="color:#9cc0ff">내 팀</b> '+chips(mine)+'</div>'
    +   '<div style="font-size:11px;color:#a9bcd9;line-height:1.9"><b style="color:#ffb3c0">상대</b> '+chips(foe)+'</div>'
    +   '<div class="sets" style="display:flex;gap:4px;flex-wrap:wrap">'+setRow(mine)+'</div>'
    + '</div>'
    + '<div class="sub" style="font-size:10.5px;line-height:1.6">초기화를 누르면 새 판. 되돌리기로 직전 단계로.</div>'
    + '<div style="display:flex;gap:6px"><button class="btn pri" data-act="reset" style="flex:1">새 밴픽</button><button class="btn" data-act="undo" style="flex:1">되돌리기</button></div>'
    + '</div>';
}

