// Browser check against a running server: node e2e/e2e.mjs http://localhost:3100
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = process.argv[2] || "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1100 } });
let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; console.log("ok -", msg); };

await page.goto(base);
await page.getByRole("button", { name: "Load example" }).click();
ok((await page.getByTestId("source").count()) === 3, "example loads 3 sources");
await page.getByRole("button", { name: "Build brief" }).click();
const brief = page.getByTestId("brief");
await brief.waitFor();
for (const h of ["What they say they are", "Who it's for", "What they offer", "Proof points", "How they sound"])
  ok(await brief.getByRole("heading", { name: h }).isVisible(), `brief shows "${h}"`);
const cite = brief.locator("button.cite").first();
const id = await cite.textContent();
await cite.click();
const quote = brief.locator(".quote").first();
ok(await quote.isVisible(), `clicking ${id} shows the quoted source`);
const li = (await brief.locator("li").first().innerText());
ok(li.includes((await quote.innerText()).split("“")[1].replace("”", "").trim()), "the quote matches the brief line word for word");
await page.screenshot({ path: "docs/screenshot.png", fullPage: true });

// A source with no numbers: the brief must say proof is missing, not invent one.
await page.reload();
await page.getByLabel("Brand name").fill("Acme Bakery");
await page.getByLabel("Page text").fill("Acme Bakery is a neighborhood bakery. We offer bread, pastries, and cakes. Made for early risers who want fresh bread.");
await page.getByRole("button", { name: "Build brief" }).click();
await brief.waitFor();
ok(await brief.getByText("Not found in the sources. Ask the client.").isVisible(), "missing proof is flagged, not filled in");

// Empty input shows an error instead of a blank brief.
await page.reload();
await page.getByRole("button", { name: "Build brief" }).click();
ok((await page.locator("p[role=alert]").innerText()).includes("Paste at least one source"), "empty input shows a clear error");

await browser.close();
console.log(`${checks} browser checks passed`);
