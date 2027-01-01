import { getQuote, QUOTES, type Quote } from "../content/quotes";
import { aiMark } from "./ai";
import {
  applyOutcome, askLevel, buildPayload, gapSegments, LAYER_NAMES, newProgress, pickLayers, pickNext, promptFor, SESSION_LENGTH, today,
  type Layer, type Outcome, type Payload, type Progress, type Segment,
} from "./engine";
import { markSpeaker, markTechnique, markWording, tokens } from "./marking";
import { db, must } from "./supabase";

export class QuizError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

interface LayerState {
  /** Right on the first attempt? */
  first: boolean;
  ok: boolean;
  answer: string;
  note?: string;
  /** Wording only: words missed in the latest attempt. */
  missed?: string[];
}
export interface QuestionState {
  layers?: Partial<Record<Layer, LayerState>>;
  /** The student has already been asked to say more about the effect. */
  askedMore?: boolean;
  needsMore?: boolean;
  firstChoice?: number;
  masteryDays?: number;
  mastered?: boolean;
}
export interface QuestionRow {
  id: string;
  session_id: string;
  student_id: string;
  seq: number;
  quote_id: string;
  level: number;
  layers: Layer[];
  payload: Payload;
  state: QuestionState;
  rev: number;
  hint_used: boolean;
  tries: number;
  done: boolean;
  correct: boolean | null;
  level_before: number | null;
  level_after: number | null;
  created_at: string;
  answered_at: string | null;
}
export interface SessionRow {
  id: string;
  student_id: string;
  day: string;
  started_at: string;
  finished_at: string | null;
  asked: number;
  correct: number;
  mastered_count: number;
}

export interface QuestionView {
  id: string;
  /** Sent back with the answer, so a double tap can't use up both tries. */
  rev: number;
  seq: number;
  total: number;
  level: number;
  theme: string;
  prompt: string;
  options: string[] | null;
  ruledOut: number | null;
  segments: Segment[] | null;
  /** Layers still to answer, and those already right. */
  toAnswer: Layer[];
  settled: Layer[];
  hints: { layer: Layer; text: string }[];
  tries: number;
  needsMore: boolean;
  done: boolean;
  result: ResultView | null;
}
export interface ResultView {
  correct: boolean;
  assisted: boolean;
  layers: { layer: Layer; name: string; ok: boolean; yours: string; note: string | null; answer: string; words: { text: string; missed: boolean }[] | null }[];
  levelBefore: number;
  levelAfter: number;
  masteryDays: number;
  mastered: boolean;
}

export async function loadProgress(studentId: string): Promise<Progress[]> {
  const rows = (await must(db().from("quote_progress").select("*").eq("student_id", studentId))) as Progress[];
  return QUOTES.map((q) => rows.find((r) => r.quote_id === q.id) ?? newProgress(q.id));
}

const answerFor = (q: Quote, l: Layer) => ({ W: q.quote, S: q.speaker, T: q.technique, E: q.effect })[l];

function wordingHint(row: QuestionRow, q: Quote): string {
  const st = row.state.layers?.W;
  const first = (w: string) => `${w[0]}${"_".repeat(Math.max(1, w.length - 1))}`;
  if (row.level === 1) return q.hints.W;
  if (st && !st.ok) {
    if (st.missed?.length) return `Look again at: ${st.missed.map(first).join("  ")}`;
    return "You have every word, but there is something extra or out of order.";
  }
  return (row.level === 2 ? q.gapWords : tokens(q.quote)).map(first).join("  ");
}

