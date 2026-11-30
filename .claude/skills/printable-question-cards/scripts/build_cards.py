#!/usr/bin/env python3
"""Build printable question cards and an answer sheet from one JSON content file.

Usage:
    python3 build_cards.py content.json --out OUTPUT_DIR [--keep-html]

Writes two PDFs to OUTPUT_DIR:
    <slug>-cards.pdf          A4, four cards per page, cut lines between them
    <slug>-answer-sheet.pdf   one or more A4 pages, one row per question

All wording, names, colours and priorities come from the JSON file. Nothing is
hardcoded here, so the same script works for any survey or interview.

Needs: Python 3.8+ (standard library only), Node.js with the `playwright` package
and a Chromium browser. Set CHROMIUM_PATH if Chromium is not found automatically.
"""
import argparse
import html
import json
import os
import re
import subprocess
import sys
import tempfile

E = html.escape
DEFAULT_COLOR = "#1F5FA8"
PRIORITY_DEFAULTS = {
    "must": {"label": "MUST ASK", "style": "must"},
    "optional": {"label": "IF TIME", "style": "optional"},
}


# ---------------------------------------------------------------- validation
def validate(cfg):
    errors = []
    for key in ("title", "questions", "sections"):
        if not cfg.get(key):
            errors.append(f"missing '{key}'")
    sec_ids = {s.get("id") for s in cfg.get("sections", [])}
    seen = set()
    for i, q in enumerate(cfg.get("questions", []), 1):
        qid = q.get("id")
        if not qid:
            errors.append(f"question #{i} has no 'id'")
        elif qid in seen:
            errors.append(f"duplicate question id '{qid}'")
        seen.add(qid)
        if q.get("section") not in sec_ids:
            errors.append(f"question '{qid}' uses unknown section '{q.get('section')}'")
        if not q.get("primary"):
            errors.append(f"question '{qid}' has no 'primary' text")
    for q in cfg.get("questions", []):
        if len(q.get("primary", "")) > 140:
            print(f"warning: question '{q.get('id')}' primary text is long ({len(q['primary'])} chars); "
                  "it may overflow the card. Shorten it or move detail to 'secondary'.", file=sys.stderr)
        if q.get("priority", "optional") not in ("must", "optional"):
            errors.append(f"question '{q.get('id')}' has priority '{q.get('priority')}' (use 'must' or 'optional')")
    if errors:
        sys.exit("Content file has problems:\n  - " + "\n  - ".join(errors))


def slugify(text):
    s = re.sub(r"[^A-Za-z0-9]+", "-", text).strip("-").lower()
    return s or "questions"


def priority_info(cfg, key):
    """Return (label, secondary label, css class). Override per key with a string
    or {"label": ..., "secondary": ...} in cfg["priority_labels"]."""
    base = dict(PRIORITY_DEFAULTS.get(key, {"label": key.upper(), "style": "optional"}))
    override = cfg.get("priority_labels", {}).get(key)
    if isinstance(override, str):
        base["label"] = override
    elif isinstance(override, dict):
        base["label"] = override.get("label", base["label"])
        base["secondary"] = override.get("secondary", "")
    return base["label"], base.get("secondary", ""), base["style"]


