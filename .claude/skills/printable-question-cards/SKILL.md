---
name: printable-question-cards
description: Turn a survey or interview question set into printable A4 question cards (cut-out, four per page, colour-coded sections, must-ask/if-time priority badges, optional picture cards for the respondent) plus a matching answer sheet, as PDFs. Also helps draft the questions. Use when the user wants cards to carry to meetings, interviews or field visits, or a printable questionnaire or answer sheet.
---

# Printable question cards

Builds two PDFs from one JSON file:

- **Cards PDF**: A4, four cards per page with dashed cut lines. Includes a cover, a section legend, a short-route card (the must-ask cards in order), an optional observation checklist, optional guide cards, one card per question, an optional closing card, and optional picture cards for the respondent to pick from.
- **Answer sheet PDF**: one row per question with room to write (and circle-able options where given), plus an observations block. Print one per respondent.

## Rules

1. **All content comes from the JSON file.** Never type titles, wording, names, colours or question IDs into the script. This skill must not carry one project's content into another. Don't copy content from earlier projects into a new file.
2. **Start from `templates/example-content.json`** (in this skill's folder). Copy it into the project and replace every value. Keep the schema, not the example text.
3. **Languages:** `primary` is the text read aloud to the respondent; `secondary` is a second line (for example the interviewer's own language, or a translation). Set `font` to a font that covers the primary script. Run the preflight (step 2) before rendering.
4. **Translations are not done by this skill.** If the primary language is not the user's working language, write the wording into the JSON and tell the user a native speaker must check it before printing.
5. **Where to save:** follow the project's own location rules (for example an artifact-location rule in `CLAUDE.md`). Keep filled answer sheets and other private data out of any shared repository. Give the user the full path of each file.

## Steps

1. **Draft the content** (skip if the user supplies questions). Ask the user for: who is being interviewed, what decisions the answers will feed, how long the visit can last, and the language. Then draft:
   - **Sections** of 3–6 questions, each with a rough time. Order them from easy and personal to sensitive (money, trust, price last).
   - **Questions that ask about the last real event** ("Tell me about the last time…") rather than opinions ("Would you use…?"). One idea per question.
   - **Priorities:** about half `must`, so the must-ask cards make a visit of about 5 minutes. Show the user the must-ask list for approval.
   - **Notes** for the interviewer (what to listen for), `observe: true` for things to look at rather than ask, and `options` for answers that will be counted later.
   - **Picture cards** only if you need the respondent to rank or choose among ideas (a "pick your top 3" exercise).
   - **Guide cards** for timing, how to ask, what to bring, and closing lines.
2. **Save as `content.json`, then check the setup:**
   ```bash
   python3 <skill-folder>/scripts/build_cards.py content.json --check
   ```
   It reports a missing Node or Playwright, a missing font, and any problems in the content file. If Playwright is installed globally, prefix the commands with `NODE_PATH=$(npm root -g)`. If Chromium isn't found, set `CHROMIUM_PATH` to it. Don't run `playwright install` where a browser already exists.
3. **Render:**
   ```bash
   python3 <skill-folder>/scripts/build_cards.py content.json --out <output-folder> [--keep-html]
   ```
   `<skill-folder>` is the folder containing this file, wherever the skill is installed (project `.claude/skills/printable-question-cards/` or personal `~/.claude/skills/printable-question-cards/`).
4. **Check the output:**
   - Page count: `python3 -c "from pypdf import PdfReader; print(len(PdfReader('<file>').pages))"`. Cards pages should equal `ceil(cards / 4)`, plus picture cards on fresh pages.
   - Rasterize a few pages: `pdftoppm -r 80 -png -f 1 -l 3 <file>`, then look at them. Check the script renders (no empty boxes), no text is clipped, and badges and bands are intact.
5. **Deliver** the PDFs. Print at **100% scale, not fit-to-page**, on thick card (about 250–300 gsm), and laminate if the cards will get wet or handled a lot.

## JSON schema

| Key | Required | Notes |
|---|---|---|
| `title` | yes | Cover and footers. |
| `sections[]` | yes | `id`, `title`; optional `secondary`, `minutes`, `color` (hex). |
| `questions[]` | yes | `id` (unique), `section` (a section id), `primary`; optional `priority` (`must` or `optional`, default optional), `secondary`, `short` (label for the answer sheet; defaults to `primary`), `note`, `observe` (bool), `ref` (free-text tag shown in the footer), `options[]` (answers to circle on the sheet), `answer_hint`. |
| `observations[]` | no | Strings, or `{label, options[]}`. |
| `guide[]` | no | `title`, `items[]`, optional `color`. |
| `picture_cards[]` | no | `number`, `icon` (emoji or short text), `primary`, optional `secondary`. |
| `closing[]` | no | Strings, or `{primary, secondary}`. |
| `priority_labels` | no | Per priority: a string, or `{label, secondary}` for a second-language line on the badge. |
| `cover_note`, `subtitle`, `subtitle_primary`, `cover_icon`, `interviewer_footer` | no | Text on the cover and on interviewer cards. |
| `font`, `secondary_font`, `picture_card_color`, `file_slug` | no | Styling and output file names. |

## Limits

- Layout is tuned for A4 and roughly 20–50 questions. With more than about 60, split into two card sets.
- A `primary` line over about 140 characters triggers a warning because it may overflow a card.
- Emoji need the Noto Color Emoji font. Without it, use short text for `icon`.
- Page and cut-line geometry is fixed (four cards per A4); other paper sizes aren't supported.
