export type Slot = {
  deleted?: boolean;
  id: number;
  eventId: number;
  startAt: string;
  endAt: string;
  capacity: number;
  booked: number;
};
