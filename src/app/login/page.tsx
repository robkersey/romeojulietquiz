import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/Forms";
import { Bar } from "@/components/Sky";
import { currentProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function Login() {
  if (await currentProfile()) redirect("/");
  return (
    <>
      <header className="sky"><Bar /><div className="sky-body wrap"><h1>Learn the quotes by heart</h1><p>Romeo and Juliet, ten questions at a time.</p></div></header>
      <main className="narrow">
        <div className="sheet"><h2>Sign in</h2><SignInForm /></div>
        <p style={{ marginTop: "1.25rem" }}>Setting this up for your child? <Link href="/setup">Create a parent account</Link></p>
      </main>
    </>
  );
}
