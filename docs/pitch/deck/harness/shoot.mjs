// usage: node shoot.mjs <chunks.json> <nowISO> <outDir> <json opts>
// Takes tall "scrolling screenshot" captures of each step of an owner's day; crops are made afterwards.
import { open, tab } from './lib.mjs';
import { mkdirSync } from 'fs';
const [chunks, now, out, optsJson = '{}'] = process.argv.slice(2);
const o = { sell: 'Seer', sellKg: '1½', clean: '₹50', pay: 'UPI', buy: [['Seer', '12', '720'], ['Pomfret', '8', '560']], trip: '950', woFish: 'Sardine', ...JSON.parse(optsJson) };
mkdirSync(out, { recursive: true });
const H = 2600;
const shot = (p, n) => p.screenshot({ path: `${out}/${n}.png` });
const clickText = (p, re, i = -1) => (i < 0 ? p.locator('div', { hasText: re }).last() : p.locator('div', { hasText: re }).nth(i)).click();
const inputs = (p) => p.locator('input:visible');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const session = (lang = 'en') => open({ chunks, now, h: H, lang });

// Buy: a harbor trip being entered (not saved, so the books stay as they are).
{ const { b, p } = await session();
  await tab(p, 'Buy'); await p.waitForTimeout(300);
  await inputs(p).nth(0).fill('Kasimedu');
  for (let i = 0; i < o.buy.length; i++) {
    if (i > 0) { await clickText(p, /^\+ Add another fish$/); await p.waitForTimeout(200); }
    const [fish, kg, price] = o.buy[i];
    // fish chips of card i: pick the i-th chip with that exact name
    await p.locator('div', { hasText: new RegExp('^' + esc(fish) + '$') }).filter({ hasNot: p.locator('input') }).locator('visible=true').nth(i * 2).click().catch(async () => clickText(p, new RegExp('^' + esc(fish) + '$')));
    const base = 1 + i * 4;
    await inputs(p).nth(base + 1).fill(kg); await inputs(p).nth(base + 2).fill(price);
  }
  await inputs(p).last().fill(o.trip);
  await p.locator('body').click({ position: { x: 5, y: 5 } });
  await p.waitForTimeout(300);
  await shot(p, 'buy');
  await b.close(); }

// Stock: cold room, sell-first list, write-off.
{ const { b, p } = await session();
  await tab(p, 'Stock'); await p.waitForTimeout(400);
  await shot(p, 'stock');
  // open write-off on the first batch of woFish
  const cards = p.locator('div', { hasText: new RegExp('^Write off$') });
  const n = await cards.count();
  for (let i = 0; i < n; i++) { /* find the Write off button after the woFish heading */ }
  await p.evaluate((fish) => {
    const heads = [...document.querySelectorAll('div')].filter((d) => d.textContent === fish && d.children.length === 0);
    const h = heads[0]; let card = h; while (card && !card.textContent.includes('Write off')) card = card.parentElement;
    const btn = [...card.querySelectorAll('div')].find((d) => d.textContent === 'Write off' && d.children.length === 0);
    btn.click();
  }, o.woFish).catch((e) => console.log('wo', e.message));
  await p.waitForTimeout(300);
  await shot(p, 'stock-writeoff');
  await b.close(); }

// Sell: a sale at the counter, with cost hidden and shown, then saved.
{ const { b, p } = await session();
  await p.waitForTimeout(300);
  await clickText(p, new RegExp('^' + esc(o.sell) + ' · [0-9.]+kg$'), 0);
  await clickText(p, new RegExp('^' + o.sellKg + ' kg$'));
  await clickText(p, new RegExp('^' + esc(o.clean) + '$'));
  await clickText(p, new RegExp('^' + o.pay + '$'));
  await p.waitForTimeout(300);
  await shot(p, 'sell-entry');
  await clickText(p, /Show cost$/); await p.waitForTimeout(300);
  await shot(p, 'sell-cost');
  await clickText(p, /Hide cost$/); await p.waitForTimeout(200);
  await clickText(p, /^Save sale$/); await p.waitForTimeout(400);
  await shot(p, 'sell-saved');
  // Accounts after that sale
  await tab(p, 'Accounts'); await p.waitForTimeout(400);
  await shot(p, 'accounts-day');
  await clickText(p, /^Week$/); await p.waitForTimeout(400);
  await shot(p, 'accounts-week');
  await b.close(); }

// Tamil
{ const { b, p } = await session('ta');
  await p.waitForTimeout(300);
  await shot(p, 'ta-sell');
  await b.close(); }
console.log('done');
