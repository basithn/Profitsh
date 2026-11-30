"""Build printable interview cards + answer sheet (HTML -> PDF via Chromium) from content.py.

Output: docs/03_Research/Questionnaire/Print/*.pdf
Needs a Tamil font (e.g. Noto Sans Tamil) installed for correct rendering.
"""
import html
import os
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
import content as C  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, ".."))
SEC = {s[0]: s for s in C.SECTIONS}
e = html.escape

N_MUST = sum(1 for q in C.QUESTIONS if q[1] == C.MUST)
N_Q = len(C.QUESTIONS)

CSS = """
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: 'Noto Sans', 'Noto Sans Tamil', 'Noto Color Emoji', sans-serif; color: #1a1a1a;
       -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.ta { font-family: 'Noto Sans Tamil', 'Noto Sans', sans-serif; }
.sheet { width: 210mm; height: 297mm; display: grid; grid-template-columns: 105mm 105mm;
         grid-template-rows: 148.5mm 148.5mm; page-break-after: always; position: relative; }
.sheet:last-child { page-break-after: auto; }
.cut { position: absolute; border: 0 dashed #9aa3ad; }
.cut.v { left: 105mm; top: 0; bottom: 0; border-left-width: 0.3mm; }
.cut.h { top: 148.5mm; left: 0; right: 0; border-top-width: 0.3mm; }
.slot { padding: 5mm; }
.card { width: 100%; height: 100%; border-radius: 4mm; border: 0.5mm solid #d5dbe1; overflow: hidden;
        display: flex; flex-direction: column; background: #fff; }
.band { color: #fff; padding: 2.6mm 4mm; display: flex; justify-content: space-between; align-items: center;
        font-size: 8.5pt; font-weight: 700; letter-spacing: .2px; }
.band .ta { font-weight: 600; }
.inner { padding: 3.5mm 4.5mm 3mm; flex: 1; display: flex; flex-direction: column; }
.top { display: flex; align-items: center; gap: 3mm; margin-bottom: 3.5mm; }
.qid { width: 13mm; height: 13mm; border-radius: 50%; color: #fff; font-weight: 800; font-size: 13pt;
       display: flex; align-items: center; justify-content: center; flex: none; }
.badge { border-radius: 2mm; padding: 1.2mm 2.6mm; font-size: 8pt; font-weight: 800; line-height: 1.25; }
.badge.must { background: #c62828; color: #fff; }
.badge.iftime { border: 0.4mm solid #9e9e9e; color: #616161; }
.badge small { display: block; font-weight: 600; font-size: 7.5pt; }
.obs { margin-left: auto; font-size: 7.5pt; font-weight: 800; color: #6b3fa0; border: 0.4mm solid #6b3fa0;
       border-radius: 2mm; padding: 1mm 2mm; }
.qta { font-size: 17pt; font-weight: 700; line-height: 1.55; margin: 0 0 3mm; }
.qen { font-size: 11.5pt; line-height: 1.4; color: #37474f; margin: 0; }
.note { margin-top: auto; background: #f4f6f8; border-left: 1.2mm solid #b0bec5; border-radius: 1.5mm;
        padding: 2mm 3mm; font-size: 8.5pt; color: #37474f; line-height: 1.35; }
.note b { color: #263238; }
.foot { display: flex; justify-content: space-between; font-size: 7pt; color: #78909c; padding: 0 4.5mm 2.5mm; }
/* info cards */
.info h2 { margin: 0 0 2mm; font-size: 13pt; color: #1f3a5f; }
.info h3 { margin: 3mm 0 1mm; font-size: 9.5pt; color: #1f3a5f; }
.info p, .info li { font-size: 8.6pt; line-height: 1.4; margin: 0 0 1.2mm; }
.info ul, .info ol { padding-left: 4.5mm; margin: 0; }
.legend-row { display: flex; align-items: center; gap: 2mm; font-size: 8.1pt; margin: .25mm 0; }
.dot { width: 4mm; height: 4mm; border-radius: 1mm; flex: none; }
.route { display: flex; flex-wrap: wrap; gap: 1.6mm; margin-top: 1mm; }
.route span { color: #fff; font-weight: 800; font-size: 9pt; border-radius: 1.5mm; padding: 1mm 2mm; }
.cover { background: linear-gradient(160deg, #1f3a5f 0%, #0f7c7a 100%); color: #fff; border: 0; }
.cover .inner { padding: 8mm 7mm; }
.cover h1 { font-size: 20pt; margin: 0 0 1mm; line-height: 1.2; }
.cover .sub { font-size: 12pt; opacity: .95; margin: 0 0 6mm; }
.cover p { font-size: 9pt; line-height: 1.45; margin: 0 0 2mm; opacity: .95; }
.cover .fish { font-size: 34pt; margin-top: auto; }
.check li { list-style: none; margin-left: -4.5mm; }
.check li::before { content: '☐ '; font-size: 10pt; }
/* picture cards */
.pic { border: 1.2mm solid #b8860b; }
.pic .num { position: absolute; }
.pic .inner { align-items: center; justify-content: center; text-align: center; position: relative; }
.pic .n { position: absolute; top: 3mm; left: 4mm; width: 12mm; height: 12mm; border-radius: 50%;
          background: #b8860b; color: #fff; font-weight: 800; font-size: 16pt; display: flex; align-items: center; justify-content: center; }
.pic .emoji { font-size: 56pt; line-height: 1; margin: 6mm 0 6mm; font-family: 'Noto Color Emoji'; }
.pic .pta { font-size: 19pt; font-weight: 800; line-height: 1.45; margin: 0 2mm 3mm; }
.pic .pen { font-size: 11pt; color: #5d4037; }
.pic .foot { justify-content: center; }
"""


