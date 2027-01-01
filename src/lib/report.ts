import { getQuote, QUOTES } from "../content/quotes";
import { addDays, isDue, LAYER_NAMES, LAYERS, streak, today, type Layer, type Progress } from "./engine";
import { loadProgress, type QuestionRow, type SessionRow } from "./quiz";
import { db, must } from "./supabase";

export const firstWords = (id: string) => {
  const start = getQuote(id).quote.replace(/^O, /, "").split(" ").slice(0, 2).join(" ").replace(/[,.]$/, "");
  return `${start[0].toUpperCase()}${start.slice(1)}…`;
};

export interface LayerStat {
  layer: Layer;
  name: string;
  asked: number;
  right: number;
  pct: number | null;
}
export interface Report {
  day: string;
  progress: (Progress & { theme: string; start: string; due: boolean })[];
  mastered: number;
  total: number;
  streak: number;
  sessions: SessionRow[];
  layers: LayerStat[];
  weakest: LayerStat | null;
  practised: { day: string; asked: number; correct: number }[];
  daysInLast14: number;
  lastDay: string | null;
}

export function layerStats(rows: Pick<QuestionRow, "layers" | "state" | "done">[]): LayerStat[] {
  return LAYERS.map((layer) => {
    const asked = rows.filter((r) => r.done && r.layers.includes(layer));
    const right = asked.filter((r) => r.state.layers?.[layer]?.first).length;
    return { layer, name: LAYER_NAMES[layer], asked: asked.length, right, pct: asked.length ? Math.round((right / asked.length) * 100) : null };
  });
}
export function weakestLayer(stats: LayerStat[]): LayerStat | null {
  const enough = stats.filter((s) => s.asked >= 3 && s.pct! < 100);
  return enough.length ? enough.reduce((a, b) => (b.pct! < a.pct! ? b : a)) : null;
}

/** Layer figures cover the last 30 days, and count only what was right first time. */
export async function report(studentId: string): Promise<Report> {
  const day = today();
  const [progress, sessions, rows] = await Promise.all([
    loadProgress(studentId),
    must(db().from("quiz_sessions").select("*").eq("student_id", studentId).not("finished_at", "is", null).order("started_at", { ascending: false }).limit(400)) as Promise<SessionRow[]>,
    must(
      db().from("quiz_questions").select("layers,state,done").eq("student_id", studentId).eq("done", true).gte("created_at", `${addDays(day, -30)}T00:00:00Z`).order("created_at", { ascending: false }).limit(1000),
    ) as Promise<Pick<QuestionRow, "layers" | "state" | "done">[]>,
  ]);
  const layers = layerStats(rows);
  const practised = Array.from({ length: 28 }, (_, i) => addDays(day, i - 27)).map((d) => {
    const on = sessions.filter((s) => s.day === d);
    return { day: d, asked: on.reduce((n, s) => n + s.asked, 0), correct: on.reduce((n, s) => n + s.correct, 0) };
  });
  return {
    day,
    progress: progress.map((p) => ({ ...p, theme: getQuote(p.quote_id).theme, start: firstWords(p.quote_id), due: isDue(p, day) })),
    mastered: progress.filter((p) => p.mastered).length,
    total: QUOTES.length,
    streak: streak(sessions.map((s) => s.day), day),
    sessions,
    layers,
    weakest: weakestLayer(layers),
    practised,
    daysInLast14: practised.slice(-14).filter((p) => p.asked).length,
    lastDay: sessions[0]?.day ?? null,
  };
}

/** The two quotes to work on, and when to come back. */
export function nextTime(r: Report): { focus: Report["progress"]; when: string } {
  const open = r.progress.filter((p) => !p.mastered).sort((a, b) => Number(b.went_down) - Number(a.went_down) || a.level - b.level || a.mastery_days - b.mastery_days);
  const due = r.progress.filter((p) => p.due);
  const nextReview = r.progress.filter((p) => p.mastered && !p.due).map((p) => p.next_review!).sort()[0];
  return { focus: [...due, ...open].slice(0, 2), when: open.length || due.length ? addDays(r.day, 1) : (nextReview ?? addDays(r.day, 1)) };
}

const ADVICE: Record<Layer, string> = {
  W: "It may help to have them write one quote out from memory each day",
  S: "It may help to ask “who says this, and when?” about a couple of quotes over dinner",
  T: "It may help to go over what each technique means, with one quote as the example",
  E: "It may help to ask them to explain out loud what one quote tells us about the character",
};

/** A short plain-English summary for an adult who hasn't seen the quiz. */
export function parentSummary(name: string, r: Report): string {
  if (!r.sessions.length) return `${name} hasn't finished a session yet. Progress will appear here after the first one.`;
  const monthAgo = addDays(r.day, -28);
  const older = r.sessions.filter((s) => s.day <= monthAgo)[0];
  const gained = r.mastered - (older?.mastered_count ?? 0);
  const nearly = r.progress.filter((p) => !p.mastered && p.level === 4).length;
  const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;
  const parts = [
    `${name} knows ${r.mastered} of ${r.total} quotes by heart${gained > 0 ? `, ${gained} more than four weeks ago` : gained < 0 ? `, ${-gained} fewer than four weeks ago` : ""}.`,
    nearly ? `${n(nearly, "more quote is", "more quotes are")} at the last stage.` : "",
    `They practised on ${n(r.daysInLast14, "day")} in the last two weeks.`,
    r.weakest ? `The weakest area is ${r.weakest.name.toLowerCase()}, right first time ${r.weakest.pct}% of the time. ${ADVICE[r.weakest.layer]}.` : "",
  ];
  return parts.filter(Boolean).join(" ");
}

export async function sessionDetail(studentId: string, sessionId: string): Promise<{ session: SessionRow; rows: QuestionRow[] } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) return null;
  const s = (await must(db().from("quiz_sessions").select("*").eq("id", sessionId).eq("student_id", studentId).limit(1))) as SessionRow[];
  if (!s[0]) return null;
  const rows = (await must(db().from("quiz_questions").select("*").eq("session_id", sessionId).eq("done", true).order("seq", { ascending: true }))) as QuestionRow[];
  return { session: s[0], rows };
}
