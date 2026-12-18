// Extractive brief builder: every line in the brief is a sentence copied word for word
// from a source the user pasted, with its citation. Nothing is generated, so nothing
// can be made up. Sections with no evidence are reported as missing, not filled in.

export type SectionKey = "positioning" | "audience" | "offerings" | "proof";
export type Label = SectionKey | "none";

export interface SourceInput { title: string; url?: string; text: string }
export interface Sentence { id: string; sourceIndex: number; text: string }
export interface BriefItem { text: string; cite: string; score: number }
export interface BriefSection { key: SectionKey; title: string; items: BriefItem[]; missing: boolean }
export interface VoiceNote { text: string; cites: string[] }
export interface Brief {
  brand: string;
  sources: { id: string; title: string; url?: string }[];
  sections: BriefSection[];
  voice: VoiceNote[];
  warnings: string[];
  sentences: Sentence[];
}

export const SECTION_TITLES: Record<SectionKey, string> = {
  positioning: "What they say they are",
  audience: "Who it's for",
  offerings: "What they offer",
  proof: "Proof points",
};
export const SECTION_ORDER: SectionKey[] = ["positioning", "audience", "offerings", "proof"];
export const MAX_ITEMS = 4;

const ABBREVIATIONS = ["Mr.", "Mrs.", "Ms.", "Dr.", "St.", "Inc.", "Co.", "Ltd.", "e.g.", "i.e.", "U.S.", "vs.", "No."];

