import { nextDemoId, type EntityId } from "../types/entityId.ts";
import { events } from "../mocks/events.ts";
import { initialSlots } from "../mocks/slots.ts";
import type { Event } from "../types/event.ts";
import type { Slot } from "../types/slot.ts";
export type Booking = {
  id: EntityId;
  slotId: EntityId;
  name: string;
  group?: string;
  mine: boolean;
  status: "active" | "cancelled";
  cancelledReason?: string;
};
export type Profile = {
  fullName: string;
  firstName?: string;
  lastName?: string;
  institution?: string;
  group: string;
  role: "student" | "teacher";
  verified: boolean;
  notifications: boolean;
};
export type Data = {
  groups?: import("../lib/groups").Group[];
  version: 1;
  events: Event[];
  slots: Slot[];
  bookings: Booking[];
  profile: Profile;
  owned: EntityId[];
  visible?: EntityId[];
  accountId?: string;
  needsProfile?: boolean;
  helpers?: { id: number; eventId: EntityId; name: string }[];
};
export const storageKey = "slot-exam.figma-demo.v1";
// A fixed, visible demo clock keeps the November designs interactive after their dates pass.
export const demoNow = Date.parse("2026-11-10T07:00:00Z");
export const dataNow = (data: Data) => data.accountId ? Date.now() : demoNow;

export function defaultScheduleDate(data: Data) {
  if (!data.accountId) return "2026-11-25";
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toLocaleDateString("en-CA");
}

