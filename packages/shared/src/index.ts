export const GH_TIMELINE_APP_NAME = "GH-Timeline";

export type ServiceHealth = {
  status: "ok";
  service: string;
};

export * from "./schemas/common";
export * from "./schemas/tracked-repositories";
export * from "./types/events";
export * from "./types/notifications";