/** Split text into sentences, keeping common abbreviations intact. */
export function splitSentences(text: string): string[] {
  let t = text.replace(/\s+/g, " ").trim();
  if (!t) return [];
  ABBREVIATIONS.forEach((a, i) => { t = t.split(a).join(a.replace(/\./g, `\u0000${i}`)); });
  const parts = t.split(/(?<=[.!?])\s+(?=["“(]?[A-Z0-9$])/);
  return parts
    .map((p) => p.replace(/\u0000\d+/g, "."))
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

export function toSentences(sources: SourceInput[]): Sentence[] {
  const out: Sentence[] = [];
  sources.forEach((s, i) => {
    splitSentences(s.text).forEach((text, j) => out.push({ id: `S${i + 1}.${j + 1}`, sourceIndex: i, text }));
  });
  return out;
}

const words = (s: string) => s.toLowerCase().match(/[a-z0-9']+/g) ?? [];

// Boilerplate that belongs in no section: calls to action, navigation, legal fine print.
const CTA = /^(skip|sign up|sign in|log in|add to|start your|book|download|see|view|read|watch|share|leave|call|find|get your|request|compare|learn more|subscribe|shop|contact)\b/i;
const FINE_PRINT = /\b(subject to change|member fdic|terms (and|&) conditions|privacy policy|cookies?|sold separately|vary by|returns are accepted|run true to|no credit card required|free shipping on|for media inquiries|as a pdf)\b/i;

const PEOPLE = "(people|customers|users|members|students|teachers|parents|families|kids|children|teams|businesses|business owners|owners|homeowners|homebuyers|renters|landlords|riders|drivers|patients|adults|seniors|freelancers|agencies|schools|districts|nonprofits|cafes|offices|brewers|developers|designers|creators|travelers|shoppers|readers|clients|employees|companies|startups|organizations)";

type Rule = [RegExp, number];
const RULES: Record<SectionKey, Rule[]> = {
  proof: [
    [/\d{1,3}(,\d{3})+/, 2],
    [/\d+(\.\d+)?\s?%/, 2],
    [/\b\d+(\.\d+)?\s(million|billion|thousand)\b/i, 2],
    [/\b(percent)\b/i, 2],
    [/\b(award|awards|rated|rating|named|certified|certification|scored|won|ranked|recommend)\b/i, 2.5],
    [/\b(reduced|cut|raised|increased|grew|saved|saving|average)\b.*\d/i, 2],
    [/\bsince (19|20)\d\d\b/i, 1.5],
    [/\b(more than|over|nearly|about) \$?\d/i, 1.5],
    [/\b(ninety|eighty|seventy|sixty|fifty)\b/i, 1],
    [/\d/, 0.5],
  ],
  positioning: [
    [/^[A-Z][\w&' ]{1,40} (is|are) (a|an|the)\b/, 2.5],
    [/\b(our mission|our goal|our purpose|we believe|we think|we exist|we started|our vision)\b/i, 2.5],
    [/\b(makes|builds|focused on|dedicated to|committed to)\b/i, 1],
  ],
  audience: [
    [/\b(made|built|designed|created|sized) for\b/i, 2.5],
    [/\b(we serve|we care for|we work with|we roast for|for people who|for anyone who)\b/i, 2.5],
    [new RegExp(`^(?:[A-Z][a-z]+ )?${PEOPLE}\\b`, "i"), 2],
    [new RegExp(`\\b${PEOPLE}\\b.*\\bwho\\b`, "i"), 1.5],
    [new RegExp(`\\bfor ${PEOPLE}\\b`, "i"), 1],
  ],
  offerings: [
    [/\b(we offer|we provide|we sell|we design|we also sell|offers|provides|includes?|including|comes with|ships with|choose from|lineup|the range covers|services include|plans? (range|include)|subscription|integrations?|financing|trade in|works on)\b/i, 2],
    [/\b(products?|services?|plans?|features?|blends?|accounts?|loans?|systems?)\b/i, 0.5],
  ],
};

export interface Scored { label: Label; scores: Record<SectionKey, number> }

/** Score a sentence for each section; pick the best one, or "none" below the bar. */
export function classify(sentence: string, brand = ""): Scored {
  const scores = { positioning: 0, audience: 0, offerings: 0, proof: 0 } as Record<SectionKey, number>;
  const trimmed = sentence.trim();
  if (CTA.test(trimmed) && words(trimmed).length <= 9) return { label: "none", scores };
  if (FINE_PRINT.test(trimmed)) return { label: "none", scores };
  for (const key of SECTION_ORDER) for (const [re, w] of RULES[key]) if (re.test(trimmed)) scores[key] += w;
  if (brand && trimmed.toLowerCase().startsWith(brand.toLowerCase()) && /\b(is|are|makes|builds|helps|creates)\b/i.test(trimmed)) scores.positioning += 0.5;
  // Ties go to the earlier key in this order: proof is the most specific signal.
  const order: SectionKey[] = ["proof", "positioning", "audience", "offerings"];
  let best: SectionKey = order[0];
  for (const k of order) if (scores[k] > scores[best]) best = k;
  return { label: scores[best] >= 1.5 ? best : "none", scores };
}

function jaccard(a: string, b: string): number {
  const A = new Set(words(a)), B = new Set(words(b));
  let inter = 0; A.forEach((w) => { if (B.has(w)) inter++; });
  return inter / (A.size + B.size - inter || 1);
}

/** Describe how the brand writes, from counts, with example sentences as evidence. */
export function voiceNotes(sentences: Sentence[]): VoiceNote[] {
  if (sentences.length === 0) return [];
  const notes: VoiceNote[] = [];
  const withYou = sentences.filter((s) => /\byou(r|rs)?\b/i.test(s.text));
  const withWe = sentences.filter((s) => /\b(we|our|us)\b/i.test(s.text));
  const avg = sentences.reduce((n, s) => n + words(s.text).length, 0) / sentences.length;
  const pct = (n: number) => Math.round((100 * n) / sentences.length);
  if (withWe.length >= withYou.length) {
    notes.push({ text: `Speaks as "we": ${pct(withWe.length)}% of sentences use we/our, ${pct(withYou.length)}% address the reader as "you".`, cites: withWe.slice(0, 2).map((s) => s.id) });
  } else {
    notes.push({ text: `Talks to the reader: ${pct(withYou.length)}% of sentences use "you", ${pct(withWe.length)}% use we/our.`, cites: withYou.slice(0, 2).map((s) => s.id) });
  }
  notes.push({ text: `Average sentence is ${avg.toFixed(1)} words (${avg <= 14 ? "short and plain" : "longer and more detailed"}).`, cites: [] });
  const numeric = sentences.filter((s) => classify(s.text).scores.proof >= 2);
  if (numeric.length) notes.push({ text: `Leans on numbers: ${numeric.length} of ${sentences.length} sentences carry a statistic, rating, or award.`, cites: numeric.slice(0, 2).map((s) => s.id) });
  return notes;
}

export function buildBrief(brand: string, sources: SourceInput[]): Brief {
  const warnings: string[] = [];
  const sentences = toSentences(sources);
  sources.forEach((s, i) => {
    const n = sentences.filter((x) => x.sourceIndex === i).length;
    if (n === 0) warnings.push(`Source ${i + 1} ("${s.title || "untitled"}") is empty.`);
    else if (n < 3) warnings.push(`Source ${i + 1} ("${s.title || "untitled"}") has only ${n} sentence${n === 1 ? "" : "s"}; the brief may be thin.`);
  });
  const buckets: Record<SectionKey, BriefItem[]> = { positioning: [], audience: [], offerings: [], proof: [] };
  for (const s of sentences) {
    const { label, scores } = classify(s.text, brand);
    if (label !== "none") buckets[label].push({ text: s.text, cite: s.id, score: scores[label] });
  }
  const sections: BriefSection[] = SECTION_ORDER.map((key) => {
    const picked: BriefItem[] = [];
    for (const item of [...buckets[key]].sort((a, b) => b.score - a.score)) {
      if (picked.length >= MAX_ITEMS) break;
      if (picked.some((p) => jaccard(p.text, item.text) > 0.6)) continue;
      picked.push(item);
    }
    return { key, title: SECTION_TITLES[key], items: picked, missing: picked.length === 0 };
  });
  for (const sec of sections) if (sec.missing) warnings.push(`No evidence for "${sec.title}" in these sources. Ask the client rather than guessing.`);
  return {
    brand,
    sources: sources.map((s, i) => ({ id: `S${i + 1}`, title: s.title, url: s.url })),
    sections,
    voice: voiceNotes(sentences),
    warnings,
    sentences,
  };
}

/** Plain-text version a strategist can paste into a deck or email. */
export function toMarkdown(b: Brief): string {
  const lines = [`# ${b.brand || "Brand"} brief`, ""];
  for (const sec of b.sections) {
    lines.push(`## ${sec.title}`);
    if (sec.missing) lines.push("- Not found in the sources. Ask the client.");
    for (const it of sec.items) lines.push(`- ${it.text} [${it.cite}]`);
    lines.push("");
  }
  lines.push("## How they sound");
  for (const v of b.voice) lines.push(`- ${v.text}${v.cites.length ? ` [${v.cites.join(", ")}]` : ""}`);
  lines.push("", "## Sources");
  for (const s of b.sources) lines.push(`- ${s.id}: ${s.title}${s.url ? ` (${s.url})` : ""}`);
  return lines.join("\n");
}
