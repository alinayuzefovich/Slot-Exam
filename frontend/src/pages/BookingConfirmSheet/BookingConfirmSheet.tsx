import { useEffect, useId, useRef } from "react";
import { BookingSummary } from "../../components/BookingSummary/BookingSummary";
import { formatBookingDeadline } from "../../lib/bookingDeadline";
import type { Event } from "../../types/event";
import type { Slot } from "../../types/slot";
import screen from "../../styles/event-screen.module.css";
import styles from "./BookingConfirmSheet.module.css";

type Props = {
  event: Event;
  slot: Slot;
  onBack: () => void;
  onConfirm: () => void;
  moving?: boolean;
  demo?: boolean;
  busy?: boolean;
  error?: string;
};

export function BookingConfirmSheet({
  event,
  slot,
  onBack,
  onConfirm,
  moving,
  demo,
  busy,
  error,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    headingRef.current?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.sheet}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onBack();
      }}
    >
      <div className={styles.content}>
        <div className={styles.handle} aria-hidden="true" />
        <h2 ref={headingRef} id={titleId} tabIndex={-1}>
          {moving ? "Перенести запись?" : "Записаться на сдачу?"}
        </h2>
        <BookingSummary event={event} slot={slot} />
        <p>
          {formatBookingDeadline(event.cancelDeadlineHours)}
          {demo && " В деморежиме запись сохраняется в этом браузере."}
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className={screen.actions}>
          <button
            className={screen.primary}
            type="button"
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? "Сохраняем…" : moving ? "Перенести" : "Записаться"}
          </button>
          <button
            className={screen.secondary}
            type="button"
            disabled={busy}
            onClick={onBack}
          >
            Назад
          </button>
        </div>
      </div>
    </dialog>
  );
}
