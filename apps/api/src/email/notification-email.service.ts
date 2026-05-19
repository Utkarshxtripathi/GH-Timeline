import { Inject, Injectable } from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import {
  NotificationEmailType,
  NotificationStatus,
} from "../generated/prisma/enums";
import {
  renderDailyDigestEmail,
  renderInstantNotificationEmail,
  type DailyDigestTemplateInput,
  type InstantNotificationTemplateInput,
} from "./email-templates";
import { ResendEmailService } from "./resend-email.service";

@Injectable()
export class NotificationEmailService {
  constructor(
    @Inject(DatabaseService) private readonly db: DatabaseService,
    @Inject(ResendEmailService) private readonly resendEmailService: ResendEmailService,
  ) {}

  async hasDuplicateNotification(
    userId: string,
    eventId: string | null,
    emailType: NotificationEmailType,
  ): Promise<boolean> {
    if (!eventId) {
      return false;
    }

    const existing = await this.db.notificationLog.findUnique({
      where: {
        userId_eventId_emailType: {
          userId,
          eventId,
          emailType,
        },
      },
    });

    return existing !== null;
  }

  async sendInstantNotification(input: {
    userId: string;
    userEmail: string;
    repositoryId: string;
    eventId: string;
    template: InstantNotificationTemplateInput;
  }) {
    if (
      await this.hasDuplicateNotification(
        input.userId,
        input.eventId,
        NotificationEmailType.INSTANT,
      )
    ) {
      return { skipped: true as const };
    }

    const rendered = renderInstantNotificationEmail(input.template);

    try {
      await this.resendEmailService.sendEmail({
        to: input.userEmail,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });

      await this.db.notificationLog.create({
        data: {
          userId: input.userId,
          repositoryId: input.repositoryId,
          eventId: input.eventId,
          emailType: NotificationEmailType.INSTANT,
          status: NotificationStatus.SENT,
          sentAt: new Date(),
        },
      });

      return { skipped: false as const, success: true as const };
    } catch (error) {
      const failureReason = error instanceof Error ? error.message : "Unknown email failure";

      await this.db.notificationLog.create({
        data: {
          userId: input.userId,
          repositoryId: input.repositoryId,
          eventId: input.eventId,
          emailType: NotificationEmailType.INSTANT,
          status: NotificationStatus.FAILED,
          failureReason,
        },
      });

      throw error;
    }
  }

  async sendDailyDigest(input: {
    userId: string;
    userEmail: string;
    repositoryId: string;
    template: DailyDigestTemplateInput;
  }) {
    const rendered = renderDailyDigestEmail(input.template);

    try {
      await this.resendEmailService.sendEmail({
        to: input.userEmail,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });

      await this.db.notificationLog.create({
        data: {
          userId: input.userId,
          repositoryId: input.repositoryId,
          emailType: NotificationEmailType.DAILY_DIGEST,
          status: NotificationStatus.SENT,
          sentAt: new Date(),
        },
      });

      return { success: true as const };
    } catch (error) {
      const failureReason = error instanceof Error ? error.message : "Unknown email failure";

      await this.db.notificationLog.create({
        data: {
          userId: input.userId,
          repositoryId: input.repositoryId,
          emailType: NotificationEmailType.DAILY_DIGEST,
          status: NotificationStatus.FAILED,
          failureReason,
        },
      });

      throw error;
    }
  }
}
