"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import {
  settings,
  site,
  supabase,
  cookieOptions,
  googleAvailable,
} from "../supabase";

export async function authenticate(form: FormData) {
  const mode = form.get("mode");
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  const full_name = String(form.get("name") || "").trim();
  if (!settings())
    return {
      error: "Supabase is not configured. Check the setup guide in README.md.",
    };
  const client = await supabase(true);
  const jar = await cookies();
  const redirectTo = site() + "/auth/callback";
  const remember = (value: string) =>
    jar.set("campus-flow", value, { ...cookieOptions(), maxAge: 3600 });
  if (mode === "google") {
    if (!(await googleAvailable())) {
      return {
        error: "Google sign-in is unavailable. Try again or use email.",
      };
    }
    remember("google");
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, queryParams: { prompt: "select_account" } },
    });
    return error
      ? { error: "Google sign-in is unavailable." }
      : { url: data.url };
  }
  if (mode !== "update" && (!email.includes("@") || email.length > 254))
    return { error: "Enter a valid email address." };
  if (mode === "forgot") {
    remember("forgot");
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    return error
      ? { error: "Could not send a link. Please wait and retry." }
      : {
          notice:
            "If this account exists, open the reset link in this browser.",
        };
  }
  if (
    !password ||
    password.length > 128 ||
    (mode !== "login" && password.length < 8)
  )
    return { error: "Use 8 to 128 characters for your password." };
  if (mode === "update") {
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user) return { error: "Request a new password reset link." };
    const { error } = await client.auth.updateUser({ password });
    return error
      ? { error: "Try a different password or request a fresh link." }
      : { url: "/" };
  }
  if (mode === "signup") {
    if (!full_name || full_name.length > 60)
      return { error: "Enter your name (up to 60 characters)." };
    remember("signup");
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectTo, data: { full_name } },
    });
    if (error)
      return {
        error:
          error.status === 429
            ? "Too many requests. Please wait before trying again."
            : "Could not create this account. Check the email and password or try signing in.",
      };
    return data.session
      ? { url: "/" }
      : {
          notice:
            "Check your inbox. Open the confirmation link in this browser to finish signing up. If you already have an account, sign in.",
        };
  }
  if (mode !== "login") return { error: "Invalid sign-in request." };
  const { error } = await client.auth.signInWithPassword({ email, password });
  return error
    ? {
        error:
          error.code === "email_not_confirmed"
            ? "Confirm your email before signing in."
            : error.status === 429
              ? "Please wait before trying again."
              : "Unable to sign in. Check your email and password.",
      }
    : { url: "/" };
}

export async function signOut() {
  const client = await supabase(true);
  const { error } = await client.auth.signOut({ scope: "local" });
  redirect(error ? "/auth?logoutError=1" : "/");
}

export async function rename(form: FormData) {
  const full_name = String(form.get("name") || "").trim();
  if (!full_name || full_name.length > 60) return false;
  const client = await supabase(true);
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return false;
  const { error } = await client.auth.updateUser({ data: { full_name } });
  return !error;
}
