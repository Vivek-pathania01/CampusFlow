import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export function settings() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key?.startsWith("sb_publishable_")) return null;
  return { url, key };
}

// Supabase exposes provider availability without returning OAuth secrets.
// Leave email login usable if the settings endpoint is temporarily unavailable.
export async function googleAvailable() {
  const config = settings();
  if (!config || process.env.GOOGLE_AUTH_ENABLED === "false") return false;
  try {
    const result = await fetch(new URL("/auth/v1/settings", config.url), {
      headers: { apikey: config.key },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    return result.ok && (await result.json()).external?.google === true;
  } catch {
    return false;
  }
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
