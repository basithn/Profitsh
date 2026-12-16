// usage: node backup.mjs <chunks.json> <nowISO> <outDir>
// Accounts scrolled to the Backup card, and Stock with the weekly backup reminder (last backup set 8 days back).
import { open, tab, scrollTo } from './lib.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
const [chunks, now, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
{ const { b, p } = await open({ chunks, now, h: 803 });
  await tab(p, 'Accounts'); await p.waitForTimeout(400);
  await p.evaluate(() => { const els=[...document.querySelectorAll('div')].filter(d=>{const s=getComputedStyle(d);return (s.overflowY==='auto'||s.overflowY==='scroll')&&d.scrollHeight>d.clientHeight;}); els.forEach(e=>e.scrollTop=e.scrollHeight); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/accounts-backup.png` });
  await b.close(); }
{ const f = JSON.parse(readFileSync(chunks, 'utf8')); const c = JSON.parse(f['core.json']);
  c.settings.lastBackupAt = new Date(now).getTime() - 8 * 86400000; f['core.json'] = JSON.stringify(c);
  writeFileSync('/tmp/old-backup.json', JSON.stringify(f));
  const { b, p } = await open({ chunks: '/tmp/old-backup.json', now, h: 803 });
  await tab(p, 'Stock'); await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/stock-backup-due.png` });
  await b.close(); }
console.log('done');
