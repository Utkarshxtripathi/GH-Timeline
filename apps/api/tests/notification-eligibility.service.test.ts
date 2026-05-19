import { describe, expect, it } from "vitest";

import { NotificationEligibilityService } from "../src/notifications/notification-eligibility.service";

const filters = {
  includeCommits: true,
  includePullRequests: true,
  includeIssues: true,
  includeReleases: false,
};

describe("NotificationEligibilityService", () => {
  const service = new NotificationEligibilityService();

  it("filters events by user-selected event types", () => {
    expect(
      service.isEligibleForUser(filters, {
        githubEventId: "1",
        eventType: "RELEASE",
        occurredAt: new Date(),
        payload: {},
      }),
    ).toBe(false);

    expect(
      service.isEligibleForUser(filters, {
        githubEventId: "2",
        eventType: "COMMIT",
        occurredAt: new Date(),
        payload: {},
      }),
    ).toBe(true);
  });

  it("marks important pull request events as instant notifications", () => {
    expect(
      service.isInstantNotification({
        githubEventId: "1",
        eventType: "PULL_REQUEST",
        occurredAt: new Date(),
        payload: { state: "open" },
      }),
    ).toBe(true);
  });

  it("marks critical issue events as instant notifications", () => {
    expect(
      service.isInstantNotification({
        githubEventId: "1",
        eventType: "ISSUE",
        occurredAt: new Date(),
        payload: { state: "open", title: "Critical outage in production" },
      }),
    ).toBe(true);
  });

  it("marks non-instant filtered events as daily digest eligible", () => {
    expect(
      service.isDailyDigestEligible(filters, {
        githubEventId: "1",
        eventType: "COMMIT",
        occurredAt: new Date(),
        payload: { message: "daily commit" },
      }),
    ).toBe(true);
  });
});
