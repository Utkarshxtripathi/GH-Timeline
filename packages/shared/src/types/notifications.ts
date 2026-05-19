export const notificationTypes = ["instant", "daily_digest"] as const;

export type NotificationType = (typeof notificationTypes)[number];
