import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { site, settings, supabase } from "../../supabase";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  const jar = await cookies();
  const flow = jar.get("campus-flow")?.value;
  let signedIn = false;
  if (code && settings()) {
    const client = await supabase(true);
    const { error } = await client.auth.exchangeCodeForSession(code);
    signedIn = !error;
  }
  // A stray invalid link should not discard a pending password reset.
  if (signedIn || flow === "google") jar.delete("campus-flow");
  const path = signedIn
    ? flow === "forgot"
      ? "/auth?mode=update"
      : "/"
    : flow === "google"
      ? "/auth?googleError=1"
      : "/auth?expired=1";
  const response = NextResponse.redirect(new URL(path, site()));
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
