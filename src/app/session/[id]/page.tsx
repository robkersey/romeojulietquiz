import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Layers, niceDate, stage } from "@/components/Progress";
import { Results } from "@/components/Results";
import { Bar } from "@/components/Sky";
import { getQuote } from "@/content/quotes";
import { requirePage, visibleStudent } from "@/lib/auth";
import { resultView } from "@/lib/quiz";
import { firstWords, layerStats, nextTime, report, sessionDetail } from "@/lib/report";

export const metadata: Metadata = { title: "Session" };

export default async function SessionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ student?: string }> }) {
  const me = await requirePage();
  const student = await visibleStudent(me, me.role === "student" ? me.id : ((await searchParams).student ?? ""));
  const detail = student && (await sessionDetail(student.id, (await params).id));
  if (!student || !detail) notFound();
  const { session, rows } = detail;
  if (!session.finished_at) redirect(me.role === "student" ? "/quiz" : `/parent/${student.id}`);
  const r = await report(student.id);
  const plan = nextTime(r);
  const latest = r.sessions[0]?.id === session.id;
  const before = r.sessions[r.sessions.findIndex((s) => s.id === session.id) + 1];
  const gained = before ? session.mastered_count - before.mastered_count : session.mastered_count;
  const own = me.role === "student";
  const quotes = [...new Set(rows.map((x) => x.quote_id))].map((id) => {
    const mine = rows.filter((x) => x.quote_id === id);
    return { id, from: mine[0].level_before!, to: mine.at(-1)!.level_after!, now: r.progress.find((p) => p.quote_id === id)! };
  });
  return (
    <>
      <header className="sky">
        <Bar role={me.role} />
        <div className="sky-body wrap">
          <h1>{session.correct} of {session.asked} right</h1>
          <p>
            {own ? "" : `${student.name}, `}{niceDate(session.day)}. {session.mastered_count} of {r.total} known by heart{gained > 0 ? `, ${gained} more than last time` : gained < 0 ? `, ${-gained} fewer than last time` : ""}.
            {latest && r.streak > 1 && ` ${r.streak} days in a row.`}
          </p>
        </div>
      </header>
      <main className="wrap">
        {latest && (
          <section className="sheet">
            <h2>Next time</h2>
            <p>{plan.focus.length ? <>Work on {plan.focus.map((f, i) => <span key={f.quote_id}>{i > 0 && " and "}<span className="q">{f.start}</span> ({f.theme})</span>)}. </> : "Every quote is known by heart. "}Come back on {niceDate(plan.when)}.</p>
            <Link className="btn" href={own ? "/" : `/parent/${student.id}`}>{own ? "Done" : `Back to ${student.name}`}</Link>
          </section>
        )}
        <section className="sheet"><h2>Right first time</h2><Layers stats={layerStats(rows)} weakest={null} /></section>
        <section className="sheet">
          <h2>Quotes practised</h2>
          <div className="scroll"><table>
            <thead><tr><th>Quote</th><th>In this session</th><th>Now</th></tr></thead>
            <tbody>{quotes.map((x) => (
              <tr key={x.id}>
                <td><span className="q">{firstWords(x.id)}</span><br /><span className="soft">{x.now.theme}</span></td>
                <td>{x.to > x.from ? `Up from stage ${x.from} to ${x.to}` : x.to < x.from ? `Down from stage ${x.from} to ${x.to}` : `Stayed at stage ${x.to}`}</td>
                <td>{stage(x.now)}, {x.now.mastery_days} of 3 perfect days</td>
              </tr>))}</tbody>
          </table></div>
        </section>
        <section className="sheet">
          <h2>Every answer</h2>
          {rows.map((x) => {
            const res = resultView(x, getQuote(x.quote_id));
            return (
              <details key={x.id} style={{ borderTop: "1px solid var(--line)", padding: "0.7rem 0" }}>
                <summary>{x.seq}. {firstWords(x.quote_id)} <span className={res.correct ? "tag yes" : "tag no"}>{res.correct ? (res.assisted ? "right with help" : "right") : "missed"}</span></summary>
                <Results result={res} name={own ? "You" : student.name} />
              </details>
            );
          })}
        </section>
      </main>
    </>
  );
}
