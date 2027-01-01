import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RemoveStudentForm, ResetPasswordForm } from "@/components/Forms";
import { Layers, niceDate, QuoteTable } from "@/components/Progress";
import { Bar, Constellation } from "@/components/Sky";
import { requirePage, visibleStudent } from "@/lib/auth";
import { parentSummary, report } from "@/lib/report";

export const metadata: Metadata = { title: "Progress" };

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const student = await visibleStudent(await requirePage("parent"), (await params).id);
  if (!student) notFound();
  const r = await report(student.id);
  return (
    <>
      <header className="sky">
        <Bar role="parent" />
        <div className="sky-body wrap"><h1>{student.name}</h1><p>{parentSummary(student.name, r)}</p><Constellation stars={r.progress} /></div>
      </header>
      <main className="wrap">
        <section className="sheet">
          <dl className="facts">
            <div><dt>Known by heart</dt><dd>{r.mastered} of {r.total}</dd></div>
            <div><dt>Days in a row</dt><dd>{r.streak}</dd></div>
            <div><dt>Sessions</dt><dd>{r.sessions.length}</dd></div>
            <div><dt>Last practised</dt><dd>{r.lastDay ? niceDate(r.lastDay) : "Not yet"}</dd></div>
          </dl>
        </section>
        <section className="sheet">
          <h2>Last four weeks</h2>
          <ul className="days">{r.practised.map((d) => <li key={d.day} className={d.asked ? "on" : ""} title={`${niceDate(d.day)}: ${d.asked ? `${d.correct} of ${d.asked} right` : "no practice"}`}><span aria-hidden>{Number(d.day.slice(8))}</span><span className="sr">{niceDate(d.day)}: {d.asked ? `${d.correct} of ${d.asked} right` : "no practice"}</span></li>)}</ul>
          <p className="soft">Blue days are days with a finished session. Today is the last square.</p>
        </section>
        <section className="sheet"><h2>Right first time, last 30 days</h2><Layers stats={r.layers} weakest={r.weakest} /></section>
        <section className="sheet">
          <h2>Each quote</h2>
          <QuoteTable progress={r.progress} />
          <p className="soft" style={{ marginTop: "1rem" }}>A perfect day is a full answer with no hints or second tries. Three on different dates means the quote is known by heart. It then comes back for review after 7, 14 and 30 days.</p>
        </section>
        <section className="sheet">
          <h2>Sessions</h2>
          {r.sessions.length ? (
            <div className="scroll"><table><thead><tr><th>Date</th><th>Score</th><th>By heart</th><th><span className="sr">Answers</span></th></tr></thead>
              <tbody>{r.sessions.slice(0, 20).map((s) => <tr key={s.id}><td>{niceDate(s.day)}</td><td>{s.correct} of {s.asked}</td><td>{s.mastered_count}</td><td><Link href={`/session/${s.id}?student=${student.id}`}>See answers</Link></td></tr>)}</tbody></table></div>
          ) : <p>None yet. {student.name} can sign in with the username &ldquo;{student.username}&rdquo;.</p>}
        </section>
        <section className="sheet"><h2>{student.name}&rsquo;s account</h2><p>Username: {student.username}</p>
          <details><summary>Change password</summary><ResetPasswordForm studentId={student.id} /></details>
          <details style={{ marginTop: "0.75rem" }}><summary>Remove {student.name}</summary><RemoveStudentForm studentId={student.id} name={student.name} /></details>
        </section>
      </main>
    </>
  );
}
