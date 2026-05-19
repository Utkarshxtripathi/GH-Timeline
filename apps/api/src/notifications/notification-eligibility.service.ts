import { Injectable } from "@nestjs/common";

import type { GitHubEventType } from "../generated/prisma/enums";
import type { NormalizedGitHubEvent } from "../github/github.types";

export interface TrackedRepositoryFilters {
  includeCommits: boolean;
  includePullRequests: boolean;
  includeIssues: boolean;
  includeReleases: boolean;
}

const CRITICAL_ISSUE_KEYWORDS = ["critical", "urgent", "severity", "production", "outage"];

@Injectable()
export class NotificationEligibilityService {
  matchesUserFilters(filters: TrackedRepositoryFilters, eventType: GitHubEventType): boolean {
    switch (eventType) {
      case "COMMIT":
        return filters.includeCommits;
      case "PULL_REQUEST":
        return filters.includePullRequests;
      case "ISSUE":
        return filters.includeIssues;
      case "RELEASE":
        return filters.includeReleases;
      default:
        return false;
    }
  }

  isEligibleForUser(filters: TrackedRepositoryFilters, event: NormalizedGitHubEvent): boolean {
    return this.matchesUserFilters(filters, event.eventType as GitHubEventType);
  }

  isInstantNotification(event: NormalizedGitHubEvent): boolean {
    const payload = event.payload as Record<string, unknown>;

    if (event.eventType === "PULL_REQUEST") {
      const state = String(payload.state ?? "").toLowerCase();
      return state === "open" || state === "closed";
    }

    if (event.eventType === "ISSUE") {
      const state = String(payload.state ?? "").toLowerCase();
      if (state !== "open") {
        return false;
      }

      const title = String(payload.title ?? "").toLowerCase();
      return CRITICAL_ISSUE_KEYWORDS.some((keyword) => title.includes(keyword));
    }

    return false;
  }

  isDailyDigestEligible(
    filters: TrackedRepositoryFilters,
    event: NormalizedGitHubEvent,
  ): boolean {
    if (!this.isEligibleForUser(filters, event)) {
      return false;
    }

    if (this.isInstantNotification(event)) {
      return false;
    }

    return ["COMMIT", "PULL_REQUEST", "ISSUE", "RELEASE"].includes(event.eventType);
  }
}