export function seed(): Data {
  const bookings: Booking[] = initialSlots.flatMap((s) =>
    Array.from({ length: s.booked }, (_, n) => ({
      id: Number(s.id) * 100 + n,
      slotId: s.id,
      group: n % 2 ? "ФТ-202" : "ФТ-201",
      name: ["Иванов А.", "Петрова М.", "Сидоров К."][n % 3],
      mine: false,
      status: "active" as const,
    })),
  );
  return {
    version: 1,
    events: structuredClone(events),
    slots: initialSlots.map((s) => ({ ...s })),
    bookings,
    profile: {
      fullName: "",
      group: "ФТ-201",
      role: "student",
      verified: false,
      notifications: true,
    },
    owned: [],
  };
}
export function restore(raw: string | null): Data {
  try {
    const d = JSON.parse(raw ?? "null") as Data;
    if (
      d?.version !== 1 ||
      !Array.isArray(d.events) ||
      !Array.isArray(d.slots) ||
      !Array.isArray(d.bookings) ||
      !Array.isArray(d.owned) ||
      !d.profile ||
      typeof d.profile.fullName !== "string" ||
      typeof d.profile.group !== "string" ||
      typeof d.profile.notifications !== "boolean" ||
      typeof d.profile.verified !== "boolean" ||
      !d.owned.every(Number.isInteger) ||
      (d.helpers !== undefined &&
        (!Array.isArray(d.helpers) ||
          !d.helpers.every(
            (h) =>
              Number.isInteger(h.id) &&
              Number.isInteger(h.eventId) &&
              typeof h.name === "string",
          ))) ||
      !["student", "teacher"].includes(d.profile.role)
    )
      return seed();
    if (
      !d.events.every(
        (e) => Number.isInteger(e.id) && typeof e.title === "string",
      ) ||
      !d.slots.every(
        (s) =>
          Number.isInteger(s.id) &&
          d.events.some((e) => e.id === s.eventId) &&
          Number.isFinite(Date.parse(s.startAt)) &&
          Number.isFinite(Date.parse(s.endAt)) &&
          Number.isInteger(s.capacity) &&
          s.capacity > 0 &&
          (s.classroom === undefined || typeof s.classroom === "string") &&
          Date.parse(s.endAt) > Date.parse(s.startAt),
      ) ||
      !d.bookings.every(
        (b) =>
          Number.isInteger(b.id) &&
          d.slots.some((s) => s.id === b.slotId) &&
          typeof b.name === "string" &&
          ["active", "cancelled"].includes(b.status),
      )
    )
      return seed();
    return d;
  } catch {
    return seed();
  }
}
export function countedSlots(d: Data): Slot[] {
  if (d.accountId) return d.slots.filter((s) => !s.deleted);
  return d.slots
    .filter((s) => !s.deleted)
    .map((s) => ({
      ...s,
      booked: d.bookings.filter(
        (b) => b.slotId === s.id && b.status === "active",
      ).length,
    }));
}
export function canModify(d: Data, b: Booking): boolean {
  const s = d.slots.find((s) => s.id === b.slotId);
  const e = d.events.find((e) => e.id === s?.eventId);
  return (
    !!s &&
    !s.deleted &&
    !!e &&
    e.status !== "cancelled" &&
    b.status === "active" &&
    Date.parse(s.startAt) > dataNow(d) &&
    (e.cancelDeadlineHours === null ||
      Date.parse(s.startAt) - dataNow(d) >= e.cancelDeadlineHours * 3600000)
  );
}
export function book(d: Data, slotId: EntityId, movingId?: EntityId): Data {
  const s = countedSlots(d).find((s) => s.id === slotId);
  if (s && d.events.find((e) => e.id === s.eventId)?.status === "cancelled")
    throw new Error("Мероприятие отменено");
  if (!s || Date.parse(s.startAt) <= demoNow || s.booked >= s.capacity)
    throw new Error("SLOT_FULL: Это время уже заняли. Выберите другой слот.");
  const old =
    movingId === undefined
      ? undefined
      : d.bookings.find(
          (b) => b.id === movingId && b.mine && b.status === "active",
        );
  if (
    movingId !== undefined &&
    (!old ||
      !canModify(d, old) ||
      d.slots.find((s) => s.id === old.slotId)?.eventId !== s.eventId)
  )
    throw new Error("Перенос недоступен");
  if (
    d.bookings.some(
      (b) =>
        b.mine &&
        b.status === "active" &&
        b.id !== movingId &&
        d.slots.find((s) => s.id === b.slotId)?.eventId === s.eventId,
    )
  )
    throw new Error("На мероприятие уже есть запись");
  const bookings = old
    ? d.bookings.map((b) => (b.id === old.id ? { ...b, slotId } : b))
    : [
        ...d.bookings,
        {
          id: nextDemoId(d.bookings),
          slotId,
          group: d.profile.group,
          name: d.profile.fullName || "Вы",
          mine: true,
          status: "active" as const,
        },
      ];
  return { ...d, bookings };
}
export function assertOwner(d: Data, eventId: EntityId) {
  if (
    !d.owned.includes(eventId) ||
    d.profile.role !== "teacher" ||
    !d.profile.verified
  )
    throw new Error("Нет прав организатора");
}
// Keep archived slots so a cancelled booking still has its date and event in history.
export function deleteSlot(d: Data, id: EntityId): Data {
  const slot = d.slots.find((s) => s.id === id && !s.deleted);
  if (!slot) throw new Error("Слот не найден");
  assertOwner(d, slot.eventId);
  return {
    ...d,
    slots: d.slots.map((s) => (s.id === id ? { ...s, deleted: true } : s)),
    bookings: d.bookings.map((b) =>
      b.slotId === id && b.status === "active"
        ? {
            ...b,
            status: "cancelled",
            cancelledReason: "Организатор убрал слот",
          }
        : b,
    ),
  };
}
export function cancelEvent(d: Data, id: EntityId): Data {
  assertOwner(d, id);
  return {
    ...d,
    events: d.events.map((e) =>
      e.id === id ? { ...e, status: "cancelled" } : e,
    ),
    bookings: d.bookings.map((b) =>
      b.status === "active" &&
      d.slots.some((s) => s.id === b.slotId && s.eventId === id)
        ? {
            ...b,
            status: "cancelled",
            cancelledReason: "Мероприятие отменено организатором",
          }
        : b,
    ),
  };
}
export function cancel(d: Data, id: EntityId, organizer = false): Data {
  const b = d.bookings.find((b) => b.id === id);
  if (
    !b ||
    b.status !== "active" ||
    (!organizer && (!b.mine || !canModify(d, b)))
  )
    throw new Error("Срок изменения записи истёк");
  if (
    organizer &&
    !d.owned.includes(d.slots.find((s) => s.id === b.slotId)?.eventId ?? -1)
  )
    throw new Error("Нет прав организатора");
  if (organizer)
    assertOwner(d, d.slots.find((s) => s.id === b.slotId)!.eventId);
  return {
    ...d,
    bookings: d.bookings.map((b) =>
      b.id === id ? { ...b, status: "cancelled" } : b,
    ),
  };
}
export type Day = {
  date: string;
  start: string;
  end: string;
  duration: number;
  gap: number;
  capacity: number;
};
export function generateSlots(days: Day[], eventId: EntityId = 0, firstId = 1, now = demoNow): Slot[] {
  if (!days.length || days.length > 31)
    throw new Error("Добавьте от 1 до 31 дня");
  const result: Slot[] = [];
  for (const d of days) {
    const start = Date.parse(`${d.date}T${d.start}:00`),
      end = Date.parse(`${d.date}T${d.end}:00`);
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start <= now ||
      end <= start ||
      !Number.isInteger(d.duration) ||
      d.duration < 5 ||
      d.duration > 240 ||
      !Number.isInteger(d.gap) ||
      d.gap < 0 ||
      !Number.isInteger(d.capacity) ||
      d.capacity < 1 ||
      d.capacity > 100
    )
      throw new Error("Проверьте дату, время, длительность и число мест");
    let count = 0;
    for (
      let t = start;
      t + d.duration * 60000 <= end;
      t += (d.duration + d.gap) * 60000
    ) {
      if (
        result.some(
          (s) =>
            t < Date.parse(s.endAt) &&
            t + d.duration * 60000 > Date.parse(s.startAt),
        )
      )
        throw new Error("Окна приёма пересекаются");
      result.push({
        id: firstId + result.length,
        eventId,
        startAt: new Date(t).toISOString(),
        endAt: new Date(t + d.duration * 60000).toISOString(),
        capacity: d.capacity,
        booked: 0,
      });
      count++;
    }
    if (!count) throw new Error("В это окно не помещается ни один слот");
  }
  return result;
}
