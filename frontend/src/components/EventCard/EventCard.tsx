import { type EntityId } from "../../types/entityId.ts";
import { ThemedIcon } from "../ThemedIcon/ThemedIcon";
import ChevronIcon from "../../assets/icons/chevron-right.svg";
import Check from "../../assets/icons/booking-check.svg";
import organizerCalendar from "../../assets/icons/organizerCalendar.svg";
import participants from "../../assets/icons/participants.svg";
import Calendar from "../../assets/icons/event-date.svg";
import { formatTimeRange } from "../../lib/formatDateTime";
import type { Event } from "../../types/event";
import type { Slot } from "../../types/slot";
import { EventKindTag } from "../EventKindTag/EventKindTag";
import styles from "./EventCard.module.css";

type Props = {
  organizer?: boolean;
  now?: number;
  event: Event;
  slots: Slot[];
  bookedSlotId: EntityId | undefined;
  onOpen: () => void;
};

export function EventCard({
  event,
  slots,
  bookedSlotId,
  onOpen,
  organizer,
  now,
}: Props) {
  const mySlot = slots.find((slot) => slot.id === bookedSlotId);
  const hasFreePlace = slots.some((slot) => (now === undefined || Date.parse(slot.startAt) > now) && slot.booked < slot.capacity);

  let status = "Мест нет";
  if (slots.length === 0) status = "Слоты пока не опубликованы";
  if (hasFreePlace) status = "Есть свободные места";
  if (event.status === "cancelled") status = "Мероприятие отменено";
  if (mySlot)
    status = `Вы записаны · ${formatTimeRange(mySlot.startAt, mySlot.endAt)}`;

  return (
    <button className={styles.card} type="button" onClick={onOpen}>
      <span className={styles.content}>
        {organizer ? (
          <span className="row between organizer-card-tags">
            <EventKindTag kind={event.kind} />
            <span
              className={`badge ${event.status === "cancelled" ? "" : "green"}`}
            >
              {event.status === "cancelled" ? "Отменено" : event.status === "draft" ? "Черновик" : "Опубликовано"}
            </span>
          </span>
        ) : (
          <EventKindTag kind={event.kind} />
        )}
        <strong>{event.title}</strong>
        <span className="muted row">
          <ThemedIcon src={organizer ? organizerCalendar : Calendar} alt="" />
          {organizer
            ? `${event.group} · ${event.dateLabel}`
            : `${event.dateLabel} · ${event.group}`}
        </span>
        {organizer ? (
          <span className="row organizer-count">
            <ThemedIcon src={participants} alt="" />
            Записано {slots.reduce((n, s) => n + s.booked, 0)} из{" "}
            {slots.reduce((n, s) => n + s.capacity, 0)}
          </span>
        ) : (
          <span
            className={styles.status}
            data-tone={mySlot ? "mine" : hasFreePlace ? "free" : "full"}
          >
            {mySlot && <ThemedIcon src={Check} alt="" />}
            {status}
          </span>
        )}
      </span>
      <ThemedIcon src={ChevronIcon} tone="muted" />
    </button>
  );
}
