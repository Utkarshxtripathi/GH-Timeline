import { Inject, Injectable } from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { GitHubEventType } from "../generated/prisma/enums";
import type { NormalizedGitHubEvent } from "../github/github.types";

export interface PersistedGitHubEvent {
  id: string;
  githubEventId: string;
  repositoryId: string;
  eventType: GitHubEventType;
  payload: Record<string, unknown>;
  occurredAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class EventPersistenceService {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}

  async persistUnseenEvents(
    repositoryId: string,
    events: NormalizedGitHubEvent[],
  ): Promise<PersistedGitHubEvent[]> {
    const persisted: PersistedGitHubEvent[] = [];

    for (const event of events) {
      const existingByGithubId = await this.db.gitHubEvent.findUnique({
        where: {
          repositoryId_githubEventId: {
            repositoryId,
            githubEventId: event.githubEventId,
          },
        },
      });

      if (existingByGithubId) {
        continue;
      }

      const existingByTimestamp = await this.db.gitHubEvent.findFirst({
        where: {
          repositoryId,
          eventType: event.eventType as GitHubEventType,
          occurredAt: event.occurredAt,
        },
      });

      if (existingByTimestamp) {
        continue;
      }

      const created = await this.db.gitHubEvent.create({
        data: {
          repositoryId,
          githubEventId: event.githubEventId,
          eventType: event.eventType as GitHubEventType,
          payload: event.payload,
          occurredAt: event.occurredAt,
        },
      });

      persisted.push({
        ...created,
        payload: created.payload as Record<string, unknown>,
      });
    }

    return persisted;
  }
}
