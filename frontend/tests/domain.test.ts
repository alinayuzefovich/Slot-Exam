import { eventPayload, loadLiveData } from "../src/api/liveData.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  book,
  countedSlots,
  cancel,
  generateSlots,
  restore,
  canModify,
  demoNow,
} from "../src/state/store.ts";
import { createClient, ApiError, endpoints } from "../src/api/client.ts";
test("booking persists and does not overcount; duplicate and full slots rejected", () => {
  const d = seed(),
    next = book(d, 2);
  assert.equal(countedSlots(next).find((s) => s.id === 2)?.booked, 1);
  assert.equal(countedSlots(d).find((s) => s.id === 2)?.booked, 0);
  assert.throws(() => book(next, 3), /уже есть/);
  assert.throws(() => book(d, 1), /SLOT_FULL/);
  assert.deepEqual(restore(JSON.stringify(next)), next);
});
test("atomic reschedule retains original on failure; cancellation frees capacity", () => {
  const d = book(seed(), 2),
    b = d.bookings.find((b) => b.mine)!;
  assert.throws(() => book(d, 1, b.id), /SLOT_FULL/);
  assert.equal(d.bookings.find((x) => x.id === b.id)?.slotId, 2);
  const moved = book(d, 3, b.id);
  assert.equal(countedSlots(moved).find((s) => s.id === 2)?.booked, 0);
  assert.equal(countedSlots(moved).find((s) => s.id === 3)?.booked, 3);
  assert.equal(
    countedSlots(cancel(moved, b.id)).find((s) => s.id === 3)?.booked,
    2,
  );
});
test("deadline boundary and cross-event reschedule are enforced", () => {
  const d = book(seed(), 2),
    b = d.bookings.find((b) => b.mine)!,
    s = d.slots.find((s) => s.id === 2)!;
  s.startAt = new Date(demoNow + 12 * 3600000).toISOString();
  assert.equal(canModify(d, b), true);
  s.startAt = new Date(demoNow + 12 * 3600000 - 1).toISOString();
  assert.equal(canModify(d, b), false);
  assert.throws(() => cancel(d, b.id));
  assert.throws(() => book(d, 5, b.id));
});
test("schedule rejects overlaps, invalid capacity, and short windows", () => {
  const day = {
    date: "2026-11-25",
    start: "10:00",
    end: "13:00",
    duration: 15,
    gap: 5,
    capacity: 3,
  };
  assert.equal(generateSlots([day]).length, 9);
  assert.throws(
    () => generateSlots([{ ...day, end: "10:05" }]),
    /не помещается/,
  );
  assert.throws(() => generateSlots([day, day]), /пересекаются/);
  assert.throws(() => generateSlots([{ ...day, capacity: 0 }]));
});
test("corrupt storage resets safely", () => {
  assert.deepEqual(restore("{"), seed());
  assert.deepEqual(restore('{"version":1}'), seed());
});
test("API normalizes URL, sends raw auth and JSON, supports 204 and abort", async () => {
  let seen: RequestInit | undefined;
  const controller = new AbortController();
  const fake = async (url: RequestInfo | URL, init?: RequestInit) => {
    assert.equal(url, "https://example.test/me");
    seen = init;
    controller.abort();
    throw controller.signal.reason;
  };
  const successful = async (_url: RequestInfo | URL, init?: RequestInit) => {
    seen = init;
    return new Response(null, { status: 204 });
  };
  const request = createClient("https://example.test///", () => "signed", successful);
  await request("/me", "PATCH", { fullName: "Имя" });
  assert.equal(seen?.body, '{"fullName":"Имя"}');
  assert.equal(seen?.signal?.aborted, false);
  assert.equal(
    (seen?.headers as Record<string, string>).Authorization,
    "tma signed",
  );
  const aborted = createClient("https://example.test///", () => "signed", fake);
  await assert.rejects(() => aborted("/me", "GET", undefined, controller.signal), { name: "AbortError" });
  assert.equal(seen?.signal?.aborted, true);
});
test("API preserves conflict and validation details and rejects malformed JSON", async () => {
  const request = createClient(
    "https://example.test",
    () => "signed",
    async () =>
      new Response(
        JSON.stringify({
          error: { code: "SLOT_FULL", message: "Занято", fields: [] },
        }),
        { status: 409 },
      ),
  );
  await assert.rejects(
    () => endpoints(request).book(2),
    (e: unknown) =>
      e instanceof ApiError && e.status === 409 && e.code === "SLOT_FULL",
  );
  await assert.rejects(
    () =>
      createClient(
        "x",
        () => "",
        async () => {
          throw Error("must not fetch");
        },
      )("/me"),
    /Telegram/,
  );
  await assert.rejects(
    () =>
      createClient(
        "x",
        () => "signed",
        async () => new Response("oops"),
      )("/me"),
    /JSON/,
  );
});

