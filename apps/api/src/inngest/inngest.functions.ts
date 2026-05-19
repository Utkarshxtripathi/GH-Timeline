import { inngest } from "./inngest.client";

export function createInngestFunctions(handlers: {
  checkTrackedRepository: (trackedRepositoryId: string) => Promise<unknown>;
  checkAllRepositories: () => Promise<unknown>;
  runDailyDigests: () => Promise<unknown>;
  runWeeklyCleanup: () => Promise<unknown>;
  retryFailedNotifications: () => Promise<unknown>;
}) {
  const checkOneTrackedRepository = inngest.createFunction(
    {
      id: "check-tracked-repository",
      triggers: [{ event: "gh-timeline/repository.check" }],
    },
    async ({ event }) => {
      const trackedRepositoryId = String(event.data.trackedRepositoryId ?? "");
      return handlers.checkTrackedRepository(trackedRepositoryId);
    },
  );

  const scheduledRepositoryChecks = inngest.createFunction(
    {
      id: "scheduled-repository-checks",
      triggers: [{ cron: "*/15 * * * *" }],
    },
    async () => handlers.checkAllRepositories(),
  );

  const scheduledDailySummaries = inngest.createFunction(
    {
      id: "scheduled-daily-summaries",
      triggers: [{ cron: "0 8 * * *" }],
    },
    async () => handlers.runDailyDigests(),
  );

  const scheduledWeeklyCleanup = inngest.createFunction(
    {
      id: "scheduled-weekly-cleanup",
      triggers: [{ cron: "0 3 * * 0" }],
    },
    async () => handlers.runWeeklyCleanup(),
  );

  const scheduledFailedNotificationRetries = inngest.createFunction(
    {
      id: "scheduled-failed-notification-retries",
      triggers: [{ cron: "0 * * * *" }],
    },
    async () => handlers.retryFailedNotifications(),
  );

  return [
    checkOneTrackedRepository,
    scheduledRepositoryChecks,
    scheduledDailySummaries,
    scheduledWeeklyCleanup,
    scheduledFailedNotificationRetries,
  ];
}
