import type { ResultView } from "@/lib/quiz";

export function Results({ result, name }: { result: ResultView; name?: string }) {
  return (
    <dl className="answers">
      {result.layers.map((l) => (
        <div key={l.layer}>
          <dt>
            {l.name} <span className={l.ok ? "tag yes" : "tag no"}>{l.ok ? "right" : "not yet"}</span>
          </dt>
          {(!l.ok || name) && <dd className="soft">{name ? `${name} wrote` : "You wrote"}: {l.yours || "(blank)"}</dd>}
          {(!l.ok || l.layer === "W") && (
            <dd className={l.layer === "W" ? "line" : undefined}>
              {l.words ? l.words.map((w, i) => <span key={i}>{i > 0 && " "}{w.missed ? <b className="missed">{w.text}</b> : w.text}</span>) : l.answer}
            </dd>
          )}
          {l.note && <dd>{l.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

const STAGES = ["", "recognising it", "filling the gaps", "writing it out", "the full answer"];
export function movement(r: ResultView): string {
  if (r.mastered) return r.correct ? "You know this one by heart." : "";
  if (r.levelAfter > r.levelBefore) return `Moves up to stage ${r.levelAfter}: ${STAGES[r.levelAfter]}.`;
  if (r.levelAfter < r.levelBefore) return `Goes back to stage ${r.levelAfter}: ${STAGES[r.levelAfter]}.`;
  if (r.levelBefore === 4 && r.correct && !r.assisted) return `Perfect days: ${r.masteryDays} of 3.`;
  return r.correct ? `Stays at stage ${r.levelAfter}, because you had help this time.` : `Stays at stage ${r.levelAfter}.`;
}
