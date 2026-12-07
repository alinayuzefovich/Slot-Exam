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
    const response = await fetcher(`${baseUrl.replace(/\/+$/, "")}${path}`, {
      method,
      signal,
      headers: {
        Accept: "application/json",
        Authorization: `tma ${raw}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const payload =
      response.status === 204
        ? undefined
        : await response.json().catch(() => undefined);
    if (!response.ok)
      throw new ApiError(
        response.status,
        response.status === 401
          ? "Откройте приложение из Telegram"
          : (payload?.error?.message ?? `Ошибка API (${response.status})`),
        payload?.error?.code,
        payload?.error?.fields,
      );
    if (response.status !== 204 && payload === undefined)
      throw new ApiError(502, "Сервер вернул некорректный JSON");
    return payload as T;
  };
}
// Endpoint names verified against the project's API table. DTO shapes remain unapproved.
export function endpoints(request: ReturnType<typeof createClient>) {
  return {
    me: (signal?: AbortSignal) => request("/me", "GET", undefined, signal),
    updateProfile: (body: {
      fullName?: string;
      groupName?: string | null;
      notificationsEnabled?: boolean;
    }) => request("/me", "PATCH", body),
    events: (signal?: AbortSignal) =>
      request("/events", "GET", undefined, signal),
    event: (id: number, signal?: AbortSignal) =>
      request(`/events/${id}`, "GET", undefined, signal),
    slots: (id: number, signal?: AbortSignal) =>
      request(`/events/${id}/slots`, "GET", undefined, signal),
    join: (inviteCode: string) =>
      request("/events/join", "POST", { inviteCode }),
    mine: () => request("/me/bookings"),
    book: (id: number) => request(`/slots/${id}/book`, "POST"),
    cancel: (id: number, reason?: string) =>
      request(`/bookings/${id}`, "DELETE", reason ? { reason } : undefined),
    reschedule: (id: number, newSlotId: number) =>
      request(`/bookings/${id}/reschedule`, "POST", { newSlotId }),
    owned: () => request("/me/events"),
    preview: (body: unknown) => request("/events/slots/preview", "POST", body),
    create: (body: unknown) => request("/events", "POST", body),
    publish: (id: number) => request(`/events/${id}/publish`, "POST"),
    update: (id: number, body: unknown) =>
      request(`/events/${id}`, "PATCH", body),
    cancelEvent: (id: number) => request(`/events/${id}/cancel`, "POST"),
    addSlots: (id: number, body: unknown) =>
      request(`/events/${id}/slots`, "POST", body),
    updateSlot: (id: number, body: unknown) =>
      request(`/slots/${id}`, "PATCH", body),
    deleteSlot: (id: number, body?: unknown) =>
      request(`/slots/${id}`, "DELETE", body),
    records: (id: number) => request(`/events/${id}/bookings`),
  };
}
