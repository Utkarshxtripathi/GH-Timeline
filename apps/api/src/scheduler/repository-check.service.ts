import { Inject, Injectable } from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { EventPersistenceService } from "../events/event-persistence.service";
import { GitHubApiService } from "../github/github-api.service";
import {
  mapCommitToNormalizedEvent,
  mapIssueToNormalizedEvent,
  mapPullRequestToNormalizedEvent,
  mapReleaseToNormalizedEvent,
} from "../github/github-event.mapper";
import type { NormalizedGitHubEvent } from "../github/github.types";
import { EmailQueueService } from "../jobs/email.queue";
import { NotificationEligibilityService } from "../notifications/notification-eligibility.service";
import { StructuredLoggerService } from "../observability/structured-logger.service";

@Injectable()
export class RepositoryCheckService {
  constructor(
    @Inject(DatabaseService) private readonly db: DatabaseService,
    @Inject(GitHubApiService) private readonly gitHubApiService: GitHubApiService,
    @Inject(EventPersistenceService) private readonly eventPersistenceService: EventPersistenceService,
    @Inject(NotificationEligibilityService)
    private readonly notificationEligibilityService: NotificationEligibilityService,
    @Inject(EmailQueueService) private readonly emailQueueService: EmailQueueService,
    @Inject(StructuredLoggerService) private readonly logger: StructuredLoggerService,
  ) {}

  async checkTrackedRepository(trackedRepositoryId: string) {
    const tracked = await this.db.trackedRepository.findUnique({
      where: { id: trackedRepositoryId },
      include: {
        repository: true,
        user: true,
      },
    });

    if (!tracked || !tracked.repository.isActive) {
      return { processed: 0 };
    }

    const events = await this.fetchNormalizedEvents(
      tracked.repository.owner,
      tracked.repository.name,
      tracked.repository.fullName,
    );

    const persisted = await this.eventPersistenceService.persistUnseenEvents(
      tracked.repositoryId,
      events,
    );

    for (const event of persisted) {
      const filters = {
        includeCommits: tracked.includeCommits,
        includePullRequests: tracked.includePullRequests,
        includeIssues: tracked.includeIssues,
        includeReleases: tracked.includeReleases,
      };

      const normalized = events.find((item) => item.githubEventId === event.githubEventId);
      if (!normalized || !this.notificationEligibilityService.isEligibleForUser(filters, normalized)) {
        continue;
      }

      if (this.notificationEligibilityService.isInstantNotification(normalized)) {
        await this.emailQueueService.enqueueEmail({
          type: "instant",
          userId: tracked.userId,
          userEmail: tracked.user.email,
          repositoryId: tracked.repositoryId,
          eventId: event.id,
          template: {
            kind: "instant",
            recipientName: tracked.user.githubUsername ?? tracked.user.email,
            repositoryFullName: tracked.repository.fullName,
            eventType: event.eventType,
            title: this.getEventTitle(normalized),
            url: String(normalized.payload.url ?? tracked.repository.url),
            occurredAt: event.occurredAt.toISOString(),
          },
        });
      }
    }

    this.logger.logScheduledJob({
      trackedRepositoryId,
      persistedCount: persisted.length,
    });

    return { processed: persisted.length };
  }

  async checkAllActiveTrackedRepositories() {
    const trackedRepositories = await this.db.trackedRepository.findMany({
      where: {
        repository: {
          isActive: true,
        },
        user: {
          status: "ACTIVE",
        },
      },
      select: { id: true },
    });

    let processed = 0;
    for (const tracked of trackedRepositories) {
      const result = await this.checkTrackedRepository(tracked.id);
      processed += result.processed;
    }

    return { repositoriesChecked: trackedRepositories.length, eventsProcessed: processed };
  }

