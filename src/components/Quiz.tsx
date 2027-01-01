"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Layer } from "@/lib/engine";
import type { Answer, QuestionView } from "@/lib/quiz";
import { movement, Results } from "./Results";

const FIELD: Record<Exclude<Layer, "W">, { label: string; rows: number }> = {
  S: { label: "Who says it?", rows: 1 },
  T: { label: "What technique is it?", rows: 1 },
  E: { label: "What does it show? Use your own words.", rows: 3 },
};
const NAMES: Record<Layer, string> = { W: "wording", S: "speaker", T: "technique", E: "effect" };
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

async function post<T>(action: string, body: object = {}): Promise<T> {
  const res = await fetch(`/api/quiz/${action}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  if (!res) throw new Error("You seem to be offline. Your answer is still here, so try again in a moment.");
  const data = await res.json().catch(() => ({}));
  // A full page load, so nothing from the old sign-in is kept.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (res.status === 401) window.location.assign("/login");
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data as T;
}

export function Quiz() {
  const router = useRouter();
  const [session, setSession] = useState<string | null>(null);
  const [q, setQ] = useState<QuestionView | null>(null);
  const [draft, setDraft] = useState<Answer>({});
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);

  const run = useCallback(async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);

  const begin = useCallback(
    () =>
      run(async () => {
        const s = await post<{ sessionId: string; question: QuestionView | null }>("start");
        if (!s.question) return router.replace(`/session/${s.sessionId}`);
        setSession(s.sessionId);
        setQ(s.question);
      }),
    [run, router],
  );
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void begin();
  }, [begin]);
  useEffect(() => heading.current?.focus(), [q?.id, q?.done]);

  const send = () =>
    run(async () => {
      const { question } = await post<{ question: QuestionView }>("answer", { questionId: q!.id, rev: q!.rev, answer: draft });
      setQ(question);
      if (question.options) setDraft({});
    });
  const showHint = () => run(async () => setQ((await post<{ question: QuestionView }>("hint", { questionId: q!.id })).question));
  const goNext = () =>
    run(async () => {
      const { question } = await post<{ question: QuestionView | null }>("next", { sessionId: session });
      if (!question) return router.replace(`/session/${session}`);
      setDraft({});
      setQ(question);
    });
  const stop = () =>
    run(async () => {
      const { answered } = await post<{ answered: number }>("finish", { sessionId: session });
      router.replace(answered ? `/session/${session}` : "/");
      router.refresh();
    });

  const gapCount = q?.segments?.filter((s) => "gap" in s).length ?? 0;
  const filled =
    q &&
    (q.options
      ? draft.choice !== undefined
      : q.toAnswer.every((l) => (l === "W" && q.segments ? Array.from({ length: gapCount }).every((_, i) => draft.gaps?.[i]?.trim()) : draft[l]?.trim())));
  const wrong = q && !q.done && q.tries > 0 ? q.toAnswer.filter((l) => !(l === "E" && q.needsMore)) : [];

  return (
    <>
      <header className="sky">
        <div className="bar narrow">
          <div className="steps" role="img" aria-label={q ? `Question ${q.seq} of ${q.total}` : "Loading"}>
            {Array.from({ length: q?.total ?? 10 }, (_, i) => <i key={i} className={q && i < q.seq - (q.done ? 0 : 1) ? "on" : ""} />)}
          </div>
          <button className="link" onClick={stop} disabled={busy || !session}>Stop here</button>
        </div>
      </header>
      <main className="narrow">
        {error && (
          <div className="msg" role="alert">
            <p>{error}</p>
            {!q && <button className="link" onClick={begin}>Try again</button>}
          </div>
        )}
        {!q && !error && <p className="soft">Choosing your first question…</p>}
        {q && !q.done && (
          <form
            className="sheet"
            onSubmit={(e) => {
              e.preventDefault();
              if (filled && !busy) void send();
            }}
          >
            <p className="soft">Question {q.seq} of {q.total}. {q.theme}, stage {q.level} of 4.</p>
            <h1 className="ask" ref={heading} tabIndex={-1}>{q.prompt}</h1>

            <div aria-live="polite">
              {wrong.length > 0 && <p className="msg">Not quite: check the {list(wrong.map((l) => NAMES[l]))}. You have one more try.{q.settled.length > 0 && ` The ${list(q.settled.map((l) => NAMES[l]))} ${q.settled.length > 1 ? "are" : "is"} right.`}</p>}
              {q.needsMore && <p className="msg hint">You&rsquo;re on the right lines with the effect, but say more. What does it tell us about the character or the theme?</p>}
              {q.hints.length > 0 && (
                <div className="msg hint">
                  <strong>{q.hints.length > 1 ? "Hints" : "Hint"}</strong>
                  <ul>{q.hints.map((h) => <li key={h.layer}>{q.hints.length > 1 && <b>{NAMES[h.layer]}: </b>}{h.text}</li>)}</ul>
                </div>
              )}
            </div>

            {q.options && (
              <div className="options" role="group" aria-label="Answers">
                {q.options.map((o, i) => (
                  <button key={o} type="button" aria-pressed={draft.choice === i} disabled={q.ruledOut === i || busy} onClick={() => setDraft({ choice: i })}>{o}</button>
                ))}
              </div>
            )}
            {q.segments && (
              <p className="gapline">
                {q.segments.map((s, i) =>
                  "text" in s ? (
                    <span key={i}>{s.text}</span>
                  ) : (
                    <input
                      key={i}
                      aria-label={`Missing word ${s.gap + 1}`}
                      size={Math.max(6, s.letters + 1)}
                      disabled={busy || !q.toAnswer.includes("W")}
                      value={draft.gaps?.[s.gap] ?? ""}
                      autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                      onChange={(e) => {
                        const gaps = Array.from({ length: gapCount }, (_, k) => draft.gaps?.[k] ?? "");
                        gaps[s.gap] = e.target.value;
                        setDraft({ ...draft, gaps });
                      }}
                    />
                  ),
                )}
              </p>
            )}
            {!q.options && !q.segments && q.toAnswer.includes("W") && (
              <div className="field">
                <label htmlFor="W">The quote, word for word</label>
                <textarea id="W" className="serif-in" rows={2} maxLength={300} autoComplete="off" autoCorrect="off" spellCheck={false} disabled={busy} value={draft.W ?? ""} onChange={(e) => setDraft({ ...draft, W: e.target.value })} />
              </div>
            )}
            {!q.options &&
              (["S", "T", "E"] as const).filter((l) => q.toAnswer.includes(l)).map((l) => {
                const props = { id: l, disabled: busy, value: draft[l] ?? "", autoComplete: "off", onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft({ ...draft, [l]: e.target.value }) };
                return (
                  <div className="field" key={l}>
                    <label htmlFor={l}>{FIELD[l].label}</label>
                    {FIELD[l].rows > 1 ? <textarea rows={FIELD[l].rows} maxLength={1000} {...props} /> : <input maxLength={300} {...props} />}
                  </div>
                );
              })}
            <div className="row">
              <button className="btn" disabled={!filled || busy}>{busy ? "Checking…" : "Check answer"}</button>
              {q.hints.length === 0 && <button type="button" className="btn plain" disabled={busy} onClick={showHint}>Give me a hint</button>}
            </div>
          </form>
        )}
        {q?.done && q.result && (
          <div className="sheet">
            <h1 className={q.result.correct ? "verdict yes" : "verdict no"} ref={heading} tabIndex={-1}>{q.result.correct ? "That's right" : "Not this time"}</h1>
            <Results result={q.result} />
            <p>{movement(q.result)}{!q.result.correct && " You'll see it again."}</p>
            <button className="btn" onClick={goNext} disabled={busy}>{q.seq >= q.total ? "See how you did" : "Next question"}</button>
          </div>
        )}
      </main>
    </>
  );
}
