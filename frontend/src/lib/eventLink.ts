import type { EntityId } from "../types/entityId";

export function eventLink(id: EntityId) {
  if (typeof id === "string") {
    const miniApp = import.meta.env.VITE_TELEGRAM_APP_LINK || "https://t.me/SlotExamHelperBot";
    const url = new URL(miniApp);
    url.searchParams.set("startapp", `event_${id}`);
    return url.href;
  }
  const url = new URL(location.href);
  url.search = "";
  url.hash = `page=details&event=${id}`;
  return url.href;
}
