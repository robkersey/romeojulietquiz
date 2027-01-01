import Link from "next/link";
import { redirect } from "next/navigation";
import { niceDate, QuoteTable } from "@/components/Progress";
import { Bar, Constellation } from "@/components/Sky";
import { requirePage } from "@/lib/auth";
import { hasOpenSession } from "@/lib/quiz";
import { report } from "@/lib/report";

export default async function Home() {
  const me = await requirePage();
  if (me.role === "parent") redirect("/parent");
  const [r, open] = await Promise.all([report(me.id), hasOpenSession(me.id)]);
  const due = r.progress.filter((p) => p.due).length;
  const doneToday = r.lastDay === r.day;
  return (
    <>
      <header className="sky">
        <Bar role="student" />
        <div className="sky-body wrap">
          <h1>{r.mastered ? `${r.mastered} of ${r.total} quotes by heart` : `Hello, ${me.name}`}</h1>
          <p>
            {!r.sessions.length ? "Each star is a quote. It grows as you learn it, and turns gold when you know it by heart."
              : due ? `${due} ${due === 1 ? "quote is" : "quotes are"} due for a review.`
              : doneToday ? "You've practised today. Perfect days only count once a day, so tomorrow is the next chance."
              : `Last practised ${niceDate(r.lastDay!)}.`}
            {r.streak > 1 && ` ${r.streak} days in a row.`}
          </p>
          <Constellation stars={r.progress} />
          <Link href="/quiz" className="btn gold" prefetch={false}>{open ? "Carry on with your quiz" : "Start ten questions"}</Link>
        </div>
      </header>
      <main className="wrap">
        <section className="sheet"><h2>Your quotes</h2><QuoteTable progress={r.progress} /></section>
      </main>
    </>
  );
}
