// usage: node shoot-scen.mjs <chunksDir> <outDir>
// Accounts > Day (Tamil) for each pitch scenario, at 9 PM on the scenario's day.
import { open, tab } from './lib.mjs';
import { mkdirSync, readFileSync } from 'fs';
const [dir, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const doc = JSON.parse(readFileSync(`${dir}/scenarios.json`, 'utf8'));
for (const sc of doc.scenarios) for (const v of sc.variants) {
  const { b, p } = await open({ chunks: `${dir}/${sc.id}--${v.id}.json`, now: `${sc.date}T21:00:00+05:30`, h: 803, lang: 'ta' });
  await tab(p, 'கணக்கு'); await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/${sc.id}--${v.id}.png` });
  console.log(sc.id, v.id);
  await b.close();
}
