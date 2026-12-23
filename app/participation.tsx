"use client";
import { useEffect, useRef, useState } from "react";
import { CalendarPlus, Camera, ScanLine, Users, Ticket } from "lucide-react";
import { teamBoard, hostEvent, checkIn } from "./actions";
import { categories, catalog, clock24, type CampusEvent } from "./catalog";

function calendarLink(event: CampusEvent) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    location: event.location,
    details: event.description,
    ctz: "Asia/Kolkata",
  });
  const start = Date.parse(
    event.date + "T" + clock24(event.time) + ":00+05:30",
  );
  const stamp = (time: number) =>
    new Date(time).toISOString().replace(/[-:]/g, "").replace(".000Z", "Z");
  // The event editor captures a start time. Suggest an editable one-hour block.
  params.set("dates", stamp(start) + "/" + stamp(start + 3600000));
  return "https://calendar.google.com/calendar/render?" + params;
}

export function TicketView({ event }: { event: CampusEvent }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (event.ticket)
      import("qrcode")
        .then((qr) => qr.toDataURL(event.ticket!, { width: 260, margin: 2 }))
        .then(setUrl);
  }, [event.ticket]);
  return (
    <section className="pass">
      <b>
        <Ticket size={18} />
        {event.attended ? "Checked in" : "Your entry pass"}
      </b>
      {url && <img src={url} alt="Check-in QR code" />}
      <code>{event.ticket}</code>
      <a href={calendarLink(event)} target="_blank" rel="noreferrer">
        <CalendarPlus size={16} />
        Add to Google Calendar
      </a>
    </section>
  );
}

export function TeamBoard({
  event,
  name,
}: {
  event: CampusEvent;
  name: string;
}) {
  const [members, setMembers] = useState<Awaited<ReturnType<typeof teamBoard>>>(
    [],
  );
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(true);
  async function update(action: "post" | "list" | "remove", form?: FormData) {
    setBusy(true);
    try {
      setMembers(await teamBoard(event.id, action, form));
    } catch {
      setMembers(null);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void update("list");
  }, [event.id]);
  const mine = members?.find((m) => m.mine);
  return (
    <div className="panel fields">
      <h2>Find teammates</h2>
      <p>{event.title} · Registered participants only</p>
      <input
        aria-label="Search skills"
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search skills"
      />
      {!members ? (
        <p role="alert">Unable to load this board. Check your registration.</p>
      ) : busy ? (
        <p>Loading…</p>
      ) : !members.length ? (
        <p>Be the first to post your skills.</p>
      ) : (
        members
          .filter((m) => m.skills.toLowerCase().includes(search.toLowerCase()))
          .map((m, i) => (
            <div key={i} className="listing">
              <b>{m.name}</b>
              <p>{m.skills}</p>
              {m.contact}
            </div>
          ))
      )}
      {mine ? (
        <button
          disabled={busy}
          className="outlineBtn"
          onClick={() => update("remove")}
        >
          Remove my post
        </button>
      ) : (
        <form
          className="fields"
          onSubmit={(e) => {
            e.preventDefault();
            update("post", new FormData(e.currentTarget));
          }}
        >
          <input type="hidden" name="name" value={name} />
          <label>
            Skills and teammates needed
            <input
              name="skills"
              required
              maxLength={120}
              placeholder="I build apps and need a designer"
            />
          </label>
          <label>
            Contact handle
            <input
              name="contact"
              required
              maxLength={80}
              placeholder="Your preferred @handle"
            />
          </label>
          <p>
            Posting shares your name, skills and handle with other registered
            participants until you remove the post or cancel your spot.
          </p>
          <button className="primary" disabled={busy}>
            <Users size={17} />
            Post to team board
          </button>
        </form>
      )}
    </div>
  );
}

