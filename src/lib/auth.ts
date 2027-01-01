import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./supabase";

export interface Profile {
  id: string;
  role: "parent" | "student";
  name: string;
  username: string | null;
  parent_id: string | null;
}

/** Students have no email: Supabase Auth needs one, so they get an address that can never receive mail. */
export const studentEmail = (username: string) => `${username}@students.invalid`;

export async function authClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY must be set (see .env.example)");
  const store = await cookies();
  return createServerClient(url, key, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.INSECURE_COOKIES },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const c of list) store.set(c.name, c.value, c.options);
        } catch {
          /* server components can't set cookies; the proxy refreshes them instead */
        }
      },
    },
  });
}

export const currentProfile = cache(async (): Promise<Profile | null> => {
  const { data } = await (await authClient()).auth.getUser();
  if (!data.user) return null;
  const res = await db().from("profiles").select("id,role,name,username,parent_id").eq("id", data.user.id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as Profile | null;
});

export async function requirePage(role?: Profile["role"]): Promise<Profile> {
  const me = await currentProfile();
  if (!me) redirect("/login");
  if (role && me.role !== role) redirect(me.role === "parent" ? "/parent" : "/");
  return me;
}

/** The student, if this viewer is that student or their parent. Otherwise null. */
export async function visibleStudent(me: Profile, studentId: string): Promise<Profile | null> {
  if (me.role === "student") return me.id === studentId ? me : null;
  if (!/^[0-9a-f-]{36}$/i.test(studentId)) return null;
  const { data } = await db().from("profiles").select("id,role,name,username,parent_id").eq("id", studentId).eq("parent_id", me.id).maybeSingle();
  return data as Profile | null;
}

const WINDOW_MINUTES = 15;
const MAX_FAILURES = 10;

export async function tooManyFailures(key: string): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
  const { data, error } = await db().from("auth_failures").select("id").eq("key", key).gte("at", since).limit(MAX_FAILURES);
  if (error) throw new Error(error.message);
  return (data?.length ?? 0) >= MAX_FAILURES;
}
export async function recordFailure(key: string) {
  await db().from("auth_failures").insert({ key });
}

const digest = (s: string) => createHash("sha256").update(s).digest();
export const safeEqual = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
