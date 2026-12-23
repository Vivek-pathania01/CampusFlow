import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export function settings() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key?.startsWith("sb_publishable_")) return null;
  return { url, key };
}

export function site() {
  const productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const fallback = productionDomain
    ? `https://${productionDomain}`
    : "http://localhost:3000";
  return new URL(process.env.SITE_URL || fallback).origin;
}
export const cookieOptions = () => ({
  httpOnly: true,
  secure: site().startsWith("https:"),
  sameSite: "lax" as const,
  path: "/",
});

// Each request has its own client. Server components only read cookies.
// Proxy handles refresh, while actions and the callback can write directly.
export async function supabase(writable = false) {
  const config = settings();
  if (!config) throw Error("Supabase configuration missing");
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: cookieOptions(),
    cookies: {
      getAll: () => jar.getAll(),
      setAll(changes) {
        if (writable)
          for (const { name, value, options } of changes)
            jar.set(name, value, options);
      },
    },
  });
}
