import type { Metadata } from "next";
import { Quiz } from "@/components/Quiz";
import { requirePage } from "@/lib/auth";

export const metadata: Metadata = { title: "Quiz" };

export default async function QuizPage() {
  await requirePage("student");
  return <Quiz />;
}
