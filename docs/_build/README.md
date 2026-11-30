# Regenerating the docs

All text lives in `content.py`. After editing it (e.g. Tamil corrections):

```bash
python3 docs/_build/build_xlsx.py     # Profitsh-Roadmap.xlsx, Profitsh-Questionnaire.xlsx
python3 docs/_build/build_cards.py    # Questionnaire-Cards.pdf, Questionnaire-Answer-Sheet.pdf
```

Needs Python `openpyxl`, Node `playwright` with Chromium, and a Tamil font (e.g. Noto Sans Tamil).
The markdown docs (`product-roadmap.md`, `shop-owner-questionnaire.md`) are written by hand; keep them in step.
