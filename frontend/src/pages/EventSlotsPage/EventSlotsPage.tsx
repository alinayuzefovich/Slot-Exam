import { type EntityId } from "../../types/entityId.ts";
import { ThemedIcon } from "../../components/ThemedIcon/ThemedIcon";
import { demoNow } from "../../state/store";
import FullIcon from "../../assets/icons/slot-full.svg";
import InfoIcon from "../../assets/icons/slot-info.svg";
import { EventBackBar } from "../../components/EventBackBar/EventBackBar";
import { EventKindTag } from "../../components/EventKindTag/EventKindTag";
import { formatBookingDeadline } from "../../lib/bookingDeadline";
import {
  formatDayHeading,
  formatTimeRange,
  groupSlotsByDay,
} from "../../lib/formatDateTime";
import type { Event } from "../../types/event";
import type { Slot } from "../../types/slot";
import screen from "../../styles/event-screen.module.css";
import styles from "./EventSlotsPage.module.css";

type Props = {
  event: Event;
  slots: Slot[];
  selectedSlotId?: EntityId;
  bookedSlotId?: EntityId;
  moving?: boolean;
  now?: number;
  onBack: () => void;
  onSelectSlot: (slotId: EntityId) => void;
};

export function EventSlotsPage({
  event,
  slots,
  selectedSlotId,
  bookedSlotId,
  moving,
  now = demoNow,
  onBack,
  onSelectSlot,
}: Props) {
  const days = groupSlotsByDay(slots);

  return (
    <>
      <EventBackBar onBack={onBack} />
      <div className={`${screen.content} ${styles.content}`}>
        <div className={`${screen.heading} ${styles.heading}`}>
          <EventKindTag kind={event.kind} />
          <h1>{event.title}</h1>
          <p>
            {event.group} · Принимает: {event.teacher}
          </p>
        </div>

        <div className={styles.notice}>
          <ThemedIcon src={InfoIcon} alt="" />
          <p>
            {formatBookingDeadline(event.cancelDeadlineHours)} На мероприятие —
            одна запись.
          </p>
        </div>

        {event.status === "cancelled" && (
          <p className="warning" role="status">
            Мероприятие отменено. Запись закрыта.
          </p>
        )}
        {days.length === 0 && (
          <p className="empty">Слоты пока не опубликованы</p>
        )}
        {days.map((day) => (
          <section className={styles.day} key={day[0].startAt}>
            <h2>{formatDayHeading(day[0].startAt)}</h2>
            {day.map((slot) => {
              const free = Math.max(0, slot.capacity - slot.booked);
              const mine = bookedSlotId === slot.id;
              const full = free === 0;
              const past = Date.parse(slot.startAt) <= now;
              const canSelect =
                event.status !== "cancelled" &&
                !full &&
                !past &&
                !mine &&
                (bookedSlotId === undefined || !!moving);
              let status = `Свободно · ${free} из ${slot.capacity}`;
              if (free === 1) status = `Осталось 1 из ${slot.capacity}`;
              if (full) status = `Мест нет · 0 из ${slot.capacity}`;
              if (mine) status = moving ? "Ваш текущий слот" : "Ваша запись";
              if (past) status = "Время прошло";
              const tone =
                free === 1 && !mine ? screen.warning : screen.success;

              return (
                <button
                  className={styles.slot}
                  type="button"
                  key={slot.id}
                  disabled={!canSelect}
                  data-full={past || (full && !mine)}
                  data-mine={mine && !past}
                  data-selected={selectedSlotId === slot.id}
                  aria-haspopup={canSelect ? "dialog" : undefined}
                  onClick={() => onSelectSlot(slot.id)}
                >
                  <span>{formatTimeRange(slot.startAt, slot.endAt)}</span>
                  <span
                    className={
                      (full && !mine) || past
                        ? styles.full
                        : `${screen.pill} ${tone}`
                    }
                  >
                    {full && !mine && <ThemedIcon src={FullIcon} alt="" />}
                    {status}
                  </span>
                  {slot.classroom && <span className={styles.classroom}>{slot.classroom}</span>}
                </button>
              );
            })}
          </section>
        ))}
      </div>
    </>
  );
}
