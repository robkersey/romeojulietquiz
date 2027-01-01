import type { Quote } from "../content/quotes";

export const SESSION_LENGTH = 10;
export const MASTERY_DAYS = 3;
export const LAYERS = ["W", "S", "T", "E"] as const;
export type Layer = (typeof LAYERS)[number];
export const LAYER_NAMES: Record<Layer, string> = { W: "Wording", S: "Speaker", T: "Technique", E: "Effect" };

export interface Progress {
  quote_id: string;
  level: number;
  mastery_days: number;
  last_mastery_date: string | null;
  mastered: boolean;
  mastered_on: string | null;
  next_review: string | null;
  gap_days: number | null;
  went_down: boolean;
}
/** clean: right with no hint or retry. assisted: right after a hint or retry. */
export type Outcome = "clean" | "assisted" | "wrong";

export const newProgress = (quote_id: string): Progress => ({
  quote_id, level: 1, mastery_days: 0, last_mastery_date: null, mastered: false, mastered_on: null, next_review: null, gap_days: null, went_down: false,
});

/** Calendar date in the UK, as YYYY-MM-DD. */
export const today = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(now);

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const isDue = (p: Progress, day: string) => p.mastered && p.next_review !== null && p.next_review <= day;
export const askLevel = (p: Progress) => (p.mastered ? 4 : p.level);

export function applyOutcome(p: Progress, outcome: Outcome, day: string): Progress {
  if (p.mastered) {
    if (!isDue(p, day)) return p; // extra practice between reviews changes nothing
    if (outcome === "assisted") return p; // stays due until it is answered cleanly or missed
    if (outcome === "wrong")
      return { ...newProgress(p.quote_id), level: 3, went_down: true };
    const gap = (p.gap_days ?? 7) < 14 ? 14 : 30;
    return { ...p, gap_days: gap, next_review: addDays(day, gap) };
  }
  if (outcome === "assisted") return { ...p, went_down: false };
  if (outcome === "wrong") return { ...p, level: Math.max(1, p.level - 1), went_down: p.level > 1 };
  if (p.level < 4) return { ...p, level: p.level + 1, went_down: false };
  if (p.last_mastery_date === day) return { ...p, went_down: false };
  const days = p.mastery_days + 1;
  const next = { ...p, mastery_days: days, last_mastery_date: day, went_down: false };
  return days < MASTERY_DAYS ? next : { ...next, mastered: true, mastered_on: day, gap_days: 7, next_review: addDays(day, 7) };
}

export interface Asked {
  quote_id: string;
  correct: boolean;
}

/** Due reviews, then quotes missed this session, then ones that dropped last time, then lowest levels. */
export function pickNext(progress: Progress[], asked: Asked[], day: string, rng = Math.random): Progress {
  const last = asked.at(-1)?.quote_id;
  const times = (id: string) => asked.filter((a) => a.quote_id === id).length;
  const lastAsk = (id: string) => asked.findLast((a) => a.quote_id === id);
  const rank = (p: Progress): number[] => {
    const n = times(p.quote_id);
    const resting = p.mastered && !isDue(p, day);
    const earnedToday = p.last_mastery_date === day;
    const missed = lastAsk(p.quote_id)?.correct === false;
    const gapSince = asked.length - 1 - asked.findLastIndex((a) => a.quote_id === p.quote_id);
    const tier =
      isDue(p, day) && n === 0 ? 0
      : missed && gapSince >= 2 && n < 3 ? 1
      : resting ? 6
      : earnedToday ? 5
      : p.went_down && n === 0 ? 2
      : n === 0 ? 3
      : 4;
    return [tier, tier === 4 ? n : 0, askLevel(p), rng()];
  };
  const pool = progress.filter((p) => p.quote_id !== last || progress.length === 1).map((p) => ({ p, r: rank(p) }));
  pool.sort((a, b) => a.r.map((v, i) => v - b.r[i]).find((d) => d !== 0) ?? 0);
  return pool[0].p;
}

/** Which layers to ask. `counts` is how often each layer of this quote has been asked at this level before. */
export function pickLayers(level: number, counts: Partial<Record<Layer, number>>, rng = Math.random): Layer[] {
  const least = (from: Layer[]) => from.map((l) => ({ l, n: counts[l] ?? 0, r: rng() })).sort((a, b) => a.n - b.n || a.r - b.r)[0].l;
  if (level === 1) return [least(["W", "S", "T", "E"])];
  if (level === 2) return ["W", least(["S", "T", "E"])];
  if (level === 3) return ["W", least(["T", "E"])];
  return ["W", "S", "T", "E"];
}

export interface Payload {
  options?: string[];
  right?: number;
}

export function buildPayload(q: Quote, level: number, layer: Layer, rng = Math.random): Payload {
  if (level !== 1) return {};
  const right = { W: q.quote, S: q.speaker, T: q.technique, E: q.effectShort }[layer];
  const wrong = { W: q.wrong.wording, S: q.wrong.speaker, T: q.wrong.technique, E: q.wrong.effect }[layer];
  const options = [right, ...wrong].map((o) => ({ o, r: rng() })).sort((a, b) => a.r - b.r).map((x) => x.o);
  return { options, right: options.indexOf(right) };
}

export type Segment = { text: string } | { gap: number; letters: number };

/** Splits the quote around its gap words, in order. */
export function gapSegments(q: Quote): Segment[] {
  const out: Segment[] = [];
  let rest = q.quote;
  q.gapWords.forEach((w, i) => {
    const at = rest.search(new RegExp(`(?<![A-Za-z])${w}(?![A-Za-z])`, "i"));
    if (at < 0) throw new Error(`${q.id}: gap word "${w}" is not in the quote, or is out of order`);
    if (at > 0) out.push({ text: rest.slice(0, at) });
    out.push({ gap: i, letters: w.length });
    rest = rest.slice(at + w.length);
  });
  if (rest) out.push({ text: rest });
  return out;
}

export function promptFor(q: Quote, level: number, layers: Layer[]): string {
  if (level === 1)
    return {
      W: `${q.speaker} says this ${q.where}. Which wording is exactly right?`,
      S: `Who says “${q.quote}”?`,
      T: `Which technique is used in “${q.quote}”?`,
      E: `${q.speaker} says “${q.quote}”. What does it show?`,
    }[layers[0]];
  if (level === 2) return layers.includes("S") ? "Fill in the missing words, then say who speaks the line." : `${q.speaker} says this ${q.where}. Fill in the missing words.`;
  if (level === 3) return `Write the whole ${q.theme} quote spoken by ${q.speaker}.`;
  return `${q.cue}. Write it out, then say who says it, the technique, and what it shows.`;
}

export function streak(days: string[], day: string): number {
  const set = new Set(days);
  let at = set.has(day) ? day : addDays(day, -1);
  let n = 0;
  while (set.has(at)) {
    n++;
    at = addDays(at, -1);
  }
  return n;
}
