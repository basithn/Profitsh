// usage: node price.mjs <chunks.json> <nowISO> <outDir>
// Sell screen with the same fish at three prices, to show the price colour (cost hidden) and the cost chips (cost shown).
import { open } from './lib.mjs';
import { mkdirSync } from 'fs';
const [chunks, now, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const clickText = (p, re, i = -1) => (i < 0 ? p.locator('div', { hasText: re }).last() : p.locator('div', { hasText: re }).nth(i)).click();
const { b, p } = await open({ chunks, now, h: 2600 });
await p.waitForTimeout(300);
await clickText(p, /^Seer · [0-9.]+kg$/, 0);
await clickText(p, /^1½ kg$/);
const price = p.locator('input:visible').nth(1);
for (const [v, n] of [['700', 'below'], ['840', 'low'], ['970', 'good']]) {
  await price.fill(v); await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.waitForTimeout(250);
  await p.screenshot({ path: `${out}/price-${n}.png` });
}
await clickText(p, /Show cost$/); await p.waitForTimeout(250);
for (const [v, n] of [['700', 'below'], ['840', 'low']]) {
  await price.fill(v); await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.waitForTimeout(250);
  await p.screenshot({ path: `${out}/cost-${n}.png` });
}
await b.close(); console.log('done');
