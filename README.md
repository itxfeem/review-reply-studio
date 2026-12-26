# ⭐ Review Reply Studio

An offline, single-page web app that helps small businesses reply to customer reviews well, ask for honest reviews ethically, and track their rating — in **English and Roman Urdu**. Built for local businesses in Lahore (cafés, salons, clinics, shops, repair services) where Google Maps reviews decide who gets the next customer.

**Live demo:** open `index.html` in any browser, or deploy free with GitHub Pages (Settings → Pages → deploy from branch). No build step, no server, no account.

## ⚖️ Ethics first — no fake reviews, ever

This tool exists to earn reviews honestly:

- It helps you **reply to real reviews** and **politely ask real customers** for honest feedback.
- It never generates fake reviews, never asks only for 5 stars, and its templates never offer money, discounts, or gifts in exchange for a review or for changing one.
- Buying/incentivising reviews violates Google policy and can get a business listing penalised or removed. The guardrails are shown in the app UI, in the request generator, and in the de-escalation playbook.

## Why reviews are a top SMB automation

For local businesses, reviews are local SEO: replying to every review and steadily earning honest new ones are among the strongest Google Maps visibility signals, and most owners either reply late, reply defensively to negative reviews, or never ask happy customers at all. This studio automates the *drafting and tracking* — the owner still personalises and posts.

## Features

- **Add / paste / import reviews** — single form, or bulk import as `Name | 5 | text` lines, CSV (`name,stars,date,source,text`), or JSON, with per-line error reporting.
- **Sentiment + topic detection** — keyword analysis in English and Roman Urdu (`acha`, `kharab`, `mehenga`, `saaf`…) with negation handling ("not good"), themes (staff, price, wait, cleanliness, food quality, delivery, booking, parking), urgency, and a suggested tone.
- **Star-aware reply generator** — 5★ thanks + gentle recommendation ask, 4★ thanks + improvement, 3★ mixed-feedback probing, 1–2★ apology + move offline. Three tones (warm / professional / apologetic), English or Roman Urdu, personalised with customer and business name, optional contact line for unhappy customers.
- **Negative-review de-escalation playbook** — reply within 24h, thank first, never argue, name the issue, move offline, fix the root cause, report fake/abusive reviews via the platform.
- **Review-request generator** — WhatsApp / SMS (length-capped) / email (with subject) templates in English or Roman Urdu, your Google review link, and timing guidance (immediately / same evening / next day / after resolution).
- **Rating analytics dashboard** — average rating, star distribution bars, response rate, unanswered + urgent counts, positive/negative split, most-mentioned themes.
- **Response library** — save any generated reply/request, copy with one click, delete.
- **Export** reviews as JSON or CSV; sample data included to explore instantly.
- **Private & offline** — vanilla HTML/CSS/JS, everything in `localStorage`, no network calls. Responsive, light/dark theme, keyboard-accessible with visible focus and ARIA labels.

## How to use

1. Load sample data or import your real Google reviews.
2. Click **Analyse & reply** on a review — check sentiment/themes, pick tone + language, generate, personalise one detail, copy, post it on Google.
3. Mark it responded; watch response rate and urgent count on the dashboard.
4. After each happy visit, generate a WhatsApp review request and send it the same evening.

## Tech

Vanilla JavaScript, no dependencies. Pure logic in `js/logic.js` (shared by browser and Node tests), UI in `js/app.js`, styles in `css/styles.css`.

## Tests

```bash
npm test        # or: node tests/logic.test.js
```

16 Node tests cover sentiment (incl. negation and Roman Urdu), topic detection, star-aware replies in both languages, the no-incentives rule, request templates per channel, validation, import formats, analytics, and CSV escaping. See [TESTING.md](TESTING.md).

## Roadmap ideas

- Google Business Profile API sync (official API only) to pull reviews automatically.
- Reply reminders for unanswered reviews older than 24 hours.
- Monthly rating trend chart.

## Author

Built by **Faheem** — developer in Lahore, Pakistan, building AI automation for small businesses.

## License

MIT — see [LICENSE](LICENSE).
