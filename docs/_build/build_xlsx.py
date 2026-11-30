"""Build the roadmap workbook (docs/02_Product/Roadmap) and questionnaire workbook (docs/03_Research/Questionnaire) from content.py."""
import datetime as dt
import os
import sys

from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule, ColorScaleRule, FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation

sys.path.insert(0, os.path.dirname(__file__))
import content as C  # noqa: E402

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

FONT = "Arial"
TA_FONT = "Nirmala UI"  # Windows' Tamil UI font; other systems fall back to any Tamil font
NAVY = "1F3A5F"
INPUT_BLUE = "0000FF"
YELLOW = "FFF59D"
GREY = "F2F4F7"
thin = Side(style="thin", color="D0D5DD")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
WRAP = Alignment(wrap_text=True, vertical="top")
CENTER = Alignment(horizontal="center", vertical="top", wrap_text=True)

PHASE_FILL = {
    "Phase 0": "E3F2FD", "Phase 1": "E8F5E9", "Phase 2": "FFF8E1",
    "Phase 3": "F3E5F5", "Phase 4": "ECEFF1",
}


def f(bold=False, color="000000", size=10, name=FONT, italic=False):
    return Font(name=name, bold=bold, color=color, size=size, italic=italic)


def title(ws, text, sub=None):
    ws["A1"] = text
    ws["A1"].font = f(True, NAVY, 16)
    if sub:
        ws["A2"] = sub
        ws["A2"].font = f(False, "555555", 10, italic=True)


def header(ws, row, labels, widths=None):
    for i, lab in enumerate(labels, 1):
        c = ws.cell(row=row, column=i, value=lab)
        c.font = f(True, "FFFFFF")
        c.fill = PatternFill("solid", fgColor=NAVY)
        c.alignment = Alignment(wrap_text=True, vertical="center", horizontal="center")
        c.border = BORDER
    ws.row_dimensions[row].height = 32
    if widths:
        for i, w in enumerate(widths, 1):
            ws.column_dimensions[L(i)].width = w


def body(ws, r, c, v, *, bold=False, color="000000", tamil=False, align=WRAP, fill=None, fmt=None):
    cell = ws.cell(row=r, column=c, value=v)
    cell.font = f(bold, color, 11 if tamil else 10, TA_FONT if tamil else FONT)
    cell.alignment = align
    cell.border = BORDER
    if fill:
        cell.fill = PatternFill("solid", fgColor=fill)
    if fmt:
        cell.number_format = fmt
    return cell


def dv_list(ws, options, rng):
    dv = DataValidation(type="list", formula1='"' + ",".join(options) + '"', allow_blank=True)
    ws.add_data_validation(dv)
    dv.add(rng)


def note_block(ws, row, lines, col=1):
    for i, line in enumerate(lines):
        c = ws.cell(row=row + i, column=col, value=line)
        c.font = f(False, "333333", 10)
    return row + len(lines)


def legend(ws, row):
    ws.cell(row=row, column=1, value="Legend").font = f(True, NAVY, 11)
    a = ws.cell(row=row + 1, column=1, value="Blue text")
    a.font = f(False, INPUT_BLUE)
    ws.cell(row=row + 1, column=2, value="Your input / estimate: change freely").font = f()
    b = ws.cell(row=row + 2, column=1, value="Yellow fill")
    b.fill = PatternFill("solid", fgColor=YELLOW)
    b.font = f()
    ws.cell(row=row + 2, column=2, value="Key setting to fill in").font = f()
    ws.cell(row=row + 3, column=1, value="Black text").font = f()
    ws.cell(row=row + 3, column=2, value="Formula: don't type over it").font = f()
    return row + 4