export function view(row: QuestionRow): QuestionView {
  const q = getQuote(row.quote_id);
  const st = row.state.layers ?? {};
  const toAnswer = row.done ? [] : row.layers.filter((l) => !st[l]?.ok);
  const showHints = !row.done && (row.hint_used || row.tries > 0);
  return {
    id: row.id,
    rev: row.rev,
    seq: row.seq,
    total: SESSION_LENGTH,
    level: row.level,
    theme: q.theme,
    prompt: promptFor(q, row.level, row.layers),
    options: row.payload.options ?? null,
    ruledOut: row.state.firstChoice ?? null,
    segments: row.level === 2 ? gapSegments(q) : null,
    toAnswer,
    settled: row.layers.filter((l) => st[l]?.ok),
    hints: showHints ? toAnswer.map((l) => ({ layer: l, text: l === "W" ? wordingHint(row, q) : q.hints[l] })) : [],
    tries: row.tries,
    needsMore: !row.done && Boolean(row.state.needsMore),
    done: row.done,
    result: row.done ? resultView(row, q) : null,
  };
}

export function resultView(row: QuestionRow, q: Quote): ResultView {
  return {
    correct: Boolean(row.correct),
    assisted: row.hint_used || row.tries > 0,
    layers: row.layers.map((l) => {
      const s = row.state.layers?.[l];
      const missed = l === "W" && s && !s.ok && row.level > 1 ? new Set(s.missed) : null;
      return {
        layer: l,
        name: LAYER_NAMES[l],
        ok: Boolean(s?.ok),
        yours: s?.answer ?? "",
        note: s?.note ?? null,
        answer: row.level === 1 ? row.payload.options![row.payload.right!] : answerFor(q, l),
        words: missed ? q.quote.split(" ").map((text) => ({ text, missed: tokens(text).some((t) => missed.has(t)) })) : null,
      };
    }),
    levelBefore: row.level_before ?? row.level,
    levelAfter: row.level_after ?? row.level,
    masteryDays: row.state.masteryDays ?? 0,
    mastered: Boolean(row.state.mastered),
  };
}

const MAX_SESSIONS_A_DAY = 20; // keeps a runaway browser from running up the AI bill

async function sessionQuestions(sessionId: string): Promise<QuestionRow[]> {
  return (await must(db().from("quiz_questions").select("*").eq("session_id", sessionId).order("seq", { ascending: true }))) as QuestionRow[];
}

async function openSession(studentId: string): Promise<SessionRow | null> {
  const rows = (await must(db().from("quiz_sessions").select("*").eq("student_id", studentId).is("finished_at", null).limit(1))) as SessionRow[];
  return rows[0] ?? null;
}

export async function hasOpenSession(studentId: string): Promise<boolean> {
  const s = await openSession(studentId);
  return s !== null && s.day === today();
}

/** Carries on with today's unfinished session, or starts a new one. */
export async function start(studentId: string): Promise<{ sessionId: string; question: QuestionView | null }> {
  const day = today();
  const open = await openSession(studentId);
  if (open && open.day === day) return { sessionId: open.id, question: await next(studentId, open.id) };
  if (open) await finish(studentId, open.id);
  const todays = (await must(db().from("quiz_sessions").select("id").eq("student_id", studentId).eq("day", day).limit(MAX_SESSIONS_A_DAY))) as unknown[];
  if (todays.length >= MAX_SESSIONS_A_DAY) throw new QuizError("That's plenty for one day. Come back tomorrow.", 429);
  const { data, error } = await db().from("quiz_sessions").insert({ student_id: studentId, day }).select("*").single();
  if (error) {
    const other = await openSession(studentId); // a second tab got there first
    if (!other) throw new Error(error.message);
    return { sessionId: other.id, question: await next(studentId, other.id) };
  }
  return { sessionId: data.id, question: await next(studentId, data.id) };
}

