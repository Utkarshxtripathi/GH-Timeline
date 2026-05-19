import { Inject, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  repositoryNameSchema,
  repositoryOwnerSchema,
  repositoryUrlSchema,
} from "@gh-timeline/shared";

import { StructuredLoggerService } from "../observability/structured-logger.service";
import { GitHubRateLimitError } from "./github-rate-limit.error";
import type {
  GitHubCommitResponse,
  GitHubIssueResponse,
  GitHubPullRequestResponse,
  GitHubReleaseResponse,
  GitHubRepositoryEventResponse,
  GitHubRepositoryResponse,
  GitHubUserResponse,
  ParsedRepositoryIdentifier,
} from "./github.types";

interface RepositoryValidationCacheEntry {
  exists: boolean;
  isPublic: boolean;
  expiresAt: number;
}

@Injectable()
export class GitHubApiService {
  private readonly repositoryValidationCache = new Map<string, RepositoryValidationCacheEntry>();

  constructor(
    @Inject(ConfigService) private readonly configService: ConfigService,
    @Inject(StructuredLoggerService) private readonly logger: StructuredLoggerService,
  ) {}

  parseRepositoryUrl(repositoryUrl: string): ParsedRepositoryIdentifier {
    const validUrl = repositoryUrlSchema.parse(repositoryUrl);
    const parsedUrl = new URL(validUrl);
    const pathSegments = parsedUrl.pathname.split("/").filter(Boolean);
    const [owner, rawRepositoryName] = pathSegments;

    if (!owner || !rawRepositoryName) {
      throw new Error("Expected a GitHub repository URL in the format https://github.com/owner/repo.");
    }

    const repositoryName = rawRepositoryName.replace(/\.git$/i, "");

    return {
      owner: repositoryOwnerSchema.parse(owner),
      repositoryName: repositoryNameSchema.parse(repositoryName),
      fullName: `${owner}/${repositoryName}`,
    };
  }

  async doesUsernameExist(username: string): Promise<boolean> {
    const validUsername = repositoryOwnerSchema.parse(username);
    const user = await this.requestJsonOrNull<GitHubUserResponse>(
      `/users/${encodeURIComponent(validUsername)}`,
    );

    return user !== null;
  }

  async doesRepositoryExist(owner: string, repositoryName: string): Promise<boolean> {
    const validation = await this.getRepositoryValidation(owner, repositoryName);
    return validation.exists;
  }

  async isPublicRepository(owner: string, repositoryName: string): Promise<boolean> {
    const validation = await this.getRepositoryValidation(owner, repositoryName);
    return validation.exists && validation.isPublic;
  }

  private async getRepositoryValidation(owner: string, repositoryName: string) {
    const cacheKey = `${owner}/${repositoryName}`;
    const cached = this.repositoryValidationCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached;
    }

