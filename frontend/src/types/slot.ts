import { type EntityId } from "./entityId.ts";
export type Slot = {
  deleted?: boolean;
  classroom?: string;
  id: EntityId;
  eventId: EntityId;
  startAt: string;
  endAt: string;
  capacity: number;
  booked: number;
};
