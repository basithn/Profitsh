# Profitsh – Folder map

`docs/` mirrors the owner's PC folder **`Profitsh/`**. A file at `docs/<path>` here belongs at `Profitsh/<path>` on the PC.

```
Profitsh/
├── 01_Strategy/            Vision, business model, pricing, pitch decks
├── 02_Product/
│   ├── Roadmap/            Roadmap workbook + roadmap doc
│   ├── Specs/              One spec per feature (e.g. F29_End-of-day-reconcile.md)
│   └── Design/             Wireframes, mockups, fish photos, icons
├── 03_Research/
│   ├── Questionnaire/      Questionnaire workbook + doc
│   │   └── Print/          Printable cards and answer sheets
│   ├── Interviews/         PC ONLY: one folder per shop, e.g. 2026-12-08_Kasimedu_S01
│   └── Findings/           Summaries and insights from interviews
├── 04_Pilot/               Pilot shop list, feedback, usage metrics
├── 05_Marketing/           WhatsApp rate-card designs, flyers, Tamil content
├── 06_Releases/            APKs and release notes
├── 07_Admin/               PC ONLY: finance, legal, registrations, receipts
└── 99_Archive/             Old versions you want to keep
```

| Current file | Folder |
|---|---|
| `Profitsh-Roadmap.xlsx`, `product-roadmap.md` | `02_Product/Roadmap/` |
| `Profitsh-Questionnaire.xlsx`, `shop-owner-questionnaire.md` | `03_Research/Questionnaire/` |
| `Questionnaire-Cards.pdf`, `Questionnaire-Answer-Sheet.pdf` | `03_Research/Questionnaire/Print/` |

**Conventions**
- Dated files and folders start with `YYYY-MM-DD` so they sort in order.
- Keep one current version of each file; move superseded ones to `99_Archive/` instead of making `_final_v2` copies.
- **PC ONLY** folders hold personal or private data (shop owners' names, phone numbers, recordings, filled answer sheets, money matters). Never commit them to this repo.
- `docs/_build/` holds the scripts that generate the workbooks and PDFs. It exists only in the repo and has no PC folder.
- App source code stays in the repo (`src/`, `App.tsx` …), not in the PC folder.
