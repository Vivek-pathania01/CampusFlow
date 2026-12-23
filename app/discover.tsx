"use client";

import { EventDetail } from "./event-detail";
import { useState, useEffect } from "react";
import {
  Bell,
  Bookmark,
  ChevronDown,
  ChevronRight,
  Code2,
  Compass,
  Trophy,
  GraduationCap,
  LayoutGrid,
  Mountain,
  Music2,
  Palette,
  Search,
  SlidersHorizontal,
  Ticket,
  Users,
  X,
  ClipboardList,
  Plus,
  TicketCheck,
} from "lucide-react";
import {
  categories,
  formatDate,
  soonestFirst,
  type CampusEvent,
} from "./catalog";
import { changeEvent, refreshEvents, moderate } from "./actions";
import { HostForm, TeamBoard, Scanner } from "./participation";
import { recommended } from "./recommend";
import { rename, signOut } from "./auth/actions";
import { Card, Featured, Modal } from "./components";

const navigation = [
  ["Discover", Compass],
  ["My Events", Ticket],
  ["Saved", Bookmark],
  ["Clubs", Users],
  ["Hosting", ClipboardList],
] as const;
const icons = [Code2, Trophy, Music2, Palette, GraduationCap, Mountain];
const defaults = { date: "", available: false, sort: "Soonest first" };
type Filters = typeof defaults;

function FilterPanel({
  current,
  apply,
}: {
  current: Filters;
  apply: (f: Filters) => void;
}) {
  const [draft, set] = useState(current);
  return (
    <div className="panel">
      <h2>Filter events</h2>
      <label>
        Event date
        <input
          type="date"
          value={draft.date}
          onChange={(e) => set({ ...draft, date: e.target.value })}
        />
      </label>
      <label>
        Sort by
        <select
          value={draft.sort}
          onChange={(e) => set({ ...draft, sort: e.target.value })}
        >
          <option>Soonest first</option>
          <option>Most popular</option>
          <option>Recommended</option>
        </select>
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={draft.available}
          onChange={(e) => set({ ...draft, available: e.target.checked })}
        />
        Only events with spots left
      </label>
      <div className="flex gap-3">
        <button className="outlineBtn" onClick={() => apply(defaults)}>
          Reset
        </button>
        <button className="primary grow" onClick={() => apply(draft)}>
          Apply filters
        </button>
      </div>
    </div>
  );
}

