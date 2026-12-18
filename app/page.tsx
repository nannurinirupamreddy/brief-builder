"use client";
import { useState } from "react";
import type { Brief } from "../lib/brief";
import { toMarkdown } from "../lib/brief";
import { example } from "../fixtures/example";

type Src = { title: string; url: string; text: string };
const blank = (): Src => ({ title: "", url: "", text: "" });

export default function Page() {
  const [brand, setBrand] = useState("");
  const [sources, setSources] = useState<Src[]>([blank()]);
  const [brief, setBrief] = useState<Brief | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const update = (i: number, k: keyof Src, v: string) => setSources((s) => s.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  async function generate() {
    setBusy(true); setError(""); setOpen(null); setCopied(false);
    try {
      const res = await fetch("/api/brief", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ brand, sources }) });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Something went wrong."); setBrief(null); }
      else setBrief(data.brief);
    } catch { setError("Could not reach the server."); }
    setBusy(false);
  }

  const sentence = (id: string) => brief?.sentences.find((s) => s.id === id)?.text;
  const sourceOf = (id: string) => brief?.sources[Number(id.slice(1).split(".")[0]) - 1];
  const Cite = ({ id }: { id: string }) => (
    <button className="cite" aria-label={`Show source ${id}`} onClick={() => setOpen(open === id ? null : id)}>{id}</button>
  );

  return (
    <main>
      <section>
        <h1>Brief Builder</h1>
        <p className="sub">Paste text from a brand&apos;s public pages. You get a one-page brief where every line is quoted from your sources, with a citation.</p>
        <label htmlFor="brand">Brand name</label>
        <input id="brand" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Ember Home Energy" />
        {sources.map((s, i) => (
          <div className="source" key={i} data-testid="source">
            <label htmlFor={`t${i}`}>Source {i + 1} title</label>
            <input id={`t${i}`} value={s.title} onChange={(e) => update(i, "title", e.target.value)} placeholder="About page" />
            <label htmlFor={`u${i}`}>Link (optional)</label>
            <input id={`u${i}`} value={s.url} onChange={(e) => update(i, "url", e.target.value)} placeholder="https://" />
            <label htmlFor={`x${i}`}>Page text</label>
            <textarea id={`x${i}`} value={s.text} onChange={(e) => update(i, "text", e.target.value)} placeholder="Paste the page text here" />
            {sources.length > 1 && <div className="row"><button onClick={() => setSources((x) => x.filter((_, j) => j !== i))}>Remove source</button></div>}
          </div>
        ))}
        <div className="row">
          <button onClick={() => setSources((x) => [...x, blank()])} disabled={sources.length >= 10}>Add source</button>
          <button onClick={() => { setBrand(example.brand); setSources(example.sources.map((s) => ({ ...s }))); }}>Load example</button>
          <button className="primary" onClick={generate} disabled={busy}>{busy ? "Building..." : "Build brief"}</button>
        </div>
        {error && <p className="warn" role="alert">{error}</p>}
      </section>

      <section>
        {!brief ? <p className="empty">Your brief will appear here.</p> : (
          <div className="brief" data-testid="brief">
            <h1>{brief.brand || "Brand"} brief</h1>
            {brief.warnings.map((w, i) => <p className="warn" key={i}>{w}</p>)}
            {brief.sections.map((sec) => (
              <div key={sec.key}>
                <h2>{sec.title}</h2>
                {sec.missing ? <p className="missing">Not found in the sources. Ask the client.</p> : (
                  <ul>{sec.items.map((it) => (
                    <li key={it.cite}>{it.text}<Cite id={it.cite} />
                      {open === it.cite && <div className="quote">From {sourceOf(it.cite)?.title || "source"}{sourceOf(it.cite)?.url ? ` (${sourceOf(it.cite)?.url})` : ""}: &ldquo;{sentence(it.cite)}&rdquo;</div>}
                    </li>))}
                  </ul>)}
              </div>
            ))}
            <h2>How they sound</h2>
            <ul>{brief.voice.map((v, i) => <li key={i}>{v.text}{v.cites.map((c) => <Cite key={c} id={c} />)}
              {v.cites.includes(open || "") && <div className="quote">&ldquo;{sentence(open!)}&rdquo;</div>}</li>)}</ul>
            <div className="row">
              <button onClick={async () => { await navigator.clipboard.writeText(toMarkdown(brief)); setCopied(true); }}>{copied ? "Copied" : "Copy as text"}</button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
