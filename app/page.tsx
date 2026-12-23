import { redirect } from "next/navigation";
import Discover from "./discover";
import { getEvents, preview } from "./store";
import { settings, supabase } from "./supabase";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; error?: string }>;
}) {
  const { code, error } = await searchParams;
  // Supabase's default Site URL points at the home page.
  if (code) redirect("/auth/callback?code=" + encodeURIComponent(code));
  if (error) redirect("/auth?expired=1");
  if (!settings())
    return <Discover initialEvents={preview()} account={null} offline />;
  const client = await supabase();
  const [
    {
      data: { user },
    },
    events,
  ] = await Promise.all([
    client.auth.getUser(),
    getEvents(client).catch(() => null),
  ]);
  const account = user
    ? {
        name:
          typeof user.user_metadata?.full_name === "string" &&
          user.user_metadata.full_name.trim()
            ? user.user_metadata.full_name.trim().slice(0, 60)
            : user.email?.split("@")[0] || "Student",
        email: user.email || "",
        role:
          user.app_metadata?.campus_role === "admin"
            ? "Admin"
            : user.app_metadata?.campus_role === "organizer"
              ? "Organizer"
              : "Student",
      }
    : null;
  return (
    <Discover
      key={user?.id || "guest"}
      initialEvents={events ?? preview()}
      account={account}
      offline={!events}
    />
  );
}