export function HostForm({
  event,
  done,
}: {
  event?: CampusEvent;
  done: (events: CampusEvent[]) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [confirm, setConfirm] = useState(false);
  async function save(form: FormData | null) {
    setBusy(true);
    setError(false);
    try {
      const result = await hostEvent(event?.id ?? null, form);
      if (result) {
        done(result.events);
        return;
      }
    } catch {}
    setBusy(false);
    setError(true);
  }
  return (
    <form
      className="panel fields"
      onSubmit={(e) => {
        e.preventDefault();
        save(new FormData(e.currentTarget));
      }}
    >
      <h2>{event ? "Edit event" : "Host an event"}</h2>
      <label>
        Event name
        <input
          required
          name="title"
          defaultValue={event?.title}
          maxLength={90}
          placeholder="e.g. Sunday sketch walk"
        />
      </label>
      <label>
        Organizer or club
        <input
          required
          name="club"
          defaultValue={event?.club}
          maxLength={90}
          placeholder="Club or student name"
        />
      </label>
      <div className="fieldPair">
        <label>
          Date
          <input
            required
            name="date"
            type="date"
            defaultValue={event?.date}
            min={new Date().toLocaleDateString("sv-SE", {
              timeZone: "Asia/Kolkata",
            })}
          />
        </label>
        <label>
          Start time (IST)
          <input
            required
            name="time"
            type="time"
            defaultValue={event ? clock24(event.time) : undefined}
          />
        </label>
      </div>
      <label>
        Venue
        <input
          required
          name="location"
          defaultValue={event?.location}
          maxLength={90}
        />
      </label>
      <div className="fieldPair">
        <label>
          Category
          <select name="category" defaultValue={event?.category}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Seats
          <input
            type="number"
            name="capacity"
            defaultValue={event?.capacity ?? 30}
            readOnly={!!event}
            required
            min={1}
            max={10000}
          />
        </label>
      </div>
      <fieldset>
        <legend>Cover photo</legend>
        <div className="covers">
          {catalog.map((eventPhoto, i) => (
            <label key={eventPhoto.id}>
              <input
                className="sr-only"
                type="radio"
                aria-label={eventPhoto.title}
                value={eventPhoto.id}
                name="cover"
                defaultChecked={event ? eventPhoto.id === event.photo : i === 0}
              />
              <img alt="" src={"/" + eventPhoto.id + ".webp"} />
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        What should students know?
        <textarea
          name="description"
          defaultValue={event?.description}
          maxLength={1400}
          required
          rows={3}
        />
      </label>
      {error && (
        <p role="alert">Couldn’t save. Check the fields and your session.</p>
      )}
      {confirm ? (
        <>
          <p>This cancels the event for everyone and removes team posts.</p>
          <button
            disabled={busy}
            className="primary"
            type="button"
            onClick={() => save(null)}
          >
            Confirm event cancellation
          </button>
          <button
            type="button"
            className="authLink"
            onClick={() => setConfirm(false)}
          >
            Keep event
          </button>
        </>
      ) : (
        <>
          <button disabled={busy} className="primary">
            {busy ? "Saving…" : event ? "Save changes" : "Publish event"}
          </button>
          {event ? (
            <button
              type="button"
              className="authLink"
              onClick={() => setConfirm(true)}
            >
              Cancel event
            </button>
          ) : (
            <p>Visible to everyone. Capacity is fixed once published.</p>
          )}
        </>
      )}
    </form>
  );
}

export function Scanner({
  event,
  refresh,
}: {
  event: CampusEvent;
  refresh: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState(false);
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  async function verify(value: string) {
    setCamera(false);
    const ticket = value.trim();
    if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(ticket)) {
      setResult("Invalid ticket format.");
      return;
    }
    setBusy(true);
    try {
      const status = await checkIn(event.id, ticket);
      setResult(status);
      if (status === "Checked in") refresh();
    } catch {
      setResult("Connection failed. Try again.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!camera) return;
    let closed = false;
    let controls: { stop: () => void } | undefined;
    async function start() {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (!video.current || closed) return;
      controls = await new BrowserQRCodeReader().decodeFromVideoDevice(
        undefined,
        video.current,
        (code, _, scanner) => {
          if (code && !closed) {
            scanner.stop();
            void verify(code.getText());
          }
        },
      );
      if (closed) controls.stop();
    }
    start().catch(() => {
      setCamera(false);
      setResult("Camera unavailable. Enter the ticket code below.");
    });
    return () => {
      closed = true;
      controls?.stop();
    };
  }, [camera]);
  return (
    <div className="panel fields">
      <h2>Check in</h2>
      <p>
        {event.title} · {event.checked} of {event.guests} checked in
      </p>
      {camera && <video muted playsInline ref={video} />}
      <button
        className="outlineBtn"
        disabled={busy}
        onClick={() => {
          setResult("");
          setCamera(!camera);
        }}
      >
        <Camera size={16} />
        {camera ? "Stop camera" : "Scan QR code"}
      </button>
      <form
        className="fields"
        onSubmit={(e) => {
          e.preventDefault();
          verify(String(new FormData(e.currentTarget).get("ticket")));
        }}
      >
        <label>
          Ticket code
          <input
            name="ticket"
            required
            placeholder="Paste code from entry pass"
          />
        </label>
        <button className="primary" disabled={busy}>
          <ScanLine size={17} />
          Check ticket
        </button>
      </form>
      <b role="status">{result}</b>
    </div>
  );
}
