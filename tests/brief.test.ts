import { describe, it, expect, afterEach, vi } from "vitest";
import { buildBrief, classify, splitSentences, toMarkdown, MAX_ITEMS } from "../lib/brief";
import { validatePicks, briefFromPicks, claudeBrief, buildPrompt } from "../lib/llm";
import { brands } from "../fixtures/brands";
import { evaluate } from "../eval/metrics";
import { POST } from "../app/api/brief/route";

const src = (text: string, title = "Page") => ({ title, text });
const allSources = (b: (typeof brands)[number]) => b.sources.map((s) => src(s.sentences.map(([, t]) => t).join(" "), s.title));

describe("sentence splitting", () => {
  it("keeps abbreviations and decimals inside a sentence", () => {
    expect(splitSentences("Dr. Lee founded Acme Inc. in 2010. It has a 4.8 rating! Ask us.")).toEqual([
      "Dr. Lee founded Acme Inc. in 2010.", "It has a 4.8 rating!", "Ask us.",
    ]);
  });
  it("numbers sentences from S1.1 per source", () => {
    const brief = buildBrief("Acme", [src("One here. Two here."), src("Three here.")]);
    expect(brief.sentences.map((x) => x.id)).toEqual(["S1.1", "S1.2", "S2.1"]);
  });
  it("returns nothing for blank text", () => { expect(splitSentences("   \n ")).toEqual([]); });
});

describe("classifier", () => {
  it("puts calls to action and fine print in no section", () => {
    expect(classify("Sign up for our newsletter.").label).toBe("none");
    expect(classify("Rates are subject to change.").label).toBe("none");
    expect(classify("Free shipping on orders over $40.").label).toBe("none");
    expect(classify("The weather was nice on the day we visited.").label).toBe("none");
  });
  it("recognizes each section", () => {
    expect(classify("Acme is a bakery that bakes everything by hand.", "Acme").label).toBe("positioning");
    expect(classify("Made for runners who train before work.").label).toBe("audience");
    expect(classify("We offer bread, pastries, and catering.").label).toBe("offerings");
    expect(classify("More than 2,000 customers rate us 4.9 stars.").label).toBe("proof");
  });
});

describe("brief", () => {
  it("only ever quotes sentences word for word from the cited source", () => {
    for (const b of brands) {
      const sources = allSources(b);
      const brief = buildBrief(b.brand, sources);
      for (const sec of brief.sections) for (const it of sec.items) {
        const i = Number(it.cite.slice(1).split(".")[0]) - 1;
        expect(sources[i].text.includes(it.text)).toBe(true);
        expect(brief.sentences.find((s) => s.id === it.cite)?.text).toBe(it.text);
      }
    }
  });
  it("says a section is missing instead of filling it", () => {
    const brief = buildBrief("Acme", [src("Acme is a bakery in town. We offer bread and cakes. Made for early risers who want fresh bread.")]);
    const proof = brief.sections.find((s) => s.key === "proof")!;
    expect(proof.missing).toBe(true);
    expect(proof.items).toHaveLength(0);
    expect(brief.warnings.some((w) => w.includes("Proof points"))).toBe(true);
    expect(toMarkdown(brief)).toContain("Not found in the sources. Ask the client.");
  });
  it("drops near-duplicate lines and caps each section", () => {
    const line = "More than 5,000 customers rate us 4.9 stars.";
    const many = Array.from({ length: 8 }, (_, i) => `We won ${i + 1} awards and ${i + 10},000 customers rated us in ${2010 + i}.`).join(" ");
    const dup = buildBrief("Acme", [src(line), src(line)]).sections.find((s) => s.key === "proof")!;
    expect(dup.items.map((x) => x.text)).toEqual([line]);
    const capped = buildBrief("Acme", [src(many)]).sections.find((s) => s.key === "proof")!;
    expect(capped.items).toHaveLength(MAX_ITEMS);
  });
  it("warns about empty and thin sources", () => {
    const brief = buildBrief("Acme", [src("", "Blank"), src("Acme is a bakery.", "Short")]);
    expect(brief.warnings.some((w) => w.includes("Blank") && w.includes("empty"))).toBe(true);
    expect(brief.warnings.some((w) => w.includes("Short") && w.includes("only 1 sentence"))).toBe(true);
  });
  it("voice notes cite real sentences", () => {
    const brief = buildBrief(brands[0].brand, allSources(brands[0]));
    const ids = new Set(brief.sentences.map((s) => s.id));
    for (const v of brief.voice) for (const c of v.cites) expect(ids.has(c)).toBe(true);
  });
});

