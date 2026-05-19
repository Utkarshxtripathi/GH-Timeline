import { Inject, Injectable, NotFoundException } from "@nestjs/common";

import { DatabaseService } from "../database/database.service";

@Injectable()
export class AnalyticsService {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}

  async getSummary(clerkId: string) {
    const user = await this.db.user.findUnique({ where: { clerkId } });
    if (!user) {
      throw new NotFoundException("User not found.");
    }

    const [repositoryCount, notificationCount, recentJobs] = await Promise.all([
      this.db.trackedRepository.count({ where: { userId: user.id } }),
      this.db.notificationLog.count({ where: { userId: user.id } }),
      this.db.jobRunLog.findMany({
        orderBy: { startedAt: "desc" },
        take: 20,
      }),
    ]);

    const succeeded = recentJobs.filter((job) => job.status === "SUCCEEDED").length;
    const cronSuccessRate =
      recentJobs.length === 0 ? 100 : Math.round((succeeded / recentJobs.length) * 100);

    return {
      repositoryCount,
      notificationCount,
      cronSuccessRate,
    };
  }
}
