"use client";

import { useActionState } from "react";
import { addStudent, createParent, removeStudent, resetPassword, signIn, type FormState } from "@/app/actions";

function Message({ state }: { state: FormState }) {
  return (
    <div aria-live="polite">
      {state.error && <p className="msg">{state.error}</p>}
      {state.ok && <p className="msg ok">{state.ok}</p>}
    </div>
  );
}
function Field({ id, label, help, ...rest }: { id: string; label: string; help?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} required aria-describedby={help ? `${id}-help` : undefined} {...rest} />
      {help && <p className="help" id={`${id}-help`}>{help}</p>}
    </div>
  );
}

export function SignInForm() {
  const [state, action, busy] = useActionState(signIn, {});
  return (
    <form action={action}>
      <Message state={state} />
      <Field id="who" label="Username or email" help="Students use a username. Parents use their email." autoComplete="username" autoCapitalize="none" spellCheck={false} />
      <Field id="password" label="Password" type="password" autoComplete="current-password" />
      <button className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export function SetupForm() {
  const [state, action, busy] = useActionState(createParent, {});
  return (
    <form action={action}>
      <Message state={state} />
      <Field id="code" label="Setup code" help="The SIGNUP_CODE you set in Vercel. Capitals don't matter." autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <Field id="name" label="Your name" autoComplete="given-name" maxLength={40} />
      <Field id="email" label="Email" type="email" autoComplete="email" />
      <Field id="password" label="Password" type="password" help="At least 10 characters." minLength={10} autoComplete="new-password" />
      <button className="btn" disabled={busy}>{busy ? "Creating…" : "Create parent account"}</button>
    </form>
  );
}

export function AddStudentForm() {
  const [state, action, busy] = useActionState(addStudent, {});
  return (
    <form action={action}>
      <Message state={state} />
      <Field id="name" label="First name" autoComplete="off" maxLength={40} />
      <Field id="username" label="Username" help="They'll sign in with this. No email needed." autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={30} />
      <Field id="password" label="Password" type="password" help="At least 8 characters. Let them choose it." minLength={8} autoComplete="new-password" />
      <button className="btn" disabled={busy}>{busy ? "Adding…" : "Add student"}</button>
    </form>
  );
}

export function ResetPasswordForm({ studentId }: { studentId: string }) {
  const [state, action, busy] = useActionState(resetPassword.bind(null, studentId), {});
  return (
    <form action={action}>
      <Message state={state} />
      <Field id="password" label="New password" type="password" minLength={8} autoComplete="new-password" />
      <button className="btn plain" disabled={busy}>Change password</button>
    </form>
  );
}

export function RemoveStudentForm({ studentId, name }: { studentId: string; name: string }) {
  const [state, action, busy] = useActionState(removeStudent.bind(null, studentId), {});
  return (
    <form action={action}>
      <Message state={state} />
      <p>This deletes {name}&rsquo;s sign-in and all their progress. It can&rsquo;t be undone.</p>
      <Field id="confirm" label={`Type ${name} to confirm`} autoComplete="off" />
      <button className="btn danger" disabled={busy}>Remove {name}</button>
    </form>
  );
}