# =================================================================== ROADMAP
def build_roadmap():
    wb = Workbook()

    # ---------------- Overview
    ov = wb.active
    ov.title = "Overview"
    title(ov, "Profitsh – Product Roadmap", "Fish shop ledger app for Tamil-speaking shop owners · Draft · validate with the questionnaire workbook")
    ov.column_dimensions["A"].width = 26
    ov.column_dimensions["B"].width = 70
    for col in "CDEFG":
        ov.column_dimensions[col].width = 14
    r = 4
    ov.cell(row=r, column=1, value="How to use").font = f(True, NAVY, 11)
    r = note_block(ov, r + 1, [
        "1. Read 'User Profile' first: every feature must pass those design rules.",
        "2. 'Feature Backlog' is the master list. Edit Phase, Priority, Impact, Effort, Confidence and Status there.",
        "3. Score = Impact × Confidence ÷ Effort (Confidence: High 1.0 · Medium 0.8 · Low 0.5). Higher = do sooner.",
        "4. 'Phase Plan' and this page count features automatically from the backlog.",
        "5. Set the project start date on 'Timeline' (yellow cell); the Gantt chart moves with it.",
        "6. After interviews, mark which 'Decision Rules' were triggered and move features between phases.",
    ])
    r += 1
    ov.cell(row=r, column=1, value="Sheets").font = f(True, NAVY, 11)
    sheets = [
        ("User Profile", "Who we build for and the 8 design rules"),
        ("Feature Backlog", "All 44 feature ideas with phase, priority and score"),
        ("Phase Plan", "Goal, dates and exit metric per phase"),
        ("Timeline", "Week-by-week Gantt"),
        ("Risks", "Riskiest assumptions and how to test them"),
        ("Decision Rules", "How interview answers change the roadmap"),
        ("Success Metrics", "Targets per phase"),
        ("Fish List", "Seed list of fish names in Tamil"),
    ]
    for name, desc in sheets:
        r += 1
        c = ov.cell(row=r, column=1, value=name)
        c.hyperlink = f"#'{name}'!A1"
        c.font = Font(name=FONT, color="1155CC", underline="single", size=10)
        ov.cell(row=r, column=2, value=desc).font = f()
    r += 2
    ov.cell(row=r, column=1, value="Phase summary").font = f(True, NAVY, 11)
    r += 1
    hdr = ["Phase", "Title", "Start", "End", "Features", "Must", "Done"]
    for i, h in enumerate(hdr, 1):
        c = ov.cell(row=r, column=i, value=h)
        c.font = f(True, "FFFFFF")
        c.fill = PatternFill("solid", fgColor=NAVY)
        c.border = BORDER
    first = r + 1
    for i, ph in enumerate(C.PHASES):
        rr = r + 1 + i
        pr = 5 + i  # row on Phase Plan
        body(ov, rr, 1, ph[0], fill=PHASE_FILL[ph[0]])
        body(ov, rr, 2, f"='Phase Plan'!B{pr}")
        body(ov, rr, 3, f"='Phase Plan'!F{pr}", fmt="dd-mmm-yy", color="008000")
        body(ov, rr, 4, f"='Phase Plan'!G{pr}", fmt="dd-mmm-yy", color="008000")
        body(ov, rr, 5, f"=COUNTIF('Feature Backlog'!$E:$E,A{rr})", align=CENTER)
        body(ov, rr, 6, f"=COUNTIFS('Feature Backlog'!$E:$E,A{rr},'Feature Backlog'!$F:$F,\"Must\")", align=CENTER)
        body(ov, rr, 7, f"=COUNTIFS('Feature Backlog'!$E:$E,A{rr},'Feature Backlog'!$M:$M,\"Done\")", align=CENTER)
    last = r + len(C.PHASES)
    tr = last + 1
    body(ov, tr, 1, "Total", bold=True)
    body(ov, tr, 2, "")
    body(ov, tr, 3, "")
    body(ov, tr, 4, "")
    for col in (5, 6, 7):
        body(ov, tr, col, f"=SUM({L(col)}{first}:{L(col)}{last})", bold=True, align=CENTER)
    legend(ov, tr + 2)
    ov.cell(row=tr + 7, column=1, value="Note").font = f(True, NAVY, 11)
    ov.cell(row=tr + 8, column=1, value="Impact, Effort and Confidence are first-pass estimates by the product team, not measured data. Re-score after interviews.").font = f(italic=True, color="555555")

    # ---------------- User Profile
    up = wb.create_sheet("User Profile")
    title(up, "Who we are building for")
    header(up, 4, ["User / shop trait", "What it means for the product"], [48, 80])
    for i, (a, b) in enumerate(C.PROFILE):
        body(up, 5 + i, 1, a, bold=True)
        body(up, 5 + i, 2, b)
    r = 5 + len(C.PROFILE) + 2
    up.cell(row=r - 1, column=1, value="Design rules (apply to every feature)").font = f(True, NAVY, 12)
    header(up, r, ["Rule", "What it means"])
    for i, (a, b) in enumerate(C.DESIGN_RULES):
        body(up, r + 1 + i, 1, f"{i + 1}. {a}", bold=True)
        body(up, r + 1 + i, 2, b)

    # ---------------- Feature Backlog
    fb = wb.create_sheet("Feature Backlog")
    cols = ["ID", "Group", "Feature", "Description", "Phase", "Priority (MoSCoW)", "Impact (1–5)",
            "Effort (1–5)", "Confidence", "Score", "Rank", "Validating questions", "Status", "Owner", "Notes"]
    header(fb, 1, cols, [7, 15, 34, 48, 10, 11, 9, 9, 11, 8, 7, 14, 12, 12, 34])
    n = len(C.FEATURES)
    lastr = n + 1
    for i, ft in enumerate(C.FEATURES):
        r = 2 + i
        fid, grp, name, desc, ph, mos, imp, eff, conf, qs, notes = ft
        fill = PHASE_FILL[ph]
        body(fb, r, 1, fid, bold=True, fill=fill)
        body(fb, r, 2, grp, fill=fill)
        body(fb, r, 3, name, bold=True, fill=fill)
        body(fb, r, 4, desc)
        body(fb, r, 5, ph, color=INPUT_BLUE, align=CENTER)
        body(fb, r, 6, mos, color=INPUT_BLUE, align=CENTER)
        body(fb, r, 7, imp, color=INPUT_BLUE, align=CENTER)
        body(fb, r, 8, eff, color=INPUT_BLUE, align=CENTER)
        body(fb, r, 9, conf, color=INPUT_BLUE, align=CENTER)
        body(fb, r, 10, f'=IF(OR(G{r}="",H{r}="",H{r}=0),"",ROUND(G{r}*IF(I{r}="High",1,IF(I{r}="Medium",0.8,0.5))/H{r},2))',
             align=CENTER, fmt="0.00")
        body(fb, r, 11, f'=IF(J{r}="","",RANK(J{r},$J$2:$J${lastr}))', align=CENTER)
        body(fb, r, 12, qs, align=CENTER)
        body(fb, r, 13, "Idea", color=INPUT_BLUE, align=CENTER)
        body(fb, r, 14, "", color=INPUT_BLUE)
        body(fb, r, 15, notes)
    dv_list(fb, [p[0] for p in C.PHASES], f"E2:E{lastr + 30}")
    dv_list(fb, ["Must", "Should", "Could", "Won't"], f"F2:F{lastr + 30}")
    dv_list(fb, ["1", "2", "3", "4", "5"], f"G2:H{lastr + 30}")
    dv_list(fb, ["High", "Medium", "Low"], f"I2:I{lastr + 30}")
    dv_list(fb, ["Idea", "Validating", "Planned", "In progress", "Done", "Dropped"], f"M2:M{lastr + 30}")
    fb.conditional_formatting.add(f"J2:J{lastr}", ColorScaleRule(start_type="min", start_color="F8696B",
                                                                  mid_type="percentile", mid_value=50, mid_color="FFEB84",
                                                                  end_type="max", end_color="63BE7B"))
    fb.conditional_formatting.add(f"F2:F{lastr}", CellIsRule(operator="equal", formula=['"Must"'], font=Font(name=FONT, bold=True, color="B71C1C")))
    fb.conditional_formatting.add(f"M2:M{lastr}", CellIsRule(operator="equal", formula=['"Done"'], fill=PatternFill("solid", fgColor="C8E6C9")))
    fb.freeze_panes = "D2"
    fb.auto_filter.ref = f"A1:O{lastr}"
    fb.cell(row=lastr + 2, column=1, value="Score = Impact × Confidence ÷ Effort. Confidence: High 1.0, Medium 0.8, Low 0.5. "
            "Impact/Effort/Confidence are team estimates (assumptions), not measurements.").font = f(italic=True, color="555555")
    fb.cell(row=lastr + 3, column=1, value="Validating questions refer to question IDs in the Questionnaire workbook.").font = f(italic=True, color="555555")

    # ---------------- Timeline (needed by Phase Plan)
    tl = wb.create_sheet("Timeline")
    pp = wb.create_sheet("Phase Plan", index=3)

    # Phase Plan
    title(pp, "Phase plan", "Start week and duration are editable (blue). Dates follow the project start on 'Timeline'.")
    header(pp, 4, ["Phase", "Title", "Goal", "Start week", "Duration (weeks)", "Start date", "End date",
                   "Exit metric", "Features", "Must", "Should", "Could"],
           [10, 24, 50, 10, 11, 12, 12, 50, 10, 8, 8, 8])
    for i, (ph, ttl, goal, sw, dur, exitm) in enumerate(C.PHASES):
        r = 5 + i
        fill = PHASE_FILL[ph]
        body(pp, r, 1, ph, bold=True, fill=fill)
        body(pp, r, 2, ttl, bold=True, fill=fill)
        body(pp, r, 3, goal)
        body(pp, r, 4, sw, color=INPUT_BLUE, align=CENTER)
        body(pp, r, 5, dur, color=INPUT_BLUE, align=CENTER)
        body(pp, r, 6, f"=Timeline!$C$3+(D{r}-1)*7", fmt="dd-mmm-yy", color="008000", align=CENTER)
        body(pp, r, 7, f"=F{r}+E{r}*7-1", fmt="dd-mmm-yy", align=CENTER)
        body(pp, r, 8, exitm)
        body(pp, r, 9, f"=COUNTIF('Feature Backlog'!$E:$E,A{r})", align=CENTER)
        for j, m in enumerate(["Must", "Should", "Could"]):
            body(pp, r, 10 + j, f"=COUNTIFS('Feature Backlog'!$E:$E,$A{r},'Feature Backlog'!$F:$F,\"{m}\")", align=CENTER)

    # Timeline
    title(tl, "Timeline (Gantt)")
    tl["A3"] = "Project start date (a Monday):"
    tl["A3"].font = f(True)
    tl["C3"] = dt.date(2026, 12, 7)
    tl["C3"].number_format = "dd-mmm-yyyy"
    tl["C3"].fill = PatternFill("solid", fgColor=YELLOW)
    tl["C3"].font = f(True, INPUT_BLUE)
    tl["E3"] = "Assumption: placeholder start date; change it to your real start."
    tl["E3"].font = f(italic=True, color="555555")
    weeks = 36
    tl.column_dimensions["A"].width = 10
    tl.column_dimensions["B"].width = 26
    tl.column_dimensions["C"].width = 12
    tl.column_dimensions["D"].width = 12
    hr = 5
    for i, h in enumerate(["Phase", "Title", "Start", "End"], 1):
        c = tl.cell(row=hr, column=i, value=h)
        c.font = f(True, "FFFFFF")
        c.fill = PatternFill("solid", fgColor=NAVY)
        c.border = BORDER
        tl.cell(row=hr + 1, column=i).fill = PatternFill("solid", fgColor=NAVY)
    for w in range(1, weeks + 1):
        col = 4 + w
        tl.column_dimensions[L(col)].width = 5.2
        c = tl.cell(row=hr, column=col, value=f"W{w}")
        c.font = f(True, "FFFFFF", 8)
        c.fill = PatternFill("solid", fgColor=NAVY)
        c.alignment = Alignment(horizontal="center")
        d = tl.cell(row=hr + 1, column=col, value=f"=$C$3+{(w - 1) * 7}")
        d.number_format = "dd-mmm"
        d.font = f(False, "FFFFFF", 7)
        d.fill = PatternFill("solid", fgColor=NAVY)
        d.alignment = Alignment(horizontal="center", text_rotation=90)
    tl.row_dimensions[hr + 1].height = 38
    first_row = hr + 2
    colors = ["1E88E5", "43A047", "FFB300", "8E24AA", "78909C"]
    for i, ph in enumerate(C.PHASES):
        r = first_row + i
        pr = 5 + i
        body(tl, r, 1, ph[0], bold=True, fill=PHASE_FILL[ph[0]])
        body(tl, r, 2, f"='Phase Plan'!B{pr}", color="008000")
        body(tl, r, 3, f"='Phase Plan'!F{pr}", fmt="dd-mmm", color="008000", align=CENTER)
        body(tl, r, 4, f"='Phase Plan'!G{pr}", fmt="dd-mmm", color="008000", align=CENTER)
        for w in range(1, weeks + 1):
            c = tl.cell(row=r, column=4 + w)
            c.border = BORDER
        rng = f"E{r}:{L(4 + weeks)}{r}"
        tl.conditional_formatting.add(
            rng, FormulaRule(formula=[f"AND(E${hr + 1}>=$C{r},E${hr + 1}<=$D{r})"],
                             fill=PatternFill("solid", fgColor=colors[i])))
        tl.row_dimensions[r].height = 22
    tl.freeze_panes = "E7"
    tl.cell(row=first_row + len(C.PHASES) + 1, column=1,
            value="Bars come from 'Phase Plan' start week and duration. Phase 4 is open-ended; 12 weeks shown.").font = f(italic=True, color="555555")

    # ---------------- Risks
    rk = wb.create_sheet("Risks")
    title(rk, "Riskiest assumptions", "Test these first. Severity and Status are editable.")
    header(rk, 4, ["Assumption", "Why it might be wrong", "How we test", "Severity", "Status", "What we learned"],
           [40, 40, 48, 11, 13, 44])
    for i, (a, b, c_, sev) in enumerate(C.RISKS):
        r = 5 + i
        body(rk, r, 1, a, bold=True)
        body(rk, r, 2, b)
        body(rk, r, 3, c_)
        body(rk, r, 4, sev, color=INPUT_BLUE, align=CENTER)
        body(rk, r, 5, "Open", color=INPUT_BLUE, align=CENTER)
        body(rk, r, 6, "", color=INPUT_BLUE)
    end = 5 + len(C.RISKS) + 20
    dv_list(rk, ["High", "Medium", "Low"], f"D5:D{end}")
    dv_list(rk, ["Open", "Testing", "Confirmed", "Disproved"], f"E5:E{end}")
    rk.conditional_formatting.add(f"D5:D{end}", CellIsRule(operator="equal", formula=['"High"'], fill=PatternFill("solid", fgColor="FFCDD2")))

    # ---------------- Decision Rules
    dr = wb.create_sheet("Decision Rules")
    title(dr, "How interview answers change the roadmap",
          "The Questionnaire workbook's 'Summary' sheet works out each signal. Copy its result into 'Triggered?' here.")
    header(dr, 4, ["If interviews show…", "Signal in Questionnaire › Summary", "Threshold", "Then change the roadmap…",
                   "Triggered?", "Action taken"], [40, 34, 11, 56, 12, 40])
    for i, (cond, key, thr, act) in enumerate(C.DECISIONS):
        r = 5 + i
        body(dr, r, 1, cond, bold=True)
        body(dr, r, 2, f"Decision rule {i + 1}")
        body(dr, r, 3, thr, fmt="0%", align=CENTER)
        body(dr, r, 4, act)
        body(dr, r, 5, "", color=INPUT_BLUE, align=CENTER, fill=YELLOW)
        body(dr, r, 6, "", color=INPUT_BLUE)
    dv_list(dr, ["Yes", "No", "Partly"], f"E5:E{5 + len(C.DECISIONS)}")

    # ---------------- Success Metrics
    sm = wb.create_sheet("Success Metrics")
    title(sm, "Success metrics", "Fill 'Actual' during pilots; Status updates itself when Actual is filled.")
    header(sm, 4, ["Phase", "Metric", "Target", "How measured", "Actual", "Met?"], [10, 42, 26, 40, 14, 10])
    for i, (ph, m, tgt, how) in enumerate(C.METRICS):
        r = 5 + i
        body(sm, r, 1, ph, fill=PHASE_FILL[ph])
        body(sm, r, 2, m, bold=True)
        body(sm, r, 3, tgt)
        body(sm, r, 4, how)
        body(sm, r, 5, "", color=INPUT_BLUE, fill=YELLOW)
        body(sm, r, 6, "", color=INPUT_BLUE, align=CENTER)
    dv_list(sm, ["Yes", "No", "Close"], f"F5:F{5 + len(C.METRICS)}")

    # ---------------- Fish List
    fl = wb.create_sheet("Fish List")
    title(fl, "Seed fish list (ships with Phase 1)",
          "Names vary by market: check spellings with a native speaker. Fill shelf life from your shops' experience.")
    header(fl, 4, ["Tamil", "Transliteration", "English", "Usually sold by", "Default shelf life (days)", "Notes"],
           [18, 16, 18, 16, 14, 40])
    for i, (ta, tr_, en, unit) in enumerate(C.FISH):
        r = 5 + i
        body(fl, r, 1, ta, tamil=True, bold=True)
        body(fl, r, 2, tr_)
        body(fl, r, 3, en)
        body(fl, r, 4, unit, color=INPUT_BLUE)
        body(fl, r, 5, "", color=INPUT_BLUE, fill=YELLOW)
        body(fl, r, 6, "", color=INPUT_BLUE)

    for ws in wb.worksheets:
        ws.sheet_view.showGridLines = False
        ws.sheet_properties.tabColor = {
            "Overview": NAVY, "Feature Backlog": "2E7D32", "Timeline": "1E88E5",
        }.get(ws.title, "90A4AE")
    path = os.path.join(OUT, "02_Product", "Roadmap", "Profitsh-Roadmap.xlsx")
    wb.save(path)
    return path


