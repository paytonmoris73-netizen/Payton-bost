import type { CalendarEvent } from "../data/types";
import { formatMinutes } from "../lib/dates";
import { Icon } from "./Icon";

export function eventTimeLabel(e: CalendarEvent, hour12: boolean) {
  return e.allDay ? "All day" : `${formatMinutes(e.start, hour12)} – ${formatMinutes(e.end, hour12)}`;
}

export function EventCard({ event, hour12, onOpen, dim }: { event: CalendarEvent; hour12: boolean; onOpen: (e: CalendarEvent) => void; dim?: boolean }) {
  return (
    <button className="event-card" data-cat={event.category} style={dim ? { opacity: 0.65 } : undefined} onClick={() => onOpen(event)} aria-label={`Edit event: ${event.title}, ${eventTimeLabel(event, hour12)}`}>
      <span className="t">{event.title}</span>
      <span className="m">
        <span><Icon name="clock" />{eventTimeLabel(event, hour12)}</span>
        {event.location && <span><Icon name="pin" />{event.location}</span>}
        {event.repeat !== "none" && <span><Icon name="repeat" />Repeats</span>}
        {event.demo && <span className="chip chip--demo">Demo</span>}
      </span>
    </button>
  );
}