/** The current question, or a new one. Returns null when the session is complete. */
export async function next(studentId: string, sessionId: string): Promise<QuestionView | null> {
  const session = (await must(db().from("quiz_sessions").select("*").eq("id", sessionId).eq("student_id", studentId).limit(1))) as SessionRow[];
  if (!session[0]) throw new QuizError("Session not found", 404);
  if (session[0].finished_at) return null;
  const asked = await sessionQuestions(sessionId);
  const current = asked.find((a) => !a.done);
  if (current) return view(current);
  if (asked.length >= SESSION_LENGTH) {
    await finish(studentId, sessionId);
    return null;
  }
  const progress = await loadProgress(studentId);
  const pick = pickNext(progress, asked.map((a) => ({ quote_id: a.quote_id, correct: Boolean(a.correct) })), today());
  const level = askLevel(pick);
  const before = (await must(
    db().from("quiz_questions").select("layers").eq("student_id", studentId).eq("quote_id", pick.quote_id).eq("level", level).limit(200),
  )) as { layers: Layer[] }[];
  const counts: Partial<Record<Layer, number>> = {};
  for (const l of before.flatMap((b) => b.layers)) counts[l] = (counts[l] ?? 0) + 1;
  const layers = pickLayers(level, counts);
  const row = {
    session_id: sessionId, student_id: studentId, seq: asked.length + 1, quote_id: pick.quote_id, level, layers,
    payload: buildPayload(getQuote(pick.quote_id), level, layers[0]), level_before: level,
  };
  const { data, error } = await db().from("quiz_questions").insert(row).select("*").single();
  if (error) {
    const again = (await sessionQuestions(sessionId)).find((a) => !a.done);
    if (again) return view(again);
    throw new Error(error.message);
  }
  return view(data as QuestionRow);
}

async function loadQuestion(studentId: string, questionId: string): Promise<QuestionRow> {
  const rows = (await must(db().from("quiz_questions").select("*").eq("id", questionId).eq("student_id", studentId).limit(1))) as QuestionRow[];
  if (!rows[0]) throw new QuizError("Question not found", 404);
  return rows[0];
}

/** Saves only if nobody else has written since `row` was read. Returns false if they have. */
async function save(row: QuestionRow, patch: Partial<QuestionRow>): Promise<QuestionRow | null> {
  const rows = (await must(
    db().from("quiz_questions").update({ ...patch, rev: row.rev + 1 }).eq("id", row.id).eq("rev", row.rev).eq("done", false).select("*"),
  )) as QuestionRow[];
  return rows[0] ?? null;
}

export async function hint(studentId: string, questionId: string): Promise<QuestionView> {
  const row = await loadQuestion(studentId, questionId);
  if (row.done || row.hint_used) return view(row);
  return view((await save(row, { hint_used: true })) ?? (await loadQuestion(studentId, questionId)));
}

export interface Answer {
  choice?: number;
  gaps?: string[];
  W?: string;
  S?: string;
  T?: string;
  E?: string;
}