# ---------------------------------------------------------------- styles
def css(cfg):
    font = cfg.get("font", "Noto Sans")
    secondary_font = cfg.get("secondary_font", "Noto Sans")
    return f"""
@page {{ size: A4; margin: 0; }}
* {{ box-sizing: border-box; }}
html, body {{ margin: 0; padding: 0; }}
body {{ font-family: '{font}', '{secondary_font}', sans-serif; color: #1a1a1a;
        -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.pri {{ font-family: '{font}', sans-serif; }}
.sheet {{ width: 210mm; height: 297mm; display: grid; grid-template-columns: 105mm 105mm;
          grid-template-rows: 148.5mm 148.5mm; page-break-after: always; position: relative; }}
.sheet:last-child {{ page-break-after: auto; }}
.cut {{ position: absolute; }}
.cut.v {{ left: 105mm; top: 0; bottom: 0; border-left: 0.3mm dashed #9aa3ad; }}
.cut.h {{ top: 148.5mm; left: 0; right: 0; border-top: 0.3mm dashed #9aa3ad; }}
.slot {{ padding: 5mm; }}
.card {{ width: 100%; height: 100%; border-radius: 4mm; border: 0.5mm solid #d5dbe1; overflow: hidden;
         display: flex; flex-direction: column; background: #fff; }}
.band {{ color: #fff; padding: 2.6mm 4mm; display: flex; justify-content: space-between; align-items: center;
         font-size: 8.5pt; font-weight: 700; }}
.inner {{ padding: 3.5mm 4.5mm 3mm; flex: 1; display: flex; flex-direction: column; }}
.top {{ display: flex; align-items: center; gap: 3mm; margin-bottom: 3.5mm; }}
.qid {{ min-width: 13mm; height: 13mm; padding: 0 2mm; border-radius: 6.5mm; color: #fff; font-weight: 800;
        font-size: 12pt; display: flex; align-items: center; justify-content: center; flex: none; }}
.badge {{ border-radius: 2mm; padding: 1.2mm 2.6mm; font-size: 8pt; font-weight: 800; line-height: 1.25; }}
.badge small {{ display: block; font-weight: 600; font-size: 7.5pt; }}
.badge.must {{ background: #c62828; color: #fff; }}
.badge.optional {{ border: 0.4mm solid #9e9e9e; color: #616161; }}
.obs {{ margin-left: auto; font-size: 7.5pt; font-weight: 800; color: #6b3fa0; border: 0.4mm solid #6b3fa0;
        border-radius: 2mm; padding: 1mm 2mm; }}
.qprim {{ font-size: 17pt; font-weight: 700; line-height: 1.55; margin: 0 0 3mm; }}
.qsec {{ font-size: 11.5pt; line-height: 1.4; color: #37474f; margin: 0; }}
.note {{ margin-top: auto; background: #f4f6f8; border-left: 1.2mm solid #b0bec5; border-radius: 1.5mm;
         padding: 2mm 3mm; font-size: 8.5pt; color: #37474f; line-height: 1.35; }}
.foot {{ display: flex; justify-content: space-between; font-size: 7pt; color: #78909c; padding: 0 4.5mm 2.5mm; }}
.info h2 {{ margin: 0 0 2mm; font-size: 13pt; color: #1f3a5f; }}
.info h3 {{ margin: 3mm 0 1mm; font-size: 9.5pt; color: #1f3a5f; }}
.info p, .info li {{ font-size: 8.6pt; line-height: 1.4; margin: 0 0 1.2mm; }}
.info ul, .info ol {{ padding-left: 4.5mm; margin: 0; }}
.legend-row {{ display: flex; align-items: center; gap: 2mm; font-size: 8.1pt; margin: .25mm 0; }}
.dot {{ width: 4mm; height: 4mm; border-radius: 1mm; flex: none; }}
.cover {{ background: linear-gradient(160deg, #1f3a5f 0%, #0f7c7a 100%); color: #fff; border: 0; }}
.cover .inner {{ padding: 8mm 7mm; }}
.cover h1 {{ font-size: 20pt; margin: 0 0 1mm; line-height: 1.2; }}
.cover .sub {{ font-size: 12pt; opacity: .95; margin: 0 0 6mm; }}
.cover p {{ font-size: 9pt; line-height: 1.45; margin: 0 0 2mm; opacity: .95; }}
.check li {{ list-style: none; margin-left: -4.5mm; }}
.check li::before {{ content: '\\2610  '; font-size: 10pt; }}
.pic {{ border: 1.2mm solid {cfg.get('picture_card_color', '#b8860b')}; }}
.pic .inner {{ align-items: center; justify-content: center; text-align: center; position: relative; }}
.pic .n {{ position: absolute; top: 3mm; left: 4mm; width: 12mm; height: 12mm; border-radius: 50%;
           background: {cfg.get('picture_card_color', '#b8860b')}; color: #fff; font-weight: 800; font-size: 16pt;
           display: flex; align-items: center; justify-content: center; }}
.pic .emoji {{ font-size: 56pt; line-height: 1; margin: 6mm 0; font-family: 'Noto Color Emoji', sans-serif; }}
.pic .pprim {{ font-size: 19pt; font-weight: 800; line-height: 1.45; margin: 0 2mm 3mm; }}
.pic .psec {{ font-size: 11pt; color: #5d4037; }}
"""


