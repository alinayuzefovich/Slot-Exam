import type { Slot } from "../types/slot";
export type SlotDto = Omit<Slot, "booked"> & {
  taken: number;
  isMine: boolean;
  isPast: boolean;
};
export const mapSlot = ({ taken, ...slot }: SlotDto): Slot => ({
  ...slot,
  booked: taken,
});
