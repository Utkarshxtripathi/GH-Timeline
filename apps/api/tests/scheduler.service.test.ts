import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DatabaseService } from "../src/database/database.service";
import type { EventPersistenceService } from "../src/events/event-persistence.service";
import type { GitHubApiService } from "../src/github/github-api.service";
import type { EmailQueueService } from "../src/jobs/email.queue";
import type { NotificationEligibilityService } from "../src/notifications/notification-eligibility.service";
import type { StructuredLoggerService } from "../src/observability/structured-logger.service";
import { RepositoryCheckService } from "../src/scheduler/repository-check.service";

describe("RepositoryCheckService scheduling", () => {
  let service: RepositoryCheckService;
  let db: DatabaseService;
  let emailQueue: EmailQueueService;

  beforeEach(() => {
    db = {
      trackedRepository: {
        findMany: vi.fn().mockResolvedValue([{ id: "tracked_1" }]),
        findUnique: vi.fn(),
      },
      user: { findMany: vi.fn().mockResolvedValue([]) },
      gitHubEvent: { findMany: vi.fn().mockResolvedValue([]) },
      emailDigestState: { upsert: vi.fn() },
      notificationLog: { findMany: vi.fn().mockResolvedValue([]) },
    } as unknown as DatabaseService;

    const gitHubApi = {
      fetchCommits: vi.fn().mockResolvedValue([]),
      fetchPullRequests: vi.fn().mockResolvedValue([]),
      fetchIssues: vi.fn().mockResolvedValue([]),
      fetchReleases: vi.fn().mockResolvedValue([]),
    } as unknown as GitHubApiService;

    const eventPersistence = {
      persistUnseenEvents: vi.fn().mockResolvedValue([]),
    } as unknown as EventPersistenceService;

    const eligibility = {
      isEligibleForUser: vi.fn().mockReturnValue(false),
      isInstantNotification: vi.fn().mockReturnValue(false),
      isDailyDigestEligible: vi.fn().mockReturnValue(false),
    } as unknown as NotificationEligibilityService;

    emailQueue = {
      enqueueEmail: vi.fn(),
    } as unknown as EmailQueueService;

    const logger = {
      logScheduledJob: vi.fn(),
    } as unknown as StructuredLoggerService;

    service = new RepositoryCheckService(
      db,
      gitHubApi,
      eventPersistence,
      eligibility,
      emailQueue,
      logger,
    );
  });

  it("checks all active tracked repositories during scheduled runs", async () => {
    vi.mocked(db.trackedRepository.findUnique).mockResolvedValue(null as never);
    const result = await service.checkAllActiveTrackedRepositories();
    expect(result.repositoriesChecked).toBe(1);
  });

  it("requeues retryable failed notifications", async () => {
    vi.mocked(db.notificationLog.findMany).mockResolvedValue([
      {
        userId: "user_1",
        repositoryId: "repo_1",
        eventId: "event_1",
        emailType: "INSTANT",
        user: { email: "ada@example.com", githubUsername: "ada" },
        repository: { fullName: "openai/openai-node", url: "https://github.com/openai/openai-node" },
        event: {
          eventType: "PULL_REQUEST",
          occurredAt: new Date(),
          payload: { title: "PR", url: "https://github.com/openai/openai-node/pull/1" },
        },
      },
    ] as never);

    await service.retryFailedNotifications();
    expect(emailQueue.enqueueEmail).toHaveBeenCalled();
  });
});
