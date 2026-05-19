import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DatabaseService } from "../src/database/database.service";
import { NotificationEmailService } from "../src/email/notification-email.service";
import type { ResendEmailService } from "../src/email/resend-email.service";

function createDatabaseMock() {
  return {
    notificationLog: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  } as unknown as DatabaseService;
}

function createResendMock() {
  return {
    sendEmail: vi.fn(),
  } as unknown as ResendEmailService;
}

describe("NotificationEmailService", () => {
  let databaseMock: DatabaseService;
  let resendMock: ResendEmailService;
  let service: NotificationEmailService;

  beforeEach(() => {
    databaseMock = createDatabaseMock();
    resendMock = createResendMock();
    service = new NotificationEmailService(databaseMock, resendMock);
  });

  it("records successful notification logging", async () => {
    vi.mocked(databaseMock.notificationLog.findUnique).mockResolvedValue(null as never);
    vi.mocked(resendMock.sendEmail).mockResolvedValue({ id: "email_1" } as never);

    await service.sendInstantNotification({
      userId: "user_1",
      userEmail: "ada@example.com",
      repositoryId: "repo_1",
      eventId: "event_1",
      template: {
        recipientName: "Ada",
        repositoryFullName: "openai/openai-node",
        eventType: "PULL_REQUEST",
        title: "Important PR",
        url: "https://github.com/openai/openai-node/pull/1",
        occurredAt: "2026-01-01T00:00:00.000Z",
      },
    });

    expect(databaseMock.notificationLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "SENT",
        }),
      }),
    );
  });

  it("records failed notification logging", async () => {
    vi.mocked(databaseMock.notificationLog.findUnique).mockResolvedValue(null as never);
    vi.mocked(resendMock.sendEmail).mockRejectedValue(new Error("delivery failed") as never);

    await expect(
      service.sendInstantNotification({
        userId: "user_1",
        userEmail: "ada@example.com",
        repositoryId: "repo_1",
        eventId: "event_1",
        template: {
          recipientName: "Ada",
          repositoryFullName: "openai/openai-node",
          eventType: "PULL_REQUEST",
          title: "Important PR",
          url: "https://github.com/openai/openai-node/pull/1",
          occurredAt: "2026-01-01T00:00:00.000Z",
        },
      }),
    ).rejects.toThrow("delivery failed");

    expect(databaseMock.notificationLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "FAILED",
          failureReason: "delivery failed",
        }),
      }),
    );
  });
});
