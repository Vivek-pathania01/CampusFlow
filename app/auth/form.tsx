"use client";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, MailCheck } from "lucide-react";
import { authenticate } from "./actions";

const labels = {
  login: [
    "Welcome back",
    "Sign in to manage your events and saved spots.",
    "Sign in",
  ],
  signup: [
    "Create your account",
    "Join your campus community and discover events.",
    "Create account",
  ],
  forgot: [
    "Reset your password",
    "Enter your account email to get a reset link.",
    "Send reset link",
  ],
  update: [
    "Choose a new password",
    "Use at least 8 characters.",
    "Update password",
  ],
};
type Mode = keyof typeof labels;
export default function AuthForm({
  initial,
  warning,
  google,
}: {
  initial: Mode;
  warning: string;
  google: boolean;
}) {
  const [mode, setMode] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(warning);
  const [notice, setNotice] = useState("");
  const [visible, show] = useState(false);
  const [title, subtitle, submit] = labels[mode];
  function change(next: Mode) {
    setMode(next);
    setError("");
    setNotice("");
    show(false);
  }
  async function run(form: FormData) {
    setBusy(true);
    setError("");
    try {
      const result = await authenticate(form);
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      setError(result.error || "");
      setNotice(result.notice || "");
    } catch {
      setError("Couldn’t reach the server. Try again.");
    }
    setBusy(false);
  }
  if (notice)
    return (
      <div className="authBox" role="status">
        <MailCheck color="var(--accent)" size={38} />
        <h1>Check your email</h1>
        <p>{notice}</p>
        <button className="primary" onClick={() => change("login")}>
          Back to sign in
        </button>
      </div>
    );
  return (
    <form
      key={mode}
      method="post"
      className="authBox"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        form.set("mode", mode);
        run(form);
      }}
    >
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {google && (mode === "signup" || mode === "login") && (
        <>
          <button
            type="button"
            className="outlineBtn googleButton"
            disabled={busy}
            onClick={() => {
              const form = new FormData();
              form.set("mode", "google");
              run(form);
            }}
          >
            <span aria-hidden="true" className="googleLogo" /> Continue with
            Google
          </button>
          <div className="divider">or use email</div>
        </>
      )}
      {mode === "signup" && (
        <label>
          Full name
          <input
            name="name"
            autoComplete="name"
            placeholder="Your name"
            maxLength={60}
            required
          />
        </label>
      )}
      {mode !== "update" && (
        <label>
          Email address
          <input
            name="email"
            type="email"
            placeholder="you@college.edu"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
      )}
      {mode !== "forgot" && (
        <div>
          <div className="flex justify-between">
            <label htmlFor="password">
              {mode === "update" ? "New password" : "Password"}
            </label>
            {mode === "login" && (
              <button
                type="button"
                className="authLink"
                disabled={busy}
                onClick={() => change("forgot")}
              >
                Forgot password?
              </button>
            )}
          </div>
          <div className="passwordField">
            <input
              id="password"
              name="password"
              type={visible ? "text" : "password"}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              required
              minLength={mode === "login" ? 1 : 8}
              maxLength={128}
              placeholder={
                mode === "login"
                  ? "Enter your password"
                  : "At least 8 characters"
              }
            />
            <button
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => show(!visible)}
            >
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
      )}
      {error && <div role="alert">{error}</div>}
      <button disabled={busy} className="primary">
        {busy ? "Please wait…" : submit}
        <ArrowRight size={17} />
      </button>
      {mode !== "update" && (
        <div className="switchMode">
          {mode === "login"
            ? "New to CampusFlow? "
            : mode === "signup"
              ? "Already have an account? "
              : ""}
          <button
            type="button"
            disabled={busy}
            className="authLink"
            onClick={() => change(mode === "login" ? "signup" : "login")}
          >
            {mode === "login" ? "Create account" : "Sign in"}
          </button>
        </div>
      )}
    </form>
  );
}
