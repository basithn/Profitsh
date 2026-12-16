// usage: node shoot-ta.mjs <midday chunks> <midday ISO> <closing chunks> <closing ISO> <outDir>
// The same captures as shoot.mjs, price.mjs and backup.mjs, with the app in Tamil.
import { open, tab } from './lib.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
const [mid, midNow, close, closeNow, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const shot = (p, n) => p.screenshot({ path: `${out}/${n}.png` });
const clickText = (p, re, i = -1) => (i < 0 ? p.locator('div', { hasText: re }).last() : p.locator('div', { hasText: re }).nth(i)).click();
const inputs = (p) => p.locator('input:visible');
const blur = async (p) => { await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.waitForTimeout(250); };
const T = { buy: 'வாங்கல்', stock: 'ஸ்டாக்', acc: 'கணக்கு', add: '\\+ இன்னொரு மீன்', wo: 'கழித்துவிடு', show: 'அடக்கம் காட்டு', hide: 'அடக்கம் மறை', save: 'விற்பனை சேமி', week: 'வாரம்', kg: 'கிலோ' };
const S = (chunks, now, h = 2700) => open({ chunks, now, h, lang: 'ta' });

{ const { b, p } = await S(mid, midNow);
  await tab(p, T.buy); await p.waitForTimeout(300);
  await inputs(p).nth(0).fill('Kasimedu');
  const buys = [['வஞ்சிரம் · Seer', '12', '650'], ['வாவல் · Pomfret', '8', '620']];
  for (let i = 0; i < buys.length; i++) {
    if (i > 0) { await clickText(p, new RegExp('^' + T.add + '$')); await p.waitForTimeout(200); }
    const [fish, kg, price] = buys[i];
    await p.locator('div', { hasText: new RegExp('^' + fish + '$') }).filter({ hasNot: p.locator('input') }).locator('visible=true').nth(i * 2).click();
    const base = 1 + i * 4;
    await inputs(p).nth(base + 1).fill(kg); await inputs(p).nth(base + 2).fill(price);
  }
  await inputs(p).last().fill('550'); await blur(p);
  await shot(p, 'buy');
  await b.close(); }

{ const { b, p } = await S(mid, midNow);
  await tab(p, T.stock); await p.waitForTimeout(400);
  await shot(p, 'stock');
  await p.evaluate(([fish, wo]) => {
    const h = [...document.querySelectorAll('div')].find((d) => d.textContent === fish && d.children.length === 0);
    let card = h; while (card && !card.textContent.includes(wo)) card = card.parentElement;
    [...card.querySelectorAll('div')].find((d) => d.textContent === wo && d.children.length === 0).click();
  }, ['அயிலை · Mackerel', T.wo]);
  await p.waitForTimeout(300);
  await shot(p, 'stock-writeoff');
  await b.close(); }

{ const { b, p } = await S(mid, midNow);
  await p.waitForTimeout(300);
  await clickText(p, new RegExp('^வஞ்சிரம் · Seer · [0-9.]+' + T.kg + '$'), 0);
  await clickText(p, new RegExp('^1½ ' + T.kg + '$'));
  await clickText(p, /^₹50$/); await clickText(p, /^UPI$/); await p.waitForTimeout(300);
  await shot(p, 'sell-entry');
  const price = inputs(p).nth(1);
  await price.fill('700'); await blur(p); await shot(p, 'price-below');
  await clickText(p, new RegExp(T.show + '$')); await p.waitForTimeout(250);
  await shot(p, 'cost-below');
  await b.close(); }

{ const { b, p } = await S(close, closeNow);
  await tab(p, T.acc); await p.waitForTimeout(400);
  await shot(p, 'accounts-day');
  await clickText(p, new RegExp('^' + T.week + '$')); await p.waitForTimeout(400);
  await shot(p, 'accounts-week');
  await b.close(); }

{ const f = JSON.parse(readFileSync(close, 'utf8')); const c = JSON.parse(f['core.json']);
  c.settings.lastBackupAt = new Date(closeNow).getTime() - 8 * 86400000; f['core.json'] = JSON.stringify(c);
  writeFileSync('/tmp/old-backup.json', JSON.stringify(f));
  const { b, p } = await S('/tmp/old-backup.json', closeNow, 803);
  await tab(p, T.stock); await p.waitForTimeout(400);
  await shot(p, 'stock-backup-due');
  await b.close(); }
console.log('done');