# ---------------------------------------------------------------- cards
def badge(cfg, pr):
    label, secondary, style = priority_info(cfg, pr)
    sub = f'<small class="pri">{E(secondary)}</small>' if secondary else ""
    return f'<div class="badge {style}">{E(label)}{sub}</div>'


def section_map(cfg):
    return {s["id"]: s for s in cfg["sections"]}


def question_card(cfg, sec, i, total, q):
    s = sec[q["section"]]
    color = s.get("color", DEFAULT_COLOR)
    note = f'<div class="note"><b>Note:</b> {E(q["note"])}</div>' if q.get("note") else ""
    obs = '<div class="obs">OBSERVE</div>' if q.get("observe") else ""
    sec_secondary = f' · <span class="pri">{E(s["secondary"])}</span>' if s.get("secondary") else ""
    ref = f"Ref: {E(q['ref'])}" if q.get("ref") else "&nbsp;"
    secondary_text = f'<p class="qsec">{E(q["secondary"])}</p>' if q.get("secondary") else ""
    return f"""
<div class="card">
  <div class="band" style="background:{color}">
    <span>{E(s['id'])} · {E(s['title'])}{sec_secondary}</span><span>{i}/{total}</span>
  </div>
  <div class="inner">
    <div class="top"><div class="qid" style="background:{color}">{E(q['id'])}</div>{badge(cfg, q.get('priority', 'optional'))}{obs}</div>
    <p class="qprim pri">{E(q['primary'])}</p>
    {secondary_text}
    {note}
  </div>
  <div class="foot"><span>{ref}</span><span>{E(cfg['title'])}</span></div>
</div>"""


def info_card(cfg, title, body, color="#1f3a5f", band="For the interviewer"):
    footer = cfg.get("interviewer_footer", "For the interviewer · not shown to the respondent")
    return f"""
<div class="card">
  <div class="band" style="background:{color}"><span>{E(band)}</span><span>{E(cfg['title'])}</span></div>
  <div class="inner info"><h2>{E(title)}</h2>{body}</div>
  <div class="foot"><span>&nbsp;</span><span>{E(footer)}</span></div>
</div>"""


def cover_card(cfg, total_q, total_must):
    sub = f'<div class="sub pri">{E(cfg["subtitle_primary"])}</div>' if cfg.get("subtitle_primary") else ""
    subtitle = f'<p>{E(cfg["subtitle"])}</p>' if cfg.get("subtitle") else ""
    return f"""
<div class="card cover">
  <div class="inner">
    <h1>{E(cfg['title'])}</h1>
    {sub}
    {subtitle}
    <p><b>{total_q} question cards</b> in {len(cfg['sections'])} sections, plus {len(cfg.get('picture_cards', []))} picture cards.</p>
    <p><b>{total_must} must-ask</b> cards make the short version.</p>
    <p>{E(cfg.get('cover_note', 'Read the main-language line aloud. Write answers on the answer sheet.'))}</p>
    <div style="margin-top:auto;font-size:34pt;font-family:'Noto Color Emoji',sans-serif">{E(cfg.get('cover_icon', ''))}</div>
  </div>
</div>"""


