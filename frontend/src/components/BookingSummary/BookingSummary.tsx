import { ThemedIcon } from "../ThemedIcon/ThemedIcon";
import BellIcon from "../../assets/icons/bell.svg";
import CalendarIcon from "../../assets/icons/calendar.svg";
import ClockIcon from "../../assets/icons/clock.svg";
import { formatDayHeading, formatTimeRange } from "../../lib/formatDateTime";
import type { Event } from "../../types/event";
import { slotLocation } from "../../lib/slotLocation";
import type { Slot } from "../../types/slot";
import styles from "./BookingSummary.module.css";

type Props = {
  event: Event;
  slot: Slot;
  confirmed?: boolean;
  demo?: boolean;
};

export function BookingSummary({ event, slot, confirmed = false, demo = false }: Props) {
  return (
    <div
      className={`${styles.summary} ${confirmed ? styles.confirmed : styles.preview}`}
    >
      <strong className={styles.title}>{event.title}</strong>
      <div className={styles.row}>
        <ThemedIcon className={styles.scheduleIcon} src={CalendarIcon} alt="" />
        {formatDayHeading(slot.startAt)}
      </div>
      <div className={styles.row}>
        <ThemedIcon className={styles.scheduleIcon} src={ClockIcon} alt="" />
        {formatTimeRange(slot.startAt, slot.endAt)}
      </div>
      <div className={styles.location}>{slotLocation(slot, event)}</div>
      {confirmed && demo && (
        <div className={`${styles.row} ${styles.reminder}`}>
          <ThemedIcon src={BellIcon} alt="" />
          Уведомления в деморежиме не отправляются.
        </div>
      )}
    </div>
  );
}
