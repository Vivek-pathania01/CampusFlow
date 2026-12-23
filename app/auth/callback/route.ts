import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { site, settings, supabase } from "../../supabase";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  const jar = await cookies();
  let path = "/auth?expired=1";
  if (code && settings()) {
    const client = await supabase(true);
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) {
      path =
        jar.get("campus-flow")?.value === "forgot" ? "/auth?mode=update" : "/";
      jar.delete("campus-flow");
    }
  }
  const response = NextResponse.redirect(new URL(path, site()));
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
