import { ThemedIcon } from "../../components/ThemedIcon/ThemedIcon";
import { useEffect, useRef } from "react";
import DoneIcon from "../../assets/icons/success.svg";
import { BookingSummary } from "../../components/BookingSummary/BookingSummary";
import type { Event } from "../../types/event";
import type { Slot } from "../../types/slot";
import screen from "../../styles/event-screen.module.css";
import styles from "./BookingSuccessPage.module.css";

type Props = {
  event: Event;
  slot: Slot;
  demo?: boolean;
  onOpenBookings: () => void;
  onOpenEvent: () => void;
};

export function BookingSuccessPage({
  event,
  slot,
  demo,
  onOpenBookings,
  onOpenEvent,
}: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section className={styles.page}>
      <div className={styles.content}>
        <div className={styles.badge}>
          <ThemedIcon src={DoneIcon} alt="" />
        </div>
        <div className={styles.heading}>
          <h1 ref={headingRef} tabIndex={-1}>
            Вы записаны
          </h1>
          {demo && <p>Запись сохранена в этом браузере.</p>}
        </div>
        <BookingSummary event={event} slot={slot} confirmed demo={demo} />
      </div>
      <div className={screen.actions}>
        <button
          className={screen.primary}
          type="button"
          onClick={onOpenBookings}
        >
          К моим записям
        </button>
        <button
          className={screen.secondary}
          type="button"
          onClick={onOpenEvent}
        >
          К мероприятию
        </button>
      </div>
    </section>
  );
}
