/**
 * For each word in the quote bank, lists the real English words that are only a letter or two away
 * ("torches"/"touches"). The marker treats those as the wrong word, not as a spelling slip.
 */
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { QUOTES } from "../src/content/quotes";
import { allowedSlips, distance, tokens } from "../src/lib/marking";

const lists = createRequire(import.meta.url)("wordlist-english") as Record<string, string[]>;
const common = new Set(
  ["english/10", "english/20", "english/35", "english/40", "english/50", "english/british/10", "english/british/20", "english/british/35"]
    .flatMap((k) => lists[k] ?? [])
    .map((w) => w.toLowerCase().replace(/[^a-z]/g, "")),
);
const out: Record<string, string[]> = {};
for (const w of new Set(QUOTES.flatMap((q) => [q.quote, ...q.alsoAccept].flatMap(tokens)))) {
  const slips = allowedSlips(w);
  if (slips) out[w] = [...common].filter((c) => c !== w && distance(c, w) <= slips).sort();
}
writeFileSync(new URL("../src/content/near-words.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(", "));
