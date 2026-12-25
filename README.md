# LinkLens 🔎

**Paste a suspicious message. See *why* it looks risky — before you tap anything.**

LinkLens is a free, offline-first scam-message checker built for students and families.
Scam messages reuse the same tricks — lookalike domains (`paypa1`, `g00gle`), brand names buried
in subdomains, shortened links, raw IP addresses, urgency and threats, prize lures, and requests
for one-time codes, passwords, seed phrases, gift cards, or "unlock" payments. LinkLens spots
those signals and explains each one in plain language, so checking a message also teaches you
what to spot next time.

## Why

- **Private by design** — everything runs on your device. No account, no upload, no tracking.
- **Works anywhere** — a single static page; fine on a cheap phone and with no connection
  once loaded.
- **Teaches, not just scores** — every flag says what the trick is and what to do next.
- **Shareable report** — one tap copies a plain-language report you can send to family
  before they act on a message.

## Try it

Open `index.html` in any browser, paste a message (or tap a sample), and press
**Check message**. You get a 0–100 risk score, the signals found, and concrete next steps.

## How it works

`logic.js` is a pure, dependency-free heuristics engine (no network calls):

- URL extraction and host analysis: IP hosts, punycode, shorteners, risky TLDs,
  subdomain stuffing, `@` destination hiding, plain http.
- Brand-lookalike detection: deconfusing substitutions (`0→o`, `1→l`, `rn→m`, …) plus
  Levenshtein distance against well-known brand names, and brand-in-subdomain checks.
- Message-pattern rules in English and Indonesian: OTP/seed-phrase/password requests,
  urgency and account threats, prize and guaranteed-profit lures, unlock payments,
  gift cards, secrecy pressure, sideloaded `.apk`/`.exe` pushes, wallet "validation".

`app.js` is the small UI layer; `styles.css` is hand-written responsive CSS.

## Tests

```bash
node test.js   # 16 tests, no dependencies
```

## Honest limits

LinkLens is a warning aid, not a guarantee. A low score never proves a message is safe,
and new scam wording can slip past pattern rules. Always verify through the official app
or by typing the official address yourself.

## Built with

Vanilla HTML/CSS/JavaScript. AI assistance (Muse) was used during GenHacks 2026 to help
design and write the code and documentation, as allowed by the event rules when listed.

## License

MIT — see `LICENSE`.
