import AuthForm from "./form";
import { googleAvailable, settings, supabase } from "../supabase";
import { redirect } from "next/navigation";

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    expired?: string;
    logoutError?: string;
    googleError?: string;
  }>;
}) {
  const { mode, expired, logoutError, googleError } = await searchParams;
  const client = settings() ? await supabase() : null;
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (user && mode !== "update" && !logoutError && !expired) redirect("/");
  const initial =
    mode === "update" && user
      ? "update"
      : mode === "signup"
        ? "signup"
        : "login";
  return (
    <main className="authPage">
      <div className="authArt" aria-hidden="true">
        <div>
          <strong>Pulse Fest</strong>
          <span>Central Grounds · CampusFlow event series</span>
        </div>
      </div>
      <section className="authContent">
        <a className="brand" href="/">
          <img src="/icon.svg" alt="" />
          CampusFlow
        </a>
        <AuthForm
          initial={initial}
          google={initial !== "update" && (await googleAvailable())}
          warning={
            googleError
              ? "Google sign-in wasn’t completed. Try again or use email."
              : logoutError
                ? "Sign-out failed. Return to your profile to try again."
                : expired || (mode === "update" && !user)
                  ? "This link is invalid or expired. Open a fresh link in the browser you used to request it."
                  : ""
          }
        />
        <a href="/" className="backHome">
          ← Back to events
        </a>
      </section>
    </main>
  );
}
