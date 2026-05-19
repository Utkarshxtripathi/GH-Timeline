import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { Queue } from "bullmq";

import { RedisService } from "../redis/redis.service";

export const EMAIL_QUEUE_NAME = "gh-timeline-email";

export interface EmailQueueJobData {
  type: "instant" | "daily_digest";
  userId: string;
  userEmail: string;
  repositoryId: string;
  eventId?: string;
  template:
    | {
        kind: "instant";
        recipientName: string;
        repositoryFullName: string;
        eventType: string;
        title: string;
        url: string;
        occurredAt: string;
      }
    | {
        kind: "daily_digest";
        recipientName: string;
        windowLabel: string;
        events: Array<{
          repositoryFullName: string;
          eventType: string;
          title: string;
          url: string;
          occurredAt: string;
        }>;
      };
}

@Injectable()
export class EmailQueueService implements OnModuleInit, OnModuleDestroy {
  private queue!: Queue<EmailQueueJobData>;

  constructor(@Inject(RedisService) private readonly redisService: RedisService) {}

  onModuleInit() {
    this.queue = new Queue<EmailQueueJobData>(EMAIL_QUEUE_NAME, {
      connection: this.redisService.connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    });
  }

  async onModuleDestroy() {
    await this.queue.close();
  }

  getQueue() {
    return this.queue;
  }

  async enqueueEmail(data: EmailQueueJobData) {
    return this.queue.add(data.type, data);
  }
}
