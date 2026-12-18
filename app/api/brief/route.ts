import { buildBrief, SourceInput } from "../../../lib/brief";
import { claudeBrief } from "../../../lib/llm";

export const MAX_SOURCES = 10;
export const MAX_CHARS = 20000;

export async function POST(req: Request): Promise<Response> {
  let body: any;
  try { body = await req.json(); } catch { return Response.json({ error: "Body must be JSON." }, { status: 400 }); }
  const brand = typeof body?.brand === "string" ? body.brand.trim().slice(0, 100) : "";
  const raw = Array.isArray(body?.sources) ? body.sources : [];
  const sources: SourceInput[] = raw
    .filter((s: any) => s && typeof s.text === "string" && s.text.trim())
    .slice(0, MAX_SOURCES)
    .map((s: any) => ({
      title: typeof s.title === "string" ? s.title.slice(0, 120) : "",
      url: typeof s.url === "string" ? s.url.slice(0, 300) : undefined,
      text: s.text.slice(0, MAX_CHARS),
    }));
  if (sources.length === 0) return Response.json({ error: "Paste at least one source." }, { status: 400 });

  if (body?.mode === "claude") {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) {
      const brief = buildBrief(brand, sources);
      brief.warnings.unshift("Claude mode is off (no API key on the server), so this brief uses the rule-based picker.");
      return Response.json({ brief, mode: "rules" });
    }
    try {
      return Response.json({ brief: await claudeBrief(brand, sources, key), mode: "claude" });
    } catch (e) {
      const brief = buildBrief(brand, sources);
      brief.warnings.unshift(`Claude mode failed (${(e as Error).message}), so this brief uses the rule-based picker.`);
      return Response.json({ brief, mode: "rules" });
    }
  }
  return Response.json({ brief: buildBrief(brand, sources), mode: "rules" });
}
