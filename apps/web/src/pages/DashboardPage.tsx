import { useAuth, useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { DashboardLayout } from "../components/layout/DashboardLayout";
import { PageTransition } from "../components/layout/PageTransition";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/GlassCard";
import { Input } from "../components/ui/Input";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/StateMessage";
import { apiRequest } from "../lib/api";
import { useDashboardStore } from "../store/dashboard-store";

interface TrackedRepository {
  id: string;
  repository: { fullName: string; url: string };
  filters: {
    commits: boolean;
    pullRequests: boolean;
    issues: boolean;
    releases: boolean;
  };
}

interface ActivityItem {
  id: string;
  repositoryFullName: string;
  eventType: string;
  payload: Record<string, unknown>;
  occurredAt: string;
}

interface NotificationItem {
  id: string;
  repositoryFullName: string;
  emailType: string;
  status: string;
  failureReason?: string | null;
  sentAt?: string | null;
  createdAt: string;
}

interface AnalyticsSummary {
  repositoryCount: number;
  notificationCount: number;
  cronSuccessRate: number;
}

export function DashboardPage() {
  const { getToken } = useAuth();
  const { user } = useUser();
  const queryClient = useQueryClient();
  const activeSection = useDashboardStore((state) => state.activeSection);

  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [githubUsername, setGithubUsername] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [formError, setFormError] = useState("");
  const tokenQuery = useQuery({
    queryKey: ["auth-token"],
    queryFn: () => getToken(),
    enabled: Boolean(user),
  });

  useEffect(() => {
    async function bootstrap() {
      if (!user || !tokenQuery.data) return;
      await apiRequest("/users/sync", tokenQuery.data, {
        method: "PUT",
        body: JSON.stringify({ email: user.primaryEmailAddress?.emailAddress }),
      });
      const profile = await apiRequest<{ githubUsername?: string | null }>(
        "/users/me",
        tokenQuery.data,
      );
      if (profile.githubUsername) {
        setGithubUsername(profile.githubUsername);
      }
    }
    void bootstrap();
  }, [user, tokenQuery.data]);

  const trackedQuery = useQuery({
    queryKey: ["tracked-repositories"],
    queryFn: () => apiRequest<TrackedRepository[]>("/tracked-repositories", tokenQuery.data ?? null),
    enabled: Boolean(tokenQuery.data),
  });

  const activityQuery = useQuery({
    queryKey: ["activity"],
    queryFn: () => apiRequest<ActivityItem[]>("/activity", tokenQuery.data ?? null),
    enabled: Boolean(tokenQuery.data) && activeSection === "timeline",
  });

  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: () => apiRequest<NotificationItem[]>("/notifications", tokenQuery.data ?? null),
    enabled: Boolean(tokenQuery.data) && activeSection === "notifications",
  });

  const emailsQuery = useQuery({
    queryKey: ["emails"],
    queryFn: () =>
      apiRequest<Array<{ id: string; repositoryFullName: string; emailType: string; sentAt: string }>>(
        "/emails",
        tokenQuery.data ?? null,
      ),
    enabled: Boolean(tokenQuery.data) && activeSection === "emails",
  });

  const analyticsQuery = useQuery({
    queryKey: ["analytics"],
    queryFn: () => apiRequest<AnalyticsSummary>("/analytics", tokenQuery.data ?? null),
    enabled: Boolean(tokenQuery.data),
  });

  const addRepositoryMutation = useMutation({
    mutationFn: async () =>
      apiRequest<TrackedRepository>("/tracked-repositories", tokenQuery.data ?? null, {
        method: "POST",
        body: JSON.stringify({ repositoryUrl }),
      }),
    onSuccess: () => {
      setRepositoryUrl("");
      setFormError("");
      void queryClient.invalidateQueries({ queryKey: ["tracked-repositories"] });
    },
    onError: (error: Error) => setFormError(error.message),
  });

  const updateFiltersMutation = useMutation({
    mutationFn: async (input: { trackedRepositoryId: string; filters: TrackedRepository["filters"] }) =>
      apiRequest<TrackedRepository>("/tracked-repositories/filters", tokenQuery.data ?? null, {
        method: "PUT",
        body: JSON.stringify({
          trackedRepositoryId: input.trackedRepositoryId,
          filters: {
            commits: input.filters.commits,
            pullRequests: input.filters.pullRequests,
            issues: input.filters.issues,
            releases: input.filters.releases,
          },
        }),
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["tracked-repositories"] }),
  });

  const removeRepositoryMutation = useMutation({
    mutationFn: async (trackedRepositoryId: string) =>
      apiRequest("/tracked-repositories", tokenQuery.data ?? null, {
        method: "DELETE",
        body: JSON.stringify({ trackedRepositoryId }),
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["tracked-repositories"] }),
  });

  const saveGithubUsernameMutation = useMutation({
    mutationFn: async () =>
      apiRequest("/users/me/github-username", tokenQuery.data ?? null, {
        method: "PUT",
        body: JSON.stringify({ githubUsername }),
      }),
    onSuccess: () => setProfileMessage("GitHub username saved successfully!"),
    onError: () => setProfileMessage("Error saving GitHub username."),
  });

  const trackedRepositories = trackedQuery.data ?? [];
  const analytics = analyticsQuery.data;

  function renderSection() {
    if (activeSection === "home") {
      return (
        <div className="grid gap-4 md:grid-cols-3">
          <GlassCard>
            <p className="text-sm text-[var(--color-text-muted)]">Tracked repositories</p>
            <p className="mt-2 text-3xl font-bold">{analytics?.repositoryCount ?? 0}</p>
          </GlassCard>
          <GlassCard>
            <p className="text-sm text-[var(--color-text-muted)]">Notifications sent</p>
            <p className="mt-2 text-3xl font-bold">{analytics?.notificationCount ?? 0}</p>
          </GlassCard>
          <GlassCard>
            <p className="text-sm text-[var(--color-text-muted)]">Cron success rate</p>
            <p className="mt-2 text-3xl font-bold">{analytics?.cronSuccessRate ?? 100}%</p>
          </GlassCard>
        </div>
      );
    }

    if (activeSection === "repositories") {
      return (
        <div className="space-y-6">
          <GlassCard>
            <h2 className="text-xl font-semibold">Add repository</h2>
            <div className="mt-4 flex flex-col gap-3 md:flex-row">
              <Input
                placeholder="https://github.com/owner/repo"
                value={repositoryUrl}
                onChange={(event) => setRepositoryUrl(event.target.value)}
              />
              <Button
                onClick={() => addRepositoryMutation.mutate()}
                disabled={addRepositoryMutation.isPending}
              >
                Track repository
              </Button>
            </div>
            {formError ? <div className="mt-3"><ErrorState message={formError} /></div> : null}
          </GlassCard>

          {trackedQuery.isLoading ? <LoadingState /> : null}
          {!trackedQuery.isLoading && trackedRepositories.length === 0 ? (
            <EmptyState
              title="No repositories tracked"
              description="Add a public GitHub repository URL to start receiving notifications."
            />
          ) : null}

          <motion.div className="space-y-4">
            {trackedRepositories.map((tracked) => (
              <GlassCard key={tracked.id}>
                <motion.div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{tracked.repository.fullName}</h3>
                    <a
                      href={tracked.repository.url}
                      className="text-sm text-violet-300 hover:underline"
                    >
                      {tracked.repository.url}
                    </a>
                  </div>
                  <Button
                    variant="destructive"
                    onClick={() => removeRepositoryMutation.mutate(tracked.id)}
                  >
                    Remove
                  </Button>
                </motion.div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {(["commits", "pullRequests", "issues", "releases"] as const).map((filterKey) => (
                    <label key={filterKey} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={tracked.filters[filterKey]}
                        onChange={(event) =>
                          updateFiltersMutation.mutate({
                            trackedRepositoryId: tracked.id,
                            filters: {
                              ...tracked.filters,
                              [filterKey]: event.target.checked,
                            },
                          })
                        }
                      />
                      {filterKey}
                    </label>
                  ))}
                </div>
              </GlassCard>
            ))}
          </motion.div>
        </div>
      );
    }

    if (activeSection === "timeline") {
      if (activityQuery.isLoading) return <LoadingState />;
      const items = activityQuery.data ?? [];
      return items.length === 0 ? (
        <EmptyState title="No activity yet" description="Scheduled checks will populate your timeline." />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <GlassCard key={item.id}>
              <div className="flex items-center gap-3">
                <Badge label={item.eventType} tone="status" />
                <p className="font-medium">{item.repositoryFullName}</p>
              </div>
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                {String(item.payload.title ?? item.payload.message ?? "GitHub activity")}
              </p>
            </GlassCard>
          ))}
        </div>
      );
    }

    if (activeSection === "notifications") {
      if (notificationsQuery.isLoading) return <LoadingState />;
      const items = notificationsQuery.data ?? [];
      return (
        <div className="space-y-3">
          {items.map((item) => (
            <GlassCard key={item.id}>
              <div className="flex flex-wrap items-center gap-2">
                <Badge label={item.emailType} />
                <Badge label={item.status} tone="status" />
                <span>{item.repositoryFullName}</span>
              </div>
              {item.failureReason ? (
                <p className="mt-2 text-sm text-red-300">{item.failureReason}</p>
              ) : null}
            </GlassCard>
          ))}
        </div>
      );
    }

    if (activeSection === "emails") {
      if (emailsQuery.isLoading) return <LoadingState />;
      const items = emailsQuery.data ?? [];
      return (
        <div className="space-y-3">
          {items.map((item) => (
            <GlassCard key={item.id}>
              <p className="font-medium">{item.repositoryFullName}</p>
              <p className="text-sm text-[var(--color-text-muted)]">
                {item.emailType} · {new Date(item.sentAt).toLocaleString()}
              </p>
            </GlassCard>
          ))}
        </div>
      );
    }

    if (activeSection === "settings") {
      return (
        <GlassCard className="max-w-xl">
          <h2 className="text-xl font-semibold">GitHub username</h2>
          <div className="mt-4 flex gap-3">
            <Input
              placeholder="e.g. octocat"
              value={githubUsername}
              onChange={(event) => setGithubUsername(event.target.value)}
            />
            <Button onClick={() => saveGithubUsernameMutation.mutate()}>Save</Button>
          </div>
          {profileMessage ? <p className="mt-3 text-sm text-[var(--color-text-muted)]">{profileMessage}</p> : null}
        </GlassCard>
      );
    }

    return (
      <GlassCard>
        <h2 className="text-xl font-semibold">Analytics</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <p className="text-sm text-[var(--color-text-muted)]">Repositories</p>
            <p className="text-2xl font-bold">{analytics?.repositoryCount ?? 0}</p>
          </div>
          <div>
            <p className="text-sm text-[var(--color-text-muted)]">Notifications</p>
            <p className="text-2xl font-bold">{analytics?.notificationCount ?? 0}</p>
          </div>
          <div>
            <p className="text-sm text-[var(--color-text-muted)]">Cron success</p>
            <p className="text-2xl font-bold">{analytics?.cronSuccessRate ?? 100}%</p>
          </div>
        </div>
      </GlassCard>
    );
  }

  return (
    <DashboardLayout>
      <PageTransition>
        <h2 className="mb-6 text-3xl font-bold capitalize">{activeSection}</h2>
        {renderSection()}
      </PageTransition>
    </DashboardLayout>
  );
}
