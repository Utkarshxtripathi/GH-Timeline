import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DatabaseService } from "../src/database/database.service";
import { EventPersistenceService } from "../src/events/event-persistence.service";

function createDatabaseMock() {
  return {
    gitHubEvent: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  } as unknown as DatabaseService;
}

describe("EventPersistenceService", () => {
  let databaseMock: DatabaseService;
  let service: EventPersistenceService;

  beforeEach(() => {
    databaseMock = createDatabaseMock();
    service = new EventPersistenceService(databaseMock);
  });

  it("stores only unseen GitHub events", async () => {
    vi.mocked(databaseMock.gitHubEvent.findUnique).mockResolvedValue(null as never);
    vi.mocked(databaseMock.gitHubEvent.findFirst).mockResolvedValue(null as never);
    vi.mocked(databaseMock.gitHubEvent.create).mockResolvedValue({
      id: "event_1",
      githubEventId: "abc",
      repositoryId: "repo_1",
      eventType: "COMMIT",
      payload: {},
      occurredAt: new Date("2026-01-01T00:00:00.000Z"),
      createdAt: new Date(),
      updatedAt: new Date(),
    } as never);

    const result = await service.persistUnseenEvents("repo_1", [
      {
        githubEventId: "abc",
        eventType: "COMMIT",
        occurredAt: new Date("2026-01-01T00:00:00.000Z"),
        payload: { message: "hello" },
      },
    ]);

    expect(result).toHaveLength(1);
    expect(databaseMock.gitHubEvent.create).toHaveBeenCalledOnce();
  });

  it("prevents duplicates by GitHub event ID", async () => {
    vi.mocked(databaseMock.gitHubEvent.findUnique).mockResolvedValue({ id: "existing" } as never);

    const result = await service.persistUnseenEvents("repo_1", [
      {
        githubEventId: "abc",
        eventType: "COMMIT",
        occurredAt: new Date("2026-01-01T00:00:00.000Z"),
        payload: {},
      },
    ]);

    expect(result).toHaveLength(0);
    expect(databaseMock.gitHubEvent.create).not.toHaveBeenCalled();
  });

  it("prevents duplicates by repository, event type, and occurred timestamp", async () => {
    vi.mocked(databaseMock.gitHubEvent.findUnique).mockResolvedValue(null as never);
    vi.mocked(databaseMock.gitHubEvent.findFirst).mockResolvedValue({ id: "existing" } as never);

    const result = await service.persistUnseenEvents("repo_1", [
      {
        githubEventId: "abc",
        eventType: "COMMIT",
        occurredAt: new Date("2026-01-01T00:00:00.000Z"),
        payload: {},
      },
    ]);

    expect(result).toHaveLength(0);
  });
});
