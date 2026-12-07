import ChevronIcon from "../../assets/figma/cd2ecb47-85b6-4860-80a9-7b551b851052.svg?react";
import Check from "../../assets/figma/937a084e-dfec-493a-b489-4b801b2eb264.svg";
import organizerCalendar from "../../assets/design/organizerCalendar.svg";
import participants from "../../assets/design/participants.svg";
import Calendar from "../../assets/figma/d6a6f25e-7fc8-40e7-af03-b03f259d17fb.svg";
import { formatTimeRange } from "../../lib/formatDateTime";
import type { Event } from "../../types/event";
import type { Slot } from "../../types/slot";
import { EventKindTag } from "../EventKindTag/EventKindTag";
import styles from "./EventCard.module.css";

type Props = {
  organizer?: boolean;
  event: Event;
  slots: Slot[];
  bookedSlotId: number | undefined;
  onOpen: () => void;
};

export function EventCard({
  event,
  slots,
  bookedSlotId,
  onOpen,
  organizer,
}: Props) {
  const mySlot = slots.find((slot) => slot.id === bookedSlotId);
  const hasFreePlace = slots.some((slot) => slot.booked < slot.capacity);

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
              {event.status === "cancelled" ? "Отменено" : "Опубликовано"}
            </span>
          </span>
        ) : (
          <EventKindTag kind={event.kind} />
        )}
        <strong>{event.title}</strong>
        <span className="muted row">
          <img src={organizer ? organizerCalendar : Calendar} alt="" />
          {organizer
            ? `${event.group} · ${event.dateLabel}`
            : `${event.dateLabel} · ${event.group}`}
        </span>
        {organizer ? (
          <span className="row organizer-count">
            <img src={participants} alt="" />
            Записано {slots.reduce((n, s) => n + s.booked, 0)} из{" "}
            {slots.reduce((n, s) => n + s.capacity, 0)}
          </span>
        ) : (
          <span
            className={styles.status}
            data-tone={mySlot ? "mine" : hasFreePlace ? "free" : "full"}
          >
            {mySlot && <img src={Check} alt="" />}
            {status}
          </span>
        )}
      </span>
      <ChevronIcon aria-hidden="true" focusable="false" />
    </button>
  );
}
