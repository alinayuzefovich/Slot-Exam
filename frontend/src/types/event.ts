export type EventKind = "lab" | "colloquium" | "exam" | "test";

export type Event = {
  status?: "published" | "cancelled";
  id: number;
  kind: EventKind;
  title: string;
  dateLabel: string;
  group: string;
  teacher: string;
  organizer: string;
  location: string;
  description: string;
  cancelDeadlineHours: number | null;
};
