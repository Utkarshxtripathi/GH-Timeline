import { create } from "zustand";

export type DashboardSection =
  | "home"
  | "repositories"
  | "notifications"
  | "emails"
  | "timeline"
  | "settings"
  | "analytics";

interface DashboardState {
  activeSection: DashboardSection;
  setActiveSection: (section: DashboardSection) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  activeSection: "home",
  setActiveSection: (section) => set({ activeSection: section }),
}));
