// 동작 동일성 스모크 테스트 — 두 페이지(예: 원본 epic7-rta 와 이 저장소 빌드)를 열어
// 콘솔 오류와 추천 엔진 결과(window.__app)를 비교한다. 외부 네트워크(공식 API)는 막고 내장 스냅샷으로 돈다.
//
//   node tools/smoke_test.js <URL_A> [URL_B] [--shot 파일.png]
//
// URL 하나만 주면 그 페이지의 결과 요약만 출력한다.
const { chromium } = require('playwright');

const SCENARIOS = [
  { name: '빈 판 · 선픽', first: 'me', my: [], opp: [], myPre: [], oppPre: [] },
  { name: '선픽 2픽까지', first: 'me', my: ['c2131', null, null, null, null], opp: ['c6005', 'c5154', null, null, null], myPre: ['c2185', 'c2181'], oppPre: ['c2148', 'c1183'] },
  { name: '후픽 4픽까지', first: 'opp', my: ['c2007', 'c1192', 'c2124', null, null], opp: ['c6005', 'c5154', 'c2185', 'c1183', null], myPre: ['c2181', 'c2148'], oppPre: ['c2131', 'c7016'] },
];

async function probe(browser, url, shot) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|CORS|net::ERR/.test(m.text())) errors.push('console: ' + m.text()); });
  const base = new URL(url);
  await page.route('**/*', r => (new URL(r.request().url()).host === base.host ? r.continue() : r.abort()));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__app && window.__app.S, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  if (shot) await page.screenshot({ path: shot });
  const out = await page.evaluate((SC) => {
    const A = window.__app, res = { title: document.title, heroes: Object.keys(A.H || {}).length, scen: [] };
    const r1 = x => Math.round(x * 1000) / 1000;
    res.calRaw = [44, 48, 50, 52, 56].map(v => r1(A.calRaw(v)));
    res.shrink = [r1(A.shrink ? A.shrink(30, 50, 60) : NaN)];
    for (const sc of SC) {
      const S = A.S;
      S.first = sc.first;
      S.my = sc.my.length ? sc.my.slice() : [null, null, null, null, null];
      S.opp = sc.opp.length ? sc.opp.slice() : [null, null, null, null, null];
      S.myPre = sc.myPre.length ? sc.myPre.slice() : [null, null];
      S.oppPre = sc.oppPre.length ? sc.oppPre.slice() : [null, null];
      const row = { name: sc.name, steps: [] };
      for (let i = 0; i < 5; i++) {
        const rec = A.histRecs({ t: 'pick', s: 'my', i });
        row.steps.push((rec && rec.arr ? rec.arr.slice(0, 8) : []).map(x => x.code + ':' + r1(x.sc)).join(' '));
      }
      const codes = ['c2131', 'c2185', 'c6005', 'c2148', 'c1183'];
      row.preban = codes.map(c => { const v = A.scorePreban(c, {}); return c + ':' + r1(v.sc); }).join(' ');
      row.ban = codes.map(c => { try { const v = A.scoreBan(c, { s: 'opp' }); return c + ':' + r1(v.sc); } catch (e) { return c + ':ERR'; } }).join(' ');
      res.scen.push(row);
    }
    return res;
  }, SCENARIOS);
  await ctx.close();
  return { url, errors, out };
}

(async () => {
  const args = process.argv.slice(2);
  const si = args.indexOf('--shot');
  const shot = si >= 0 ? args.splice(si, 2)[1] : null;
  const browser = await chromium.launch();
  const results = [];
  for (const [i, u] of args.entries()) results.push(await probe(browser, u, i === args.length - 1 ? shot : null));
  await browser.close();
  for (const r of results) {
    console.log('== ' + r.url);
    console.log('   제목: ' + r.out.title.slice(0, 60) + '…  영웅 ' + r.out.heroes + '명');
    console.log('   오류: ' + (r.errors.length ? r.errors.join(' | ') : '없음'));
  }
  if (results.length === 2) {
    const a = JSON.stringify(results[0].out), b = JSON.stringify(results[1].out);
    console.log(a === b ? 'SAME — 추천 결과(3개 시나리오 × 5픽 + 프리밴/최종 밴 점수 + calRaw)가 동일합니다.' : 'DIFF — 결과가 다릅니다.');
    if (a !== b) { console.log(a); console.log(b); process.exit(1); }
  } else {
    console.log(JSON.stringify(results[0].out, null, 1).slice(0, 3000));
  }
  if (results.some(r => r.errors.length)) process.exit(2);
})();
