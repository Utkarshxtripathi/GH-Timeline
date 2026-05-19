import { BadRequestException } from "@nestjs/common";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DatabaseService } from "../src/database/database.service";
import type { GitHubApiService } from "../src/github/github-api.service";
import type { AuditLogService } from "../src/security/audit-log.service";
import { TrackedRepositoriesService } from "../src/tracked-repositories/tracked-repositories.service";

function createDatabaseMock() {
  return {
    user: {
      findUnique: vi.fn(),
    },
    repository: {
      upsert: vi.fn(),
    },
    trackedRepository: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  } as unknown as DatabaseService;
}

function createGitHubApiMock() {
  return {
    parseRepositoryUrl: vi.fn(),
    doesRepositoryExist: vi.fn(),
    isPublicRepository: vi.fn(),
  } as unknown as GitHubApiService;
}

function createAuditLogMock() {
  return {
    logRepositoryAction: vi.fn(),
  } as unknown as AuditLogService;
}

const baseRepositoryRecord = {
  id: "repo_1",
  owner: "openai",
  name: "openai-node",
  fullName: "openai/openai-node",
  url: "https://github.com/openai/openai-node",
  visibility: "PUBLIC",
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

const baseTrackedRepositoryRecord = {
  id: "tracked_1",
  userId: "user_1",
  repositoryId: "repo_1",
  includeCommits: true,
  includePullRequests: true,
  includeIssues: true,
  includeReleases: true,
  createdAt: new Date("2026-01-02T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  repository: baseRepositoryRecord,
};

describe("TrackedRepositoriesService", () => {
  let databaseMock: DatabaseService;
  let gitHubApiMock: GitHubApiService;
  let auditLogMock: AuditLogService;
  let service: TrackedRepositoriesService;

  beforeEach(() => {
    databaseMock = createDatabaseMock();
    gitHubApiMock = createGitHubApiMock();
    auditLogMock = createAuditLogMock();
    service = new TrackedRepositoriesService(databaseMock, gitHubApiMock, auditLogMock);

    vi.mocked(databaseMock.user.findUnique).mockResolvedValue({
      id: "user_1",
      clerkId: "clerk_1",
    } as never);
  });

  it("adds a tracked repository using GitHub validation and returns selected event filters", async () => {
    vi.mocked(gitHubApiMock.parseRepositoryUrl).mockReturnValue({
      owner: "openai",
      repositoryName: "openai-node",
      fullName: "openai/openai-node",
    } as never);
    vi.mocked(gitHubApiMock.doesRepositoryExist).mockResolvedValue(true as never);
    vi.mocked(gitHubApiMock.isPublicRepository).mockResolvedValue(true as never);
    vi.mocked(databaseMock.repository.upsert).mockResolvedValue(baseRepositoryRecord as never);
    vi.mocked(databaseMock.trackedRepository.findFirst).mockResolvedValue(null as never);
    vi.mocked(databaseMock.trackedRepository.create).mockResolvedValue(
      baseTrackedRepositoryRecord as never,
    );

    const result = await service.addTrackedRepository("clerk_1", {
      repositoryUrl: "https://github.com/openai/openai-node",
    });

    expect(result).toMatchObject({
      id: "tracked_1",
      repository: {
        fullName: "openai/openai-node",
      },
      filters: {
        commits: true,
        pullRequests: true,
        issues: true,
        releases: true,
      },
    });
  });

  it("rejects duplicate tracked repositories for the same user", async () => {
    vi.mocked(gitHubApiMock.parseRepositoryUrl).mockReturnValue({
      owner: "openai",
      repositoryName: "openai-node",
      fullName: "openai/openai-node",
    } as never);
    vi.mocked(gitHubApiMock.doesRepositoryExist).mockResolvedValue(true as never);
    vi.mocked(gitHubApiMock.isPublicRepository).mockResolvedValue(true as never);
    vi.mocked(databaseMock.repository.upsert).mockResolvedValue(baseRepositoryRecord as never);
    vi.mocked(databaseMock.trackedRepository.findFirst).mockResolvedValue({
      id: "tracked_1",
    } as never);

    await expect(
      service.addTrackedRepository("clerk_1", {
        repositoryUrl: "https://github.com/openai/openai-node",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("lists tracked repositories for the authenticated user", async () => {
    vi.mocked(databaseMock.trackedRepository.findMany).mockResolvedValue([
      baseTrackedRepositoryRecord,
    ] as never);

    const result = await service.listTrackedRepositories("clerk_1");

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: "tracked_1",
      repository: {
        fullName: "openai/openai-node",
      },
    });
  });

  it("updates tracked repository event filters", async () => {
    vi.mocked(databaseMock.trackedRepository.findFirst).mockResolvedValue({
      id: "tracked_1",
      userId: "user_1",
    } as never);
    vi.mocked(databaseMock.trackedRepository.update).mockResolvedValue({
      ...baseTrackedRepositoryRecord,
      includeCommits: false,
      includeIssues: false,
      includePullRequests: true,
      includeReleases: true,
      updatedAt: new Date("2026-01-03T00:00:00.000Z"),
    } as never);

    const result = await service.updateTrackedRepositoryFilters("clerk_1", {
      trackedRepositoryId: "tracked_1",
      filters: {
        commits: false,
        issues: false,
        pullRequests: true,
        releases: true,
      },
    });

    expect(result.filters).toEqual({
      commits: false,
      issues: false,
      pullRequests: true,
      releases: true,
    });
  });

  it("removes a tracked repository for the authenticated user", async () => {
    vi.mocked(databaseMock.trackedRepository.findFirst).mockResolvedValue({
      id: "tracked_1",
      userId: "user_1",
    } as never);
    vi.mocked(databaseMock.trackedRepository.delete).mockResolvedValue({
      id: "tracked_1",
    } as never);

    const result = await service.removeTrackedRepository("clerk_1", "tracked_1");

    expect(result).toEqual({
      success: true,
      trackedRepositoryId: "tracked_1",
    });
  });
});
