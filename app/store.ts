import type { SupabaseClient } from "@supabase/supabase-js";
import { catalog, categories, type CampusEvent } from "./catalog";
type Details = Pick<
  CampusEvent,
  "title" | "location" | "club" | "description" | "category" | "time"
>;
type EventRow = Omit<
  CampusEvent,
  keyof Details | "date" | "photo" | "offset"
> & { event_date: string; details: (Details & { cover?: string }) | null };
function clock(time: string) {
  const [hour, minutes] = time.split(":");
  return (
    (Number(hour) % 12 || 12) +
    ":" +
    minutes +
    (Number(hour) < 12 ? " AM" : " PM")
  );
}
export async function getEvents(
  client: SupabaseClient,
): Promise<CampusEvent[]> {
  const { data, error } = await client.rpc("campus_events");
  if (error) throw Error("Could not load event activity");
  return (data as EventRow[]).map(
    ({ id, event_date: date, details, ...state }) => {
      const seed = catalog.find((e) => e.id === id);
      const item = details ?? seed;
      if (!item) throw Error("Event missing from catalog");
      const photo =
        seed?.id ??
        catalog.find((c) => c.id === details?.cover)?.id ??
        catalog[categories.indexOf(item.category)].id;
      return {
        club: item.club,
        description: item.description,
        location: item.location,
        category: item.category,
        offset: seed?.offset ?? 0,
        ...state,
        id,
        date,
        photo,
        time: details ? clock(details.time) : item.time,
        title: id === "fest" ? item.title + " " + date.slice(0, 4) : item.title,
      };
    },
  );
}
export function preview(): CampusEvent[] {
  return catalog.map((item) => {
    const day = new Date();
    day.setUTCDate(day.getUTCDate() + item.offset);
    const date = day.toISOString().slice(0, 10);
    return {
      ...item,
      date,
      title:
        item.id === "fest" ? item.title + " " + date.slice(0, 4) : item.title,
      saved: false,
      registered: false,
      waiting: false,
      ticket: null,
      hosting: false,
      attended: false,
      checked: null,
      queue: 0,
      cancelled: false,
      closed: false,
      photo: item.id,
    };
  });
}
