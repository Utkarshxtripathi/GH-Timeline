import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module";
import { NotificationEmailService } from "./notification-email.service";
import { ResendEmailService } from "./resend-email.service";

@Module({
  imports: [DatabaseModule],
  providers: [ResendEmailService, NotificationEmailService],
  exports: [ResendEmailService, NotificationEmailService],
})
export class EmailModule {}
