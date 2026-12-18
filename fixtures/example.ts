// A fictional brand for the "Load example" button.
import { brands } from "./brands";
const ember = brands.find((b) => b.brand === "Ember Home Energy")!;
export const example = {
  brand: ember.brand,
  sources: ember.sources.map((s) => ({ title: s.title, url: s.url, text: s.sentences.map(([, t]) => t).join(" ") })),
};
