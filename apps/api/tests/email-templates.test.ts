import { describe, expect, it } from "vitest";

import {
  renderDailyDigestEmail,
  renderInstantNotificationEmail,
} from "../src/email/email-templates";

describe("email templates", () => {
  it("renders instant notification html and plain text", () => {
    const rendered = renderInstantNotificationEmail({
      recipientName: "Ada",
      repositoryFullName: "openai/openai-node",
      eventType: "PULL_REQUEST",
      title: "Add streaming support",
      url: "https://github.com/openai/openai-node/pull/1",
      occurredAt: "2026-01-01T00:00:00.000Z",
    });

    expect(rendered.subject).toContain("PULL_REQUEST");
    expect(rendered.html).toContain("Ada");
    expect(rendered.text).toContain("openai/openai-node");
  });

  it("renders daily digest html and plain text", () => {
    const rendered = renderDailyDigestEmail({
      recipientName: "Ada",
      windowLabel: "Jan 1, 2026",
      events: [
        {
          repositoryFullName: "openai/openai-node",
          eventType: "COMMIT",
          title: "Fix retry logic",
          url: "https://github.com/openai/openai-node/commit/abc",
          occurredAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    });

    expect(rendered.html).toContain("daily GitHub digest");
    expect(rendered.text).toContain("Fix retry logic");
  });
});