def legend_card(cfg, total_q, total_must):
    rows = "".join(
        f'<div class="legend-row"><div class="dot" style="background:{s.get("color", DEFAULT_COLOR)}"></div>'
        f'<b style="width:3mm">{E(s["id"])}</b>'
        f'<div style="flex:1;line-height:1.25">{E(s["title"])}'
        + (f'<br><span class="pri" style="color:#607d8b;font-size:7.5pt">{E(s["secondary"])}</span>' if s.get("secondary") else "")
        + "</div>"
        + (f'<span style="color:#607d8b;white-space:nowrap">{s["minutes"]} min</span>' if s.get("minutes") else "")
        + "</div>"
        for s in cfg["sections"])
    pri_rows = "".join(
        f'<div class="legend-row">{badge(cfg, k)}&nbsp; {n} question(s)</div>'
        for k, n in (("must", total_must), ("optional", total_q - total_must)))
    body = f"<h3>Sections</h3>{rows}<h3>Priority on every card</h3>{pri_rows}"
    return info_card(cfg, "Sections and priority", body)


def guide_cards(cfg):
    out = []
    for g in cfg.get("guide", []):
        items = "".join(f"<li>{E(x)}</li>" for x in g.get("items", []))
        out.append(info_card(cfg, g["title"], f"<ul>{items}</ul>", color=g.get("color", "#0f7c7a")))
    return out


def route_card(cfg, must_ids):
    if not must_ids:
        return ""
    chips = "".join(f'<span style="background:{cfg_sec_color(cfg, qid)}">{E(qid)}</span>' for qid in must_ids)
    style = ("<style>.route{display:flex;flex-wrap:wrap;gap:1.6mm;margin-top:1mm}"
             ".route span{color:#fff;font-weight:800;font-size:9pt;border-radius:1.5mm;padding:1mm 2mm}</style>")
    body = (f"{style}<p>Short version: ask only these {len(must_ids)} cards, in this order:</p>"
            f"<div class='route'>{chips}</div>")
    return info_card(cfg, "Short route", body, color="#c62828")


def cfg_sec_color(cfg, qid):
    q = next(x for x in cfg["questions"] if x["id"] == qid)
    s = section_map(cfg)[q["section"]]
    return s.get("color", DEFAULT_COLOR)


def closing_card(cfg):
    items = cfg.get("closing", [])
    if not items:
        return ""
    def line(x):
        if isinstance(x, dict):
            sec = f"<br>{E(x['secondary'])}" if x.get("secondary") else ""
            return f"<li><b class='pri' style='font-size:11pt'>{E(x.get('primary', ''))}</b>{sec}</li>"
        return f"<li>{E(x)}</li>"
    lis = "".join(line(x) for x in items)
    return info_card(cfg, "Closing", f"<ol>{lis}</ol>", color="#455a64", band="Last card")


def obs_label(o):
    return o["label"] if isinstance(o, dict) else o


def obs_options_text(o):
    if isinstance(o, dict) and o.get("options"):
        return ": " + E(" / ".join(o["options"]))
    return ""


def observe_card(cfg):
    obs = cfg.get("observations", [])
    if not obs:
        return ""
    lis = "".join(f"<li>{E(obs_label(o))}{obs_options_text(o)}</li>" for o in obs)
    return info_card(cfg, "Observe (do not ask)", f"<ul class='check'>{lis}</ul>", color="#6b3fa0",
                     band="Observation checklist")


def picture_card(cfg, p):
    color = cfg.get("picture_card_color", "#b8860b")
    sec = f'<div class="psec">{E(p["secondary"])}</div>' if p.get("secondary") else ""
    return f"""
<div class="card pic">
  <div class="inner">
    <div class="n">{E(str(p['number']))}</div>
    <div class="emoji">{E(p.get('icon', ''))}</div>
    <div class="pprim pri">{E(p['primary'])}</div>
    {sec}
  </div>
  <div class="foot"><span>Show to the person</span><span>&nbsp;</span></div>
</div>"""


def sheets_html(cards):
    out = []
    for i in range(0, len(cards), 4):
        group = cards[i:i + 4]
        group += ["<div></div>"] * (4 - len(group))
        slots = "".join(f'<div class="slot">{c}</div>' for c in group)
        out.append(f'<section class="sheet">{slots}<div class="cut v"></div><div class="cut h"></div></section>')
    return "\n".join(out)


