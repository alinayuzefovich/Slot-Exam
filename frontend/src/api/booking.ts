export type BookingDto = {
  id: number;
  slotId: number;
  status: string;
  canModify: boolean;
  modifyDeadline: string | null;
};
