import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { AddTrackedRepositoryInput, UpdateTrackedEventFiltersInput } from "@gh-timeline/shared";

import { DatabaseService } from "../database/database.service";
import { RepositoryVisibility } from "../generated/prisma/enums";
import { GitHubApiService } from "../github/github-api.service";
import { GitHubRateLimitError } from "../github/github-rate-limit.error";
import { AuditLogService } from "../security/audit-log.service";

interface TrackedRepositoryWithRepository {
  id: string;
  userId: string;
  repositoryId: string;
  includeCommits: boolean;
  includePullRequests: boolean;
  includeIssues: boolean;
  includeReleases: boolean;
  createdAt: Date;
  updatedAt: Date;
  repository: {
    id: string;
    owner: string;
    name: string;
    fullName: string;
    url: string;
    visibility: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  };
}

@Injectable()
export class TrackedRepositoriesService {
  constructor(
    @Inject(DatabaseService) private readonly db: DatabaseService,
    @Inject(GitHubApiService) private readonly gitHubApiService: GitHubApiService,
    @Inject(AuditLogService) private readonly auditLogService: AuditLogService,
  ) {}

  async addTrackedRepository(clerkId: string, input: AddTrackedRepositoryInput) {
    const user = await this.requireUser(clerkId);
    const parsedRepository = this.gitHubApiService.parseRepositoryUrl(input.repositoryUrl);
    try {
      const repositoryExists = await this.gitHubApiService.doesRepositoryExist(
        parsedRepository.owner,
        parsedRepository.repositoryName,
      );

      if (!repositoryExists) {
        throw new BadRequestException("Repository does not exist on GitHub.");
      }

      const isPublicRepository = await this.gitHubApiService.isPublicRepository(
        parsedRepository.owner,
        parsedRepository.repositoryName,
      );

      if (!isPublicRepository) {
        throw new BadRequestException("Only public repositories are supported.");
      }
    } catch (error) {
      if (error instanceof GitHubRateLimitError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }

    const repository = await this.db.repository.upsert({
      where: {
        fullName: parsedRepository.fullName,
      },
      update: {
        owner: parsedRepository.owner,
        name: parsedRepository.repositoryName,
        url: input.repositoryUrl,
        visibility: RepositoryVisibility.PUBLIC,
        isActive: true,
      },
      create: {
        owner: parsedRepository.owner,
        name: parsedRepository.repositoryName,
        fullName: parsedRepository.fullName,
        url: input.repositoryUrl,
        visibility: RepositoryVisibility.PUBLIC,
        isActive: true,
      },
    });

    const existingTrackedRepository = await this.db.trackedRepository.findFirst({
      where: {
        userId: user.id,
        repositoryId: repository.id,
      },
    });

    if (existingTrackedRepository) {
      throw new BadRequestException("Repository is already tracked for this user.");
    }

    const trackedRepository = await this.db.trackedRepository.create({
      data: {
        userId: user.id,
        repositoryId: repository.id,
      },
      include: {
        repository: true,
      },
    });

    this.auditLogService.logRepositoryAction("add", {
      userId: user.id,
      trackedRepositoryId: trackedRepository.id,
      repositoryFullName: repository.fullName,
    });

    return this.mapTrackedRepository(trackedRepository);
  }

  async listTrackedRepositories(clerkId: string) {
    const user = await this.requireUser(clerkId);
    const trackedRepositories = await this.db.trackedRepository.findMany({
      where: {
        userId: user.id,
      },
      include: {
        repository: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return trackedRepositories.map((trackedRepository) => this.mapTrackedRepository(trackedRepository));
  }

  async updateTrackedRepositoryFilters(
    clerkId: string,
    input: UpdateTrackedEventFiltersInput,
  ) {
    const user = await this.requireUser(clerkId);
    await this.requireOwnedTrackedRepository(user.id, input.trackedRepositoryId);

    const trackedRepository = await this.db.trackedRepository.update({
      where: {
        id: input.trackedRepositoryId,
      },
      data: {
        includeCommits: input.filters.commits,
        includePullRequests: input.filters.pullRequests,
        includeIssues: input.filters.issues,
        includeReleases: input.filters.releases,
      },
      include: {
        repository: true,
      },
    });

    this.auditLogService.logRepositoryAction("update", {
      userId: user.id,
      trackedRepositoryId: trackedRepository.id,
    });

    return this.mapTrackedRepository(trackedRepository);
  }

  async removeTrackedRepository(clerkId: string, trackedRepositoryId: string) {
    const user = await this.requireUser(clerkId);
    await this.requireOwnedTrackedRepository(user.id, trackedRepositoryId);

    await this.db.trackedRepository.delete({
      where: {
        id: trackedRepositoryId,
      },
    });

    this.auditLogService.logRepositoryAction("remove", {
      userId: user.id,
      trackedRepositoryId,
    });

    return {
      success: true,
      trackedRepositoryId,
    };
  }

  private async requireUser(clerkId: string) {
    const user = await this.db.user.findUnique({
      where: {
        clerkId,
      },
    });

    if (!user) {
      throw new NotFoundException("User not found. Sync user before tracking repositories.");
    }

    return user;
  }

  private async requireOwnedTrackedRepository(userId: string, trackedRepositoryId: string) {
    const trackedRepository = await this.db.trackedRepository.findFirst({
      where: {
        id: trackedRepositoryId,
        userId,
      },
    });

    if (!trackedRepository) {
      throw new NotFoundException("Tracked repository not found for this user.");
    }

    return trackedRepository;
  }

  private mapTrackedRepository(trackedRepository: TrackedRepositoryWithRepository) {
    return {
      id: trackedRepository.id,
      repository: {
        id: trackedRepository.repository.id,
        owner: trackedRepository.repository.owner,
        name: trackedRepository.repository.name,
        fullName: trackedRepository.repository.fullName,
        url: trackedRepository.repository.url,
      },
      filters: {
        commits: trackedRepository.includeCommits,
        pullRequests: trackedRepository.includePullRequests,
        issues: trackedRepository.includeIssues,
        releases: trackedRepository.includeReleases,
      },
      createdAt: trackedRepository.createdAt,
      updatedAt: trackedRepository.updatedAt,
    };
  }
}