def badge(pr):
    if pr == C.MUST:
        return '<div class="badge must">★ MUST ASK<small class="ta">கட்டாயம் கேளுங்க</small></div>'
    return '<div class="badge iftime">IF TIME<small class="ta">நேரம் இருந்தா</small></div>'


def question_card(i, q):
    qid, pr, short, en, ta, note, obs, feats = q
    s = SEC[qid[0]]
    col = s[4]
    note_html = f'<div class="note"><b>Note:</b> {e(note)}</div>' if note else ""
    obs_html = '<div class="obs">👁 OBSERVE</div>' if obs else ""
    feats_html = f"Roadmap: {e(feats)}" if feats else "&nbsp;"
    return f"""
<div class="card">
  <div class="band" style="background:{col}">
    <span>{s[0]} · {e(s[1])} · <span class="ta">{e(s[2])}</span></span><span>{i}/{N_Q}</span>
  </div>
  <div class="inner">
    <div class="top"><div class="qid" style="background:{col}">{qid}</div>{badge(pr)}{obs_html}</div>
    <p class="qta ta">{e(ta)}</p>
    <p class="qen">{e(en)}</p>
    {note_html}
  </div>
  <div class="foot"><span>{feats_html}</span><span>Profitsh · Shop owner interview</span></div>
</div>"""


def info_card(title_html, body_html, color="#1f3a5f", band="Interviewer card"):
    return f"""
<div class="card">
  <div class="band" style="background:{color}"><span>{band}</span><span>Profitsh</span></div>
  <div class="inner info"><h2>{title_html}</h2>{body_html}</div>
  <div class="foot"><span>&nbsp;</span><span>For the interviewer · not shown to owner</span></div>
</div>"""


def cover_card():
    return f"""
<div class="card cover">
  <div class="inner">
    <h1>Shop Owner Interview</h1>
    <div class="sub ta">கடை உரிமையாளர் சந்திப்பு</div>
    <p><b>{N_Q} question cards</b> in 9 colour-coded sections, plus 10 picture cards to show the owner.</p>
    <p><b>{N_MUST} ★ Must-ask</b> cards make the 5-minute version. All cards ≈ 15 minutes.</p>
    <p>Read the Tamil line aloud. The English line is for you. Write answers on the answer sheet.</p>
    <p style="opacity:.8;font-size:8pt">Tamil wording: colloquial draft; get it checked by a native speaker.</p>
    <div class="fish">🐟</div>
  </div>
</div>"""


def legend_card():
    rows = "".join(
        f'<div class="legend-row"><div class="dot" style="background:{s[4]}"></div><b style="width:3mm">{s[0]}</b>'
        f'<div style="flex:1;line-height:1.25">{e(s[1])}<br><span class="ta" style="color:#607d8b;font-size:7.5pt">{e(s[2])}</span></div>'
        f'<span style="color:#607d8b;white-space:nowrap">{s[3]} min</span></div>'
        for s in C.SECTIONS)
    pri = (f'<h3>Priority on every card</h3><div class="legend-row">{badge(C.MUST)}&nbsp; Always ask ({N_MUST})</div>'
           f'<div class="legend-row">{badge(C.IF_TIME)}&nbsp; Only if the owner has time ({N_Q - N_MUST})</div>')
    return info_card("Sections &amp; priority", rows + pri)


