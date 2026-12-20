import { type EntityId } from "./entityId.ts";
export type EventKind = "lab" | "colloquium" | "exam" | "test";

export type Event = {
  status?: "published" | "cancelled" | "draft";
  id: EntityId;
  kind: EventKind;
  title: string;
  dateLabel: string;
  group: string;
  groupIds?: string[];
  teacher: string;
  organizer: string;
  location: string;
  description: string;
  cancelDeadlineHours: number | null;
};
