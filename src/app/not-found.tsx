import Link from "next/link";
import { Bar } from "@/components/Sky";

export default function NotFound() {
  return (
    <>
      <header className="sky"><Bar /></header>
      <main className="narrow"><h1>That page isn&rsquo;t here</h1><p style={{ marginTop: "1rem" }}><Link href="/">Go to the start</Link></p></main>
    </>
  );
}
