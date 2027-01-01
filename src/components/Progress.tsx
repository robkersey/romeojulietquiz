import type { LayerStat, Report } from "@/lib/report";

export const niceDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const STAGE = ["", "Recognising it", "Filling the gaps", "Writing it out", "Full answer"];
export const stage = (p: { mastered: boolean; level: number }) => (p.mastered ? "Known by heart" : STAGE[p.level]);

export function QuoteTable({ progress }: { progress: Report["progress"] }) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr><th>Quote</th><th>Stage</th><th>Perfect days</th><th>Next review</th></tr>
        </thead>
        <tbody>
          {progress.map((p) => (
            <tr key={p.quote_id}>
              <td><span className="q">{p.start}</span><br /><span className="soft">{p.theme}</span></td>
              <td>{p.mastered ? stage(p) : `${p.level} of 4: ${stage(p)}`}</td>
              <td>{p.mastery_days} of 3</td>
              <td>{p.due ? "Due now" : p.mastered ? niceDate(p.next_review!) : "Not yet"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Layers({ stats, weakest }: { stats: LayerStat[]; weakest: LayerStat | null }) {
  return (
    <div>
      {stats.map((s) => (
        <div key={s.layer} className={weakest?.layer === s.layer ? "meter weak" : "meter"}>
          <span className="tag">{s.name}</span>
          <div className="track"><div className="fill" style={{ width: `${s.pct ?? 0}%` }} /></div>
          <span className="soft">{s.pct === null ? "Not asked yet" : `${s.pct}% (${s.right} of ${s.asked})`}</span>
        </div>
      ))}
    </div>
  );
}
