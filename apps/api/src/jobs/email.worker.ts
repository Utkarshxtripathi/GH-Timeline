import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { Worker } from "bullmq";

import { NotificationEmailService } from "../email/notification-email.service";
import { RedisService } from "../redis/redis.service";
import { StructuredLoggerService } from "../observability/structured-logger.service";
import { EMAIL_QUEUE_NAME, type EmailQueueJobData } from "./email.queue";
import { JobRunLogService } from "./job-run-log.service";

@Injectable()
export class EmailWorkerService implements OnModuleInit, OnModuleDestroy {
  private worker!: Worker<EmailQueueJobData>;

  constructor(
    @Inject(RedisService) private readonly redisService: RedisService,
    @Inject(NotificationEmailService)
    private readonly notificationEmailService: NotificationEmailService,
    @Inject(JobRunLogService) private readonly jobRunLogService: JobRunLogService,
    @Inject(StructuredLoggerService) private readonly logger: StructuredLoggerService,
  ) {}

  onModuleInit() {
    this.worker = new Worker<EmailQueueJobData>(
      EMAIL_QUEUE_NAME,
      async (job) => {
        const startedAt = new Date();
        const run = await this.jobRunLogService.start(`email-worker:${job.data.type}`);

        try {
          if (job.data.type === "instant" && job.data.template.kind === "instant") {
            if (!job.data.eventId) {
              throw new Error("Instant email jobs require an eventId.");
            }

            await this.notificationEmailService.sendInstantNotification({
              userId: job.data.userId,
              userEmail: job.data.userEmail,
              repositoryId: job.data.repositoryId,
              eventId: job.data.eventId,
              template: {
                recipientName: job.data.template.recipientName,
                repositoryFullName: job.data.template.repositoryFullName,
                eventType: job.data.template.eventType,
                title: job.data.template.title,
                url: job.data.template.url,
                occurredAt: job.data.template.occurredAt,
              },
            });
          }

          if (job.data.type === "daily_digest" && job.data.template.kind === "daily_digest") {
            await this.notificationEmailService.sendDailyDigest({
              userId: job.data.userId,
              userEmail: job.data.userEmail,
              repositoryId: job.data.repositoryId,
              template: {
                recipientName: job.data.template.recipientName,
                windowLabel: job.data.template.windowLabel,
                events: job.data.template.events,
              },
            });
          }

          await this.jobRunLogService.succeed(run.id, startedAt);
          this.logger.logEmailSend({
            type: job.data.type,
            userId: job.data.userId,
            status: "succeeded",
          });
        } catch (error) {
          await this.jobRunLogService.fail(run.id, startedAt, {
            message: error instanceof Error ? error.message : "Unknown worker failure",
          });
          this.logger.logEmailSend({
            type: job.data.type,
            userId: job.data.userId,
            status: "failed",
          });
          throw error;
        }
      },
      {
        connection: this.redisService.connection,
      },
    );
  }

  async onModuleDestroy() {
    await this.worker.close();
  }
}