    const repository = await this.getRepository(owner, repositoryName);
    const entry = {
      exists: repository !== null,
      isPublic: repository?.private === false,
      expiresAt: Date.now() + 5 * 60 * 1000,
    };
    this.repositoryValidationCache.set(cacheKey, entry);
    return entry;
  }

  async fetchRepositoryEvents(
    owner: string,
    repositoryName: string,
  ): Promise<GitHubRepositoryEventResponse[]> {
    const { owner: validOwner, repositoryName: validRepositoryName } = this.validateRepositoryInput(
      owner,
      repositoryName,
    );

    return this.requestJson<GitHubRepositoryEventResponse[]>(
      `/repos/${encodeURIComponent(validOwner)}/${encodeURIComponent(validRepositoryName)}/events`,
    );
  }

  async fetchCommits(owner: string, repositoryName: string): Promise<GitHubCommitResponse[]> {
    const { owner: validOwner, repositoryName: validRepositoryName } = this.validateRepositoryInput(
      owner,
      repositoryName,
    );

    return this.requestJson<GitHubCommitResponse[]>(
      `/repos/${encodeURIComponent(validOwner)}/${encodeURIComponent(validRepositoryName)}/commits`,
    );
  }

  async fetchPullRequests(
    owner: string,
    repositoryName: string,
  ): Promise<GitHubPullRequestResponse[]> {
    const { owner: validOwner, repositoryName: validRepositoryName } = this.validateRepositoryInput(
      owner,
      repositoryName,
    );

    return this.requestJson<GitHubPullRequestResponse[]>(
      `/repos/${encodeURIComponent(validOwner)}/${encodeURIComponent(validRepositoryName)}/pulls?state=all`,
    );
  }

  async fetchIssues(owner: string, repositoryName: string): Promise<GitHubIssueResponse[]> {
    const { owner: validOwner, repositoryName: validRepositoryName } = this.validateRepositoryInput(
      owner,
      repositoryName,
    );
    const issues = await this.requestJson<GitHubIssueResponse[]>(
      `/repos/${encodeURIComponent(validOwner)}/${encodeURIComponent(validRepositoryName)}/issues?state=all`,
    );

    return issues.filter((issue) => issue.pull_request === undefined);
  }

  async fetchReleases(owner: string, repositoryName: string): Promise<GitHubReleaseResponse[]> {
    const { owner: validOwner, repositoryName: validRepositoryName } = this.validateRepositoryInput(
      owner,
      repositoryName,
    );

    return this.requestJson<GitHubReleaseResponse[]>(
      `/repos/${encodeURIComponent(validOwner)}/${encodeURIComponent(validRepositoryName)}/releases`,
    );
  }

  private async getRepository(
    owner: string,
    repositoryName: string,
  ): Promise<GitHubRepositoryResponse | null> {
    const { owner: validOwner, repositoryName: validRepositoryName } = this.validateRepositoryInput(
      owner,
      repositoryName,
    );

    return this.requestJsonOrNull<GitHubRepositoryResponse>(
      `/repos/${encodeURIComponent(validOwner)}/${encodeURIComponent(validRepositoryName)}`,
    );
  }

  private validateRepositoryInput(owner: string, repositoryName: string): ParsedRepositoryIdentifier {
    const validOwner = repositoryOwnerSchema.parse(owner);
    const validRepositoryName = repositoryNameSchema.parse(repositoryName);

    return {
      owner: validOwner,
      repositoryName: validRepositoryName,
      fullName: `${validOwner}/${validRepositoryName}`,
    };
  }

  private createHeaders(): HeadersInit {
    const token = this.configService.getOrThrow<string>("GITHUB_TOKEN");

    return {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
    };
  }

  private getBaseUrl(): string {
    return this.configService.get<string>("GITHUB_API_BASE_URL") ?? "https://api.github.com";
  }

  private async requestJson<T>(path: string): Promise<T> {
    const response = await this.request(path);
    return (await response.json()) as T;
  }

  private async requestJsonOrNull<T>(path: string): Promise<T | null> {
    const response = await this.request(path);

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      await this.handleErrorResponse(response, path);
    }

    return (await response.json()) as T;
  }

  private async request(path: string): Promise<Response> {
    const url = `${this.getBaseUrl()}${path}`;
    const response = await fetch(url, {
      headers: this.createHeaders(),
    });

    this.logger.logGitHubRequest({
      path,
      status: response.status,
      remaining: response.headers.get("x-ratelimit-remaining"),
    });

    if (response.status === 403 || response.status === 429) {
      const remaining = response.headers.get("x-ratelimit-remaining");
      if (remaining === "0") {
        const retryAfter = Number(response.headers.get("retry-after") ?? "60");
        throw new GitHubRateLimitError(undefined, retryAfter);
      }
    }

    if (!response.ok && response.status !== 404) {
      await this.handleErrorResponse(response, path);
    }

    return response;
  }

  private async handleErrorResponse(response: Response, path: string): Promise<never> {
    if (response.status === 403 || response.status === 429) {
      const retryAfter = Number(response.headers.get("retry-after") ?? "60");
      throw new GitHubRateLimitError(undefined, retryAfter);
    }

    throw new Error(`GitHub API request failed (${response.status}) for ${path}`);
  }
}