def guide_cards():
    out = []
    for head, lines in C.GUIDE.items():
        body = "<ul>" + "".join(f"<li>{e(x)}</li>" for x in lines) + "</ul>"
        out.append(info_card(e(head), body))
    return out


def route_card():
    must = [q for q in C.QUESTIONS if q[1] == C.MUST]
    chips = "".join(f'<span style="background:{SEC[q[0][0]][4]}">{q[0]}</span>' for q in must)
    body = (f"<p>Owner busy? Ask only these {len(must)} cards, in this order:</p><div class='route'>{chips}</div>"
            "<h3>If they get restless</h3><p>Skip straight to <b>H1</b> (picture cards), then the closing card.</p>"
            "<h3>Never</h3><ul><li>Show the app before the end</li><li>Ask “would you use…?”</li>"
            "<li>Argue with an answer: just note it</li></ul>")
    return info_card("5-minute route", body, color="#c62828")


def close_card():
    items = "".join(
        f"<li><b class='ta' style='font-size:11pt'>{e(ta)}</b><br>{e(en)}</li>" if ta else f"<li>{e(en)}</li>"
        for en, ta in C.CLOSE)
    return info_card("Closing", f"<ol>{items}</ol>", color="#455A64", band="Last card · கடைசி")


def observe_card():
    items = "".join(f"<li>{e(lab)}{': ' + ' / '.join(e(o) for o in opts) if opts else ''}</li>" for lab, opts in C.OBSERVATIONS)
    return info_card("Observe (don't ask)", f"<ul class='check'>{items}</ul>", color="#6b3fa0", band="👁 Observation checklist")


def picture_card(num, icon, ta, en):
    return f"""
<div class="card pic">
  <div class="inner">
    <div class="n">{num}</div>
    <div class="emoji">{icon}</div>
    <div class="pta ta">{e(ta)}</div>
    <div class="pen">{e(en)}</div>
  </div>
  <div class="foot"><span>Show to owner · H1 card sort</span></div>
</div>"""


def sheets(cards):
    out = []
    for i in range(0, len(cards), 4):
        group = cards[i:i + 4]
        group += ['<div></div>'] * (4 - len(group))
        slots = "".join(f'<div class="slot">{c}</div>' for c in group)
        out.append(f'<section class="sheet">{slots}<div class="cut v"></div><div class="cut h"></div></section>')
    return "\n".join(out)


def build_cards_html():
    cards = [cover_card(), legend_card(), route_card(), observe_card()]
    cards += guide_cards()
    cards += [question_card(i + 1, q) for i, q in enumerate(C.QUESTIONS)]
    cards += [close_card()]
    # pad so picture cards start on a fresh page
    while len(cards) % 4:
        cards.append("<div></div>")
    cards += [picture_card(n, ic, ta, en) for n, ic, ta, en, _ in C.FEATURE_CARDS]
    return f"<!doctype html><html><head><meta charset='utf-8'><title>Questionnaire Cards</title><style>{CSS}</style></head><body>{sheets(cards)}</body></html>"


# ---------------------------------------------------------------- Answer sheet
SHEET_CSS = """
@page { size: A4; margin: 12mm 12mm 12mm 12mm; }
body { font-family: 'Noto Sans', 'Noto Sans Tamil', sans-serif; font-size: 9pt; color: #1a1a1a;
       -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1 { font-size: 15pt; margin: 0 0 1mm; color: #1f3a5f; }
.sub { color: #607d8b; margin-bottom: 4mm; }
.meta { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 2mm 6mm; margin-bottom: 4mm; }
.meta div { border-bottom: 0.3mm solid #90a4ae; padding: 3.5mm 0 1mm; }
table { width: 100%; border-collapse: collapse; }
th { background: #1f3a5f; color: #fff; text-align: left; padding: 1.5mm 2mm; font-size: 8.5pt; }
td { border-bottom: 0.3mm solid #cfd8dc; padding: 1.5mm 2mm; vertical-align: top; }
tr { page-break-inside: avoid; }
td.id { width: 10mm; font-weight: 800; color: #fff; text-align: center; }
td.pr { width: 6mm; text-align: center; color: #c62828; font-weight: 800; }
td.lab { width: 46mm; font-weight: 600; }
td.ans { height: 13mm; }
.codes { font-size: 8pt; color: #455a64; margin-top: 1mm; }
.sec td { background: #eceff1; font-weight: 800; color: #37474f; padding: 1.2mm 2mm; }
.box { display: inline-block; width: 11mm; height: 8mm; border: 0.4mm solid #607d8b; border-radius: 1mm; vertical-align: middle; margin: 0 3mm 0 1mm; }
h2 { font-size: 11pt; color: #1f3a5f; margin: 5mm 0 2mm; page-break-after: avoid; }
.obsgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5mm 6mm; }
.obsgrid div { border-bottom: 0.3mm solid #cfd8dc; padding: 1.5mm 0; }
"""


