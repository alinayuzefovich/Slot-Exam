import { GroupPicker } from "./GroupPicker";
import { groupOptions, groupSelection } from "../../lib/groups";
import type { OrganizerAction } from "../../api/liveData";
import { nextDemoId, parseId, type EntityId } from "../../types/entityId.ts";
import { useEffect, useState } from "react";
import {
  generateSlots,
  dataNow,
  defaultScheduleDate,
  countedSlots,
  cancel,
  deleteSlot,
  cancelEvent,
  type Booking,
  type Data,
  type Day,
} from "../../state/store";
import { DesignIcon } from "../../components/DesignIcon/DesignIcon";
import { ClassroomEditor, SlotClassrooms } from "./SlotClassrooms";
import { slotLocation, slotWindow } from "../../lib/slotLocation";
import { Settings, Helpers, SlotAdder } from "./OrganizerPanels";
import { eventLink } from "../../lib/eventLink";
import type { Event, EventKind } from "../../types/event";
import { formatDate, formatTimeRange } from "../../lib/formatDateTime";
import { EventKindTag } from "../../components/EventKindTag/EventKindTag";
import { Modal } from "../../components/Modal/Modal";
function participantLabel(booking: Booking) {
  return booking.group ? `${booking.name} · ${booking.group}` : booking.name;
}

