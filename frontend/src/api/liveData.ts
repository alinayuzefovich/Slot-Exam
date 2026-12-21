import type { Booking, Data, Profile } from "../state/store";
import type { EntityId } from "../types/entityId";
import type { Event, EventKind } from "../types/event";
import type { Slot } from "../types/slot";
import { formatDate } from "../lib/formatDateTime.ts";
import { groupSelection, type Group } from "../lib/groups.ts";
import { endpoints } from "./client.ts";

type Api = ReturnType<typeof endpoints>;
export type OrganizerAction =
  | { kind: "settings"; event: Event; groupsChanged: boolean }
  | { kind: "add"; eventId: EntityId; slots: Slot[] }
  | { kind: "remove"; target: "event" | "slot" | "booking"; id: EntityId }
  | { kind: "publish"; id: EntityId }
  | { kind: "classroom"; id: EntityId; classroom: string };

export const eventPayload = (event: Event, includeGroups = true) => ({
  title: event.title,
  description: event.description,
  type: event.kind,
  street: event.location.trim(),
  ...(includeGroups && { attachedGroups: event.groupIds }),
  cancelDeadlineHours: event.cancelDeadlineHours ?? -1,
});

export const slotPayload = (slot: Slot) => ({
  startTime: slot.startAt,
  endTime: slot.endAt,
  capacity: slot.capacity,
  classroom: slot.classroom?.trim() ?? "",
});

export const profilePayload = (profile: Profile) => ({
  name: profile.firstName ?? "",
  surname: profile.lastName ?? "",
  groupName: profile.group,
  universityName: profile.institution ?? "",
  notificationsEnabled: profile.notifications,
});

export function changeSchedule(api: Api, action: OrganizerAction) {
  switch (action.kind) {
    case "settings": return api.update(action.event.id, eventPayload(action.event, action.groupsChanged));
    case "add": return api.addSlots(action.eventId, action.slots.map(slotPayload));
    case "classroom": return api.updateClassroom(action.id, action.classroom);
    case "publish": return api.publish(action.id);
    case "remove":
      if (action.target === "event") return api.cancelEvent(action.id);
      if (action.target === "slot") return api.deleteSlot(action.id);
      return api.cancel(action.id);
  }
}

export async function loadLiveData(api: Api, signal?: AbortSignal): Promise<Data> {
  const [user, visible, owned, mine] = await Promise.all([
    api.me(signal), api.events(signal), api.owned(signal), api.mine(signal),
  ]);
  const catalog = async (): Promise<Group[]> => {
    if (!user.universityName) return [];
    const universities = await api.universities(signal);
    const university = universities.find((item) => item.name === user.universityName);
    return university ? api.groups(university.id, signal) : [];
  };
  // A catalog outage must not prevent students from viewing their bookings.
  const options = await catalog().catch(() => []);
  const ownedIds = owned.map((event) => event.eventId);
  const eventIds = new Set([...visible, ...owned, ...mine].map((event) => event.eventId));
  const groups = await Promise.all([...eventIds].map(async (id) => {
    const [remote, times, participants] = await Promise.all([
      api.event(id, signal), api.slots(id, signal),
      ownedIds.includes(id) ? api.records(id, signal) : [],
    ]);
    const slots: Slot[] = times.map((time) => ({
      id: time.slotId,
      eventId: id,
      startAt: time.startTime,
      endAt: time.endTime,
      capacity: time.totalCapacity,
      booked: time.currentCapacity,
      deleted: time.isArchived,
      classroom: time.classroom ?? undefined,
    })).sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
    const dateLabel = [...new Set(slots.filter((slot) => !slot.deleted)
      .map((slot) => formatDate(slot.startAt)))].join(", ");
    const event: Event = {
      id,
      status: remote.status === "Active" ? "published" : remote.status === "Draft" ? "draft" : "cancelled",
      title: remote.title,
      description: remote.description,
      kind: (["lab", "colloquium", "exam", "test"].includes(remote.type) ? remote.type : "lab") as EventKind,
      teacher: remote.organizerName ?? "",
      organizer: remote.organizerName ?? "",
      location: remote.address,
      cancelDeadlineHours: remote.cancelDeadlineHours < 0 ? null : remote.cancelDeadlineHours,
      ...groupSelection(options, remote.groupIds, remote.groupName ?? undefined),
      dateLabel,
    };
    return { event, slots, participants };
  }));
  const bookings = new Map<string, Booking>();
  for (const record of groups.flatMap((group) => group.participants)) {
    bookings.set(record.id, {
      id: record.id, slotId: record.slotId, name: record.participantName ?? "Студент",
      group: record.participantGroup ?? undefined,
      mine: false, status: record.status === "Active" ? "active" : "cancelled",
    });
  }
  for (const record of mine) {
    bookings.set(record.id, {
      id: record.id, slotId: record.slotId, name: user.fullName ?? "Вы",
      group: user.groupName ?? undefined,
      mine: true, status: record.status === "Active" ? "active" : "cancelled",
    });
  }
  return {
    version: 1,
    accountId: user.id,
    groups: options,
    needsProfile: user.needsProfile,
    profile: {
      role: user.canCreateEvents ? "teacher" : "student",
      verified: user.canCreateEvents,
      fullName: user.fullName ?? "",
      firstName: user.name ?? "",
      lastName: user.surname ?? "",
      group: user.groupName ?? "",
      institution: user.universityName ?? "",
      notifications: user.isNotificationsEnabled,
    },
    owned: ownedIds,
    visible: visible.map((event) => event.eventId),
    events: groups.map((group) => group.event),
    slots: groups.flatMap((group) => group.slots),
    bookings: [...bookings.values()],
  };
}