  async runDailyDigests() {
    const users = await this.db.user.findMany({
      where: { status: "ACTIVE" },
      include: {
        trackedRepositories: {
          include: { repository: true },
        },
        emailDigestState: true,
      },
    });

    const windowEnd = new Date();
    const windowStart = new Date();
    windowStart.setHours(0, 0, 0, 0);

    for (const user of users) {
      const digestEvents = await this.db.gitHubEvent.findMany({
        where: {
          repositoryId: {
            in: user.trackedRepositories.map((item) => item.repositoryId),
          },
          occurredAt: {
            gte: user.emailDigestState?.windowEnd ?? windowStart,
            lte: windowEnd,
          },
        },
        include: {
          repository: true,
        },
        orderBy: { occurredAt: "desc" },
        take: 50,
      });

      const eligible = digestEvents.filter((event) => {
        const tracked = user.trackedRepositories.find(
          (item) => item.repositoryId === event.repositoryId,
        );
        if (!tracked) return false;

        const normalized = this.toNormalizedFromStored(event);
        return this.notificationEligibilityService.isDailyDigestEligible(
          {
            includeCommits: tracked.includeCommits,
            includePullRequests: tracked.includePullRequests,
            includeIssues: tracked.includeIssues,
            includeReleases: tracked.includeReleases,
          },
          normalized,
        );
      });

      if (eligible.length === 0 || user.trackedRepositories.length === 0) {
        continue;
      }

      await this.emailQueueService.enqueueEmail({
        type: "daily_digest",
        userId: user.id,
        userEmail: user.email,
        repositoryId: eligible[0]!.repositoryId,
        template: {
          kind: "daily_digest",
          recipientName: user.githubUsername ?? user.email,
          windowLabel: windowStart.toDateString(),
          events: eligible.map((event) => ({
            repositoryFullName: event.repository.fullName,
            eventType: event.eventType,
            title: this.getEventTitle(this.toNormalizedFromStored(event)),
            url: String((event.payload as Record<string, unknown>).url ?? event.repository.url),
            occurredAt: event.occurredAt.toISOString(),
          })),
        },
      });

      await this.db.emailDigestState.upsert({
        where: { userId: user.id },
        update: {
          windowStart,
          windowEnd,
          lastDigestSentAt: new Date(),
        },
        create: {
          userId: user.id,
          windowStart,
          windowEnd,
          lastDigestSentAt: new Date(),
        },
      });
    }
  }

  async retryFailedNotifications() {
    const failed = await this.db.notificationLog.findMany({
      where: {
        status: "FAILED",
      },
      include: {
        user: true,
        repository: true,
        event: true,
      },
      take: 100,
    });

    for (const notification of failed) {
      if (!notification.event || notification.emailType !== "INSTANT") {
        continue;
      }

      const payload = notification.event.payload as Record<string, unknown>;
      await this.emailQueueService.enqueueEmail({
        type: "instant",
        userId: notification.userId,
        userEmail: notification.user.email,
        repositoryId: notification.repositoryId,
        eventId: notification.eventId ?? undefined,
        template: {
          kind: "instant",
          recipientName: notification.user.githubUsername ?? notification.user.email,
          repositoryFullName: notification.repository.fullName,
          eventType: notification.event.eventType,
          title: String(payload.title ?? payload.message ?? "GitHub activity"),
          url: String(payload.url ?? notification.repository.url),
          occurredAt: notification.event.occurredAt.toISOString(),
        },
      });
    }
  }

  private async fetchNormalizedEvents(
    owner: string,
    repositoryName: string,
    fullName: string,
  ): Promise<NormalizedGitHubEvent[]> {
    const [commits, pullRequests, issues, releases] = await Promise.all([
      this.gitHubApiService.fetchCommits(owner, repositoryName),
      this.gitHubApiService.fetchPullRequests(owner, repositoryName),
      this.gitHubApiService.fetchIssues(owner, repositoryName),
      this.gitHubApiService.fetchReleases(owner, repositoryName),
    ]);

    return [
      ...commits.map((commit) => mapCommitToNormalizedEvent(fullName, commit)),
      ...pullRequests.map((pullRequest) => mapPullRequestToNormalizedEvent(fullName, pullRequest)),
      ...issues.map((issue) => mapIssueToNormalizedEvent(fullName, issue)),
      ...releases.map((release) => mapReleaseToNormalizedEvent(fullName, release)),
    ];
  }

  private getEventTitle(event: NormalizedGitHubEvent) {
    const payload = event.payload as Record<string, unknown>;
    return String(
      payload.title ?? payload.message ?? payload.tagName ?? payload.name ?? "GitHub activity",
    );
  }

  private toNormalizedFromStored(event: {
    githubEventId: string;
    eventType: string;
    payload: unknown;
    occurredAt: Date;
  }): NormalizedGitHubEvent {
    return {
      githubEventId: event.githubEventId,
      eventType: event.eventType as NormalizedGitHubEvent["eventType"],
      payload: event.payload,
      occurredAt: event.occurredAt,
    } as NormalizedGitHubEvent;
  }
}
