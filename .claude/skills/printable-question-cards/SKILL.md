---
name: printable-question-cards
description: Turn a survey or interview question set into printable A4 question cards (cut-out, four per page, colour-coded sections, must-ask/if-time priority badges, optional picture cards for the respondent) plus a matching answer sheet, as PDFs. Use when the user wants cards to carry to meetings, interviews or field visits, or a printable questionnaire or answer sheet.
---

# Printable question cards

Builds two PDFs from one JSON file:

- **Cards PDF**: A4, four cards per page with dashed cut lines. Includes a cover, a section legend, a short-route card, an observation checklist, guide cards, one card per question, an optional closing card, and optional picture cards for the respondent to pick from.
- **Answer sheet PDF**: one row per question with room to write, plus an observations block. Print one per respondent.

## Rules

1. **All content comes from the JSON file.** Never type titles, wording, names, colours or question IDs into the script. Projects differ, and this skill must not carry one project's content into another.
2. **Start from `templates/example-content.json`** and copy it into the project. Replace every value. Keep the schema, not the example text.
3. **Languages:** `primary` text is the language the respondent hears; `secondary` is for the interviewer. Set `font` to a font that covers the primary script (for example `Noto Sans Tamil` for Tamil, `Noto Sans Devanagari` for Hindi). Check the font is installed (`fc-list | grep -i "<name>"`) before rendering, or the glyphs come out as boxes.
4. **Priorities:** every question gets `"priority": "must"` or `"optional"`. Must-ask cards are listed on the short-route card in the order given.
5. **Wording is not translated by this skill.** If a translation is needed, write it into the JSON and ask a native speaker to check it first. Say so in the reply.
6. **Save the outputs in the project's folder for them**, following the project's own location rules (for example a `CLAUDE.md` artifact rule). Give the user the full path of each file.

## Steps

1. Copy `templates/example-content.json` to the working folder as `content.json` and fill it in. Keep `"file_slug"` short and lowercase.
2. Validate and render:
   ```bash
   python3 scripts/build_cards.py content.json --out <output-folder> [--keep-html]
   ```
   The script checks IDs, sections and required fields, and stops with a list of problems if any are missing.
3. Check the result:
   - Page count: `python3 -c "from pypdf import PdfReader; print(len(PdfReader('<file>').pages))"`. Cards should be `ceil(cards / 4)` pages.
   - Look at a few pages as images: `pdftoppm -r 80 -png -f 1 -l 2 <file>`. Check that Tamil or other scripts render, text fits its box, and badges and bands aren't clipped.
4. Send the PDFs to the user. Print at **100% scale, not fit-to-page**, on thick card (about 250–300 gsm). Laminating helps where the cards get wet.

## Requirements

- Python 3.8+ (standard library only).
- Node.js with the `playwright` package and a Chromium browser. If Chromium is not found, set `CHROMIUM_PATH` to its binary. Do not run `playwright install` in a sandbox that already has a browser; point `CHROMIUM_PATH` at it instead.
- `pypdf` and `pdftoppm` (poppler) only for the checks in step 3.

## JSON schema (summary)

| Key | Required | Notes |
|---|---|---|
| `title` | yes | Shown on cover and footers. |
| `sections[]` | yes | `id`, `title`, optional `secondary`, `minutes`, `color`. |
| `questions[]` | yes | `id` (unique), `section` (must match a section id), `primary` (required), `priority` (`must`/`optional`), `secondary`, `short`, `note`, `observe` (bool), `ref`, `options[]` (circle-able answers on the sheet), `answer_hint`. |
| `observations[]` | no | Items for the observation checklist. |
| `guide[]` | no | Interviewer guide cards: `title`, `items[]`, `color`. |
| `picture_cards[]` | no | `number`, `icon` (emoji or short text), `primary`, `secondary`. |
| `closing[]` | no | Closing lines. |
| `cover_note`, `subtitle`, `subtitle_primary` | no | Cover text. |
| `font`, `secondary_font`, `picture_card_color`, `priority_labels`, `file_slug` | no | Styling and output naming. |

## Limits

- Layout is tuned for A4 and about 35 questions in total. With more than about 60 questions, consider splitting into two card sets.
- Long question text (over about 20 words) shrinks the layout: shorten it or move detail to `secondary`.
- Emoji icons depend on the Noto Color Emoji font. Check they render on the first run.
