import type { Metadata } from "next";
import Link from "next/link";
import { AddStudentForm } from "@/components/Forms";
import { Bar } from "@/components/Sky";
import { aiEnabled } from "@/lib/ai";
import { requirePage, type Profile } from "@/lib/auth";
import { parentSummary, report } from "@/lib/report";
import { db, must } from "@/lib/supabase";

export const metadata: Metadata = { title: "Your students" };

export default async function Parent() {
  const me = await requirePage("parent");
  const students = (await must(db().from("profiles").select("id,role,name,username,parent_id").eq("parent_id", me.id).order("created_at", { ascending: true }))) as Profile[];
  const rows = await Promise.all(students.map(async (s) => ({ s, summary: parentSummary(s.name, await report(s.id)) })));
  return (
    <>
      <header className="sky"><Bar role="parent" /><div className="sky-body wrap"><h1>{students.length ? "How it's going" : `Welcome, ${me.name}`}</h1>{!students.length && <p>Add your child below, then they can sign in and start.</p>}</div></header>
      <main className="wrap">
        {!aiEnabled() && <p className="msg">Answers about a quote&rsquo;s effect can&rsquo;t be marked yet. Add ANTHROPIC_API_KEY in Vercel, then redeploy.</p>}
        {rows.length > 0 && (
          <section className="sheet"><ul className="people">{rows.map(({ s, summary }) => (
            <li key={s.id}><div><strong>{s.name}</strong><p style={{ margin: "0.25rem 0 0" }}>{summary}</p></div><Link className="btn" href={`/parent/${s.id}`}>See progress</Link></li>
          ))}</ul></section>
        )}
        <section className="sheet">
          {rows.length ? <details><summary>Add another student</summary><AddStudentForm /></details> : <><h2>Add a student</h2><AddStudentForm /></>}
        </section>
      </main>
    </>
  );
}