def build_cards_html(cfg):
    qs = cfg["questions"]
    sec = section_map(cfg)
    total_q = len(qs)
    total_must = sum(1 for q in qs if q.get("priority") == "must")
    must_ids = [q["id"] for q in qs if q.get("priority") == "must"]
    cards = [cover_card(cfg, total_q, total_must), legend_card(cfg, total_q, total_must)]
    short = route_card(cfg, must_ids)
    if short:
        cards.append(short)
    obs = observe_card(cfg)
    if obs:
        cards.append(obs)
    cards += guide_cards(cfg)
    cards += [question_card(cfg, sec, i, total_q, q) for i, q in enumerate(qs, 1)]
    close = closing_card(cfg)
    if close:
        cards.append(close)
    while len(cards) % 4:
        cards.append("<div></div>")
    cards += [picture_card(cfg, p) for p in cfg.get("picture_cards", [])]
    return (f"<!doctype html><html><head><meta charset='utf-8'><title>{E(cfg['title'])} cards</title>"
            f"<style>{css(cfg)}</style></head><body>{sheets_html(cards)}</body></html>")


# ---------------------------------------------------------------- answer sheet
SHEET_CSS = """
@page { size: A4; margin: 12mm; }
body { font-size: 9pt; color: #1a1a1a; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1 { font-size: 15pt; margin: 0 0 1mm; color: #1f3a5f; }
.sub { color: #607d8b; margin-bottom: 4mm; }
.meta { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 2mm 6mm; margin-bottom: 4mm; }
.meta div { border-bottom: 0.3mm solid #90a4ae; padding: 3.5mm 0 1mm; }
table { width: 100%; border-collapse: collapse; }
th { background: #1f3a5f; color: #fff; text-align: left; padding: 1.5mm 2mm; font-size: 8.5pt; }
td { border-bottom: 0.3mm solid #cfd8dc; padding: 1.5mm 2mm; vertical-align: top; }
tr { page-break-inside: avoid; }
td.id { width: 12mm; font-weight: 800; color: #fff; text-align: center; }
td.pr { width: 6mm; text-align: center; color: #c62828; font-weight: 800; }
td.lab { width: 46mm; font-weight: 600; }
td.ans { height: 13mm; }
.opts { font-size: 8pt; color: #455a64; margin-top: 1mm; }
.sec td { background: #eceff1; font-weight: 800; color: #37474f; padding: 1.2mm 2mm; }
h2 { font-size: 11pt; color: #1f3a5f; margin: 5mm 0 2mm; }
.obsgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5mm 6mm; }
.obsgrid div { border-bottom: 0.3mm solid #cfd8dc; padding: 1.5mm 0; }
"""


def build_sheet_html(cfg):
    sec = section_map(cfg)
    rows, cur = [], None
    for q in cfg["questions"]:
        s = sec[q["section"]]
        if s["id"] != cur:
            cur = s["id"]
            rows.append(f'<tr class="sec"><td colspan="4">{E(s["id"])} · {E(s["title"])}</td></tr>')
        color = s.get("color", DEFAULT_COLOR)
        opts = ""
        if q.get("options"):
            opts = f'<div class="opts">Circle: {" / ".join(E(o) for o in q["options"])}</div>'
        elif q.get("answer_hint"):
            opts = f'<div class="opts">{E(q["answer_hint"])}</div>'
        star = "*" if q.get("priority") == "must" else ""
        rows.append(f'<tr><td class="id" style="background:{color}">{E(q["id"])}</td>'
                    f'<td class="pr">{star}</td><td class="lab">{E(q.get("short") or q["primary"])}</td>'
                    f'<td class="ans">{opts}</td></tr>')
    obs = "".join(
        f"<div><b>{E(obs_label(o))}</b>{obs_options_text(o) if isinstance(o, dict) and o.get('options') else ': ____________'}</div>"
        for o in cfg.get("observations", []))
    obs_block = f"<h2>Observations (do not ask; note what you see)</h2><div class='obsgrid'>{obs}</div>" if obs else ""
    return f"""<!doctype html><html><head><meta charset='utf-8'><title>Answer sheet</title>
<style>{SHEET_CSS}</style></head><body>
<h1>{E(cfg['title'])} · answer sheet</h1>
<div class="sub">One sheet per respondent. * = must ask.</div>
<div class="meta"><div>Respondent ID:</div><div>Date:</div><div>Interviewer:</div>
<div>Location:</div><div>Other:</div><div>&nbsp;</div></div>
<table><tr><th>ID</th><th>*</th><th>Question</th><th>Answer (their words)</th></tr>{''.join(rows)}</table>
{obs_block}
</body></html>"""


