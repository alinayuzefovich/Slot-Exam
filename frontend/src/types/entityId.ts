export type EntityId = string | number;

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function parseId(value: string | null | undefined): EntityId | undefined {
  if (!value) return;
  if (uuid.test(value)) return value.toLowerCase();
  if (/^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value))) return Number(value);
}

export function nextDemoId(items: { id: EntityId }[]) {
  return items.reduce((highest, { id }) => typeof id === "number" ? Math.max(highest, id) : highest, 0) + 1;
}
