import { brands, Label } from "../fixtures/brands";
import { buildBrief, classify, toSentences, SECTION_ORDER, SectionKey } from "../lib/brief";

/** Naive baseline: one obvious keyword per section. */
export function baseline(s: string): Label {
  if (/\d/.test(s)) return "proof";
  if (/\bmission\b/i.test(s)) return "positioning";
  if (/\boffer/i.test(s)) return "offerings";
  if (/\bfor\b/i.test(s)) return "audience";
  return "none";
}

export interface Result { accuracy: number; macroF1: number; perLabel: Record<SectionKey, { p: number; r: number; f1: number }>; n: number }

function score(pairs: [Label, Label][]): Result {
  const perLabel = {} as Result["perLabel"];
  let f1sum = 0;
  for (const k of SECTION_ORDER) {
    const tp = pairs.filter(([g, p]) => g === k && p === k).length;
    const fp = pairs.filter(([g, p]) => g !== k && p === k).length;
    const fn = pairs.filter(([g, p]) => g === k && p !== k).length;
    const p = tp + fp ? tp / (tp + fp) : 0, r = tp + fn ? tp / (tp + fn) : 0;
    const f1 = p + r ? (2 * p * r) / (p + r) : 0;
    perLabel[k] = { p, r, f1 }; f1sum += f1;
  }
  const acc = pairs.filter(([g, p]) => g === p).length / pairs.length;
  return { accuracy: acc, macroF1: f1sum / SECTION_ORDER.length, perLabel, n: pairs.length };
}

export function evaluate(split: "dev" | "test") {
  const ours: [Label, Label][] = [], base: [Label, Label][] = [];
  let briefItems = 0, briefCorrect = 0, sectionsFilled = 0, sectionsTotal = 0, splitErrors = 0, unverbatim = 0;
  const misses: string[] = [];
  for (const b of brands.filter((x) => x.split === split)) {
    const sources = b.sources.map((s) => ({ title: s.title, url: s.url, text: s.sentences.map(([, t]) => t).join(" ") }));
    const gold = new Map<string, Label>();
    b.sources.forEach((s) => s.sentences.forEach(([l, t]) => gold.set(t, l)));
    const sents = toSentences(sources);
    if (sents.length !== gold.size) splitErrors += Math.abs(sents.length - gold.size);
    for (const s of sents) {
      const g = gold.get(s.text);
      if (!g) { splitErrors++; continue; }
      const p = classify(s.text, b.brand).label;
      ours.push([g, p]); base.push([g, baseline(s.text)]);
      if (g !== p) misses.push(`[${b.brand}] gold=${g} got=${p}: ${s.text}`);
    }
    const brief = buildBrief(b.brand, sources);
    for (const sec of brief.sections) {
      sectionsTotal++; if (!sec.missing) sectionsFilled++;
      for (const it of sec.items) {
        briefItems++;
        if (gold.get(it.text) === sec.key) briefCorrect++;
        const src = sources[Number(it.cite.slice(1).split(".")[0]) - 1];
        if (!src || !src.text.includes(it.text)) unverbatim++;
      }
    }
  }
  return {
    ours: score(ours), baseline: score(base),
    brief: { items: briefItems, precision: briefCorrect / briefItems, sectionsFilled, sectionsTotal, unverbatim },
    splitErrors, misses,
  };
}
