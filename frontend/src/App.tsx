import { ThemedIcon } from "./components/ThemedIcon/ThemedIcon";
import { useEffect, useRef, useState } from "react";
import { initData } from "@telegram-apps/sdk";
import type { TelegramContext } from "./telegram/init";
import { EventDetailsPage } from "./pages/EventDetailsPage/EventDetailsPage";
import { EventSlotsPage } from "./pages/EventSlotsPage/EventSlotsPage";
import { BookingSuccessPage } from "./pages/BookingSuccessPage/BookingSuccessPage";
import { EventCard } from "./components/EventCard/EventCard";
import { MyBookings } from "./pages/MyBookings/MyBookings";
import { DesignIcon } from "./components/DesignIcon/DesignIcon";
import { BookingConfirmSheet } from "./pages/BookingConfirmSheet/BookingConfirmSheet";
import { Modal } from "./components/Modal/Modal";
import { Published } from "./pages/Organizer/Published";
import {
  Account,
  Welcome,
  AuthStatus,
  RoleSelect,
} from "./pages/Account/Account";
import { Creator, Manage } from "./pages/Organizer/Organizer";
import {
  book,
  cancel,
  countedSlots,
  restore,
  storageKey,
  type Data,
} from "./state/store";
import { formatDate, formatTimeRange } from "./lib/formatDateTime";
import listInactive from "./assets/icons/listInactive.svg";
import bookmarkInactive from "./assets/icons/bookmarkInactive.svg";
import listIcon from "./assets/icons/listActive.svg";
import bookmarkIcon from "./assets/icons/bookmark-active.svg";
import calendarEmpty from "./assets/icons/calendar-empty.svg";
import "./styles/application.css";
import "./styles/design.css";
type Route = {
  page: string;
  eventId?: number;
  slotId?: number;
  bookingId?: number;
  role?: "student" | "teacher";
};
function readRoute(): Route {
  const p = new URLSearchParams(location.hash.slice(1));
  const invite =
    new URLSearchParams(location.search).get("startapp") ??
    initData.startParam();
  if (!p.has("page") && /^event_[1-9]\d*$/.test(invite ?? ""))
    return { page: "details", eventId: Number(invite!.slice(6)) };
  return {
    page: p.get("page") || "events",
    eventId: Number(p.get("event")) || undefined,
    slotId: Number(p.get("slot")) || undefined,
    bookingId: Number(p.get("booking")) || undefined,
    role: p.get("role") === "teacher" ? "teacher" : "student",
  };
}
function loadData() {
  try {
    return restore(localStorage.getItem(storageKey));
  } catch {
    return restore(null);
  }
}
export default function App({ telegram }: { telegram: TelegramContext }) {
  const [data, setData] = useState(loadData),
    [route, setRoute] = useState(() =>
      telegram.mode === "unavailable" && !location.hash
        ? ({ page: "auth-error" } as Route)
        : readRoute(),
    ),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [storageError, setStorageError] = useState(() => {
      try {
        localStorage.getItem(storageKey);
        return false;
      } catch {
        return true;
      }
    }),
    [join, setJoin] = useState(false),
    [code, setCode] = useState(""),
    [notice, setNotice] = useState("");
  const lock = useRef(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(storageKey))
        localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      /* In-memory fallback remains usable. */
    }
  }, [data]);
  useEffect(() => {
    const pop = () => {
      setRoute(readRoute());
      setError("");
    };
    window.addEventListener("hashchange", pop);
    return () => window.removeEventListener("hashchange", pop);
  }, []);
  useEffect(() => {
    if (route.page !== "auth") return;
    // This demo has no authentication server. Keep the loading/error flow recoverable.
    const timer = window.setTimeout(() => {
      history.replaceState({ slotExam: true }, "", "#page=auth-error");
      setRoute({ page: "auth-error" });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [route.page]);
  function navigate(next: Route, replace = false) {
    const p = new URLSearchParams({ page: next.page });
    if (next.eventId) p.set("event", String(next.eventId));
    if (next.slotId) p.set("slot", String(next.slotId));
    if (next.bookingId) p.set("booking", String(next.bookingId));
    if (next.role) p.set("role", next.role);
    window.history[replace ? "replaceState" : "pushState"](
      { slotExam: true },
      "",
      `#${p}`,
    );
    setRoute(next);
    setError("");
    if (!["bookings", "cancel", "events", "organizer"].includes(next.page))
      setNotice("");
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>("main h1");
      if (heading && !document.querySelector("dialog[open]")) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    });
  }
  function save(d: Data) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(d));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
    setData(d);
  }
  const slots = countedSlots(data),
    event = data.events.find((e) => e.id === route.eventId),
    eventSlots = slots.filter((s) => s.eventId === event?.id),
    selected = eventSlots.find((s) => s.id === route.slotId);
  const myBookings = data.bookings.filter((b) => b.mine),
    active = myBookings.filter((b) => b.status === "active"),
    bookedIds = active.map((b) => b.slotId),
    mySlot = eventSlots.find((s) => bookedIds.includes(s.id));
  const back = () => navigate({ page: "events" });
  const closeConfirm = () => {
    if (busy) return;
    if (window.history.state?.slotExam) window.history.back();
    else
      navigate(
        { page: "slots", eventId: route.eventId, bookingId: route.bookingId },
        true,
      );
  };
  async function confirm() {
    if (lock.current || !selected) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await new Promise((r) => setTimeout(r, 180));
      const d = book(
        storageError ? data : loadData(),
        selected.id,
        route.bookingId,
      );
      save(d);
      navigate(
        { page: "success", eventId: selected.eventId, slotId: selected.id },
        true,
      );
    } catch (e) {
      if (!storageError) setData(loadData());
      if ((e as Error).message.includes("SLOT_FULL"))
        navigate({ ...route, page: "conflict" }, true);
      else setError((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const owner = data.profile.role === "teacher" && data.profile.verified;
  const rootPage = ["events", "bookings", "organizer", "profile"].includes(
    route.page,
  );
  let body;
  if (
    [
      "details",
      "slots",
      "confirm",
      "conflict",
      "success",
      "manage",
      "published",
    ].includes(route.page) &&
    !event
  )
    body = (
      <section className="page">
        <h1>Мероприятие не найдено</h1>
        <p>Проверьте код приглашения или вернитесь к списку.</p>
        <button className="primary-button" onClick={back}>
          К мероприятиям
        </button>
      </section>
    );
  else if (route.page === "auth" || route.page === "auth-error")
    body = (
      <AuthStatus
        failed={route.page === "auth-error"}
        onRetry={() => navigate({ page: "auth" })}
        onDemo={back}
      />
    );
  else if (route.page === "welcome")
    body = <Welcome onContinue={() => navigate({ page: "role" })} />;
  else if (route.page === "role")
    body = (
      <RoleSelect
        value={data.profile.role}
        onBack={() => navigate({ page: "profile" })}
        onContinue={(role) => navigate({ page: "onboarding", role })}
      />
    );
  else if (["profile", "onboarding"].includes(route.page))
    body = (
      <>
        {route.page === "onboarding" && (
          <section className="page">
            <h1>Мероприятия</h1>
            <p className="muted">Всё, к чему вам дали доступ по ссылке</p>
            <div className="empty-state">
              <div className="empty-icon">
                <ThemedIcon src={calendarEmpty} alt="" />
              </div>
              <h2>Пока нет мероприятий</h2>
              <p>Откройте ссылку-приглашение от преподавателя или старосты.</p>
            </div>
          </section>
        )}
        <Account
          key={route.page}
          onboarding={route.page === "onboarding"}
          profile={{
            ...data.profile,
            role:
              route.page === "onboarding"
                ? (route.role ?? data.profile.role)
                : data.profile.role,
          }}
          telegramId={telegram.userInfo?.id}
          onBack={back}
          onRole={() => navigate({ page: "role" })}
          onJoin={() => {
            setJoin(true);
            setError("");
          }}
          onWelcome={() => navigate({ page: "welcome" })}
          onOrganizer={
            owner ? () => navigate({ page: "organizer" }) : undefined
          }
          onSave={(p) => {
            save({ ...data, profile: p });
            if (route.page === "onboarding") {
              navigate({ page: p.role === "teacher" ? "organizer" : "events" });
              setNotice("Профиль сохранён");
            }
          }}
        />
      </>
    );
  else if (route.page === "create")
    body = owner ? (
      <Creator
        data={data}
        onBack={() => navigate({ page: "organizer" })}
        onSave={(d, id) => {
          save(d);
          navigate({ page: "published", eventId: id });
        }}
      />
    ) : (
      <section className="page">
        <h1>Подтвердите роль</h1>
        <button
          className="primary-button"
          onClick={() => navigate({ page: "profile" })}
        >
          Открыть профиль
        </button>
      </section>
    );
  else if (route.page === "manage" && event)
    body = (
      <Manage
        data={data}
        eventId={event.id}
        onChange={save}
        onBack={() => navigate({ page: "organizer" })}
      />
    );
  else if (route.page === "published" && event)
    body =
      owner && data.owned.includes(event.id) ? (
        <Published
          event={event}
          slots={eventSlots}
          onOpen={() => navigate({ page: "manage", eventId: event.id })}
          onBack={() => navigate({ page: "organizer" })}
        />
      ) : (
        <section className="page">
          <h1>Нет доступа</h1>
          <button className="primary-button" onClick={back}>
            К мероприятиям
          </button>
        </section>
      );
  else if (route.page === "details" && event)
    body = (
      <EventDetailsPage
        event={event}
        slots={eventSlots}
        bookedSlot={mySlot}
        onBack={back}
        onChooseTime={() => navigate({ page: "slots", eventId: event.id })}
      />
    );
  else if (route.page === "conflict" && event)
    body = (
      <section className="conflict-page">
        <div className="conflict-content">
          <div className="status-symbol danger-symbol">
            <DesignIcon name="cross" />
          </div>
          <h1>Этот слот уже занят</h1>
          <p>
            Пока вы выбирали, свободные места закончились. Запись не создана и
            ничего не изменилось. Выберите другое время.
          </p>
          {selected && (
            <div className="surface">
              <p className="muted">Вы выбирали</p>
              <strong>
                {formatDate(selected.startAt)} ·{" "}
                {formatTimeRange(selected.startAt, selected.endAt)}
              </strong>
              <p>
                {event.title} · мест 0 из {selected.capacity}
              </p>
            </div>
          )}
        </div>
        <footer className="conflict-actions">
          <button
            className="primary-button"
            onClick={() =>
              navigate(
                {
                  page: "slots",
                  eventId: event.id,
                  bookingId: route.bookingId,
                },
                true,
              )
            }
          >
            Выбрать другое время
          </button>
          <button className="secondary-button" onClick={back}>
            К мероприятиям
          </button>
        </footer>
      </section>
    );
  else if (["slots", "confirm"].includes(route.page) && event)
    body = (
      <>
        <EventSlotsPage
          event={event}
          slots={eventSlots}
          bookedSlotId={mySlot?.id}
          moving={!!route.bookingId}
          selectedSlotId={selected?.id}
          onBack={() => navigate({ page: "details", eventId: event.id })}
          onSelectSlot={(slotId) =>
            navigate({
              page: "confirm",
              eventId: event.id,
              slotId,
              bookingId: route.bookingId,
            })
          }
        />
        {route.page === "confirm" && selected && (
          <BookingConfirmSheet
            event={event}
            slot={selected}
            moving={!!route.bookingId}
            busy={busy}
            error={error}
            onBack={closeConfirm}
            onConfirm={confirm}
          />
        )}
      </>
    );
  else if (
    route.page === "success" &&
    event &&
    selected &&
    bookedIds.includes(selected.id)
  )
    body = (
      <BookingSuccessPage
        event={event}
        slot={selected}
        onOpenBookings={() => navigate({ page: "bookings" })}
        onOpenEvent={() => navigate({ page: "details", eventId: event.id })}
      />
    );
  else if (route.page === "bookings" || route.page === "cancel") {
    const cancelledBooking = data.bookings.find(
      (b) => b.id === route.bookingId,
    );
    const cancelledSlot = data.slots.find(
      (s) => s.id === cancelledBooking?.slotId,
    );
    const cancelledEvent = data.events.find(
      (e) => e.id === cancelledSlot?.eventId,
    );
    body = (
      <>
        <MyBookings
          data={data}
          message={notice}
          onEvents={back}
          onMove={(eventId, bookingId) =>
            navigate({ page: "slots", eventId, bookingId })
          }
          onCancel={(bookingId) => navigate({ page: "cancel", bookingId })}
        />
        {route.page === "cancel" && (
          <Modal
            className="action-dialog"
            title="Отменить запись?"
            onClose={() => navigate({ page: "bookings" }, true)}
          >
            {cancelledSlot && (
              <p className="muted">
                {cancelledEvent?.title}, {formatDate(cancelledSlot.startAt)},{" "}
                {formatTimeRange(cancelledSlot.startAt, cancelledSlot.endAt)}.
              </p>
            )}
            <p className="muted">
              Место освободится для других студентов. Записаться снова можно,
              если останутся свободные слоты.
            </p>
            <button
              className="danger-button solid-danger"
              onClick={() => {
                try {
                  save(
                    cancel(storageError ? data : loadData(), route.bookingId!),
                  );
                  navigate({ page: "bookings" }, true);
                  setNotice("Запись отменена, место освобождено");
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              Отменить запись
            </button>
            {error && <p role="alert">{error}</p>}
            <button
              className="secondary-button neutral-button"
              onClick={() => navigate({ page: "bookings" }, true)}
            >
              Не отменять
            </button>
          </Modal>
        )}
      </>
    );
  } else if (route.page === "success")
    body = (
      <section className="page">
        <h1>Запись не найдена</h1>
        <p>Откройте актуальный список записей.</p>
        <button
          className="primary-button"
          onClick={() => navigate({ page: "bookings" })}
        >
          Мои записи
        </button>
      </section>
    );
  else {
    const organizer = route.page === "organizer";
    const shown = organizer
      ? data.events.filter((e) => data.owned.includes(e.id))
      : data.events.filter((e) => e.status !== "cancelled");
    body = (
      <section className="page events-page">
        <h1>{organizer ? "Мои мероприятия" : "Мероприятия"}</h1>
        <p className="muted">
          {organizer
            ? data.profile.fullName
            : notice === "Профиль сохранён" && data.profile.firstName
              ? `Привет, ${data.profile.firstName}! Всё, к чему вам дали доступ по ссылке`
              : "Всё, к чему вам дали доступ по ссылке"}
        </p>
        {notice && (
          <p className="success-panel icon-panel" role="status">
            <DesignIcon name="check" />
            <span>{notice}</span>
          </p>
        )}
        {organizer && !shown.length && (
          <p className="success-panel icon-panel">
            <DesignIcon name="check" />
            <strong>Вы вошли как преподаватель</strong>
          </p>
        )}
        {organizer && shown.length > 0 && (
          <button
            className="primary-button"
            onClick={() => navigate({ page: "create" })}
          >
            <DesignIcon name="plusWhite" />
            Создать мероприятие
          </button>
        )}
        <div className="stack">
          {shown.map((e) => (
            <div key={e.id}>
              <EventCard
                organizer={organizer}
                event={e}
                slots={slots.filter((s) => s.eventId === e.id)}
                bookedSlotId={
                  slots.find(
                    (s) => s.eventId === e.id && bookedIds.includes(s.id),
                  )?.id
                }
                onOpen={() =>
                  navigate({
                    page: organizer ? "manage" : "details",
                    eventId: e.id,
                  })
                }
              />
            </div>
          ))}
        </div>
        {!shown.length ? (
          <div className="empty-state">
            <div className="empty-icon">
              <ThemedIcon src={calendarEmpty} alt="" />
            </div>
            <h2>Пока нет мероприятий</h2>
            <p>
              {organizer
                ? "Создайте первое: задайте дату, длительность слота и число мест."
                : "Откройте ссылку-приглашение от преподавателя или старосты, и мероприятие появится здесь."}
            </p>
            {organizer && (
              <button
                className="primary-button"
                onClick={() => navigate({ page: "create" })}
              >
                <DesignIcon name="plusWhite" />
                Создать мероприятие
              </button>
            )}
          </div>
        ) : !organizer ? (
          <p className="events-hint">
            Нет нужного мероприятия? Откройте ссылку, которую прислал
            преподаватель или староста.
          </p>
        ) : null}
      </section>
    );
  }
  return (
    <main className="app-shell">
      {body}
      {storageError && (
        <p role="alert" className="error">
          Не удалось сохранить данные браузера. Изменения доступны до
          перезагрузки.
        </p>
      )}
      {error && !["confirm", "cancel"].includes(route.page) && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {rootPage && (
        <nav className="bottom-nav" aria-label="Основная навигация">
          <button
            aria-current={
              ["events", "organizer"].includes(route.page) ? "page" : undefined
            }
            onClick={() => navigate({ page: owner ? "organizer" : "events" })}
          >
            <ThemedIcon
              src={
                ["events", "organizer"].includes(route.page)
                  ? listIcon
                  : listInactive
              }
              alt=""
            />
            Мероприятия
          </button>
          {!owner && (
            <button
              aria-current={route.page === "bookings" ? "page" : undefined}
              onClick={() => navigate({ page: "bookings" })}
            >
              <ThemedIcon
                src={
                  route.page === "bookings" ? bookmarkIcon : bookmarkInactive
                }
                alt=""
              />
              Мои записи
            </button>
          )}
          <button
            aria-current={route.page === "profile" ? "page" : undefined}
            onClick={() => navigate({ page: "profile" })}
          >
            <DesignIcon
              name={route.page === "profile" ? "profile" : "profileInactive"}
            />
            Профиль
          </button>
        </nav>
      )}
      {join && (
        <Modal title="Код приглашения" onClose={() => setJoin(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const id = Number(code.replace(/^event_/, ""));
              if (!data.events.some((e) => e.id === id)) {
                setError("Мероприятие не найдено. Проверьте код.");
                return;
              }
              setJoin(false);
              navigate({ page: "details", eventId: id });
            }}
          >
            <label>
              Код от преподавателя
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="event_1"
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="primary-button">Открыть мероприятие</button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setJoin(false)}
            >
              Назад
            </button>
          </form>
        </Modal>
      )}
    </main>
  );
}
