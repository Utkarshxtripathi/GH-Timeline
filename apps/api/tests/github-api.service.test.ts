import type { ConfigService } from "@nestjs/config";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GitHubApiService } from "../src/github/github-api.service";
import type { StructuredLoggerService } from "../src/observability/structured-logger.service";

function createConfigService(): ConfigService {
  return {
    get: (key: string) => {
      if (key === "GITHUB_API_BASE_URL") {
        return "https://api.github.test";
      }

      return undefined;
    },
    getOrThrow: (key: string) => {
      if (key === "GITHUB_TOKEN") {
        return "test-token";
      }

      throw new Error(`Missing config key: ${key}`);
    },
  } as unknown as ConfigService;
}

function createLoggerMock(): StructuredLoggerService {
  return {
    logGitHubRequest: vi.fn(),
    logEmailSend: vi.fn(),
    logScheduledJob: vi.fn(),
  } as unknown as StructuredLoggerService;
}

describe("GitHubApiService", () => {
  let service: GitHubApiService;

  beforeEach(() => {
    vi.restoreAllMocks();
    service = new GitHubApiService(createConfigService(), createLoggerMock());
  });

  it("parses valid GitHub repository URLs into owner/repo identifiers", () => {
    expect(service.parseRepositoryUrl("https://github.com/openai/openai-node")).toEqual({
      owner: "openai",
      repositoryName: "openai-node",
      fullName: "openai/openai-node",
    });

    expect(service.parseRepositoryUrl("https://github.com/openai/openai-node.git")).toEqual({
      owner: "openai",
      repositoryName: "openai-node",
      fullName: "openai/openai-node",
    });
  });

  it("rejects invalid GitHub repository URLs", () => {
    expect(() => service.parseRepositoryUrl("https://gitlab.com/openai/openai-node")).toThrow();
    expect(() => service.parseRepositoryUrl("https://github.com/openai")).toThrow();
  });

  it("validates username existence using mocked GitHub responses", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 1, login: "openai" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(service.doesUsernameExist("openai")).resolves.toBe(true);
    await expect(service.doesUsernameExist("missing-user")).resolves.toBe(false);

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.github.test/users/openai",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-token",
        }),
      }),
    );
  });

  it("validates repository existence and public accessibility with mocked responses", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 1, private: false }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 2, private: false }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 3, private: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(service.doesRepositoryExist("openai", "openai-node")).resolves.toBe(true);
    await expect(service.doesRepositoryExist("openai", "missing-repo")).resolves.toBe(false);
    await expect(service.isPublicRepository("openai", "public-repo")).resolves.toBe(true);
    await expect(service.isPublicRepository("openai", "private-repo")).resolves.toBe(false);
  });
});
