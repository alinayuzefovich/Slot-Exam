import { ThemedIcon } from "./components/ThemedIcon/ThemedIcon";
import { useEffect, useRef, useState } from "react";
import { initData } from "@telegram-apps/sdk";
import { ApiError } from "./api/client";
import { api, rawInitData } from "./api/config";
import { changeSchedule, eventPayload, loadLiveData, profilePayload, slotPayload } from "./api/liveData";
import { parseId, type EntityId } from "./types/entityId";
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
  dataNow,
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
function invitation() {
  const params = new URLSearchParams(location.search);
  const code = params.get("startapp") ?? params.get("tgWebAppStartParam") ?? initData.startParam()
    ?? new URLSearchParams(rawInitData()).get("start_param");
  return code?.startsWith("event_") ? code : undefined;
}

type Route = {
  page: string;
  eventId?: EntityId;
  slotId?: EntityId;
  bookingId?: EntityId;
  role?: "student" | "teacher";
};
function readRoute(): Route {
  const p = new URLSearchParams(location.hash.slice(1));
  const eventId = parseId(invitation()?.slice(6));
  if (!p.has("page") && eventId !== undefined)
    return { page: "details", eventId };
  return {
    page: p.get("page") || "events",
    eventId: parseId(p.get("event")),
    slotId: parseId(p.get("slot")),
    bookingId: parseId(p.get("booking")),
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
  const [liveData, setLiveData] = useState<Data>();
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [inviteError, setInviteError] = useState("");
  const [demoData, setData] = useState<Data | undefined>(() => api ? undefined : loadData()),
    [route, setRoute] = useState(() =>
      !api && telegram.mode === "unavailable" && !location.hash
        ? ({ page: "auth-error" } as Route)
        : readRoute(),
    ),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [storageError, setStorageError] = useState(() => {
      if (api) return false;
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
  const data = (api ? liveData : demoData)!;
  const refresh = useRef<AbortController | null>(null);
  const loaded = !!liveData;
  useEffect(() => {
    if (!api || !loaded || loadError) return;
    function updateOnReturn() {
      if (!api || lock.current || document.visibilityState !== "visible") return;
      refresh.current?.abort();
      const controller = new AbortController();
      refresh.current = controller;
      void loadLiveData(api, controller.signal).then((snapshot) => {
        if (!controller.signal.aborted) setLiveData(snapshot);
      }).catch((e) => {
        if (!controller.signal.aborted && e instanceof ApiError && e.status === 401)
          setLoadError(e.message);
      });
    }
    function onVisibilityChange() {
      if (document.visibilityState === "visible") updateOnReturn();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      refresh.current?.abort();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [loaded, loadError]);
  const [pendingInvite] = useState(() => api ? invitation() : undefined);
  useEffect(() => {
    if (!api) return;
    const controller = new AbortController();
    async function load() {
      if (!api) return;
      try {
        if (pendingInvite) {
          try {
            await api.join(pendingInvite, controller.signal);
          } catch (e) {
            if (!(e instanceof ApiError) || ![400, 404].includes(e.status)) throw e;
            if (!controller.signal.aborted) setInviteError(e.message);
          }
        }
        const snapshot = await loadLiveData(api, controller.signal);
        if (!controller.signal.aborted) {
          setLiveData(snapshot);
          setLoadError("");
        }
      } catch (e) {
        if (!controller.signal.aborted) setLoadError((e as Error).message);
      }
    }
    void load();
    return () => controller.abort();
  }, [retry, pendingInvite]);
  useEffect(() => {
    if (api) return;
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
    if (api || route.page !== "auth") return;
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
  async function mutate<T>(write: (service: NonNullable<typeof api>) => Promise<T>): Promise<T> {
    if (!api || lock.current) throw new Error("Запрос ещё выполняется");
    lock.current = true;
    refresh.current?.abort();
    setBusy(true);
    try {
      const result = await write(api);
      try {
        setLiveData(await loadLiveData(api));
      } catch {
        setLoadError("Изменения сохранены. Не удалось обновить данные.");
      }
      return result;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setLoadError(e.message);
      throw e;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  if (api && (!data || loadError)) {
    return (
      <main className="app-shell">
        <AuthStatus
          failed={!!loadError}
          message={loadError || undefined}
          onRetry={() => {
            setLoadError("");
            setLiveData(undefined);
            setRetry((value) => value + 1);
          }}
        />
      </main>
    );
  }

  const mustFillProfile = api && data.needsProfile;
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
    setError("");
    try {
      if (api) {
        await mutate((api) => route.bookingId === undefined
          ? api.book(selected!.id)
          : api.reschedule(route.bookingId, selected!.id));
      } else {
        save(book(storageError ? data : loadData(), selected.id, route.bookingId));
      }
      navigate(
        { page: "success", eventId: selected.eventId, slotId: selected.id },
        true,
      );
    } catch (e) {
      if (!api && !storageError) setData(loadData());
      if ((e as Error).message.includes("SLOT_FULL")) {
        if (api) {
          try {
            setLiveData(await loadLiveData(api));
          } catch {
            setLoadError("Не удалось обновить расписание");
          }
        }
        navigate({ ...route, page: "conflict" }, true);
      } else setError((e as Error).message);
    }
  }
  const owner = data.profile.role === "teacher" && data.profile.verified;
  const rootPage = !mustFillProfile && ["events", "bookings", "organizer", "profile"].includes(route.page);
  const showOnboarding = mustFillProfile || route.page === "onboarding";
  let body;
  if (
    !mustFillProfile && [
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
        <p>{inviteError || "Проверьте код приглашения или вернитесь к списку."}</p>
        <button className="primary-button" onClick={back}>
          К мероприятиям
        </button>
      </section>
    );
  else if (!api && (route.page === "auth" || route.page === "auth-error"))
    body = (
      <AuthStatus
        failed={route.page === "auth-error"}
        onRetry={() => navigate({ page: "auth" })}
        onDemo={back}
      />
    );
  else if (!api && route.page === "welcome")
    body = <Welcome onContinue={() => navigate({ page: "role" })} />;
  else if (!api && route.page === "role")
    body = (
      <RoleSelect
        value={data.profile.role}
        onBack={() => navigate({ page: "profile" })}
        onContinue={(role) => navigate({ page: "onboarding", role })}
      />
    );
  else if (showOnboarding || route.page === "profile")
    body = (
      <>
        {showOnboarding && !api && (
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
          key={showOnboarding ? "onboarding" : route.page}
          onboarding={showOnboarding}
          catalog={api}
          busy={busy}
          profile={{
            ...data.profile,
            role:
              !api && route.page === "onboarding"
                ? (route.role ?? data.profile.role)
                : data.profile.role,
          }}
          telegramId={telegram.userInfo?.id}
          onBack={back}
          onRole={api ? undefined : () => navigate({ page: "role" })}
          onJoin={() => {
            setJoin(true);
            setError("");
          }}
          onWelcome={api ? undefined : () => navigate({ page: "welcome" })}
          onOrganizer={
            owner ? () => navigate({ page: "organizer" }) : undefined
          }
          onSave={async (p) => {
            if (api) await mutate((api) => api.updateProfile(profilePayload(p)));
            else save({ ...data, profile: p });
            if (showOnboarding) {
              navigate(api && route.page === "details" && event
                ? route : { page: p.role === "teacher" ? "organizer" : "events" });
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
        onSave={async (d, id, requestId) => {
          if (api) {
            const event = d.events.find((event) => event.id === id)!;
            const result = await mutate((api) => api.create({
              ...eventPayload(event),
              requestId,
              slots: d.slots.filter((slot) => slot.eventId === id).map(slotPayload),
            }));
            navigate({ page: "published", eventId: result.id });
          } else {
            save(d);
            navigate({ page: "published", eventId: id });
          }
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
        onChange={async (next, action) => {
          if (api) {
            if (!action) throw new Error("Действие недоступно");
            await mutate((api) => changeSchedule(api, action));
          } else save(next);
        }}
        busy={busy}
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
        now={api ? dataNow(data) : undefined}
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
          now={dataNow(data)}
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
            demo={!api}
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
        demo={!api}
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
              disabled={busy}
              onClick={async () => {
                if (lock.current || route.bookingId === undefined) return;
                setError("");
                try {
                  if (api) await mutate((api) => api.cancel(route.bookingId!));
                  else save(cancel(storageError ? data : loadData(), route.bookingId));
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
    const organizer = owner && (route.page === "organizer" || !!api && route.page === "events");
    const shown = organizer
      ? data.events.filter((e) => data.owned.includes(e.id))
      : data.events.filter((e) => (!data.visible || data.visible.includes(e.id)) && e.status !== "cancelled");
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
                now={api ? dataNow(data) : undefined}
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
            {!organizer && api && (
              <button className="secondary-button" onClick={() => {
                setError("");
                setJoin(true);
              }}>Ввести код приглашения</button>
            )}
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
            onSubmit={async (e) => {
              e.preventDefault();
              if (lock.current) return;
              setError("");
              const entered = code.trim().replace(/^event_/, "");
              try {
                const id = api
                  ? (await mutate((api) => api.join(`event_${entered}`))).id
                  : parseId(entered);
                if (!api && !data.events.some((event) => event.id === id))
                  throw new Error("Мероприятие не найдено. Проверьте код.");
                setJoin(false);
                setCode("");
                navigate({ page: "details", eventId: id });
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <label>
              Код от преподавателя
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={api ? undefined : "event_1"}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="primary-button" disabled={busy}>Открыть мероприятие</button>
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
