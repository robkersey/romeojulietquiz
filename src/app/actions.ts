"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authClient, currentProfile, recordFailure, safeEqual, studentEmail, tooManyFailures, visibleStudent } from "@/lib/auth";
import { normaliseCode } from "@/lib/code";
import { db } from "@/lib/supabase";

export interface FormState {
  error?: string;
  ok?: string;
}
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const USERNAME = /^[a-z0-9._-]{3,30}$/;
const TOO_MANY = "Too many wrong tries. Wait 15 minutes, then try again.";

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const who = text(form, "who").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!who || !password) return { error: "Enter both boxes to sign in." };
  const email = who.includes("@") ? who : studentEmail(who);
  if (await tooManyFailures(`login:${email}`)) return { error: TOO_MANY };
  const { error } = await (await authClient()).auth.signInWithPassword({ email, password });
  if (error) {
    await recordFailure(`login:${email}`);
    return { error: "That sign-in didn't match. Check both boxes and try again." };
  }
  redirect("/");
}

export async function signOut() {
  await (await authClient()).auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function createParent(_: FormState, form: FormData): Promise<FormState> {
  const code = normaliseCode(process.env.SIGNUP_CODE ?? "");
  if (!code) return { error: "New accounts are switched off. Set SIGNUP_CODE in Vercel to allow them." };
  if (await tooManyFailures("signup")) return { error: TOO_MANY };
  if (!safeEqual(normaliseCode(text(form, "code")), code)) {
    await recordFailure("signup");
    return { error: "That setup code isn't right. It should match SIGNUP_CODE in Vercel. If you've changed it there, redeploy first." };
  }
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!name || name.length > 40) return { error: "Enter your name (up to 40 characters)." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.endsWith(".invalid")) return { error: "Enter a full email address." };
  if (password.length < 10) return { error: "Use a password of at least 10 characters." };
  const { data, error } = await db().auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) return { error: /already/i.test(error?.message ?? "") ? "There's already an account with that email. Sign in instead." : `Couldn't create the account: ${error?.message}` };
  const saved = await db().from("profiles").insert({ id: data.user.id, role: "parent", name });
  if (saved.error) {
    await db().auth.admin.deleteUser(data.user.id);
    return { error: `Couldn't create the account: ${saved.error.message}` };
  }
  await (await authClient()).auth.signInWithPassword({ email, password });
  redirect("/parent");
}

async function parent() {
  const me = await currentProfile();
  if (me?.role !== "parent") redirect("/login");
  return me;
}

export async function addStudent(_: FormState, form: FormData): Promise<FormState> {
  const me = await parent();
  const name = text(form, "name");
  const username = text(form, "username").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!name || name.length > 40) return { error: "Enter a first name (up to 40 characters)." };
  if (!USERNAME.test(username)) return { error: "Usernames are 3 to 30 letters, numbers, dots or dashes." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  const { data, error } = await db().auth.admin.createUser({ email: studentEmail(username), password, email_confirm: true });
  if (error || !data.user) return { error: /already/i.test(error?.message ?? "") ? "That username is taken. Try another." : `Couldn't add them: ${error?.message}` };
  const saved = await db().from("profiles").insert({ id: data.user.id, role: "student", name, username, parent_id: me.id });
  if (saved.error) {
    await db().auth.admin.deleteUser(data.user.id);
    return { error: `Couldn't add them: ${saved.error.message}` };
  }
  revalidatePath("/parent");
  return { ok: `${name} can now sign in with the username “${username}”.` };
}

export async function resetPassword(studentId: string, _: FormState, form: FormData): Promise<FormState> {
  const student = await visibleStudent(await parent(), studentId);
  if (!student) return { error: "Student not found." };
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  const { error } = await db().auth.admin.updateUserById(student.id, { password });
  return error ? { error: `Couldn't change it: ${error.message}` } : { ok: `Password changed for ${student.name}.` };
}

export async function removeStudent(studentId: string, _: FormState, form: FormData): Promise<FormState> {
  const student = await visibleStudent(await parent(), studentId);
  if (!student) return { error: "Student not found." };
  if (text(form, "confirm").toLowerCase() !== student.name.toLowerCase()) return { error: `Type ${student.name} to confirm.` };
  const { error } = await db().auth.admin.deleteUser(student.id);
  if (error) return { error: `Couldn't remove them: ${error.message}` };
  redirect("/parent");
}
