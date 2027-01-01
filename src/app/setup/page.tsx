import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SetupForm } from "@/components/Forms";
import { Bar } from "@/components/Sky";
import { currentProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "Create a parent account" };

export default async function Setup() {
  if (await currentProfile()) redirect("/");
  return (
    <>
      <header className="sky"><Bar /><div className="sky-body wrap"><h1>Create a parent account</h1><p>You&rsquo;ll add your child next. They don&rsquo;t need an email address.</p></div></header>
      <main className="narrow">
        <div className="sheet"><SetupForm /></div>
        <p style={{ marginTop: "1.25rem" }}><Link href="/login">Sign in instead</Link></p>
      </main>
    </>
  );
}
