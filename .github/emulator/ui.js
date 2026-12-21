// Find an on-screen element in a uiautomator dump by text or content-desc (case-insensitive regex).
// Usage: node ui.js <dump.xml> <regex> [screenHeight] [any]
// With `any`, elements in the bottom tab bar count too (otherwise they're skipped, so a scroll
// target hidden behind the tab bar isn't tapped).
// Prints "x y" (centre of the first match that is on screen) and exits 0, or exits 1 if none.
const fs = require('fs');
const [file, pattern, h, where] = process.argv.slice(2);
const wantBounds = process.argv.includes('--bounds');
const height = Number(h) || 1e9;
const xml = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
const re = new RegExp(pattern, 'i');
if (pattern === '--list') {
  // Debug: print every element that has text or a description, with its bounds.
  for (const m of xml.matchAll(/<node [^>]*>/g)) {
    const t = (m[0].match(/ text="([^"]*)"/) || [])[1] || '';
    const d = (m[0].match(/ content-desc="([^"]*)"/) || [])[1] || '';
    const b = (m[0].match(/bounds="([^"]*)"/) || [])[1] || '';
    const c = (m[0].match(/ class="([^"]*)"/) || [])[1] || '';
    if (t || d) console.log(`   ${b} ${c.split('.').pop()} text="${t}" desc="${d}"`);
  }
  process.exit(0);
}
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
for (const m of xml.matchAll(/<node [^>]*>/g)) {
  const node = m[0];
  const text = unescape((node.match(/ text="([^"]*)"/) || [])[1] || '');
  const desc = unescape((node.match(/ content-desc="([^"]*)"/) || [])[1] || '');
  if (!re.test(text) && !re.test(desc)) continue;
  const b = node.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  if (!b) continue;
  const [x1, y1, x2, y2] = b.slice(1).map(Number);
  const x = Math.round((x1 + x2) / 2);
  const y = Math.round((y1 + y2) / 2);
  if (y2 <= y1 || y <= 0 || y >= height) continue; // off screen
  if (where !== 'any' && y >= height * 0.9) continue; // under the tab bar
  console.log(wantBounds ? `${x1} ${y1} ${x2} ${y2}` : `${x} ${y}`);
  process.exit(0);
}
process.exit(1);
