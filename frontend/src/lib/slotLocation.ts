import type { Event } from "../types/event";
import type { Slot } from "../types/slot";

export const classroomMaxLength = 80;

export function slotLocation(slot: Slot, event: Pick<Event, "location">) {
  return slot.classroom?.trim() || event.location;
}

export function slotWindow(slot: Slot) {
  return `${slot.startAt}/${slot.endAt}`;
}
