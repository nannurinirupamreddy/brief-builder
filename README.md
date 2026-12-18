# Brief Builder

A small Next.js app for brand strategists. Paste text from a brand's public pages (About, Products, Press) and get a one-page brief:

- **What they say they are**, **Who it's for**, **What they offer**, **Proof points**, and **How they sound**
- Every line is a sentence copied word for word from a source you pasted, with a citation like `S2.3` (source 2, sentence 3). Click it to see where it came from.
- If the pages say nothing about a section, the brief says **"Not found in the sources. Ask the client."** instead of filling the gap.
- **Copy as text** gives you a version to paste into a deck or an email.

![Brief Builder](docs/screenshot.png)

## Why it only quotes

A brief that a strategist takes into a client meeting cannot contain a made-up statistic. So the default mode never writes text. A rule-based picker sorts each sentence into a section and quotes the best ones. The optional Claude mode is held to the same rule: the model only returns sentence IDs per section, and every pick is checked against the real sentences. Unknown IDs, unknown sections, repeats, and anything past 4 items per section are dropped, and the brief says how many were dropped.

## Results

The eval uses 8 fictional brands I wrote, 3 pages each, 118 sentences, each hand-labeled with the section it belongs in (or none, for things like "Add to cart."). The rules were tuned on the 4 dev brands only. The 4 test brands were scored once, after the rules were frozen.

| Held-out test brands (57 sentences) | Rules | Keyword baseline |
|---|---|---|
| Macro-F1 over the 4 sections | **96.7%** | 29.5% |
| Accuracy (including "none") | 96.5% | 49.1% |
| Brief lines in the right section | 97.6% (41 of 42) | |
| Brief lines not copied word for word | **0** | |
| Sections filled | 16 of 16 | |

The baseline puts any sentence with a digit in Proof, "mission" in Positioning, "offer" in Offerings, and "for" in Audience.

The 2 test misses: "Riders over 6 feet tall can order an extended frame." went to Proof (the number 6 outweighed the audience cue), and "Our crews finish most installs in one day." had no number, so it was not seen as a proof point.

**Read these numbers with care.** I wrote both the sample pages and the labels, and the pages are cleaner than real websites, which have menus, cookie banners, and long marketing paragraphs. The dev/test split guards against tuning to the test set, not against my own bias. Real pages would score lower. Claude mode has only been tested with a mocked API, not against the real model.

Reproduce: `npm run eval` (add `-- -v` to print every miss).

## Tests

- **19 Vitest tests**: sentence splitting, each section, fine print and calls to action, word-for-word citations on every fixture brand, missing-section reporting, near-duplicate removal, the 4-item cap, source warnings, every Claude-mode guardrail, the API route (bad input, fallback when there is no key or the API fails), and an eval gate (test macro-F1 at least 90% and at least 30 points over the baseline).
- To check the tests themselves, I planted 15 bugs one at a time (removing the fine-print filter, the dedupe, the cap, the ID check, the fallback warning, off-by-one citation IDs, and others). The first run caught 12. I added tests for the 3 it missed, and now all 15 are caught.
- **10 browser checks** (`e2e/e2e.mjs`, Playwright with Chrome): load the example, build a brief, see all 5 sections, click a citation and confirm the quote matches the line, a source with no numbers shows "Not found" for Proof, and empty input shows an error.

CI runs the type check, tests, eval, and build on every push.

## Run it

Requires Node.js 22.

```bash
npm install
npm run dev            # http://localhost:3000, click "Load example"
npm test               # 19 tests
npm run eval
npm run build && npm start   # then: node e2e/e2e.mjs http://localhost:3000
```

Claude mode is optional: set `ANTHROPIC_API_KEY` on the server and send `"mode": "claude"` to `POST /api/brief`. Without a key it falls back to the rules and says so in the brief.

## What's next

- **Test it with real users.** [docs/uat.md](docs/uat.md) is a plan to run with 3 non-engineers. It has not been run yet.
- Score it on real brand pages with menus and banners, which will expose the splitter and the boilerplate filter.
- Measure Claude mode against the rules on the same labeled set once there is an API key.
