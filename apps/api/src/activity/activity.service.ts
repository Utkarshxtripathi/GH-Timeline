import { Inject, Injectable, NotFoundException } from "@nestjs/common";

import { DatabaseService } from "../database/database.service";

@Injectable()
export class ActivityService {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}

  async listRecentActivity(clerkId: string) {
    const user = await this.db.user.findUnique({ where: { clerkId } });
    if (!user) {
      throw new NotFoundException("User not found.");
    }

    const tracked = await this.db.trackedRepository.findMany({
      where: { userId: user.id },
      select: { repositoryId: true },
    });

    const repositoryIds = tracked.map((item) => item.repositoryId);
    if (repositoryIds.length === 0) {
      return [];
    }

    const events = await this.db.gitHubEvent.findMany({
      where: { repositoryId: { in: repositoryIds } },
      include: { repository: true },
      orderBy: { occurredAt: "desc" },
      take: 50,
    });

    return events.map((event) => ({
      id: event.id,
      repositoryFullName: event.repository.fullName,
      eventType: event.eventType,
      payload: event.payload,
      occurredAt: event.occurredAt,
    }));
  }

  async listNotificationLogs(clerkId: string) {
    const user = await this.db.user.findUnique({ where: { clerkId } });
    if (!user) {
      throw new NotFoundException("User not found.");
    }

    const logs = await this.db.notificationLog.findMany({
      where: { userId: user.id },
      include: {
        repository: true,
        event: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return logs.map((log) => ({
      id: log.id,
      repositoryFullName: log.repository.fullName,
      emailType: log.emailType,
      status: log.status,
      failureReason: log.failureReason,
      sentAt: log.sentAt,
      createdAt: log.createdAt,
      eventType: log.event?.eventType ?? null,
    }));
  }

  async listEmailHistory(clerkId: string) {
    const user = await this.db.user.findUnique({ where: { clerkId } });
    if (!user) {
      throw new NotFoundException("User not found.");
    }

    const logs = await this.db.notificationLog.findMany({
      where: {
        userId: user.id,
        status: "SENT",
      },
      include: { repository: true },
      orderBy: { sentAt: "desc" },
      take: 100,
    });

    return logs.map((log) => ({
      id: log.id,
      repositoryFullName: log.repository.fullName,
      emailType: log.emailType,
      sentAt: log.sentAt,
    }));
  }
}