describe("eval", () => {
  it("held-out test brands: beats the keyword baseline and never quotes loosely", () => {
    const r = evaluate("test");
    expect(r.ours.macroF1).toBeGreaterThanOrEqual(0.9);
    expect(r.ours.macroF1 - r.baseline.macroF1).toBeGreaterThanOrEqual(0.3);
    expect(r.brief.unverbatim).toBe(0);
    expect(r.splitErrors).toBe(0);
  });
});

describe("Claude mode guardrails", () => {
  const brand = brands[0];
  const sources = allSources(brand);
  const ids = new Set(buildBrief(brand.brand, sources).sentences.map((s) => s.id));

  it("keeps valid picks and drops made-up IDs, unknown sections, repeats, and overflow", () => {
    const raw = '```json\n{"positioning":["S1.1","S9.9"],"audience":["S1.3","S1.3"],"vibes":["S1.2"],"proof":["S3.1","S3.2","S3.3","S1.4","S1.6"],"offerings":"S2.1"}\n```';
    const r = validatePicks(raw, ids);
    expect(r.picks.positioning).toEqual(["S1.1"]);
    expect(r.picks.audience).toEqual(["S1.3"]);
    expect(r.picks.proof).toHaveLength(MAX_ITEMS);
    expect(r.picks.offerings).toEqual([]);
    expect(r.dropped.length).toBe(5);
  });
  it("throws on a reply that is not JSON", () => { expect(() => validatePicks("Sure! Here is the brief.", ids)).toThrow(); });
  it("builds the brief from real sentence text only", () => {
    const brief = briefFromPicks(brand.brand, sources, validatePicks('{"positioning":["S1.1"],"audience":[],"offerings":[],"proof":[]}', ids));
    expect(brief.sections[0].items[0].text).toBe(brief.sentences.find((s) => s.id === "S1.1")!.text);
    expect(brief.sections.find((s) => s.key === "proof")!.missing).toBe(true);
  });
  it("lists every sentence ID in the prompt", () => {
    const sents = buildBrief(brand.brand, sources).sentences;
    const p = buildPrompt(brand.brand, sents);
    for (const s of sents) expect(p).toContain(`${s.id}: ${s.text}`);
  });
  it("calls the API and reports dropped picks", async () => {
    const fake = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ content: [{ type: "text", text: '{"positioning":["S1.1","S7.7"],"audience":[],"offerings":[],"proof":[]}' }] }) }));
    const brief = await claudeBrief(brand.brand, sources, "test-key", fake);
    expect(fake).toHaveBeenCalledOnce();
    expect(brief.warnings.some((w) => w.includes("Dropped 1 invalid model pick"))).toBe(true);
  });
});

describe("API route", () => {
  afterEach(() => { delete process.env.ANTHROPIC_API_KEY; vi.unstubAllGlobals(); });
  const req = (body: unknown) => new Request("http://x/api/brief", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

  it("returns a brief", async () => {
    const res = await POST(req({ brand: "Acme", sources: [{ title: "About", text: "Acme is a bakery. We offer bread." }] }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.mode).toBe("rules");
    expect(data.brief.sections).toHaveLength(4);
  });
  it("rejects no sources and bad JSON", async () => {
    expect((await POST(req({ brand: "Acme", sources: [{ text: "  " }] }))).status).toBe(400);
    expect((await POST(req("not json"))).status).toBe(400);
  });
  it("falls back to rules, with a warning, when Claude mode has no key or fails", async () => {
    let data = await (await POST(req({ mode: "claude", sources: [{ text: "Acme is a bakery." }] }))).json();
    expect(data.mode).toBe("rules");
    expect(data.brief.warnings[0]).toContain("no API key");
    process.env.ANTHROPIC_API_KEY = "k";
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 529, json: async () => ({}) })));
    data = await (await POST(req({ mode: "claude", sources: [{ text: "Acme is a bakery." }] }))).json();
    expect(data.mode).toBe("rules");
    expect(data.brief.warnings[0]).toContain("529");
  });
});
