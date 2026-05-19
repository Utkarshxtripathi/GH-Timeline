import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";

import { ActivityModule } from "./activity/activity.module";
import { AnalyticsModule } from "./analytics/analytics.module";
import { AppController } from "./app.controller";
import { AppConfigModule } from "./config/app-config.module";
import { DatabaseModule } from "./database/database.module";
import { EventsModule } from "./events/events.module";
import { GitHubModule } from "./github/github.module";
import { InngestModule } from "./inngest/inngest.module";
import { JobsModule } from "./jobs/jobs.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { ObservabilityModule } from "./observability/observability.module";
import { RedisModule } from "./redis/redis.module";
import { SchedulerModule } from "./scheduler/scheduler.module";
import { SecurityModule } from "./security/security.module";
import { TrackedRepositoriesModule } from "./tracked-repositories/tracked-repositories.module";
import { UserModule } from "./user/user.module";

@Module({
  imports: [
    AppConfigModule,
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
    DatabaseModule,
    RedisModule,
    ObservabilityModule,
    SecurityModule,
    EventsModule,
    NotificationsModule,
    JobsModule,
    SchedulerModule,
    InngestModule,
    UserModule,
    GitHubModule,
    TrackedRepositoriesModule,
    ActivityModule,
    AnalyticsModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
