import type { Quote } from "../content/quotes";
import near from "../content/near-words.json";

const nearWords = near as Record<string, string[]>;
/** Sound-alikes that are a spelling slip rather than a different word choice. */
const SOUNDS_LIKE: Record<string, string[]> = { sea: ["see"], peace: ["piece"], o: ["oh"], fortunes: ["fortunes"], pair: ["pear"] };

export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’‘`´]/g, "")
    .replace(/starcross/g, "star cross")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

/** Edit distance, counting a swap of neighbouring letters as one. */
export function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

export function allowedSlips(word: string): number {
  return word.length < 4 ? 0 : word.length < 6 ? 1 : 2;
}

type WordMatch = "exact" | "slip" | "no";
export function matchWord(typed: string, target: string): WordMatch {
  if (typed === target) return "exact";
  if (SOUNDS_LIKE[target]?.includes(typed)) return "slip";
  const slips = allowedSlips(target);
  if (!slips || distance(typed, target) > slips || nearWords[target]?.includes(typed)) return "no";
  return "slip";
}

export interface WordingResult {
  correct: boolean;
  /** Spelling slips that were forgiven. */
  slips: { typed: string; target: string }[];
  /** Target words the student missed or got wrong. */
  missed: string[];
}

function compare(typed: string[], target: string[]): WordingResult & { score: number } {
  // Longest common subsequence, so one missing word doesn't mark everything after it as wrong.
  const n = typed.length;
  const m = target.length;
  const L = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      L[i][j] = matchWord(typed[i], target[j]) !== "no" ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const slips: WordingResult["slips"] = [];
  const missed: string[] = [];
  let i = 0;
  let j = 0;
  while (j < m) {
    const match = i < n ? matchWord(typed[i], target[j]) : "no";
    if (match !== "no") {
      if (match === "slip") slips.push({ typed: typed[i], target: target[j] });
      i++;
      j++;
    } else if (i < n && L[i + 1][j] >= L[i][j + 1]) i++;
    else missed.push(target[j++]);
  }
  return { correct: n === m && L[0][0] === m, slips, missed, score: L[0][0] - Math.abs(n - m) };
}

export function markWording(answer: string, accepted: string[]): WordingResult {
  const typed = tokens(answer);
  const results = accepted.map((a) => compare(typed, tokens(a)));
  const best = results.find((r) => r.correct && !r.slips.length) ?? results.find((r) => r.correct) ?? results.reduce((a, b) => (b.score > a.score ? b : a));
  return { correct: best.correct, slips: best.slips, missed: best.missed };
}

const CHARACTERS: Record<string, string[]> = {
  "The Chorus": ["chorus"],
  Romeo: ["romeo"],
  Juliet: ["juliet"],
  Mercutio: ["mercutio"],
  Tybalt: ["tybalt"],
  "Friar Laurence": ["friar", "laurence", "lawrence"],
  Benvolio: ["benvolio"],
  Nurse: ["nurse"],
  Paris: ["paris"],
  Prince: ["prince", "escalus"],
  Capulet: ["capulet"],
  Montague: ["montague"],
};

export function markSpeaker(answer: string, q: Quote): boolean {
  const words = tokens(answer).filter((w) => !["the", "by", "said", "says", "its", "it", "is"].includes(w));
  const aliases = q.speakerAliases.map((a) => tokens(a).join(" "));
  const text = words.join(" ");
  if (aliases.some((a) => a === text || (a.length >= 5 && distance(a, text) <= 2))) return true;
  // A longer answer ("Romeo, after he kills...") counts if the right character is the first and only speaker named.
  const named = Object.entries(CHARACTERS).filter(([, keys]) => words.some((w) => keys.some((k) => w === k || (k.length > 5 && distance(w, k) <= 1))));
  return named.length === 1 && named[0][0] === q.speaker;
}

const KNOWN_TECHNIQUES = [
  "metaphor", "simile", "personification", "hyperbole", "alliteration", "foreshadowing", "repetition", "curse", "proverb",
  "aphorism", "rhetorical question", "oxymoron", "onomatopoeia", "contrast", "juxtaposition", "irony", "imagery", "antithesis", "sibilance",
];

/** "ask" means the bank can't settle it: another technique may still be defensible. */
export function markTechnique(answer: string, q: Quote): "correct" | "wrong" | "ask" {
  const words = tokens(answer);
  const has = (term: string) => {
    const t = tokens(term);
    return words.some((_, i) =>
      t.every((w, k) => {
        const typed = words[i + k];
        return typed !== undefined && (typed === w || typed === `${w}s` || (w.length > 5 && distance(typed, w) <= 2));
      }),
    );
  };
  if (!words.length) return "wrong";
  if (KNOWN_TECHNIQUES.filter(has).length > 2) return "wrong"; // listing everything isn't knowing it
  if (words.includes("not")) return "ask";
  return q.techniqueAliases.some(has) ? "correct" : "ask";
}
