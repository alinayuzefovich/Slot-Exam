export type Profile = {
  id: number;
  telegramId: number;
  fullName: string | null;
  groupName: string | null;
  needsProfile: boolean;
  canCreateEvents: boolean;
  notificationsEnabled: boolean;
};

export type ProfileUpdate = {
  fullName?: string;
  groupName?: string | null;
  notificationsEnabled?: boolean;
};