export default function Discover({
  initialEvents,
  account,
  offline = false,
}: {
  initialEvents: CampusEvent[];
  account: { name: string; role: string; email: string } | null;
  offline?: boolean;
}) {
  const [events, setEvents] = useState(initialEvents);
  const [page, setPage] = useState<string>("Discover");
  const [panel, setPanel] = useState("");
  const [category, setCategory] = useState("All events");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(defaults);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [read, setRead] = useState("");
  const [detail, setDetail] = useState("");
  const [editing, setEditing] = useState<CampusEvent>();
  const [clubName, setClubName] = useState("");
  async function refresh() {
    try {
      const latest = await refreshEvents();
      if (latest) setEvents(latest);
      else window.location.reload();
    } catch {
      setMessage("Couldn’t refresh. Try again.");
    }
  }
  useEffect(() => {
    if (!account) return;
    const update = () => {
      if (!document.hidden && !busy) void refresh();
    };
    const timer = setInterval(update, 60000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [busy, account]);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const dest =
      params.get("event") ||
      (account ? sessionStorage.getItem("campus-destination") : null);
    if (account) sessionStorage.removeItem("campus-destination");
    if (dest && initialEvents.some((e) => e.id === dest)) setPanel(dest);
    else if (account && navigation.some(([name]) => name === dest))
      setPage(dest!);
    if (params.has("event")) window.history.replaceState(null, "", "/");
    setRead(sessionStorage.getItem("campus-read") || "");
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3200);
    return () => clearTimeout(timer);
  }, [message]);

  const current = events.find((e) => e.id === panel);
  const mine = events.filter((e) => e.registered || e.waiting);
  const updates = mine
    .map((e) =>
      [
        e.id,
        e.date,
        e.time,
        e.location,
        e.cancelled,
        e.waiting,
        e.attended,
      ].join("|"),
    )
    .join(";");
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Kolkata",
  });
  const hosted = events.filter((e) => e.hosting);
  const hosting = page === "Hosting";
  const upcoming = events.filter((e) => !e.cancelled && !e.closed);
  const saved = events.filter((e) => e.saved);
  const filterCount =
    Number(!!filters.date) +
    Number(filters.available) +
    Number(filters.sort !== defaults.sort);
  const clubs = page === "Clubs";
  const query = search.trim().toLowerCase();
  const list =
    page === "My Events"
      ? mine
      : page === "Saved"
        ? saved
        : hosting
          ? hosted
          : upcoming;
  const results = list.filter(
    (e) =>
      [e.title, e.location, e.category, e.club].some((x) =>
        x.toLowerCase().includes(query),
      ) &&
      (category === "All events" || e.category === category) &&
      (!filters.date || filters.date === e.date) &&
      (!filters.available || e.guests < e.capacity),
  );
  if (filters.sort === "Soonest first") results.sort(soonestFirst);
  if (filters.sort === "Most popular")
    results.sort((a, b) => b.guests - a.guests);
  if (filters.sort === "Recommended") {
    const scores = recommended(events);
    results.sort((a, b) => scores.get(b.id)! - scores.get(a.id)!);
  }
  function reset() {
    setSearch("");
    setCategory("All events");
    setFilters(defaults);
  }
  function close() {
    setDetail("");
    setEditing(undefined);
    setPanel("");
    setConfirm(false);
    setMessage("");
  }
  function navigate(next: string) {
    if (!account && ["My Events", "Saved", "Hosting"].includes(next)) {
      sessionStorage.setItem("campus-destination", next);
      window.location.assign("/auth");
      return;
    }
    if (account) void refresh();
    reset();
    close();
    setPage(next);
    window.scrollTo(0, 0);
  }
  async function toggle(
    item: CampusEvent,
    kind: "saved" | "registered" | "waiting",
  ) {
    if (!account) {
      sessionStorage.setItem("campus-destination", item.id);
      window.location.assign("/auth");
      return;
    }
    if (offline) {
      setMessage("Event updates are unavailable. Refresh to retry.");
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const response = await changeEvent(item.id, kind, !item[kind]);
      if (response.login) {
        window.location.assign("/auth");
        return;
      }
      setEvents(response.events);
      setConfirm(false);
      setMessage(
        response.status === "closed"
          ? "Registration has closed."
          : kind === "waiting"
            ? item.waiting
              ? "Left the waitlist"
              : response.status === "waiting"
                ? "Joined the waitlist"
                : "A seat opened up. You’re registered!"
            : response.status === "full"
              ? "Someone just took the last spot."
              : kind === "saved"
                ? item.saved
                  ? "Removed from Saved"
                  : "Added to Saved"
                : item.registered
                  ? "Registration cancelled"
                  : "Registered! Find it in My Events.",
      );
    } catch {
      setMessage("Could not update. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const toast = message ? (
    <div role="status" className="toast">
      {message}
    </div>
  ) : null;
  return (
    <>
      <header>
        <div className="wrap top">
          <button className="brand" onClick={() => navigate("Discover")}>
            <img src="/icon.svg" alt="" />
            CampusFlow
          </button>
          <nav>
            {navigation.map(([name, Icon]) => (
              <button
                key={name}
                aria-current={page === name ? "page" : undefined}
                onClick={() => navigate(name)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <div className="user">
            <button
              className="round bell"
              aria-label="Notifications"
              onClick={() => {
                setPanel("notifications");
                setRead(updates);
                sessionStorage.setItem("campus-read", updates);
              }}
            >
              <Bell size={21} />
              {updates && read !== updates && <i />}
            </button>
            {account ? (
              <button
                className="profile"
                aria-label="Student profile"
                onClick={() => setPanel("profile")}
              >
                <span className="initials">
                  {account.name.slice(0, 1).toUpperCase()}
                </span>
                <ChevronDown size={16} />
              </button>
            ) : (
              <a className="primary loginBtn" href="/auth">
                Sign in
              </a>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        {offline && (
          <p role="alert">
            Preview only. The event database is unavailable. Refresh to retry.
          </p>
        )}
        {page === "Discover" && <Featured events={events} open={setPanel} />}
        {hosting && (
          <section className="hostIntro">
            <div>
              <h2>Organizer desk</h2>
              <p>Publish an event, check tickets and track attendance.</p>
            </div>
            <button className="primary" onClick={() => setPanel("create")}>
              <Plus size={18} />
              Host an event
            </button>
          </section>
        )}
        {hosting && hosted.length > 0 && (
          <div className="metrics">
            {["Events", "Registrations", "On waitlists", "Checked in"].map(
              (label, i) => (
                <div key={label}>
                  <b>
                    {hosted
                      .filter((e) => !e.cancelled)
                      .reduce(
                        (sum, e) =>
                          sum + [1, e.guests, e.queue, e.checked ?? 0][i],
                        0,
                      )}
                  </b>
                  {label}
                </div>
              ),
            )}
          </div>
        )}
        <div className="toolbar">
          <h2>
            {page === "Discover"
              ? "Explore events"
              : hosting
                ? "Your events"
                : page}
          </h2>
          <div className="tools">
            <div className="search">
              <Search size={19} />
              <input
                type="search"
                aria-label="Search"
                placeholder={clubs ? "Search clubs..." : "Search events..."}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {!clubs && (
              <button
                className="outlineBtn"
                aria-label="Filters"
                onClick={() => setPanel("filters")}
              >
                <SlidersHorizontal size={17} />
                <span>Filters</span>
                {filterCount || ""}
              </button>
            )}
          </div>
        </div>
        <div className="chips">
          {["All events", ...categories].map((name, i) => {
            const Icon = i === 0 ? LayoutGrid : icons[i - 1];
            return (
              <button
                key={name}
                aria-pressed={category === name}
                onClick={() => setCategory(name)}
              >
                <Icon />
                {i === 0 && clubs ? "All clubs" : name}
              </button>
            );
          })}
        </div>
        {filterCount > 0 && (
          <button className="clear" onClick={() => setFilters(defaults)}>
            Clear filters <X size={16} />
          </button>
        )}
        {filters.sort === "Recommended" && (
          <p className="sortNote">
            {mine.length + saved.length
              ? "Ranked by similarity to events you’ve saved or joined."
              : "Save or join events to personalize this order."}
          </p>
        )}
        <section
          className="gridList"
          aria-label={clubs ? "Campus clubs" : "Events"}
        >
          {results.map((event) => {
            if (clubs) {
              if (results.find((e) => e.club === event.club) !== event)
                return null;
              const Icon = icons[categories.indexOf(event.category)];
              return (
                <button
                  key={event.id}
                  className="club"
                  onClick={() => {
                    setClubName(event.club);
                    setPanel("club");
                  }}
                >
                  <Icon />
                  <span>
                    <b>{event.club}</b>
                    {upcoming.filter((e) => e.club === event.club).length}{" "}
                    upcoming
                  </span>
                  <ChevronRight />
                </button>
              );
            }
            return (
              <Card
                key={event.id}
                event={event}
                busy={busy}
                open={() => setPanel(event.id)}
                save={() => toggle(event, "saved")}
              />
            );
          })}
        </section>
        {!results.length && (
          <div className="empty">
            <Search size={28} />
            <h3>
              {!list.length && hosting
                ? "Your first event starts here"
                : !list.length && ["Discover", "Clubs"].includes(page)
                  ? "No upcoming events"
                  : !list.length
                    ? page === "Saved"
                      ? "No saved events yet"
                      : "No registrations yet"
                    : "No matches found"}
            </h3>
            <button
              className="primary"
              onClick={() => (list.length ? reset() : navigate("Discover"))}
            >
              {list.length ? "Clear search and filters" : "Explore events"}
            </button>
          </div>
        )}
      </main>
      {!panel && toast}
      {panel && (
        <Modal key={panel} close={close} title={current?.title ?? panel}>
          {panel === "club" && (
            <div className="panel">
              <h2>{clubName}</h2>
              {upcoming
                .filter((e) => e.club === clubName)
                .map((e) => (
                  <button
                    className="outlineBtn"
                    key={e.id}
                    onClick={() => setPanel(e.id)}
                  >
                    {e.title} ·{" "}
                    {formatDate(e.date, { day: "numeric", month: "short" })}
                  </button>
                ))}
            </div>
          )}
          {panel === "create" && (
            <HostForm
              event={editing}
              done={(updated) => {
                setEvents(updated);
                close();
                setPage("Hosting");
                window.scrollTo(0, 0);
              }}
            />
          )}
          {current && detail === "team" && (
            <TeamBoard event={current} name={account?.name ?? ""} />
          )}
          {current && detail === "scan" && (
            <Scanner event={current} refresh={refresh} />
          )}
          {current && detail === "moderate" && account?.role === "Admin" && (
            <div className="panel">
              <h2>Cancel this event?</h2>
              <p>
                {current.title} will leave Discover. Registrations will show as
                cancelled and team posts will be permanently removed.
              </p>
              <button
                className="primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    if (await moderate(current.id)) {
                      await refresh();
                      close();
                    } else setMessage("Unable to cancel this event.");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Confirm cancellation as admin
              </button>
              <button className="outlineBtn" onClick={() => setDetail("")}>
                Go back
              </button>
            </div>
          )}
          {current && !detail && (
            <EventDetail
              current={current}
              busy={busy}
              confirm={confirm}
              setConfirm={setConfirm}
              setMessage={setMessage}
              setDetail={setDetail}
              toggle={toggle}
              edit={() => {
                setEditing(current);
                setPanel("create");
              }}
            />
          )}
          {current &&
            !current.cancelled &&
            !detail &&
            account?.role === "Admin" && (
              <button
                className="authLink mx-7 mb-6"
                onClick={() => setDetail("moderate")}
              >
                Admin · Cancel event
              </button>
            )}
          {panel === "filters" && (
            <FilterPanel
              current={filters}
              apply={(f) => {
                setFilters(f);
                close();
              }}
            />
          )}
          {panel === "notifications" && (
            <div className="panel">
              <h2>Notifications</h2>
              {!mine.length && (
                <p>Your registration updates will appear here.</p>
              )}
              {mine.map((e) => (
                <button
                  key={e.id}
                  className="outlineBtn"
                  onClick={() => setPanel(e.id)}
                >
                  {e.cancelled
                    ? "Cancelled"
                    : e.attended
                      ? "Checked in"
                      : e.closed
                        ? "Ended"
                        : e.waiting
                          ? "Waitlisted"
                          : e.date === today
                            ? "Today at " + e.time
                            : "Registered"}{" "}
                  · {e.title} ·{" "}
                  {formatDate(e.date, { month: "short", day: "numeric" })}
                </button>
              ))}
            </div>
          )}
          {panel === "profile" && account && (
            <div className="panel">
              <div style={{ overflowWrap: "anywhere" }}>
                <span className="tag">
                  {hosted.length && account.role === "Student"
                    ? "Student organizer"
                    : account.role}
                </span>
                <h2 className="mt-3">{account.name}</h2>
                <p>{account.email}</p>
              </div>
              <p className="flex items-center gap-2">
                <TicketCheck size={18} />
                {mine.filter((e) => e.attended).length} verified attendances
              </p>
              <form
                className="editName"
                action={async (form) => {
                  if (await rename(form)) window.location.reload();
                  else setMessage("Unable to update your name.");
                }}
              >
                <label>
                  Display name
                  <input
                    name="name"
                    required
                    defaultValue={account.name}
                    maxLength={60}
                  />
                </label>
                <button className="primary">Update</button>
              </form>
              <button
                className="outlineBtn"
                onClick={() => navigate("My Events")}
              >
                My Events ({mine.length})
              </button>
              <button className="outlineBtn" onClick={() => navigate("Saved")}>
                Saved ({saved.length})
              </button>
              <form action={signOut}>
                <button className="authLink">Sign out</button>
              </form>
              <a href="/auth?mode=update" className="authLink">
                Change password
              </a>
            </div>
          )}
          {toast}
        </Modal>
      )}
    </>
  );
}
