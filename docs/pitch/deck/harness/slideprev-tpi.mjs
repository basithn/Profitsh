import { chromium } from 'playwright';
import sc from '@sparticuz/chromium';
import { readFileSync, readdirSync } from 'fs';
const dir = '/home/user/deck-ta-portrait/project';
const css = readFileSync(dir + '/deck.css', 'utf8');
const map = {};
const b = await chromium.launch({ executablePath: '/tmp/chromium', args: sc.args });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
for (const id of process.argv.slice(2)) {
  let h = readFileSync(`${dir}/slides/${id}.html`, 'utf8').replace(/<aside>[\s\S]*?<\/aside>/, '');
  const M=JSON.parse(readFileSync('/tmp/blobmap.json','utf8')); h = h.replace(/\/_blob\/([0-9a-f]+)/g, (u,id) => M[id] ? 'data:image/png;base64,'+readFileSync(M[id]).toString('base64') : '');
  await p.setContent(`<link rel=stylesheet href='https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400..800&family=Rubik:wght@400..800&display=swap'><style>body{margin:0}section{width:1080px;height:1920px;box-sizing:border-box;overflow:hidden}${css}</style>${h}`);
  await p.waitForTimeout(2500);
  const over = await p.evaluate(() => { const s = document.querySelector('section'); return s.scrollHeight > 1920 || s.scrollWidth > 1080 ? `${s.scrollWidth}x${s.scrollHeight}` : 'ok'; });
  console.log(id, over);
  await p.screenshot({ path: `/tmp/slideprev-tp/${id}.png` });
}
await b.close();
