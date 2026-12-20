import { GroupPicker } from "./GroupPicker";
import { groupOptions } from "../../lib/groups";
import type { Slot } from "../../types/slot";
import { slotWindow } from "../../lib/slotLocation";
import { SlotClassrooms } from "./SlotClassrooms";
import type { OrganizerAction } from "../../api/liveData";
import { nextDemoId, type EntityId } from "../../types/entityId.ts";
import { useState } from "react";
import type { Event } from "../../types/event";
import {
  assertOwner,
  countedSlots,
  generateSlots,
  dataNow,
  defaultScheduleDate,
  type Data,
  type Day,
} from "../../state/store";
export function Settings({
  data,
  event,
  onChange,
  busy,
  onCancel,
}: {
  data: Data;
  event: Event;
  onChange: (d: Data, action: OrganizerAction) => Promise<void>;
  busy?: boolean;
  onCancel: () => void;
}) {
  const options = groupOptions(data);
  const originalIds = event.groupIds ?? options.filter((g) => g.groupName === event.group).map((g) => g.groupId);
  const [form, setForm] = useState({ ...event, groupIds: originalIds });
  const [message, setMessage] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        try {
          assertOwner(data, event.id);
          if (![form.title, form.group, form.location].every((x) => x.trim()))
            throw new Error("Заполните название, группу и место");
          await onChange({
            ...data,
            events: data.events.map((x) =>
              x.id === event.id
                ? { ...form, title: form.title.trim(), status: x.status }
                : x,
            ),
          }, {
            kind: "settings", event: form,
            groupsChanged: form.groupIds.length !== originalIds.length ||
              form.groupIds.some((id) => !originalIds.includes(id)),
          });
          setMessage("Настройки сохранены");
        } catch (e) {
          setMessage((e as Error).message);
        }
      }}
    >
      <label>
        Название
        <input
          required
          value={form.title}
          maxLength={180}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
      </label>
      <GroupPicker
        options={options}
        selected={form.groupIds}
        onChange={(selection) => setForm({ ...form, ...selection })}
      />
      <label>
        Аудитория или место
        <input
          required
          value={form.location}
          maxLength={180}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
        />
      </label>
      <label>
        Описание
        <textarea
          maxLength={4000}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </label>
      <label>
        Срок отмены и переноса
        <select
          value={form.cancelDeadlineHours ?? ""}
          onChange={(e) =>
            setForm({
              ...form,
              cancelDeadlineHours:
                e.target.value === "" ? null : Number(e.target.value),
            })
          }
        >
          <option value="">Без ограничений</option>
          {[6, 12, 24, 48].map((h) => (
            <option value={h} key={h}>
              За {h} ч
            </option>
          ))}
        </select>
      </label>
      <button className="primary-button" disabled={busy}>Сохранить настройки</button>
      {message && (
        <p className="info-panel" role="status">
          {message}
        </p>
      )}
      <div className="surface danger-zone">
        <h2>Отмена мероприятия</h2>
        <p className="muted">
          Все активные записи будут отменены. История сохранится.
        </p>
        <button
          type="button"
          className="danger-button"
          disabled={event.status === "cancelled"}
          onClick={onCancel}
        >
          {event.status === "cancelled"
            ? "Мероприятие отменено"
            : "Отменить мероприятие"}
        </button>
      </div>
    </form>
  );
}
export function Helpers({
  data,
  eventId,
  onChange,
}: {
  data: Data;
  eventId: EntityId;
  onChange: (d: Data) => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const helpers = data.helpers ?? [];
  return (
    <>
      <p className="muted">Помощники мероприятия</p>
      <p className="info-panel">
        Учебный список. Доступ в Telegram другим пользователям пока не
        предоставляется.
      </p>
      {helpers
        .filter((h) => h.eventId === eventId)
        .map((h) => (
          <div className="surface row between" key={h.id}>
            <strong>{h.name}</strong>
            <button
              className="text-danger"
              aria-label={`Удалить помощника ${h.name}`}
              onClick={() => {
                assertOwner(data, eventId);
                onChange({
                  ...data,
                  helpers: helpers.filter((x) => x.id !== h.id),
                });
              }}
            >
              Удалить
            </button>
          </div>
        ))}
      {!helpers.some((h) => h.eventId === eventId) && (
        <div className="surface">
          <h2>Пока нет помощников</h2>
          <p className="muted">Добавьте того, кто помогает принимать сдачу.</p>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (n.length < 3) {
            setError("Введите фамилию и имя");
            return;
          }
          if (
            helpers.some(
              (h) =>
                h.eventId === eventId &&
                h.name.toLocaleLowerCase() === n.toLocaleLowerCase(),
            )
          ) {
            setError("Этот помощник уже в списке");
            return;
          }
          assertOwner(data, eventId);
          onChange({
            ...data,
            helpers: [
              ...helpers,
              {
                id: Math.max(0, ...helpers.map((h) => h.id)) + 1,
                eventId,
                name: n,
              },
            ],
          });
          setName("");
          setError("");
        }}
      >
        <label>
          Фамилия и имя помощника
          <input
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
        <button className="primary-button">Добавить помощника</button>
      </form>
    </>
  );
}
export function SlotAdder({
  data,
  eventId,
  location,
  onChange,
  busy,
}: {
  data: Data;
  eventId: EntityId;
  location: string;
  onChange: (d: Data, action: OrganizerAction) => Promise<void>;
  busy?: boolean;
}) {
  const [day, setDay] = useState<Day>({
    date: defaultScheduleDate(data),
    start: "14:00",
    end: "15:00",
    duration: 15,
    gap: 5,
    capacity: 3,
  });
  const [message, setMessage] = useState("");
  const [classrooms, setClassrooms] = useState<Record<string, string>>({});
  let slots: Slot[] = [];
  let validation = "";
  try {
    slots = generateSlots([day], eventId, nextDemoId(data.slots), dataNow(data));
    if (slots.some((slot) => countedSlots(data).some((existing) =>
      existing.eventId === eventId && Date.parse(existing.startAt) < Date.parse(slot.endAt) &&
      Date.parse(existing.endAt) > Date.parse(slot.startAt))))
      validation = "Окно пересекается с существующими слотами";
  } catch (e) {
    validation = (e as Error).message;
  }
  return (
    <details className="surface">
      <summary>Добавить слоты</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          try {
            assertOwner(data, eventId);
            if (validation) throw new Error(validation);
            const assigned = slots.map((slot) => ({ ...slot, classroom: classrooms[slotWindow(slot)]?.trim() }));
            await onChange({ ...data, slots: [...data.slots, ...assigned] }, { kind: "add", eventId, slots: assigned });
            setClassrooms({});
            setMessage(`Добавлено слотов: ${assigned.length}`);
          } catch (e) {
            setMessage((e as Error).message);
          }
        }}
      >
        <label>
          Дата дополнительных слотов
          <input
            type="date"
            required
            value={day.date}
            onChange={(e) => setDay({ ...day, date: e.target.value })}
          />
        </label>
        <div className="name-grid">
          <label>
            С начала
            <input
              type="time"
              required
              value={day.start}
              onChange={(e) => setDay({ ...day, start: e.target.value })}
            />
          </label>
          <label>
            До
            <input
              type="time"
              required
              value={day.end}
              onChange={(e) => setDay({ ...day, end: e.target.value })}
            />
          </label>
        </div>
        <label>
          Мест в дополнительном слоте
          <input
            type="number"
            min={1}
            max={100}
            value={day.capacity}
            onChange={(e) =>
              setDay({ ...day, capacity: Number(e.target.value) })
            }
          />
        </label>
        <p className="muted">Слоты по 15 минут с интервалом 5 минут.</p>
        {!validation && <SlotClassrooms slots={slots} values={classrooms} location={location}
          onChange={(key, value) => setClassrooms((previous) => ({ ...previous, [key]: value }))}
        />}
        <button className="primary-button" disabled={busy}>Добавить в расписание</button>
        {message && (
          <p className="info-panel" role="status">
            {message}
          </p>
        )}
      </form>
    </details>
  );
}