test("archiving occupied slots cancels bookings and keeps their history", async () => {
  const { deleteSlot } = await import("../src/state/store.ts");
  const d = book(seed(), 2);
  d.owned = [1];
  d.profile.role = "teacher";
  d.profile.verified = true;
  const next = deleteSlot(d, 2);
  assert.equal(
    countedSlots(next).some((s) => s.id === 2),
    false,
  );
  assert.equal(next.slots.find((s) => s.id === 2)?.deleted, true);
  assert.equal(next.bookings.find((b) => b.mine)?.status, "cancelled");
  assert.equal(
    canModify(
      next,
      next.bookings.find((b) => b.mine)!,
    ),
    false,
  );
  assert.deepEqual(restore(JSON.stringify(next)), next);
  assert.throws(() => book(next, 2));
});
test("event cancellation atomically cancels bookings and prevents new ones", async () => {
  const { cancelEvent } = await import("../src/state/store.ts");
  const d = book(seed(), 2);
  d.owned = [1];
  d.profile.role = "teacher";
  d.profile.verified = true;
  const next = cancelEvent(d, 1);
  assert.equal(next.events.find((e) => e.id === 1)?.status, "cancelled");
  assert.equal(next.bookings.find((b) => b.mine)?.status, "cancelled");
  assert.throws(() => book(next, 2), /отменено/);
  assert.equal(d.bookings.find((b) => b.mine)?.status, "active");
});
test("organizer operations reject users without the role or event ownership", async () => {
  const { deleteSlot, cancelEvent } = await import("../src/state/store.ts");
  const d = seed();
  d.owned = [1];
  assert.throws(() => deleteSlot(d, 1), /Нет прав/);
  assert.throws(() => cancelEvent(d, 1), /Нет прав/);
  d.profile.role = "teacher";
  d.profile.verified = true;
  d.owned = [];
  assert.throws(() => deleteSlot(d, 1), /Нет прав/);
});

test("multi-group events keep all IDs even when the catalog is offline", async () => {
  const ids = ["a", "b"];
  const api = {
    me: async () => ({ universityName: "УрФУ", id: "teacher" }),
    owned: async () => [{ eventId: "event" }],
    events: async () => [], mine: async () => [], records: async () => [], slots: async () => [],
    event: async () => ({ groupName: "ФТ-201", groupIds: ids, address: "101" }),
    universities: async () => [{ id: "uni", name: "УрФУ" }],
    groups: async () => ids.map((groupId, i) => ({ groupId, groupName: `ФТ-20${i + 1}` })),
  } as unknown as ReturnType<typeof endpoints>;
  const [event] = (await loadLiveData(api)).events;
  assert.equal(event.group, "ФТ-201, ФТ-202");
  assert.deepEqual(eventPayload(event).attachedGroups, ids);
  assert.equal("attachedGroups" in eventPayload(event, false), false);
  assert.equal("groupName" in eventPayload(event, false), false);
  api.groups = async () => { throw new Error("offline"); };
  assert.deepEqual((await loadLiveData(api)).events[0].groupIds, ids);
});
