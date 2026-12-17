const { chromium } = require('playwright');
(async () => {
  const [url, outDir, lang] = process.argv.slice(2);
  const L = lang === 'ta'
    ? { sell: 'விற்பனை', stock: 'ஸ்டாக்', acc: 'கணக்கு', week: 'வாரம்' }
    : { sell: 'Sell', stock: 'Stock', acc: 'Accounts', week: 'Week' };
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 412, height: 900 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  require('fs').mkdirSync(outDir, { recursive: true });
  // Pin the clock to shop hours so 'today' has sales (the runner may run at night in India).
  if (process.env.SHOT_NOW) await p.clock.setFixedTime(new Date(Number(process.env.SHOT_NOW)));
  await p.goto(url);
  await p.waitForTimeout(2500);
  // Plain run (no ?demo=1): open the sample shop the way an owner would, from Accounts.
  if (!url.includes('demo=1')) {
    await p.getByText('Accounts', { exact: true }).last().click();
    await p.waitForTimeout(600);
    await p.screenshot({ path: `${outDir}/0-accounts-own-books.png`, fullPage: true });
    await p.getByText('Open Selvam Fish Stall', { exact: true }).click();
    await p.waitForTimeout(800);
    await p.getByText('Sell', { exact: true }).last().click();
    await p.waitForTimeout(600);
  }
  if (lang === 'ta') {
    await p.getByText('Accounts', { exact: true }).last().click(); await p.waitForTimeout(600);
    await p.getByText('தமிழ்', { exact: true }).click(); await p.waitForTimeout(800);
    await p.screenshot({ path: `${outDir}/0-accounts-sample-card.png`, fullPage: true });
    await p.getByText(L.sell, { exact: true }).last().click(); await p.waitForTimeout(600);
  }
  const tab = async (name) => { await p.getByText(name, { exact: true }).last().click(); await p.waitForTimeout(800); };
  await p.screenshot({ path: `${outDir}/1-sell.png` });
  await tab(L.stock); await p.screenshot({ path: `${outDir}/2-stock.png` });
  await tab(L.acc); await p.screenshot({ path: `${outDir}/3-accounts-today.png` });
  await p.screenshot({ path: `${outDir}/3b-accounts-today-full.png`, fullPage: true });
  await p.getByText(L.week, { exact: true }).first().click(); await p.waitForTimeout(500);
  await p.getByText('‹').first().click(); await p.waitForTimeout(800);
  await p.screenshot({ path: `${outDir}/4-accounts-last-week.png` });
  await p.screenshot({ path: `${outDir}/4b-accounts-last-week-full.png`, fullPage: true });
  console.log('errors:', JSON.stringify(errs.slice(0, 10)));
  await b.close();
})();
