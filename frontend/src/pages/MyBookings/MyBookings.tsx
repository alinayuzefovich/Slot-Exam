import { type EntityId } from "../../types/entityId.ts";
import { ThemedIcon } from "../../components/ThemedIcon/ThemedIcon";
import { EventKindTag } from "../../components/EventKindTag/EventKindTag";
import { DesignIcon } from "../../components/DesignIcon/DesignIcon";
import { canModify, dataNow, type Data, type Booking } from "../../state/store";
import { formatDate, formatTimeRange } from "../../lib/formatDateTime";
import { slotLocation } from "../../lib/slotLocation";
import bookmarkEmpty from "../../assets/icons/bookmark-empty.svg";
export function MyBookings({
  data,
  message,
  onMove,
  onCancel,
  onEvents,
}: {
  data: Data;
  message: string;
  onMove: (eventId: EntityId, bookingId: EntityId) => void;
  onCancel: (id: EntityId) => void;
  onEvents: () => void;
}) {
  const mine = data.bookings.filter((b) => b.mine);
  const upcoming = (b: Booking) =>
    b.status === "active" &&
    Date.parse(data.slots.find((s) => s.id === b.slotId)!.endAt) > dataNow(data);
  const active = mine
    .filter(upcoming)
    .sort(
      (a, b) =>
        Date.parse(data.slots.find((s) => s.id === a.slotId)!.startAt) -
        Date.parse(data.slots.find((s) => s.id === b.slotId)!.startAt),
    );
  const history = mine
    .filter((b) => !upcoming(b))
    .sort(
      (a, b) =>
        Number(b.status === "cancelled") - Number(a.status === "cancelled") ||
        Date.parse(data.slots.find((s) => s.id === b.slotId)!.startAt) -
          Date.parse(data.slots.find((s) => s.id === a.slotId)!.startAt),
    );
  return (
    <section className="page bookings-page">
      <h1>Мои записи</h1>
      {message && (
        <p className="success-panel icon-panel" role="status">
          <DesignIcon name="check" />
          <span>{message}</span>
        </p>
      )}
      {!mine.length ? (
        <div className="empty-state">
          <div className="empty-icon">
            <ThemedIcon src={bookmarkEmpty} alt="" />
          </div>
          <h2>У вас пока нет записей</h2>
          <p>
            Выберите мероприятие и свободное время, и запись появится здесь.
          </p>
          <button className="primary-button" onClick={onEvents}>
            К мероприятиям
          </button>
        </div>
      ) : (
        <>
          {active.length > 0 && <h2 className="section-label">Предстоящие</h2>}
          {active.map((b) => {
            const s = data.slots.find((s) => s.id === b.slotId)!;
            const e = data.events.find((e) => e.id === s.eventId)!;
            return (
              <article className="surface booking-card" key={b.id}>
                <div className="row between">
                  <EventKindTag kind={e.kind} />
                  <span className="badge green">Активна</span>
                </div>
                <h2>{e.title}</h2>
                <p className="muted">
                  {formatDate(s.startAt)}, {formatTimeRange(s.startAt, s.endAt)}
                </p>
                <p className="muted">{slotLocation(s, e)}</p>
                {canModify(data, b) ? (
                  <div className="row booking-actions">
                    <button
                      className="secondary-button"
                      onClick={() => onMove(e.id, b.id)}
                    >
                      Перенести
                    </button>
                    <button
                      className="danger-button"
                      onClick={() => onCancel(b.id)}
                    >
                      Отменить
                    </button>
                  </div>
                ) : (
                  <p className="warning icon-panel">
                    <DesignIcon name="info" />
                    <span>
                      Изменение недоступно; до сдачи меньше{" "}
                      {e.cancelDeadlineHours ?? 0} часов. Свяжитесь с
                      преподавателем.
                    </span>
                  </p>
                )}
              </article>
            );
          })}
          {history.length > 0 && (
            <h2 className="section-label history-label">История</h2>
          )}
          {history.map((b) => {
            const s = data.slots.find((s) => s.id === b.slotId)!;
            const e = data.events.find((e) => e.id === s.eventId)!;
            return (
              <article className="surface history-card" key={b.id}>
                <div>
                  <h2>{e.title}</h2>
                  <p className="muted">
                    {formatDate(s.startAt)},{" "}
                    {formatTimeRange(s.startAt, s.endAt)}
                  </p>
                  <p className="muted">{slotLocation(s, e)}</p>
                  {b.cancelledReason && (
                    <p className="muted cancellation-reason">
                      {b.cancelledReason}
                    </p>
                  )}
                </div>
                <span
                  className={`badge ${b.status === "cancelled" ? "red" : ""}`}
                >
                  {b.status === "cancelled" ? "Отменена" : "Прошла"}
                </span>
              </article>
            );
          })}
        </>
      )}
    </section>
  );
}
