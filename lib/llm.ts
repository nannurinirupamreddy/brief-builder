// Optional Claude mode. The model never writes brief text: it only picks sentence IDs
// for each section. Its picks are validated against the real sentences, so a made-up
// ID, a wrong section name, or invented text simply gets dropped and counted.
import {
  Brief, BriefSection, SECTION_ORDER, SECTION_TITLES, MAX_ITEMS, SectionKey, SourceInput,
  buildBrief,
} from "./brief";

export const DEFAULT_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5";

export function buildPrompt(brand: string, sentences: { id: string; text: string }[]): string {
  return [
    `You are helping a brand strategist summarize public pages about "${brand}".`,
    `Below are sentences from those pages, each with an ID.`,
    `For each section, pick up to ${MAX_ITEMS} sentence IDs that best support it, best first.`,
    `Sections: positioning (what they say they are), audience (who it is for), offerings (what they sell or do), proof (numbers, awards, ratings).`,
    `Use only IDs from the list. Do not write any other text. If nothing fits a section, return an empty list.`,
    `Reply with JSON only, shaped like {"positioning":["S1.2"],"audience":[],"offerings":[],"proof":[]}.`,
    ``,
    ...sentences.map((s) => `${s.id}: ${s.text}`),
  ].join("\n");
}

export interface PickResult { picks: Record<SectionKey, string[]>; dropped: string[] }

/** Parse and check the model's reply. Throws only if it is not JSON at all. */
export function validatePicks(raw: string, knownIds: Set<string>): PickResult {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
  const parsed = JSON.parse(cleaned) as Record<string, unknown>;
  const picks = { positioning: [], audience: [], offerings: [], proof: [] } as Record<SectionKey, string[]>;
  const dropped: string[] = [];
  const used = new Set<string>();
  for (const [key, value] of Object.entries(parsed)) {
    if (!(SECTION_ORDER as string[]).includes(key)) { dropped.push(`unknown section "${key}"`); continue; }
    if (!Array.isArray(value)) { dropped.push(`section "${key}" is not a list`); continue; }
    for (const id of value) {
      if (typeof id !== "string" || !knownIds.has(id)) { dropped.push(`unknown sentence ${JSON.stringify(id)}`); continue; }
      if (used.has(id)) { dropped.push(`${id} used twice`); continue; }
      if (picks[key as SectionKey].length >= MAX_ITEMS) { dropped.push(`${id} over the ${MAX_ITEMS}-item limit`); continue; }
      picks[key as SectionKey].push(id); used.add(id);
    }
  }
  return { picks, dropped };
}

export function briefFromPicks(brand: string, sources: SourceInput[], result: PickResult): Brief {
  const base = buildBrief(brand, sources); // same sentences, IDs, voice notes and source warnings
  const byId = new Map(base.sentences.map((s) => [s.id, s.text]));
  const sections: BriefSection[] = SECTION_ORDER.map((key) => {
    const items = result.picks[key].map((id, i) => ({ text: byId.get(id)!, cite: id, score: MAX_ITEMS - i }));
    return { key, title: SECTION_TITLES[key], items, missing: items.length === 0 };
  });
  const warnings = base.warnings.filter((w) => !w.startsWith("No evidence"));
  for (const sec of sections) if (sec.missing) warnings.push(`No evidence for "${sec.title}" in these sources. Ask the client rather than guessing.`);
  if (result.dropped.length) warnings.push(`Dropped ${result.dropped.length} invalid model pick${result.dropped.length === 1 ? "" : "s"}: ${result.dropped.slice(0, 3).join("; ")}.`);
  return { ...base, sections, warnings };
}

type FetchLike = (url: string, init: RequestInit) => Promise<{ ok: boolean; status: number; json(): Promise<any> }>;

export async function claudeBrief(brand: string, sources: SourceInput[], apiKey: string, fetchImpl: FetchLike = fetch as FetchLike): Promise<Brief> {
  const base = buildBrief(brand, sources);
  const res = await fetchImpl("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      max_tokens: 600,
      messages: [{ role: "user", content: buildPrompt(brand, base.sentences) }],
    }),
  });
  if (!res.ok) throw new Error(`Claude API returned ${res.status}`);
  const data = await res.json();
  const text = (data?.content ?? []).filter((c: any) => c?.type === "text").map((c: any) => c.text).join("");
  return briefFromPicks(brand, sources, validatePicks(text, new Set(base.sentences.map((s) => s.id))));
}
