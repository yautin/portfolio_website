import { useState } from "react";
import { supabase } from "./supabaseClient";

const legend = {
  signin: "Sign in",
  signup: "Create account",
  forgot: "Send reset link",
  recovery: "Save new password",
};

export default function AuthCard({ session, recovery = false, done }) {
  const [mode, choose] = useState(recovery ? "recovery" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const redirect = window.location.origin + "/fun";

  if (!supabase) return null;

  const switchTo = next => {
    choose(next);
    setPassword("");
    setMsg(null);
  };

  const run = async (task, note) => {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const { error } = await task();
      if (error) throw error;
      if (note) setMsg({ text: note });
    } catch (error) {
      setMsg({ failed: true, text: error.message || "Couldn’t reach your account. Try again." });
    } finally {
      setBusy(false);
    }
  };
  const alert = msg && <p className="af-message" role={msg.failed ? "alert" : "status"}>{msg.text}</p>;
  if (session && !recovery) return (
    <div className="af-auth">
      <p className="ar-kicker">Signed in</p>
      <p className="af-email">{session.user.email || "Player account"}</p>
      <p className="ar-help">Sign out to return to the guest records on this device.</p>
      <button type="button" className="ar-secondary" disabled={busy}
        onClick={() => run(() => supabase.auth.signOut({ scope: "local" }))}>
        {busy ? "Signing out…" : "Sign out"}
      </button>
      {alert}
    </div>
  );
  const submit = event => {
    event.preventDefault();
    const address = email.trim();
    if (mode === "forgot") return run(
      () => supabase.auth.resetPasswordForEmail(address, { redirectTo: redirect }),
      "Check your email for a link to set a new password."
    );
    if (mode === "signup") return run(
      () => supabase.auth.signUp({ email: address, password, options: { emailRedirectTo: redirect } }),
      "Check your email to confirm your account."
    );
    if (recovery) return run(async () => {
      const result = await supabase.auth.updateUser({ password });
      if (!result.error) done();
      return result;
    });
    return run(() => supabase.auth.signInWithPassword({ email: address, password }));
  };
  const google = () => run(() => supabase.auth.signInWithOAuth({
    provider: "google", options: { redirectTo: redirect },
  }));
  const usingPassword = mode !== "forgot";
  const signingIn = mode === "signin";
  return (
    <div className="af-auth">
      {(signingIn || mode === "signup") && <>
        <p className="ar-help">{signingIn
          ? "Sync across devices. Copy guest results only if you choose."
          : "Create an account to keep your records across devices."}</p>
        <button type="button" className="ar-secondary" disabled={busy} onClick={google}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
        </svg>
          Continue with Google
        </button>
        <p className="af-or">or</p>
      </>}
      {mode === "forgot" && <p className="ar-help">Enter your email to request a password reset link.</p>}
      <form onSubmit={submit}>
        {!recovery && <label>Email
          <input name="email" type="email" autoComplete="email" value={email} disabled={busy}
            onChange={e => setEmail(e.target.value)} required />
        </label>}
        {usingPassword && <label>{recovery ? "New password" : "Password"}
          <input name="password" type="password" autoComplete={signingIn ? "current-password" : "new-password"}
            value={password} disabled={busy} minLength={6} required onChange={e => setPassword(e.target.value)} />
        </label>}
        <button type="submit" className="ar-primary" disabled={busy}>
          {busy ? "Please wait…" : legend[mode]}
        </button>
      </form>
      {alert}
      {!recovery && <div className="af-log-links">
        {signingIn ? <>
          <button type="button" className="ar-text" disabled={busy} onClick={() => switchTo("signup")}>Create account</button>
          <button type="button" className="ar-text" disabled={busy} onClick={() => switchTo("forgot")}>Forgot password?</button>
        </> :
          <button type="button" className="ar-text" disabled={busy} onClick={() => switchTo("signin")}>Back to sign in</button>}
      </div>}
    </div>
  );
}
