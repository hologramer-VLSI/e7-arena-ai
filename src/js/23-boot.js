/* ---------------- boot ---------------- */
load();
renderChips();
renderFit();
syncCompact();
document.body.dataset.tab = TAB;   // 저장된 탭 복원 (기본 board)
document.querySelectorAll('.mobTabs button').forEach(function(b){ b.classList.toggle('on', b.dataset.tab===TAB); });
renderAll();
syncChip();
trySync();
measureMob();
window.addEventListener('resize', function(){ syncCompact(); });
window.addEventListener('orientationchange', function(){ setTimeout(function(){ syncCompact(); },120); });
if(MQ_COMPACT.addEventListener) MQ_COMPACT.addEventListener('change', syncCompact);
setTimeout(measureMob, 400);

