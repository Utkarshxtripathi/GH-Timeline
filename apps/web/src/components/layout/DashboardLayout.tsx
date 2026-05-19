import { UserButton } from "@clerk/clerk-react";
import type { ReactNode } from "react";

import { useDashboardStore, type DashboardSection } from "../../store/dashboard-store";

const navItems: Array<{ id: DashboardSection; label: string }> = [
  { id: "home", label: "Home" },
  { id: "repositories", label: "Repositories" },
  { id: "notifications", label: "Notifications" },
  { id: "emails", label: "Emails" },
  { id: "timeline", label: "Timeline Logs" },
  { id: "settings", label: "Settings" },
  { id: "analytics", label: "Analytics" },
];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const activeSection = useDashboardStore((state) => state.activeSection);
  const setActiveSection = useDashboardStore((state) => state.setActiveSection);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="glass-surface border-r border-white/10 p-6 lg:min-h-screen">
        <p className="text-xs uppercase tracking-[0.2em] text-violet-300">GH-Timeline</p>
        <h1 className="mt-2 text-xl font-bold">Dashboard</h1>
        <nav className="mt-8 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`w-full rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                activeSection === item.id
                  ? "gradient-purple-pink text-white"
                  : "text-[var(--color-text-muted)] hover:bg-white/5 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="mt-10">
          <UserButton />
        </div>
      </aside>
      <main className="p-6 md:p-10">{children}</main>
    </div>
  );
}
