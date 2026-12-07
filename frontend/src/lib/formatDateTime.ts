import type { Slot } from "../types/slot";

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
});
const weekdayFormat = new Intl.DateTimeFormat("ru-RU", { weekday: "long" });
const timeFormat = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDate(iso: string) {
  return dateFormat.format(new Date(iso));
}

export function formatDayHeading(iso: string) {
  const weekday = weekdayFormat.format(new Date(iso));
  return `${weekday[0].toUpperCase()}${weekday.slice(1)}, ${formatDate(iso)}`;
}

export function formatTimeRange(startAt: string, endAt: string) {
  return `${timeFormat.format(new Date(startAt))}–${timeFormat.format(new Date(endAt))}`;
}

export function groupSlotsByDay(slots: Slot[]) {
  const days = new Map<string, Slot[]>();
  const sorted = [...slots].sort(
    (a, b) => Date.parse(a.startAt) - Date.parse(b.startAt),
  );

  for (const slot of sorted) {
    const day = new Date(slot.startAt).toDateString();
    const daySlots = days.get(day);
    if (daySlots) daySlots.push(slot);
    else days.set(day, [slot]);
  }

  return Array.from(days.values());
}