export async function answer(studentId: string, questionId: string, rev: number, a: Answer): Promise<QuestionView> {
  const row = await loadQuestion(studentId, questionId);
  if (row.done || row.rev !== rev) return view(row);
  const q = getQuote(row.quote_id);
  const layers = { ...row.state.layers };
  const state: QuestionState = { ...row.state, layers, needsMore: false };
  const open = row.layers.filter((l) => !layers[l]?.ok);
  const got: Partial<Record<Layer, { ok: boolean; answer: string; note?: string; missed?: string[] }>> = {};
  let vague = false;

  if (row.payload.options) {
    const choice = a.choice;
    if (choice === undefined || !row.payload.options[choice]) throw new QuizError("Choose an answer first");
    if (choice === row.state.firstChoice) throw new QuizError("You've already tried that one");
    got[open[0]] = { ok: choice === row.payload.right, answer: row.payload.options[choice] };
    if (choice !== row.payload.right) state.firstChoice ??= choice;
  } else {
    const ai: { effect?: string; technique?: string } = {};
    for (const l of open) {
      if (l === "W" && row.level === 2) {
        const marks = q.gapWords.map((w, i) => markWording(a.gaps?.[i] ?? "", [w]));
        const slips = marks.flatMap((m) => m.slips);
        got.W = {
          ok: marks.every((m) => m.correct),
          answer: q.gapWords.map((_, i) => a.gaps?.[i]?.trim() || "(blank)").join(", "),
          missed: q.gapWords.flatMap((w, i) => (marks[i].correct ? [] : tokens(w))),
          note: spellingNote(slips),
        };
      } else if (l === "W") {
        const m = markWording(a.W ?? "", [q.quote, ...q.alsoAccept]);
        got.W = { ok: m.correct, answer: a.W ?? "", missed: m.missed, note: m.correct ? spellingNote(m.slips) : undefined };
      } else if (l === "S") {
        got.S = { ok: markSpeaker(a.S ?? "", q), answer: a.S ?? "" };
      } else if (l === "T") {
        const t = markTechnique(a.T ?? "", q);
        got.T = { ok: t === "correct", answer: a.T ?? "" };
        if (t === "ask") ai.technique = a.T;
      } else {
        got.E = { ok: false, answer: a.E ?? "" };
        if (tokens(a.E ?? "").length >= 2) ai.effect = a.E;
      }
    }
    if (ai.effect !== undefined || ai.technique !== undefined) {
      const v = await aiMark(q, ai);
      if (ai.technique !== undefined && got.T && v.technique === "defensible") {
        got.T.ok = true;
        got.T.note = `That works too. The main one to learn is: ${q.technique.toLowerCase()}.`;
      }
      if (ai.effect !== undefined && got.E) {
        got.E.ok = v.effect === "correct";
        got.E.note = v.feedback;
        vague = v.effect === "vague" && !row.state.askedMore;
      }
    }
  }

  let missedAny = false;
  for (const l of open) {
    const g = got[l]!;
    if (l === "E" && vague) {
      state.askedMore = true;
      state.needsMore = true;
      continue; // not counted as an attempt
    }
    layers[l] = { ...g, first: layers[l]?.first ?? (g.ok && row.tries === 0) };
    if (!g.ok) missedAny = true;
  }

  const fresh = async () => view(await loadQuestion(studentId, questionId));
  if (missedAny && row.tries === 0) return view((await save(row, { state, tries: 1 })) ?? (await loadQuestion(studentId, questionId)));
  if (!missedAny && vague) return view((await save(row, { state })) ?? (await loadQuestion(studentId, questionId)));
  if (missedAny && vague) {
    // Second miss ends the question, so the vague answer has to stand as it is.
    layers.E = { ...got.E!, first: layers.E?.first ?? false };
    state.needsMore = false;
  }

  const correct = !missedAny;
  const outcome: Outcome = !correct ? "wrong" : row.hint_used || row.tries > 0 ? "assisted" : "clean";
  const before = (await loadProgress(studentId)).find((p) => p.quote_id === row.quote_id)!;
  const after = applyOutcome(before, outcome, today());
  state.masteryDays = after.mastery_days;
  state.mastered = after.mastered;
  const saved = await save(row, {
    state, done: true, correct, tries: row.tries + (correct ? 0 : 1), answered_at: new Date().toISOString(),
    level_before: askLevel(before), level_after: askLevel(after),
  });
  if (!saved) return fresh();
  await must(db().from("quote_progress").upsert({ ...after, student_id: studentId }).select("quote_id"));
  return view(saved);
}

function spellingNote(slips: { typed: string; target: string }[]): string | undefined {
  return slips.length ? `Check your spelling: ${slips.map((s) => `“${s.typed}” should be “${s.target}”`).join(", ")}.` : undefined;
}

/** Closes a session. A session with nothing answered is removed. */
export async function finish(studentId: string, sessionId: string): Promise<{ answered: number }> {
  const done = (await sessionQuestions(sessionId)).filter((r) => r.student_id === studentId && r.done);
  if (!done.length) {
    await must(db().from("quiz_sessions").delete().eq("id", sessionId).eq("student_id", studentId).is("finished_at", null).select("id"));
    return { answered: 0 };
  }
  const mastered = (await loadProgress(studentId)).filter((p) => p.mastered).length;
  await must(
    db().from("quiz_sessions")
      .update({ finished_at: new Date().toISOString(), asked: done.length, correct: done.filter((r) => r.correct).length, mastered_count: mastered })
      .eq("id", sessionId).eq("student_id", studentId).is("finished_at", null).select("id"),
  );
  await must(db().from("quiz_questions").delete().eq("session_id", sessionId).eq("student_id", studentId).eq("done", false).select("id"));
  return { answered: done.length };
}
