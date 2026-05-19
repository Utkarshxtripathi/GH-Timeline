import { Module } from "@nestjs/common";

import { JobsModule } from "../jobs/jobs.module";
import { SchedulerModule } from "../scheduler/scheduler.module";
import { InngestController } from "./inngest.controller";

@Module({
  imports: [SchedulerModule, JobsModule],
  controllers: [InngestController],
})
export class InngestModule {}
