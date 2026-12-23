import {
  CalendarDays,
  Clock3,
  Check,
  Bookmark,
  Link2,
  MapPin,
  ScanLine,
  UsersRound,
} from "lucide-react";
import { formatDate, type CampusEvent } from "./catalog";
import { TicketView } from "./participation";
import { Tag, Attendees } from "./components";

type Props = {
  current: CampusEvent;
  busy: boolean;
  confirm: boolean;
  setConfirm: (visible: boolean) => void;
  setMessage: (message: string) => void;
  setDetail: (next: "team" | "scan") => void;
  toggle: (item: CampusEvent, kind: "registered" | "saved" | "waiting") => void;
  edit: () => void;
};
export function EventDetail({
  current,
  busy,
  confirm,
  setConfirm,
  setMessage,
  setDetail,
  toggle,
  edit,
}: Props) {
  return (
    <>
      <img src={"/" + current.photo + ".webp"} alt="" className="cover" />
      <div className="panel">
        <div className="flex items-center justify-between">
          <Tag event={current} />
          <button
            className="authLink flex items-center gap-1"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  location.origin + "/?event=" + encodeURIComponent(current.id),
                );
                setMessage("Event link copied");
              } catch {
                setMessage("Copy unavailable in this browser.");
              }
            }}
          >
            <Link2 size={15} />
            Copy link
          </button>
        </div>
        <div>
          <h2>{current.title}</h2>
          <p>Hosted by {current.club}</p>
        </div>
        <div className="info">
          <span>
            <CalendarDays />
            {formatDate(current.date, {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
          <span>
            <Clock3 />
            {current.time}
          </span>
          <span>
            <MapPin />
            {current.location}
          </span>
        </div>
        <p>{current.description}</p>
        <div className="flex justify-between items-center">
          <Attendees event={current} />
          <b>
            {current.capacity - current.guests}{" "}
            {current.capacity - current.guests === 1 ? "spot" : "spots"} left
          </b>
        </div>
        {current.hosting && !current.cancelled && (
          <div className="hostControls">
            <b>
              {current.checked} checked in · {current.queue} waiting
            </b>
            <div className="flex gap-2">
              <button
                className="primary grow"
                onClick={() => setDetail("scan")}
              >
                <ScanLine size={18} />
                Check in
              </button>
              <button className="outlineBtn" onClick={edit}>
                Edit event
              </button>
            </div>
          </div>
        )}
        {current.cancelled || current.closed || current.attended ? (
          <div className="flex items-center justify-between">
            <b>
              {current.cancelled
                ? "Cancelled by organizer"
                : current.attended
                  ? "Attendance verified"
                  : "Event ended"}
            </b>
            {current.saved && (
              <button
                className="authLink"
                onClick={() => toggle(current, "saved")}
              >
                Remove bookmark
              </button>
            )}
          </div>
        ) : confirm ? (
          <>
            <b>Release your spot?</b>
            <div className="flex gap-2">
              <button className="outlineBtn" onClick={() => setConfirm(false)}>
                Keep spot
              </button>
              <button
                disabled={busy}
                className="primary grow"
                onClick={() => toggle(current, "registered")}
              >
                Confirm cancellation
              </button>
            </div>
          </>
        ) : (
          <div className="flex gap-2">
            {current.waiting ? (
              <button
                disabled={busy}
                className="outlineBtn grow"
                onClick={() => toggle(current, "waiting")}
              >
                Leave waitlist
              </button>
            ) : current.registered ? (
              <button
                className="outlineBtn grow"
                onClick={() => setConfirm(true)}
              >
                <Check size={16} />
                Registered · Cancel
              </button>
            ) : (
              <button
                className="primary grow"
                disabled={busy}
                onClick={() =>
                  toggle(
                    current,
                    current.capacity <= current.guests
                      ? "waiting"
                      : "registered",
                  )
                }
              >
                {current.capacity <= current.guests
                  ? "Join waitlist"
                  : "Register for free"}
              </button>
            )}
            <button
              className="outlineBtn"
              aria-label={current.saved ? "Unsave" : "Save"}
              aria-pressed={current.saved}
              disabled={busy}
              onClick={() => toggle(current, "saved")}
            >
              <Bookmark
                size={18}
                fill={current.saved ? "currentColor" : "none"}
              />
            </button>
          </div>
        )}
        {current.registered && !current.cancelled && !confirm && (
          <>
            <button className="outlineBtn" onClick={() => setDetail("team")}>
              <UsersRound size={17} />
              Find teammates
            </button>
            {current.ticket && <TicketView event={current} />}
          </>
        )}
        {current.date && current.id === current.photo && (
          <small>Sample event · Includes demo attendance</small>
        )}
      </div>
    </>
  );
}
