import type { Data } from "../state/store";

export type Group = { groupId: string; groupName: string };

export const demoGroups = ["ФТ-201", "ФТ-202", "ФТ-203"].map((groupName) => ({
  groupId: groupName, groupName,
}));

export function groupOptions(data: Data) {
  return data.accountId ? data.groups ?? [] : demoGroups;
}

export function groupSelection(options: Group[], groupIds: string[], firstName?: string) {
  const group = groupIds.map((id, index) =>
    options.find((item) => item.groupId === id)?.groupName ||
    (index === 0 && firstName) || `Группа …${id.slice(-6)}`,
  ).join(", ");
  return { groupIds, group };
}
