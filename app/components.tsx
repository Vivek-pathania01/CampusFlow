import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  Sparkles,
  X,
} from "lucide-react";
import { formatDate, type CampusEvent } from "./catalog";

export function Modal({
  close,
  children,
  title,
}: {
  close: () => void;
  children: React.ReactNode;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="relative">
        <button aria-label="Close" className="round close" onClick={close}>
          <X size={18} />
        </button>
        {children}
      </div>
    </dialog>
  );
}

export function Featured({
  events,
  open,
}: {
  events: CampusEvent[];
  open: (id: string) => void;
}) {
  const [slide, setSlide] = useState(0);
  const slides = Array.from(
    new Set(["fest", "hack", "hike", ...events.map((e) => e.id)]),
  )
    .filter((id) =>
      events.some((e) => e.id === id && !e.closed && !e.cancelled),
    )
    .slice(0, 3);
  if (!slides.length) return null;
  const active = slide % slides.length;
  const event = events.find((e) => e.id === slides[active]);
  if (!event) return null;
  return (
    <section
      className="hero"
      aria-label="Featured events"
      style={{ backgroundImage: "url(/" + event.photo + ".webp)" }}
    >
      <div className="heroContent" aria-live="polite">
        <span className="eyebrow">
          <Sparkles size={15} fill="currentColor" /> Featured event
        </span>
        <h1>{event.title}</h1>
        <div className="info">
          <span>
            <CalendarDays />
            {formatDate(event.date, {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </span>
          <span>
            <Clock3 />
            {event.time}
          </span>
          <span>
            <MapPin />
            {event.location}
          </span>
        </div>
        <button className="heroButton" onClick={() => open(event.id)}>
          View event <ArrowRight size={18} />
        </button>
      </div>
      {slides.length > 1 && (
        <>
          <div className="dots">
            {slides.map((id, i) => (
              <button
                key={id}
                aria-label={"Feature " + events.find((e) => e.id === id)?.title}
                aria-current={i === active}
                onClick={() => setSlide(i)}
              />
            ))}
          </div>
          <div className="arrows">
            <button
              className="round"
              aria-label="Previous event"
              onClick={() =>
                setSlide((slide + slides.length - 1) % slides.length)
              }
            >
              <ChevronLeft />
            </button>
            <button
              className="round"
              aria-label="Next event"
              onClick={() => setSlide((slide + 1) % slides.length)}
            >
              <ChevronRight />
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export function Tag({ event }: { event: CampusEvent }) {
  return <span className={"tag " + event.photo}>{event.category}</span>;
}

export function Attendees({ event }: { event: CampusEvent }) {
  return (
    <span className="attendees">
      <meter
        aria-label="Capacity"
        min={0}
        max={event.capacity}
        value={event.guests}
      />
      {event.guests} / {event.capacity} seats
    </span>
  );
}

export function Card({
  event,
  open,
  save,
  busy,
}: {
  event: CampusEvent;
  open: () => void;
  save: () => void;
  busy: boolean;
}) {
  return (
    <article className="card">
      <div className="photo">
        <img loading="lazy" src={"/" + event.photo + ".webp"} alt="" />
        <time dateTime={event.date}>
          {formatDate(event.date, { month: "short" })}
          <b>{event.date.slice(-2)}</b>
        </time>
        <button
          className="round save"
          aria-label={(event.saved ? "Unsave " : "Save ") + event.title}
          aria-pressed={event.saved}
          disabled={busy}
          onClick={save}
        >
          <Bookmark size={18} fill={event.saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="details">
        <div className="flex items-center gap-3">
          <Tag event={event} />
          <span className="meta">
            <Clock3 />
            {event.time}
          </span>
        </div>
        <h3>
          <button onClick={open}>{event.title}</button>
        </h3>
        <div className="meta">
          <MapPin />
          {event.location}
        </div>
        <footer>
          <Attendees event={event} />
          {event.cancelled ? (
            "Cancelled"
          ) : event.attended ? (
            "Attended"
          ) : event.closed ? (
            "Past"
          ) : event.waiting ? (
            "Waitlisted"
          ) : event.registered ? (
            <span className="registered">
              <Check size={15} />
              Registered
            </span>
          ) : event.capacity === event.guests ? (
            "Waitlist"
          ) : (
            <span className="free">Free</span>
          )}
        </footer>
      </div>
    </article>
  );
}
