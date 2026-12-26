# Testing

## Automated (Node, no dependencies)

```bash
npm test            # node tests/logic.test.js
```

Actual result on 2026-12-24: **16 tests passed, 0 failed.**

Coverage:
- Sentiment: positive/negative/mixed, negation ("not good"), Roman Urdu keywords, urgency + suggested tone.
- Topic detection (staff & service, etc.).
- Reply generation: 5★ and 1★ in English, 5★/2★ in Roman Urdu, name/business personalisation, contact line, and assertions that replies never offer discounts/gifts or ask to change/remove a review.
- De-escalation playbook: urgency step + "never offer money" rule.
- Review requests: WhatsApp/Email/SMS formats, SMS ≤320 chars, review-link insertion, timing advice, ethics note, never asks only for 5 stars, validation errors (missing business, bad URL).
- Review validation, import (pipe lines / CSV with quoted commas / JSON / error lines), analytics on sample data (average, distribution, urgent, response rate), CSV export escaping.

## Smoke checks performed

- `node --check` on `js/app.js` and `js/logic.js` — syntax OK.
- Cross-checked all 44 element IDs referenced in `js/app.js` exist in `index.html` — none missing.
- Served locally (`python3 -m http.server`) and verified HTTP 200 for `/`, `js/logic.js`, and `css/styles.css`.
- Verified the ethical-guardrails banner text is present in `index.html`.

## Manual checklist (browser)

1. Open `index.html` → Load sample data → dashboard shows 6 reviews, ~3.3★, 2 urgent.
2. Filter "Urgent" → Bilal (2★) and Maryam (1★). Analyse & reply on Maryam → negative, high urgency, apologetic tone preselected.
3. Generate replies in English, then Roman Urdu → copy one, save one to library.
4. Review-request generator: business + link, WhatsApp, same-evening → two messages + timing/ethics notes; try an invalid link to see validation.
5. Import `Test | 5 | Great clean place` → appears at top. Export JSON/CSV.
6. Toggle dark theme, reload → theme, reviews, and library persist (localStorage). Resize to mobile width → single column.
