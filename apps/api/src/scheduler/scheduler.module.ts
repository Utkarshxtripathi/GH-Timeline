import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module";
import { EventsModule } from "../events/events.module";
import { GitHubModule } from "../github/github.module";
import { JobsModule } from "../jobs/jobs.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { ObservabilityModule } from "../observability/observability.module";
import { RepositoryCheckService } from "./repository-check.service";

@Module({
  imports: [
    DatabaseModule,
    GitHubModule,
    EventsModule,
    NotificationsModule,
    JobsModule,
    ObservabilityModule,
  ],
  providers: [RepositoryCheckService],
  exports: [RepositoryCheckService],
})
export class SchedulerModule {}