def build_sheet_html():
    rows = []
    cur = None
    for q in C.QUESTIONS:
        qid, pr, short, en, ta, note, obs, feats = q
        s = SEC[qid[0]]
        if s[0] != cur:
            cur = s[0]
            rows.append(f'<tr class="sec"><td colspan="4">{s[0]} · {e(s[1])} <span class="ta">· {e(s[2])}</span></td></tr>')
        if qid == "H1":
            rows.append(
                f'<tr><td class="id" style="background:{s[4]}">{qid}</td><td class="pr">★</td><td class="lab">{e(short)}</td>'
                f'<td class="ans">Pick 1<span class="box"></span>Pick 2<span class="box"></span>Pick 3<span class="box"></span>'
                f'Useless<span class="box"></span><div style="margin-top:3mm">Reason: </div></td></tr>')
            continue
        codes = ""
        if qid in C.CODED:
            lab, opts = C.CODED[qid]
            codes = (f'<div class="codes">Circle: {" / ".join(e(o) for o in opts)}</div>' if opts
                     else '<div class="codes">UPI share: ______ %</div>')
        rows.append(
            f'<tr><td class="id" style="background:{s[4]}">{qid}</td><td class="pr">{"★" if pr == C.MUST else ""}</td>'
            f'<td class="lab">{e(short)}</td><td class="ans">{codes}</td></tr>')
    obs = "".join(f"<div><b>{e(lab)}</b>{': ' + ' / '.join(e(o) for o in opts) if opts else ': '}</div>" for lab, opts in C.OBSERVATIONS)
    return f"""<!doctype html><html><head><meta charset='utf-8'><title>Interview Answer Sheet</title><style>{SHEET_CSS}</style></head><body>
<h1>Interview answer sheet <span class="ta" style="font-size:11pt;color:#607d8b">· பதில் தாள்</span></h1>
<div class="sub">Print one per shop. ★ = must ask. Type into the Questionnaire workbook (Interview Log, Card Sort, Observations) the same day.</div>
<div class="meta"><div>Interview ID:</div><div>Date:</div><div>Interviewer:</div>
<div>Market / area:</div><div>Shop size: Stall / Small / Large</div><div>Helpers (#):</div></div>
<table><tr><th>ID</th><th>★</th><th>Question</th><th>Answer (their words)</th></tr>{''.join(rows)}</table>
<h2>Observations (don't ask, circle what you see)</h2><div class="obsgrid">{obs}</div>
</body></html>"""


RENDER_JS = """
const { chromium } = require('playwright');
(async () => {
  const [,, inp, out] = process.argv;
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + inp, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
  await b.close();
})();
"""


def render(html_text, out_pdf):
    with tempfile.TemporaryDirectory() as td:
        src = os.path.join(td, "page.html")
        js = os.path.join(td, "render.js")
        open(src, "w", encoding="utf-8").write(html_text)
        open(js, "w").write(RENDER_JS)
        subprocess.run(["node", js, src, out_pdf], check=True)
    print(out_pdf)


if __name__ == "__main__":
    keep = "--html" in sys.argv
    cards = build_cards_html()
    sheet = build_sheet_html()
    if keep:
        open(os.path.join(HERE, "cards.html"), "w", encoding="utf-8").write(cards)
        open(os.path.join(HERE, "answer-sheet.html"), "w", encoding="utf-8").write(sheet)
    render(cards, os.path.join(OUT, "03_Research", "Questionnaire", "Print", "Questionnaire-Cards.pdf"))
    render(sheet, os.path.join(OUT, "03_Research", "Questionnaire", "Print", "Questionnaire-Answer-Sheet.pdf"))
