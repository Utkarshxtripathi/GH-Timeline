import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module";
import { EmailModule } from "../email/email.module";
import { ObservabilityModule } from "../observability/observability.module";
import { RedisModule } from "../redis/redis.module";
import { EmailQueueService } from "./email.queue";
import { EmailWorkerService } from "./email.worker";
import { JobRunLogService } from "./job-run-log.service";

@Module({
  imports: [DatabaseModule, RedisModule, EmailModule, ObservabilityModule],
  providers: [JobRunLogService, EmailQueueService, EmailWorkerService],
  exports: [JobRunLogService, EmailQueueService],
})
export class JobsModule {}
