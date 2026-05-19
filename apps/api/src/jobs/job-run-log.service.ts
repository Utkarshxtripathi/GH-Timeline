import { Inject, Injectable } from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { JobRunStatus } from "../generated/prisma/enums";

@Injectable()
export class JobRunLogService {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}

  async start(jobName: string) {
    return this.db.jobRunLog.create({
      data: {
        jobName,
        status: JobRunStatus.STARTED,
      },
    });
  }

  async succeed(jobRunId: string, startedAt: Date) {
    const finishedAt = new Date();
    return this.db.jobRunLog.update({
      where: { id: jobRunId },
      data: {
        status: JobRunStatus.SUCCEEDED,
        finishedAt,
        durationMs: finishedAt.getTime() - startedAt.getTime(),
      },
    });
  }

  async fail(jobRunId: string, startedAt: Date, failureDetails: Record<string, unknown>) {
    const finishedAt = new Date();
    return this.db.jobRunLog.update({
      where: { id: jobRunId },
      data: {
        status: JobRunStatus.FAILED,
        finishedAt,
        durationMs: finishedAt.getTime() - startedAt.getTime(),
        failureDetails: failureDetails as object,
      },
    });
  }

  async deleteOlderThan(days: number) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    return this.db.jobRunLog.deleteMany({
      where: {
        startedAt: {
          lt: cutoff,
        },
      },
    });
  }
}
