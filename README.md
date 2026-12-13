# Eighty Quarters

Lead one of 20 countries through 20 years of AI (2027 to 2046), a quarter at a time. Each country has nine income groups with their own headcount and happiness. Keep all six promises by the end and you've found the happy path.

- **Preview:** `python3 -m http.server 8791`, then open http://localhost:8791
- No build step and no server. Host the folder anywhere that serves static files.

| File | What's in it |
|---|---|
| `data.js` | Starting facts for each country, with sources. Estimates are marked |
| `news.js` | Headlines, company updates and decisions. Add your own here; `IDEAS` holds the ready-made ones players can pick |
| `engine.js` | The economy and happiness model |
| `wire.js` | Picks each quarter's news and applies it |
| `app.js`, `style.css` | The screen |
| `tools/balance.js` | Plays hundreds of games with different strategies: `node tools/balance.js` |

Run the balance tool after changing `engine.js` or `news.js`. Doing nothing should never reach the happy path, random choices rarely, and a sensible fixed plan about a third of the time.

Live at https://junkerfamily.github.io/eighty-quarters/ (GitHub Pages, branch main). Push to main to update it.
