import { ThemedIcon } from "../../components/ThemedIcon/ThemedIcon";
import type { ReactNode } from "react";
import CalendarIcon from "../../assets/icons/detailCalendar.svg";
import GroupIcon from "../../assets/icons/group.svg";
import LocationIcon from "../../assets/icons/location.svg";
import PersonIcon from "../../assets/icons/person.svg";
import { EventBackBar } from "../../components/EventBackBar/EventBackBar";
import { EventKindTag } from "../../components/EventKindTag/EventKindTag";
import {
  formatDate,
  formatTimeRange,
  groupSlotsByDay,
} from "../../lib/formatDateTime";
import type { Event } from "../../types/event";
import { slotLocation } from "../../lib/slotLocation";
import type { Slot } from "../../types/slot";
import screen from "../../styles/event-screen.module.css";
import styles from "./EventDetailsPage.module.css";

type Props = {
  event: Event;
  slots: Slot[];
  bookedSlot?: Slot;
  bookingActions?: { move: () => void; cancel: () => void };
  now?: number;
  onBack: () => void;
  onChooseTime: () => void;
};

function DetailRow({
  icon,
  label,
  children,
}: {
  icon: string;
  label: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.row}>
      <ThemedIcon tone="accent" src={icon} alt="" />
      <div>
        <div className={styles.label}>{label}</div>
        {children}
      </div>
    </div>
  );
}

export function EventDetailsPage({
  event,
  slots,
  bookedSlot,
  bookingActions,
  now,
  onBack,
  onChooseTime,
}: Props) {
  const days = groupSlotsByDay(slots);
  const upcoming = now === undefined ? slots : slots.filter((slot) => Date.parse(slot.startAt) > now);
  const capacity = upcoming.reduce((total, slot) => total + slot.capacity, 0);
  const free = upcoming.reduce(
    (total, slot) => total + Math.max(0, slot.capacity - slot.booked),
    0,
  );
  const availabilityStyle = free > 0 ? screen.success : screen.neutral;

  let availability = "Слоты пока не опубликованы";
  if (slots.length > 0)
    availability = free > 0 ? "Есть свободные места" : "Мест нет";

  if (event.status === "cancelled") availability = "Мероприятие отменено";
  if (bookedSlot)
    availability = `Вы записаны · ${formatTimeRange(bookedSlot.startAt, bookedSlot.endAt)}`;

  return (
    <>
      <EventBackBar onBack={onBack} />
      <div className={`${screen.content} ${styles.content}`}>
        <div className={`${screen.heading} ${styles.heading}`}>
          <EventKindTag kind={event.kind} />
          <h1>{event.title}</h1>
          <span
            className={`${screen.pill} ${bookedSlot ? screen.success : availabilityStyle}`}
          >
            {availability}
          </span>
        </div>

        {bookedSlot && (
          <section className={styles.card} aria-label="Моя запись">
            <h2 className={styles.sectionTitle}>Моя запись</h2>
            <p className={styles.bookingTime}>
              {formatDate(bookedSlot.startAt)}, {formatTimeRange(bookedSlot.startAt, bookedSlot.endAt)}
              <br />{slotLocation(bookedSlot, event)}
            </p>
            {bookingActions ? (
              <div className={styles.bookingActions}>
                <button className="secondary-button" onClick={bookingActions.move}>Перенести</button>
                <button className="danger-button" onClick={bookingActions.cancel}>Отменить</button>
              </div>
            ) : (
              <small className="muted">Перенос и отмена недоступны. Свяжитесь с преподавателем.</small>
            )}
          </section>
        )}
        <h2 className={styles.sectionTitle}>Когда и где</h2>
        <div className={`${styles.card} ${styles.rows}`}>
          <DetailRow icon={CalendarIcon} label="Дата и время приёма">
            {days.length === 0 && <div>Расписание пока не опубликовано</div>}
            {days.map((day) => {
              const { startAt } = day[0];
              const endAt = day.reduce(
                (latest, slot) =>
                  Date.parse(slot.endAt) > Date.parse(latest)
                    ? slot.endAt
                    : latest,
                day[0].endAt,
              );

              return (
                <div key={startAt}>
                  {formatDate(startAt)}: {formatTimeRange(startAt, endAt)}
                </div>
              );
            })}
          </DetailRow>
          <DetailRow icon={LocationIcon} label={bookedSlot ? slotLocation(bookedSlot, event) : event.location} />
        </div>

        <h2 className={styles.sectionTitle}>Описание</h2>
        <div className={`${styles.card} ${styles.rows}`}>
          <DetailRow icon={PersonIcon} label="Преподаватель">
            {event.teacher}
          </DetailRow>
          <DetailRow icon={PersonIcon} label="Организатор">
            {event.organizer}
          </DetailRow>
          <DetailRow icon={GroupIcon} label={(event.groupIds?.length ?? 0) > 1 ? "Группы" : "Группа"}>
            {event.group}
          </DetailRow>
        </div>
        <p className={`${styles.card} ${styles.description}`}>
          {event.description}
        </p>
        <div className={`${styles.card} ${styles.capacity}`}>
          <strong>Свободно мест</strong>
          <span className={`${screen.pill} ${availabilityStyle}`}>
            {free} из {capacity}
          </span>
        </div>
      </div>

      <footer className={styles.footer}>
        <button
          className={`primary-button ${styles.choose}`}
          type="button"
          disabled={event.status === "cancelled" || slots.length === 0}
          onClick={onChooseTime}
        >
          {event.status === "cancelled"
            ? "Мероприятие отменено"
            : bookedSlot
              ? "Посмотреть слоты"
              : "Выбрать время"}
        </button>
      </footer>
    </>
  );
}
