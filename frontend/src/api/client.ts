import type { Group } from "../lib/groups";
import type { EntityId } from "../types/entityId.ts";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly fields?: unknown;
  constructor(
    status: number,
    message: string,
    code?: string,
    fields?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}
export function createClient(
  baseUrl: string,
  rawInitData: () => string,
  fetcher: typeof fetch = fetch,
) {
  return async function request<T = unknown>(
    path: string,
    method = "GET",
    body?: unknown,
    signal?: AbortSignal,
  ): Promise<T> {
    if (!baseUrl) throw new Error("Адрес API не настроен");
    const raw = rawInitData();
    if (!raw) throw new ApiError(401, "Откройте приложение из Telegram");
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal?.aborted) abort();
    else signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(abort, 15000);
    let response: Response;
    let payload;
    try {
      response = await fetcher(`${baseUrl.replace(/\/+$/, "")}${path}`, {
        method,
        signal: controller.signal,
        cache: "no-store",
        headers: {
          Accept: "application/json",
          Authorization: `tma ${raw}`,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (response.status !== 204) payload = await response.json().catch(() => undefined);
    } catch (e) {
      if (signal?.aborted) throw e;
      if (controller.signal.aborted) throw new ApiError(0, "Сервер не ответил вовремя. Повторите попытку.");
      throw new ApiError(0, "Не удалось связаться с сервером. Проверьте подключение и повторите.");
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    }
    // Reading the JSON can fail after fetch has already received the headers.
    if (signal?.aborted) throw signal.reason;
    if (controller.signal.aborted) throw new ApiError(0, "Сервер не ответил вовремя. Повторите попытку.");
    if (!response.ok)
      throw new ApiError(
        response.status,
        response.status === 401
          ? "Откройте приложение из Telegram"
          : (payload?.error?.message ?? payload?.detail ?? payload?.title ?? `Ошибка API (${response.status})`),
        payload?.error?.code ?? (payload?.detail?.startsWith("SLOT_FULL:") ? "SLOT_FULL" : undefined),
        payload?.error?.fields ?? payload?.errors,
      );
    if (response.status !== 204 && payload === undefined)
      throw new ApiError(502, "Сервер вернул некорректный JSON");
    return payload as T;
  };
}
export type UserDto = {
  id: string;
  fullName: string | null;
  name: string | null;
  surname: string | null;
  groupName: string | null;
  universityName: string | null;
  needsProfile: boolean;
  canCreateEvents: boolean;
  isNotificationsEnabled: boolean;
};

type EventDto = {
  id: string;
  status: "Active" | "Draft" | "Cancelled";
  title: string;
  type: string;
  description: string;
  address: string;
  cancelDeadlineHours: number;
  organizerName: string | null;
  groupIds: string[];
  groupName: string | null;
};

type SlotDto = {
  slotId: string;
  startTime: string;
  endTime: string;
  totalCapacity: number;
  currentCapacity: number;
  isArchived: boolean;
  classroom: string | null;
};

type BookingDto = {
  id: string;
  eventId: string;
  slotId: string;
  status: "Active" | "Cancelled";
  participantName?: string;
  participantGroup?: string | null;
};

type SlotRequest = {
  startTime: string;
  endTime: string;
  capacity: number;
  classroom: string;
};

type EventRequest = {
  title: string;
  type: string;
  description: string;
  street: string;
  attachedGroups?: string[];
  cancelDeadlineHours: number;
};

export function endpoints(request: ReturnType<typeof createClient>) {
  return {
    me: (signal?: AbortSignal) => request<UserDto>("/me", "GET", undefined, signal),
    updateProfile: (body: {
      name: string;
      surname: string;
      groupName: string;
      universityName: string;
      notificationsEnabled: boolean;
    }) => request("/me", "PATCH", body),
    universities: (signal?: AbortSignal) =>
      request<{ id: string; name: string }[]>("/universities", "GET", undefined, signal),
    groups: (id: string, signal?: AbortSignal) =>
      request<Group[]>(`/universities/${id}/groups`, "GET", undefined, signal),
    events: (signal?: AbortSignal) =>
      request<{ eventId: string }[]>("/events", "GET", undefined, signal),
    event: (id: string, signal?: AbortSignal) =>
      request<EventDto>(`/events/${id}`, "GET", undefined, signal),
    slots: (id: string, signal?: AbortSignal) =>
      request<SlotDto[]>(`/events/${id}/slots`, "GET", undefined, signal),
    join: (inviteCode: string, signal?: AbortSignal) =>
      request<{ id: string }>("/events/join", "POST", { inviteCode }, signal),
    mine: (signal?: AbortSignal) => request<BookingDto[]>("/me/bookings", "GET", undefined, signal),
    book: (id: EntityId) => request(`/slots/${id}/book`, "POST"),
    cancel: (id: EntityId) => request(`/bookings/${id}`, "DELETE"),
    reschedule: (id: EntityId, newSlotId: EntityId) =>
      request(`/bookings/${id}/reschedule`, "POST", { newSlotId }),
    owned: (signal?: AbortSignal) =>
      request<{ eventId: string }[]>("/me/events", "GET", undefined, signal),
    create: (body: EventRequest & { slots: SlotRequest[]; requestId?: string }) =>
      request<EventDto>("/events?publish=true", "POST", body),
    publish: (id: EntityId) => request(`/events/${id}/publish`, "POST"),
    update: (id: EntityId, body: EventRequest) =>
      request(`/events/${id}`, "PATCH", body),
    cancelEvent: (id: EntityId) => request(`/events/${id}/cancel`, "POST"),
    addSlots: (id: EntityId, slots: SlotRequest[]) =>
      request(`/events/${id}/slots`, "POST", { slots }),
    updateClassroom: (id: EntityId, classroom: string) =>
      request(`/slots/${id}/classroom`, "PATCH", { classroom }),
    deleteSlot: (id: EntityId) => request(`/slots/${id}`, "DELETE"),
    records: (id: string, signal?: AbortSignal) =>
      request<BookingDto[]>(`/events/${id}/bookings`, "GET", undefined, signal),
  };
}