export function Creator({
  data,
  onSave,
  onBack,
}: {
  data: Data;
  onSave: (d: Data, id: EntityId, requestId?: string) => Promise<void>;
  onBack: () => void;
}) {
  const draftKey = data.accountId ? `slot-exam.creator-draft.${data.accountId}` : "slot-exam.creator-draft";
  const [publishing, setPublishing] = useState(false);
  const [draft] = useState(() => {
    try {
      const d = JSON.parse(
        localStorage.getItem(draftKey) ?? "null",
      );
      return d?.form &&
        Array.isArray(d.days) &&
        d.days.length &&
        d.days.every((x: Day) => typeof x.date === "string")
        ? (d as {
            form: {
              title: string;
              kind: EventKind;
              group: string;
              groupIds?: string[];
              location: string;
              description: string;
              cancelDeadlineHours: number | null;
            };
            days: Day[];
            step: number;
            classrooms?: Record<string, string>;
            requestId?: string;
          })
        : null;
    } catch {
      return null;
    }
  });
  const options = groupOptions(data);
  const [form, setForm] = useState(() => {
    const savedGroup = options.find((item) => item.groupName === (draft?.form.group ?? data.profile.group));
    const ids = draft?.form.groupIds ?? (savedGroup ? [savedGroup.groupId] : []);
    return {
      title: "",
      kind: "lab" as EventKind,
      location: "",
      description: "",
      cancelDeadlineHours: 12 as number | null,
      ...draft?.form,
      ...groupSelection(options, ids),
    };
  });
  const groupsValid = form.groupIds.length > 0 &&
    form.groupIds.every((id) => options.some((g) => g.groupId === id));
  const [step, setStep] = useState(groupsValid ? draft?.step ?? 1 : 1),
    [error, setError] = useState("");
  const [days, setDays] = useState<Day[]>(
    draft?.days ?? [
      {
        date: defaultScheduleDate(data),
        start: "10:00",
        end: "13:00",
        duration: 15,
        gap: 5,
        capacity: 3,
      },
    ],
  );
  const [requestId] = useState(() => {
    if (!data.accountId) return undefined;
    const saved = parseId(draft?.requestId);
    return typeof saved === "string" ? saved : crypto.randomUUID();
  });
  const [classrooms, setClassrooms] = useState(() => Object.fromEntries(
    Object.entries(draft?.classrooms ?? {}).filter(([, value]) => typeof value === "string"),
  ));
  const [draftError, setDraftError] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          draftKey,
          JSON.stringify({ form, days, step, classrooms, requestId }),
        );
      } catch {
        setDraftError(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [form, days, step, classrooms, draftKey, requestId]);
  let preview: ReturnType<typeof generateSlots> = [],
    validation = "";
  try {
    preview = generateSlots(days, 0, 1, dataNow(data));
  } catch (e) {
    validation = (e as Error).message;
  }
  async function publish() {
    if (publishing) return;
    if (!data.profile.verified || data.profile.role !== "teacher") {
      setError("Подтвердите роль преподавателя");
      return;
    }
    if (validation) {
      setError(validation);
      return;
    }
    if (
      !groupsValid || ![form.title, form.location].every(
        (x) => typeof x === "string" && x.trim(),
      )
    ) {
      setStep(1);
      setError(groupsValid ? "Заполните обязательные поля" : "Выберите группы из списка вуза");
      return;
    }
    const id = nextDemoId(data.events);
    const event: Event = {
      ...form,
      title: form.title.trim(),
      id,
      teacher: data.profile.fullName,
      organizer: data.profile.fullName,
      dateLabel: days.map((d) => formatDate(`${d.date}T12:00:00`)).join(", "),
    };
    const firstId = nextDemoId(data.slots);
    const slots = preview.map((slot, index) => ({
      ...slot, eventId: id, id: firstId + index, classroom: classrooms[slotWindow(slot)]?.trim(),
    }));
    setPublishing(true);
    setError("");
    try {
      await onSave({
        ...data,
        events: [...data.events, event],
        slots: [...data.slots, ...slots],
        owned: [...data.owned, id],
      }, id, requestId);
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // The schedule is already saved.
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPublishing(false);
    }
  }
  return (
    <section className="page creator-page">
      <header className="wizard-header">
        <button
          className="back-button"
          onClick={step === 1 ? onBack : () => setStep(step - 1)}
        >
          <DesignIcon name="back" />
          {step === 1 ? "Отмена" : "Назад"}
        </button>
        <p className="muted">Шаг {step} из 3</p>
      </header>
      <div className="wizard-progress" aria-label={`Шаг ${step} из 3`}>
        {[1, 2, 3].map((n) => (
          <span key={n} data-active={step >= n} />
        ))}
      </div>
      {draftError && (
        <p role="alert" className="warning">
          Черновик не удалось сохранить. Не закрывайте страницу до публикации.
        </p>
      )}
      <h1>
        {step === 1
          ? "Что за мероприятие"
          : step === 2
            ? "Расписание"
            : "Проверьте мероприятие"}
      </h1>
      {step === 1 ? (
        <form
          className="wizard-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (
              !form.title.trim() ||
              !groupsValid ||
              !form.location.trim()
            ) {
              setError(groupsValid ? "Заполните обязательные поля" : "Выберите группы из списка вуза");
              return;
            }
            setError("");
            setStep(2);
          }}
        >
          <label>
            Название
            <input
              required
              maxLength={180}
              placeholder="Например, Защита ЛР №3"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>
          <fieldset className="choice-field">
            <legend>Тип</legend>
            <div className="chip-group">
              {(
                [
                  ["lab", "Лабораторная"],
                  ["colloquium", "Коллоквиум"],
                  ["test", "Зачёт"],
                  ["exam", "Экзамен"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className="choice-chip"
                  aria-pressed={form.kind === value}
                  onClick={() => setForm({ ...form, kind: value })}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <GroupPicker
            options={options}
            selected={form.groupIds}
            onChange={(selection) => setForm({ ...form, ...selection })}
          />
          <label>
            Аудитория или место
            <input
              required
              placeholder="Например, ауд. 314"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </label>
          <label>
            Описание (необязательно)
            <textarea
              placeholder="Что принести, как проходит сдача"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </label>
          <fieldset className="choice-field">
            <legend>Отмена и перенос записи</legend>
            <p className="muted">
              За сколько часов до сдачи студент ещё может менять запись
            </p>
            <div className="chip-group">
              {[null, 6, 12, 24, 48].map((h) => (
                <button
                  key={String(h)}
                  type="button"
                  className="choice-chip"
                  aria-pressed={form.cancelDeadlineHours === h}
                  onClick={() => setForm({ ...form, cancelDeadlineHours: h })}
                >
                  {h === null ? "Без ограничений" : `За ${h} ч`}
                </button>
              ))}
            </div>
          </fieldset>
          <footer className="screen-footer wizard-footer">
            <button className="primary-button">Далее</button>
          </footer>
        </form>
      ) : step === 2 ? (
        <>
          <p className="muted">Задайте окно приёма, остальное посчитаем.</p>
          {days.map((d, i) => (
            <section className="surface schedule-day" key={i}>
              <h2>День {i + 1}</h2>
              <div className="schedule-times">
                {(["date", "start", "end"] as const).map((key, j) => (
                  <label key={key}>
                    {["Дата", "Начало", "Конец"][j]}
                    <div className="localized-input">
                      <input
                        lang="ru-RU"
                        aria-label={["Дата", "Начало", "Конец"][j]}
                        type={key === "date" ? "date" : "time"}
                        value={d[key]}
                        onChange={(e) =>
                          setDays(
                            days.map((day, n) =>
                              n === i ? { ...day, [key]: e.target.value } : day,
                            ),
                          )
                        }
                      />
                      <span aria-hidden="true">
                        {key === "date"
                          ? d.date.split("-").reverse().join(".")
                          : d[key]}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
              <div className="schedule-presets">
                <span>Длительность слота</span>
                <div className="chip-group">
                  {[10, 15, 20, 30].map((v) => (
                    <button
                      type="button"
                      key={v}
                      className="choice-chip"
                      aria-pressed={d.duration === v}
                      onClick={() =>
                        setDays(
                          days.map((day, n) =>
                            n === i ? { ...day, duration: v } : day,
                          ),
                        )
                      }
                    >
                      {v} мин
                    </button>
                  ))}
                </div>
                <span>Интервал между записями</span>
                <div className="chip-group">
                  {[0, 5, 10].map((v) => (
                    <button
                      type="button"
                      key={v}
                      className="choice-chip"
                      aria-pressed={d.gap === v}
                      onClick={() =>
                        setDays(
                          days.map((day, n) =>
                            n === i ? { ...day, gap: v } : day,
                          ),
                        )
                      }
                    >
                      {v === 0 ? "Без интервала" : `${v} мин`}
                    </button>
                  ))}
                </div>
              </div>
              <label>
                Мест в одном слоте
                <div className="capacity-stepper">
                  <button
                    type="button"
                    aria-label={`Уменьшить число мест, день ${i + 1}`}
                    disabled={d.capacity <= 1}
                    onClick={() =>
                      setDays(
                        days.map((day, n) =>
                          n === i
                            ? { ...day, capacity: day.capacity - 1 }
                            : day,
                        ),
                      )
                    }
                  >
                    −
                  </button>
                  <input
                    type="number"
                    aria-label={`Мест в одном слоте, день ${i + 1}`}
                    min={1}
                    max={100}
                    value={d.capacity}
                    onChange={(e) =>
                      setDays(
                        days.map((day, n) =>
                          n === i
                            ? { ...day, capacity: Number(e.target.value) }
                            : day,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label={`Увеличить число мест, день ${i + 1}`}
                    disabled={d.capacity >= 100}
                    onClick={() =>
                      setDays(
                        days.map((day, n) =>
                          n === i
                            ? { ...day, capacity: day.capacity + 1 }
                            : day,
                        ),
                      )
                    }
                  >
                    +
                  </button>
                </div>
              </label>
              {days.length > 1 && (
                <button
                  className="danger-button"
                  onClick={() => setDays(days.filter((_, n) => n !== i))}
                >
                  Убрать день
                </button>
              )}
              {(() => {
                try {
                  const ss = generateSlots([d], 0, 1, dataNow(data));
                  return (
                    <p className="success-panel icon-panel schedule-preview">
                      <DesignIcon name="check" />
                      <span>
                        <strong>{ss.length} слотов:</strong>{" "}
                        {formatTimeRange(ss[0].startAt, ss[0].endAt)} …{" "}
                        {formatTimeRange(
                          ss[ss.length - 1].startAt,
                          ss[ss.length - 1].endAt,
                        )}
                      </span>
                    </p>
                  );
                } catch (e) {
                  return (
                    <p className="warning error-panel icon-panel" role="alert">
                      <DesignIcon name="info" />
                      <span>{(e as Error).message}</span>
                    </p>
                  );
                }
              })()}
            </section>
          ))}
          <button
            className="secondary-button add-day"
            disabled={days.length >= 31}
            onClick={() =>
              setDays([
                ...days,
                {
                  ...days[days.length - 1],
                  date: (() => {
                    const date = new Date(
                      `${days[days.length - 1].date}T12:00:00`,
                    );
                    date.setDate(date.getDate() + 1);
                    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
                  })(),
                },
              ])
            }
          >
            <DesignIcon name="plus" />
            Добавить день
          </button>
          <p className="surface schedule-total icon-panel">
            <DesignIcon name="info" />
            <span>
              Всего слотов: <strong>{preview.length}</strong>, мест:{" "}
              <strong>{preview.reduce((n, s) => n + s.capacity, 0)}</strong>
            </span>
          </p>
          <footer className="screen-footer wizard-footer">
            <button
              className="primary-button"
              disabled={!!validation}
              onClick={() => {
                setError("");
                setStep(3);
              }}
            >
              Далее
            </button>
          </footer>
        </>
      ) : (
        <>
          <div className="surface">
            <EventKindTag kind={form.kind} />
            <h2>{form.title}</h2>
            <p>
              {form.group} · {form.location}
            </p>
            <p>{form.description}</p>
            <p>
              {preview.length} слотов ·{" "}
              {preview.reduce((n, s) => n + s.capacity, 0)} мест
            </p>

          </div>
          <SlotClassrooms slots={preview} values={classrooms} location={form.location}
            onChange={(key, value) => setClassrooms((previous) => ({ ...previous, [key]: value }))}
          />
          <footer className="screen-footer wizard-footer">
            <button className="primary-button" onClick={publish} disabled={publishing}>
              Опубликовать
            </button>
          </footer>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
export function Manage({
  data,
  eventId,
  onChange,
  busy,
  onBack,
}: {
  data: Data;
  eventId: EntityId;
  onChange: (d: Data, action?: OrganizerAction) => Promise<void>;
  busy?: boolean;
  onBack: () => void;
}) {
  const [tab, setTab] = useState("Записи");
  const [target, setTarget] = useState<{
    kind: "booking" | "slot" | "event";
    id: EntityId;
  } | null>(null);
  const [classroomSlotId, setClassroomSlotId] = useState<EntityId>();
  const [message, setMessage] = useState("");
  const [day, setDay] = useState("all");
  const [occupied, setOccupied] = useState(false);
  const event = data.events.find((e) => e.id === eventId)!;
  const slots = countedSlots(data).filter((s) => s.eventId === eventId);
  const classroomSlot = slots.find((slot) => slot.id === classroomSlotId);
  const allowed =
    data.owned.includes(eventId) &&
    data.profile.role === "teacher" &&
    data.profile.verified;
  const tabs = data.accountId ? ["Записи", "Слоты", "Настройки"] : ["Записи", "Слоты", "Помощники", "Настройки"];
  const dateKey = (start: string) =>
    new Date(start).toLocaleDateString("en-CA");
  const dates = [...new Set(slots.map((s) => dateKey(s.startAt)))];
  const visible = slots.filter(
    (s) =>
      (day === "all" || dateKey(s.startAt) === day) &&
      (!occupied || s.booked > 0),
  );
  const participants = (slotId: EntityId) =>
    data.bookings.filter((b) => b.slotId === slotId && b.status === "active");
  const targetBooking =
    target?.kind === "booking"
      ? data.bookings.find((b) => b.id === target.id)
      : undefined;
  const targetSlot = slots.find(
    (s) => s.id === (targetBooking?.slotId ?? target?.id),
  );
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Скопировано");
    } catch {
      setMessage("Копирование недоступно. Выделите текст вручную.");
    }
  }
  async function remove() {
    if (!target || !allowed || busy) return;
    try {
      const next = target.kind === "booking" ? cancel(data, target.id, true)
        : target.kind === "slot" ? deleteSlot(data, target.id) : cancelEvent(data, target.id);
      await onChange(next, { kind: "remove", target: target.kind, id: target.id });
      setTarget(null);
      setMessage("Изменения сохранены.");
    } catch (e) {
      setMessage((e as Error).message);
    }
  }
  return (
    <section className="manage-page">
      <header className="wizard-header">
        <button className="back-button" onClick={onBack}>
          <DesignIcon name="back" />
          Мероприятия
        </button>
      </header>
      <div className="manage-heading">
        <div className="row">
          <EventKindTag kind={event.kind} />
          <span
            className={`badge ${event.status === "cancelled" ? "" : "green"}`}
          >
            {event.status === "cancelled" ? "Отменено" : event.status === "draft" ? "Черновик" : "Опубликовано"}
          </span>
        </div>
        <h1>{event.title}</h1>
        {allowed && event.status === "draft" && (
          <button className="primary-button" disabled={busy || !slots.length} onClick={async () => {
            try {
              await onChange(data, { kind: "publish", id: event.id });
            } catch (e) {
              setMessage((e as Error).message);
            }
          }}>Опубликовать</button>
        )}
      </div>
      {!allowed ? (
        <p role="alert">Нет прав организатора</p>
      ) : (
        <>
          <div
            className="tabs manage-tabs"
            role="tablist"
            aria-label="Управление мероприятием"
          >
            {tabs.map((t) => (
              <button
                role="tab"
                id={`tab-${t}`}
                aria-controls="manage-panel"
                aria-selected={t === tab}
                aria-pressed={t === tab}
                key={t}
                tabIndex={t === tab ? 0 : -1}
                onKeyDown={(e) => {
                  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
                    e.preventDefault();
                    const n = (tabs.indexOf(tab) + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
                    setTab(tabs[n]);
                    document.getElementById(`tab-${tabs[n]}`)?.focus();
                  }
                }}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div
            className="manage-content"
            id="manage-panel"
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
          >
            {tab === "Записи" ? (
              <>
                <div className="surface row between record-summary">
                  <strong>Записано</strong>
                  <span className="badge green">
                    {slots.reduce((n, s) => n + s.booked, 0)} из{" "}
                    {slots.reduce((n, s) => n + s.capacity, 0)}
                  </span>
                </div>
                <details className="record-filters">
                  <summary>Фильтры записей</summary>
                  <label>
                    День
                    <select
                      aria-label="День записей"
                      value={day}
                      onChange={(e) => setDay(e.target.value)}
                    >
                      <option value="all">Все дни</option>
                      {dates.map((d) => (
                        <option key={d} value={d}>
                          {formatDate(`${d}T12:00:00`)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="row">
                    <input
                      type="checkbox"
                      checked={occupied}
                      onChange={(e) => setOccupied(e.target.checked)}
                    />
                    Только занятые
                  </label>
                </details>
                {visible.map((s) => (
                  <section className="record-group" key={s.id}>
                    <header className="row between">
                      <h2>
                        {formatDate(s.startAt)} ·{" "}
                        {formatTimeRange(s.startAt, s.endAt)}
                        <span className="slot-record-location">{slotLocation(s, event)}</span>
                      </h2>
                      <span>
                        {s.booked}/{s.capacity}
                      </span>
                    </header>
                    <div className="surface record-people">
                      {participants(s.id).map((b) => (
                        <div className="row between record-person" key={b.id}>
                          <span>{participantLabel(b)}</span>
                          <button
                            className="small-danger"
                            onClick={() =>
                              setTarget({ kind: "booking", id: b.id })
                            }
                          >
                            Снять
                          </button>
                        </div>
                      ))}
                      {!s.booked && <p>Свободно</p>}
                    </div>
                  </section>
                ))}
                {!visible.length && (
                  <p className="surface muted">
                    Нет записей по выбранным фильтрам.
                  </p>
                )}
                <button
                  className="secondary-button"
                  onClick={() =>
                    copy(
                      visible
                        .map(
                          (s) =>
                            `${formatDate(s.startAt)} ${formatTimeRange(s.startAt, s.endAt)} · ${slotLocation(s, event)}: ${
                              participants(s.id)
                                .map(participantLabel)
                                .join(", ") || "Свободно"
                            }`,
                        )
                        .join("\n"),
                    )
                  }
                >
                  <DesignIcon name="copy" />
                  Скопировать список
                </button>
              </>
            ) : tab === "Слоты" ? (
              <>
                <p className="manage-slot-hint">
                  Можно убрать слот. Если на нём есть записи, они останутся в
                  истории как отменённые.
                </p>
                <div className="manage-slot-list">
                  {slots.map((s) => (
                    <div className="surface row between manage-slot" key={s.id}>
                      <div>
                        <strong>{formatTimeRange(s.startAt, s.endAt)}</strong>
                        <p>{formatDate(s.startAt)}</p>
                        <p>{slotLocation(s, event)}</p>
                        {participants(s.id).map((b) => (
                          <p key={b.id}>{participantLabel(b)}</p>
                        ))}
                        {event.status !== "cancelled" && Date.parse(s.startAt) > dataNow(data) && (
                          <button type="button" className="link-button"
                            aria-label={`Изменить аудиторию слота ${formatTimeRange(s.startAt, s.endAt)}`}
                            onClick={() => setClassroomSlotId(s.id)}>
                            Изменить аудиторию
                          </button>
                        )}
                      </div>
                      <span
                        className={`badge ${s.booked === 0 ? "green" : s.booked === s.capacity ? "" : "blue"}`}
                      >
                        {s.booked} из {s.capacity}
                      </span>
                      <button
                        aria-label={`Убрать слот ${formatTimeRange(s.startAt, s.endAt)}`}
                        className="small-danger trash-button"
                        onClick={() => setTarget({ kind: "slot", id: s.id })}
                      >
                        <DesignIcon name="trash" />
                      </button>
                    </div>
                  ))}
                </div>
                {event.status !== "cancelled" && (
                  <SlotAdder
                    data={data}
                    eventId={eventId}
                    location={event.location}
                    onChange={onChange}
                    busy={busy}
                  />
                )}
              </>
            ) : tab === "Помощники" ? (
              <Helpers data={data} eventId={eventId} onChange={onChange} />
            ) : (
              <Settings
                key={event.id}
                data={data}
                event={event}
                onChange={onChange}
                busy={busy}
                onCancel={() => setTarget({ kind: "event", id: eventId })}
              />
            )}
            {message && (
              <p className="success-panel" role="status">
                {message}
              </p>
            )}
          </div>
          {tab === "Записи" && event.status === "published" && (
            <footer className="screen-footer manage-footer">
              <button
                className="primary-button"
                onClick={() => copy(eventLink(eventId))}
              >
                <DesignIcon name="shareWhite" />
                Ссылка для студентов
              </button>
            </footer>
          )}
        </>
      )}
      {allowed && classroomSlot && (
        <ClassroomEditor
          key={classroomSlot.id}
          slot={classroomSlot}
          location={event.location}
          choices={slots.flatMap((slot) => slot.classroom ? [slot.classroom] : [])}
          busy={busy}
          onClose={() => setClassroomSlotId(undefined)}
          onSave={async (classroom) => {
            await onChange({
              ...data,
              slots: data.slots.map((slot) => slot.id === classroomSlot.id ? { ...slot, classroom } : slot),
            }, { kind: "classroom", id: classroomSlot.id, classroom });
            setMessage("Аудитория сохранена");
          }}
        />
      )}
      {target && (
        <Modal
          className="action-dialog"
          title={
            target.kind === "booking"
              ? "Снять запись?"
              : target.kind === "event"
                ? "Отменить мероприятие?"
                : targetSlot?.booked
                  ? "Убрать слот с записями?"
                  : "Убрать слот?"
          }
          onClose={() => setTarget(null)}
        >
          {target.kind === "booking" && (
            <>
              <p>
                {targetBooking && participantLabel(targetBooking)},{" "}
                {targetSlot &&
                  formatTimeRange(targetSlot.startAt, targetSlot.endAt)}
              </p>
              <p>Студент сможет выбрать другое время. Место освободится.</p>
            </>
          )}
          {target.kind === "slot" && (
            <>
              <p>
                {targetSlot &&
                  `${formatDate(targetSlot.startAt)} · ${formatTimeRange(targetSlot.startAt, targetSlot.endAt)}`}
              </p>
              <p className="muted">
                {targetSlot?.booked ? (
                  <>
                    <span>На слоте записаны: </span>
                    <strong>
                      {participants(targetSlot.id)
                        .map(participantLabel)
                        .join(", ")}
                    </strong>
                    . Их записи будут отменены.
                  </>
                ) : (
                  "Слот будет убран из расписания."
                )}
              </p>
            </>
          )}
          {target.kind === "event" && (
            <p>
              Все активные записи будут отменены. История студентов сохранится.
            </p>
          )}
          <button className="danger-button solid-danger" onClick={remove} disabled={busy}>
            {target.kind === "booking"
              ? "Снять запись"
              : target.kind === "event"
                ? "Отменить мероприятие"
                : "Убрать слот"}
          </button>
          <button
            className="secondary-button neutral-button"
            onClick={() => setTarget(null)}
          >
            {target.kind === "booking" ? "Не снимать" : "Оставить"}
          </button>
        </Modal>
      )}
    </section>
  );
}
