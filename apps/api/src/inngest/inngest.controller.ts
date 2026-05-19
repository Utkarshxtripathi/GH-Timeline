import { All, Controller, Inject, Req, Res } from "@nestjs/common";
import { serve } from "inngest/express";
import type { Request, Response } from "express";

import { JobRunLogService } from "../jobs/job-run-log.service";
import { RepositoryCheckService } from "../scheduler/repository-check.service";
import { createInngestFunctions } from "./inngest.functions";
import { inngest } from "./inngest.client";

@Controller("api/inngest")
export class InngestController {
  private readonly handler;

  constructor(
    @Inject(RepositoryCheckService) repositoryCheckService: RepositoryCheckService,
    @Inject(JobRunLogService) jobRunLogService: JobRunLogService,
  ) {
    const functions = createInngestFunctions({
      checkTrackedRepository: (trackedRepositoryId) =>
        repositoryCheckService.checkTrackedRepository(trackedRepositoryId),
      checkAllRepositories: () => repositoryCheckService.checkAllActiveTrackedRepositories(),
      runDailyDigests: () => repositoryCheckService.runDailyDigests(),
      runWeeklyCleanup: async () => jobRunLogService.deleteOlderThan(30),
      retryFailedNotifications: () => repositoryCheckService.retryFailedNotifications(),
    });

    this.handler = serve({
      client: inngest,
      functions,
    });
  }

  @All()
  async handle(@Req() req: Request, @Res() res: Response) {
    return this.handler(req, res);
  }
}
