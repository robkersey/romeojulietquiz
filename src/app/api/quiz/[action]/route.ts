import { NextResponse } from "next/server";
import { z } from "zod";
import { MarkingUnavailable } from "@/lib/ai";
import { currentProfile } from "@/lib/auth";
import { answer, finish, hint, next, QuizError, start } from "@/lib/quiz";

export const maxDuration = 60;

const short = z.string().max(300).optional();
const Body = z.object({
  sessionId: z.uuid().optional(),
  questionId: z.uuid().optional(),
  rev: z.number().int().optional(),
  answer: z
    .object({ choice: z.number().int().min(0).max(3).optional(), gaps: z.array(z.string().max(60)).max(12).optional(), W: short, S: short, T: short, E: z.string().max(1000).optional() })
    .optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  try {
    if (!request.headers.get("content-type")?.includes("application/json")) return NextResponse.json({ error: "Expected JSON" }, { status: 415 });
    const me = await currentProfile();
    if (!me) return NextResponse.json({ error: "You've been signed out. Sign in again." }, { status: 401 });
    if (me.role !== "student") return NextResponse.json({ error: "Only students can take the quiz" }, { status: 403 });
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "That answer couldn't be read" }, { status: 400 });
    const { sessionId, questionId, rev, answer: given } = parsed.data;
    const { action } = await params;
    if (action === "start") return NextResponse.json(await start(me.id));
    if (action === "next" && sessionId) return NextResponse.json({ question: await next(me.id, sessionId) });
    if (action === "finish" && sessionId) return NextResponse.json(await finish(me.id, sessionId));
    if (action === "hint" && questionId) return NextResponse.json({ question: await hint(me.id, questionId) });
    if (action === "answer" && questionId && given && rev !== undefined) return NextResponse.json({ question: await answer(me.id, questionId, rev, given) });
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (e instanceof QuizError) return NextResponse.json({ error: e.message }, { status: e.status });
    if (e instanceof MarkingUnavailable) return NextResponse.json({ error: e.message }, { status: 503 });
    console.error(e);
    return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 500 });
  }
}
