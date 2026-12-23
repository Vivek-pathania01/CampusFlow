"use server";
import { supabase } from "./supabase";
import { getEvents } from "./store";

async function session() {
  const client = await supabase(true);
  const {
    data: { user },
  } = await client.auth.getUser();
  return user ? client : null;
}
export async function refreshEvents() {
  const client = await session();
  return client ? getEvents(client) : null;
}
export async function changeEvent(
  id: string,
  kind: "saved" | "registered" | "waiting",
  active: boolean,
) {
  if (
    !["saved", "registered", "waiting"].includes(kind) ||
    typeof active !== "boolean"
  )
    throw Error("Invalid request");
  const client = await session();
  if (!client) return { login: true } as const;
  const { data, error } = await client.rpc("campus_change", {
    p_event: id,
    p_kind: kind,
    p_active: active,
  });
  if (error) throw Error("Could not change activity");
  return {
    login: false,
    events: await getEvents(client),
    status: data as string,
  } as const;
}

export async function hostEvent(id: string | null, form: FormData | null) {
  const client = await session();
  if (!client) return null;
  const fields = [
    "title",
    "club",
    "category",
    "time",
    "location",
    "description",
    "cover",
  ];
  const details = form
    ? Object.fromEntries(
        fields.map((key) => [key, String(form.get(key) ?? "").trim()]),
      )
    : null;
  const { data, error } = await client.rpc("campus_host", {
    p_id: id,
    p_date: form?.get("date") ?? null,
    p_capacity: form ? Number(form.get("capacity")) : null,
    p_details: details,
  });
  if (error) return null;
  return { id: data as string, events: await getEvents(client) };
}
export async function moderate(id: string) {
  const client = await session();
  if (!client) return false;
  const { data, error } = await client.rpc("campus_moderate", { p_event: id });
  return !error && data === true;
}
export async function checkIn(event: string, ticket: string) {
  const client = await session();
  if (!client) return "Sign in again.";
  const { data, error } = await client.rpc("campus_check", {
    p_event: event,
    p_ticket: ticket,
  });
  return error ? "Could not verify this ticket." : String(data);
}
export async function teamBoard(
  event: string,
  action: "list" | "post" | "remove",
  form?: FormData,
) {
  const client = await session();
  if (!client) return null;
  const { data, error } = await client.rpc("campus_team", {
    p_event: event,
    p_action: action,
    p_name: form?.get("name") ?? null,
    p_skills: form?.get("skills") ?? null,
    p_contact: form?.get("contact") ?? null,
  });
  return error
    ? null
    : (data as {
        name: string;
        skills: string;
        contact: string;
        mine: boolean;
      }[]);
}
