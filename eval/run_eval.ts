import { evaluate } from "./metrics";
const verbose = process.argv.includes("-v");
const pct = (x: number) => (100 * x).toFixed(1) + "%";
for (const split of ["dev", "test"] as const) {
  if (split === "test" && process.argv.includes("--dev-only")) continue;
  const r = evaluate(split);
  console.log(`\n== ${split} (${r.ours.n} sentences) ==`);
  console.log(`section labels   ours: acc ${pct(r.ours.accuracy)}  macro-F1 ${pct(r.ours.macroF1)}   baseline: acc ${pct(r.baseline.accuracy)}  macro-F1 ${pct(r.baseline.macroF1)}`);
  for (const [k, v] of Object.entries(r.ours.perLabel)) console.log(`  ${k.padEnd(12)} P ${pct(v.p)}  R ${pct(v.r)}  F1 ${pct(v.f1)}`);
  console.log(`brief items: ${r.brief.items}, in the right section ${pct(r.brief.precision)}, sections filled ${r.brief.sectionsFilled}/${r.brief.sectionsTotal}, not verbatim ${r.brief.unverbatim}, split errors ${r.splitErrors}`);
  if (verbose) r.misses.forEach((m) => console.log("  miss " + m));
}