# =================================================================== QUESTIONNAIRE
def build_questionnaire():
    wb = Workbook()
    sec = {s[0]: s for s in C.SECTIONS}

    # ---------------- Guide
    g = wb.active
    g.title = "Guide"
    title(g, "Shop Owner Questionnaire / கடை உரிமையாளர் கேள்விகள்",
          "In-person interviews in spoken Tamil. Print the cards PDF for the visit; enter answers here afterwards.")
    g.column_dimensions["A"].width = 24
    g.column_dimensions["B"].width = 95
    r = 4
    g.cell(row=r, column=1, value="How to use this workbook").font = f(True, NAVY, 11)
    r = note_block(g, r + 1, [
        "1. 'Questions': the full list with priority, Tamil wording and roadmap links (same as the printed cards).",
        "2. 'Interview Log': one row per shop. Free-text answer per question, plus a few coded columns (dropdowns) for counting.",
        "3. 'Card Sort': the owner's top 3 picture cards and the useless one. Tally and ranking calculate themselves.",
        "4. 'Observations': what you saw, not what they said.",
        "5. 'Summary': percentages and decision-rule triggers update automatically.",
        "6. Every row with an Interview ID is counted unless 'Include?' = No. The first row in each sheet is an example marked No: keep it or delete it.",
        "7. The Tamil wording is a colloquial draft. Have a native speaker from your market check it.",
    ])
    r += 1
    g.cell(row=r, column=1, value="Priority").font = f(True, NAVY, 11)
    c = g.cell(row=r + 1, column=1, value="★ Must ask")
    c.font = f(True, "B71C1C")
    g.cell(row=r + 1, column=2, value=f"Always ask. These {sum(1 for q in C.QUESTIONS if q[1] == C.MUST)} questions make the 5-minute version.").font = f()
    g.cell(row=r + 2, column=1, value="If time").font = f(True, "555555")
    g.cell(row=r + 2, column=2, value="Ask when the owner is relaxed and the shop is quiet. Full set ≈ 15 minutes.").font = f()
    r += 4
    for head, lines in C.GUIDE.items():
        g.cell(row=r, column=1, value=head).font = f(True, NAVY, 11)
        for ln in lines:
            r += 1
            g.cell(row=r, column=2, value="• " + ln).font = f()
        r += 2
    legend(g, r)

    # ---------------- Questions
    qs = wb.create_sheet("Questions")
    cols = ["#", "ID", "Section", "Priority", "In 5-min version", "Short label", "Question (English)",
            "கேள்வி (தமிழ்)", "Interviewer note", "Observe?", "Roadmap features"]
    header(qs, 1, cols, [5, 6, 24, 11, 9, 26, 46, 54, 38, 9, 14])
    for i, (qid, pr, short, en, ta, note, obs, feats) in enumerate(C.QUESTIONS):
        r = 2 + i
        s = sec[qid[0]]
        sfill = s[4].lstrip("#")
        body(qs, r, 1, i + 1, align=CENTER)
        c = body(qs, r, 2, qid, bold=True, color="FFFFFF", align=CENTER)
        c.fill = PatternFill("solid", fgColor=sfill)
        body(qs, r, 3, f"{s[0]}. {s[1]}")
        body(qs, r, 4, ("★ " if pr == C.MUST else "") + pr, bold=pr == C.MUST,
             color="B71C1C" if pr == C.MUST else "555555", align=CENTER)
        body(qs, r, 5, "Yes" if pr == C.MUST else "No", align=CENTER)
        body(qs, r, 6, short, bold=True)
        body(qs, r, 7, en)
        body(qs, r, 8, ta, tamil=True)
        body(qs, r, 9, note)
        body(qs, r, 10, "Yes" if obs else "", align=CENTER)
        body(qs, r, 11, feats, align=CENTER)
    qs.freeze_panes = "C2"
    qs.auto_filter.ref = f"A1:K{len(C.QUESTIONS) + 1}"
    rr = len(C.QUESTIONS) + 3
    qs.cell(row=rr, column=2, value="Must-ask questions:").font = f(True)
    qs.cell(row=rr, column=6, value=f'=COUNTIF(D2:D{len(C.QUESTIONS) + 1},"★*")').font = f(True)
    qs.cell(row=rr + 1, column=2, value="Total questions:").font = f(True)
    qs.cell(row=rr + 1, column=6, value=f"=COUNTA(B2:B{len(C.QUESTIONS) + 1})").font = f(True)

    # ---------------- Interview Log
    il = wb.create_sheet("Interview Log")
    meta = [("Interview ID", 10), ("Include? (blank = yes)", 10), ("Date", 11), ("Market / area", 16),
            ("Shop size", 12), ("Helpers (#)", 8), ("Interviewer", 12)]
    cols, widths, coded_col = [], [], {}
    for lab, w in meta:
        cols.append(lab)
        widths.append(w)
    for qid, pr, short, *_ in C.QUESTIONS:
        if qid == "H1":
            continue
        cols.append(f"{qid} {'★ ' if pr == C.MUST else ''}{short}")
        widths.append(28)
        if qid in C.CODED:
            cols.append(C.CODED[qid][0])
            widths.append(14)
            coded_col[qid] = len(cols)
    header(il, 1, cols, widths)
    il.row_dimensions[1].height = 48
    # colour the coded headers differently
    for qid, ci in coded_col.items():
        il.cell(row=1, column=ci).fill = PatternFill("solid", fgColor="B8860B")
    nrows = 60
    last_il = 2 + nrows
    example = {
        "Interview ID": "EX-01", "Include? (blank = yes)": "No", "Date": dt.date(2026, 12, 8),
        "Market / area": "Example market", "Shop size": "Small shop", "Helpers (#)": 2, "Interviewer": "Your name",
        "A1": "12 years", "A2": "Me + 1 cutter + son on Sundays", "A3": "Redmi, Tamil UI, flip case, cracked corner",
        "A5": "Voice notes mostly", "B2": "Vanjaram 8 kg @ ₹650, Paarai 10 kg @ ₹220 (rough)",
        "B5": "Small notebook for agent credit only", "C2": "Remembers harbor price, adds ₹50–80",
        "C4": "Yes – customers lean over the counter", "E1": "About half GPay",
        "E2": "Yes, ~15 regulars, notebook; ₹6,000 pending", "E4": "Counts galla at night",
        "G1": "Only after 1 pm", "I1": "Worried if phone lost",
    }
    example_codes = {"A5": "Voice", "B5": "Notebook", "C4": "Yes, minds", "E1": 0.5, "E2": "Yes", "E3": "No",
                     "E4": "Cash count", "G1": "No", "G3": "Yes", "I1": "Worried", "I2": "Maybe"}
    for ci, lab in enumerate(cols, 1):
        key = lab.split(" ")[0]
        val = example.get(lab, example.get(key, ""))
        cell = body(il, 2, ci, val, color="777777", fill="FFFDE7")
        cell.font = f(False, "777777", 10, italic=True)
        if lab == "Date":
            cell.number_format = "dd-mmm-yy"
    for qid, ci in coded_col.items():
        c = il.cell(row=2, column=ci, value=example_codes.get(qid, ""))
        if qid == "E1":
            c.number_format = "0%"
    for r in range(3, last_il + 1):
        for ci in range(1, len(cols) + 1):
            c = il.cell(row=r, column=ci)
            c.border = BORDER
            c.alignment = WRAP
            c.font = f(color=INPUT_BLUE)
        il.cell(row=r, column=3).number_format = "dd-mmm-yy"
    dv_list(il, ["Yes", "No"], f"B2:B{last_il}")
    dv_list(il, ["Stall", "Small shop", "Large shop"], f"E2:E{last_il}")
    for qid, ci in coded_col.items():
        opts = C.CODED[qid][1]
        colL = L(ci)
        if opts:
            dv_list(il, opts, f"{colL}2:{colL}{last_il}")
        else:
            dv = DataValidation(type="decimal", operator="between", formula1="0", formula2="1", allow_blank=True)
            dv.error = "Enter a percentage between 0% and 100%"
            il.add_data_validation(dv)
            dv.add(f"{colL}2:{colL}{last_il}")
            for r in range(2, last_il + 1):
                il.cell(row=r, column=ci).number_format = "0%"
        for r in range(3, last_il + 1):
            il.cell(row=r, column=ci).fill = PatternFill("solid", fgColor="FFF8E1")
    il.freeze_panes = "C2"

    # ---------------- Card Sort
    cs = wb.create_sheet("Card Sort")
    header(cs, 1, ["Interview ID", "Include? (blank = yes)", "Pick 1 (card #)", "Pick 2 (card #)", "Pick 3 (card #)",
                   "Useless (card #)", "Their reason (own words)"], [10, 10, 9, 9, 9, 9, 40])
    ex = ["EX-01", "No", 2, 8, 1, 10, "Kadan is my biggest loss; I lose track of who owes"]
    for ci, v in enumerate(ex, 1):
        c = body(cs, 2, ci, v, fill="FFFDE7", align=CENTER if 2 < ci < 7 else WRAP)
        c.font = f(False, "777777", 10, italic=True)
    last_cs = 2 + nrows
    for r in range(3, last_cs + 1):
        for ci in range(1, 8):
            c = cs.cell(row=r, column=ci)
            c.border = BORDER
            c.font = f(color=INPUT_BLUE)
            c.alignment = CENTER if 2 < ci < 7 else WRAP
    dv_list(cs, ["Yes", "No"], f"B2:B{last_cs}")
    dv = DataValidation(type="whole", operator="between", formula1="1", formula2="10", allow_blank=True)
    dv.error = "Card numbers are 1–10"
    cs.add_data_validation(dv)
    dv.add(f"C2:F{last_cs}")
    # Tally
    t0 = 9  # column I
    tcols = ["Card #", "Icon", "தமிழ்", "English", "Roadmap", "Picked #1", "Picked #2", "Picked #3",
             "In top 3", "Points (3·2·1)", "Called useless", "Rank"]
    tw = [7, 6, 30, 30, 9, 9, 9, 9, 8, 10, 9, 7]
    for i, (lab, w) in enumerate(zip(tcols, tw)):
        c = cs.cell(row=1, column=t0 + i, value=lab)
        c.font = f(True, "FFFFFF")
        c.fill = PatternFill("solid", fgColor="B8860B")
        c.alignment = Alignment(wrap_text=True, horizontal="center", vertical="center")
        c.border = BORDER
        cs.column_dimensions[L(t0 + i)].width = w
    cs.column_dimensions["H"].width = 3
    rngB = f'$A$2:$A${last_cs},"<>",$B$2:$B${last_cs}'
    for i, (num, icon, ta, en, feat) in enumerate(C.FEATURE_CARDS):
        r = 2 + i
        body(cs, r, t0, num, bold=True, align=CENTER)
        body(cs, r, t0 + 1, icon, align=CENTER)
        body(cs, r, t0 + 2, ta, tamil=True)
        body(cs, r, t0 + 3, en)
        body(cs, r, t0 + 4, feat, align=CENTER)
        N = f"{L(t0)}{r}"
        for k, col in enumerate("CDE"):
            body(cs, r, t0 + 5 + k, f'=COUNTIFS({rngB},"<>No",${col}$2:${col}${last_cs},{N})', align=CENTER)
        body(cs, r, t0 + 8, f"=SUM({L(t0 + 5)}{r}:{L(t0 + 7)}{r})", align=CENTER, bold=True)
        body(cs, r, t0 + 9, f"=3*{L(t0 + 5)}{r}+2*{L(t0 + 6)}{r}+{L(t0 + 7)}{r}", align=CENTER, bold=True)
        body(cs, r, t0 + 10, f'=COUNTIFS({rngB},"<>No",$F$2:$F${last_cs},{N})', align=CENTER)
        pts = f"{L(t0 + 9)}{r}"
        body(cs, r, t0 + 11, f"=IF(SUM(${L(t0 + 9)}$2:${L(t0 + 9)}$11)=0,\"-\",RANK({pts},${L(t0 + 9)}$2:${L(t0 + 9)}$11))", align=CENTER)
    cs.conditional_formatting.add(f"{L(t0 + 9)}2:{L(t0 + 9)}11", ColorScaleRule(start_type="min", start_color="FFFFFF", end_type="max", end_color="F4B400"))
    cs.cell(row=13, column=t0, value="Points: 1st pick = 3, 2nd = 2, 3rd = 1. Rows with an Interview ID count unless Include = No.").font = f(italic=True, color="555555")
    cs.freeze_panes = "A2"

    # ---------------- Observations
    ob = wb.create_sheet("Observations")
    ocols = ["Interview ID", "Include? (blank = yes)"] + [o[0] for o in C.OBSERVATIONS]
    header(ob, 1, ocols, [10, 10] + [14] * (len(C.OBSERVATIONS) - 1) + [40])
    ob.row_dimensions[1].height = 48
    exo = ["EX-01", "No", "Tamil", "Shirt pocket", "Yes", "Partly", "Digital", "Yes", "Yes", 8, "High", "Yes",
           "Wipes hands on lungi before touching phone"]
    for ci, v in enumerate(exo, 1):
        c = body(ob, 2, ci, v, fill="FFFDE7", align=CENTER if ci < len(exo) else WRAP)
        c.font = f(False, "777777", 10, italic=True)
    last_ob = 2 + nrows
    for r in range(3, last_ob + 1):
        for ci in range(1, len(ocols) + 1):
            c = ob.cell(row=r, column=ci)
            c.border = BORDER
            c.font = f(color=INPUT_BLUE)
            c.alignment = CENTER if ci < len(ocols) else WRAP
    dv_list(ob, ["Yes", "No"], f"B2:B{last_ob}")
    for i, (lab, opts) in enumerate(C.OBSERVATIONS):
        colL = L(3 + i)
        if opts:
            dv_list(ob, opts, f"{colL}2:{colL}{last_ob}")
    ob.freeze_panes = "C2"

    # ---------------- Summary
    sm = wb.create_sheet("Summary")
    title(sm, "Summary", "Updates automatically from Interview Log, Card Sort and Observations (rows with an Interview ID, unless Include = No).")
    sm.column_dimensions["A"].width = 46
    sm.column_dimensions["B"].width = 14
    sm.column_dimensions["C"].width = 12
    sm.column_dimensions["D"].width = 60
    sm.column_dimensions["E"].width = 16
    ILr = f"'Interview Log'!$A$2:$A${last_il},\"<>\",'Interview Log'!$B$2:$B${last_il}"

    def ilcol(qid):
        cl = L(coded_col[qid])
        return f"'Interview Log'!${cl}$2:${cl}${last_il}"

    OBr = f"Observations!$A$2:$A${last_ob},\"<>\",Observations!$B$2:$B${last_ob}"
    CSr = f"'Card Sort'!$A$2:$A${last_cs},\"<>\",'Card Sort'!$B$2:$B${last_cs}"
    header(sm, 4, ["Measure", "Value", "Based on"], None)
    rows = []

    def pct_il(label, qid, values):
        crit = "+".join(f'COUNTIFS({ILr},"<>No",{ilcol(qid)},"{v}")' for v in values)
        return (label, f'=IF($B$5=0,"-",({crit})/$B$5)', "0%", f"Interview Log · {qid}")

    rows.append(("Interviews included", f'=COUNTIFS({ILr},"<>No")', "0", "Interview Log"))
    rows.append(("Card sorts included", f'=COUNTIFS({CSr},"<>No")', "0", "Card Sort"))
    rows.append(("Observation sheets included", f'=COUNTIFS({OBr},"<>No")', "0", "Observations"))
    obs_lang = f"Observations!$C$2:$C${last_ob}"
    obs_screen = f"Observations!${L(3 + 9)}$2:${L(3 + 9)}${last_ob}"
    rows.append(("Phone UI in Tamil", f'=IF($B$7=0,"-",COUNTIFS({OBr},"<>No",{obs_lang},"Tamil")/$B$7)', "0%", "Observations"))
    rows.append(pct_il("Prefer voice messages", "A5", ["Voice"]))
    rows.append(pct_il("Keep some written / phone records", "B5", ["Notebook", "Phone"]))
    rows.append(pct_il("Mind customers seeing the screen", "C4", ["Yes, minds"]))
    rows.append(("Customers can see owner's screen (observed)",
                 f'=IF($B$7=0,"-",(COUNTIFS({OBr},"<>No",{obs_screen},"Yes")+COUNTIFS({OBr},"<>No",{obs_screen},"Sometimes"))/$B$7)', "0%", "Observations"))
    rows.append(("Average UPI share of takings",
                 f'=IFERROR(AVERAGEIFS({ilcol("E1")},{ILr},"<>No"),"-")', "0%", "Interview Log · E1"))
    rows.append(pct_il("Give credit (kadan) to customers", "E2", ["Yes"]))
    rows.append(pct_il("Supply hotels / fixed-rate regulars", "E3", ["Yes"]))
    rows.append(pct_il("Don't know daily profit", "E4", ["Doesn't know"]))
    rows.append(pct_il("Can log sales during rush: Yes", "G1", ["Yes"]))
    rows.append(pct_il("Can log sales during rush: Sometimes", "G1", ["Sometimes"]))
    rows.append(pct_il("Can log sales during rush: No", "G1", ["No"]))
    rows.append(pct_il("Family helps with accounts", "G3", ["Yes"]))
    rows.append(pct_il("Worried about data on phone", "I1", ["Worried", "A little"]))
    rows.append(pct_il("Would pay ₹50–100 / month: Yes", "I2", ["Yes"]))
    rows.append(pct_il("Would pay ₹50–100 / month: Maybe", "I2", ["Maybe"]))
    pts = f"'Card Sort'!$R$2:$R$11"
    names = f"'Card Sort'!$L$2:$L$11"
    top3 = f"'Card Sort'!$Q$2:$Q$11"
    rows.append(("Top card (most points)", f'=IF(SUM({pts})=0,"-",INDEX({names},MATCH(MAX({pts}),{pts},0)))', "@", "Card Sort"))
    rows.append(("Credit book card in owner's top 3", f'=IF($B$6=0,"-",\'Card Sort\'!$Q$3/$B$6)', "0%", "Card Sort · card 2"))
    key_row = {}
    for i, (lab, fm, nf, src) in enumerate(rows):
        r = 5 + i
        body(sm, r, 1, lab, bold=i < 3)
        body(sm, r, 2, fm, fmt=nf, align=CENTER, bold=True)
        body(sm, r, 3, src)
        key_row[lab] = r
    sm.column_dimensions["C"].width = 24
    metric_for = {
        "no_rush": key_row["Can log sales during rush: No"],
        "credit": key_row["Credit book card in owner's top 3"],
        "mind_screen": key_row["Mind customers seeing the screen"],
        "voice": key_row["Prefer voice messages"],
        "upi": key_row["Average UPI share of takings"],
        "family": key_row["Family helps with accounts"],
        "hotels": key_row["Supply hotels / fixed-rate regulars"],
    }
    r0 = 5 + len(rows) + 2
    sm.cell(row=r0 - 1, column=1, value="Decision rules → copy 'Triggered?' into the Roadmap workbook").font = f(True, NAVY, 12)
    for i, h in enumerate(["Decision rule", "Signal", "Threshold", "Then change the roadmap…", "Triggered?"], 1):
        c = sm.cell(row=r0, column=i, value=h)
        c.font = f(True, "FFFFFF")
        c.fill = PatternFill("solid", fgColor=NAVY)
        c.border = BORDER
    for i, (cond, key, thr, act) in enumerate(C.DECISIONS):
        r = r0 + 1 + i
        body(sm, r, 1, f"{i + 1}. {cond}", bold=True)
        body(sm, r, 2, f"=B{metric_for[key]}", fmt="0%", align=CENTER)
        body(sm, r, 3, thr, fmt="0%", align=CENTER, color=INPUT_BLUE)
        body(sm, r, 4, act)
        body(sm, r, 5, f'=IF(ISNUMBER(B{r}),IF(B{r}>=C{r},"YES – act","No"),"-")', align=CENTER, bold=True)
    end = r0 + len(C.DECISIONS)
    sm.conditional_formatting.add(f"E{r0 + 1}:E{end}", CellIsRule(operator="equal", formula=['"YES – act"'],
                                  fill=PatternFill("solid", fgColor="FFCDD2"), font=Font(name=FONT, bold=True, color="B71C1C")))
    sm.cell(row=end + 2, column=1, value="Thresholds (blue) are team judgement calls, not research standards; adjust them before the interviews start.").font = f(italic=True, color="555555")

    for ws in wb.worksheets:
        ws.sheet_view.showGridLines = False
        ws.sheet_properties.tabColor = {"Guide": NAVY, "Interview Log": "2E7D32", "Summary": "C2571A",
                                        "Card Sort": "B8860B"}.get(ws.title, "90A4AE")
    path = os.path.join(OUT, "03_Research", "Questionnaire", "Profitsh-Questionnaire.xlsx")
    wb.save(path)
    return path


if __name__ == "__main__":
    print(build_roadmap())
    print(build_questionnaire())
