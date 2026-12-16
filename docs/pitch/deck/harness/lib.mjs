import { chromium } from 'playwright';
import sc from '@sparticuz/chromium';
import { readFileSync } from 'fs';
export async function open({ chunks, now, lang = 'en', w = 390, h = 844 }) {
  const b = await chromium.launch({ executablePath: '/tmp/chromium', args: sc.args, headless: true });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, timezoneId: 'Asia/Kolkata', locale: 'en-IN', isMobile: true, hasTouch: true });
  const files = JSON.parse(readFileSync(chunks, 'utf8'));
  if (lang !== 'en') { const c = JSON.parse(files['core.json']); c.settings.language = lang; files['core.json'] = JSON.stringify(c); }
  { const c = JSON.parse(files['core.json']); c.settings = c.settings || {}; c.settings.targetMarginPct = 20; files['core.json'] = JSON.stringify(c); }
  await ctx.addInitScript((f) => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); for (const [k, v] of Object.entries(f)) localStorage.setItem('profitsh-file:' + k, v); sessionStorage.setItem('seeded', '1'); } }, files);
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(now));
  await p.goto('http://127.0.0.1:8081/');
  await p.waitForTimeout(1200);
  return { b, p };
}
export const tab = (p, name) => p.locator('div', { hasText: new RegExp('^' + name + '$') }).last().click();
export const scrollTo = async (p, y) => { await p.evaluate((y) => { const els=[...document.querySelectorAll('div')].filter(d=>{const s=getComputedStyle(d);return (s.overflowY==='auto'||s.overflowY==='scroll')&&d.scrollHeight>d.clientHeight;}); els.forEach(e=>e.scrollTop=y); }, y); await p.waitForTimeout(250); };