# ---------------------------------------------------------------- rendering
RENDER_JS = """
const { chromium } = require('playwright');
(async () => {
  const [,, inp, out, exe] = process.argv;
  const opts = { args: ['--no-sandbox'] };
  if (exe) opts.executablePath = exe;
  const b = await chromium.launch(opts);
  const p = await b.newPage();
  await p.goto('file://' + inp, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
"""


def render(html_text, out_pdf, keep_html=None):
    exe = os.environ.get("CHROMIUM_PATH", "")
    with tempfile.TemporaryDirectory() as td:
        src = os.path.join(td, "page.html")
        js = os.path.join(td, "render.js")
        with open(src, "w", encoding="utf-8") as fh:
            fh.write(html_text)
        with open(js, "w") as fh:
            fh.write(RENDER_JS)
        if keep_html:
            with open(keep_html, "w", encoding="utf-8") as fh:
                fh.write(html_text)
        cmd = ["node", js, src, out_pdf] + ([exe] if exe else [])
        subprocess.run(cmd, check=True)
    print(out_pdf)


def preflight(font=None):
    """Check Node, Playwright and (optionally) a font. Returns a list of problems."""
    problems = []
    if subprocess.run(["node", "--version"], capture_output=True).returncode != 0:
        problems.append("Node.js not found. Install Node.js.")
    else:
        r = subprocess.run(["node", "-e", "require('playwright')"], capture_output=True, text=True)
        if r.returncode != 0:
            problems.append("Node package 'playwright' not found. Install it (npm i -g playwright) and set "
                            "NODE_PATH=$(npm root -g) if it is installed globally.")
    if font:
        r = subprocess.run(["fc-list", f":family={font}"], capture_output=True, text=True)
        if r.returncode == 0 and not r.stdout.strip():
            problems.append(f"Font '{font}' is not installed; text in that script will render as boxes.")
    return problems


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("content", nargs="?", help="content JSON file")
    ap.add_argument("--out", help="output folder (created if missing)")
    ap.add_argument("--keep-html", action="store_true", help="also keep the HTML next to the PDFs")
    ap.add_argument("--check", action="store_true", help="only check Node, Playwright, fonts and the content file")
    args = ap.parse_args()
    if not args.content or (not args.out and not args.check):
        ap.error("give a content file and --out (or --check)")
    if args.check:
        font = None
        if args.content:
            with open(args.content, encoding="utf-8") as fh:
                cfg = json.load(fh)
            validate(cfg)
            font = cfg.get("font")
        problems = preflight(font)
        print("OK: ready to build" if not problems else "Problems:\n  - " + "\n  - ".join(problems))
        sys.exit(1 if problems else 0)

    with open(args.content, encoding="utf-8") as fh:
        cfg = json.load(fh)
    validate(cfg)
    problems = preflight(cfg.get("font"))
    if problems:
        sys.exit("Cannot render:\n  - " + "\n  - ".join(problems))
    os.makedirs(args.out, exist_ok=True)
    slug = cfg.get("file_slug") or slugify(cfg["title"])
    cards_pdf = os.path.join(args.out, f"{slug}-cards.pdf")
    sheet_pdf = os.path.join(args.out, f"{slug}-answer-sheet.pdf")
    keep = lambda name: os.path.join(args.out, name) if args.keep_html else None  # noqa: E731
    render(build_cards_html(cfg), cards_pdf, keep(f"{slug}-cards.html"))
    render(build_sheet_html(cfg), sheet_pdf, keep(f"{slug}-answer-sheet.html"))


if __name__ == "__main__":
    main()
