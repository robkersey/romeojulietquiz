import type { Metadata } from "next";
import Link from "next/link";
import { Bar } from "@/components/Sky";
import { QUOTES } from "@/content/quotes";
import { requirePage } from "@/lib/auth";
import { hasOpenSession } from "@/lib/quiz";

export const metadata: Metadata = { title: "The quotes" };

export default async function Quotes() {
  const me = await requirePage();
  const hidden = me.role === "student" && (await hasOpenSession(me.id));
  return (
    <>
      <header className="sky"><Bar role={me.role} /><div className="sky-body wrap"><h1>The quotes</h1><p>Read them here, then test yourself.</p></div></header>
      <main className="wrap">
        {hidden ? (
          <div className="sheet"><h2>Hidden while you&rsquo;re in a quiz</h2><p>Finish or stop your quiz to see the answers again.</p><Link href="/quiz" className="btn" prefetch={false}>Carry on with your quiz</Link></div>
        ) : (
          [...new Set(QUOTES.map((q) => q.theme))].map((theme) => (
            <section key={theme} className="sheet">
              <h2>{theme}</h2>
              <dl className="answers">
                {QUOTES.filter((q) => q.theme === theme).map((q) => (
                  <div key={q.id}><dt className="line">{q.quote}</dt><dd>{q.speaker}, {q.where}</dd><dd><b>{q.technique}.</b> {q.effect}</dd></div>
                ))}
              </dl>
            </section>
          ))
        )}
      </main>
    </>
  );
}
