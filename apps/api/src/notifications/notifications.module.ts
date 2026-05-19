import { Module } from "@nestjs/common";

import { NotificationEligibilityService } from "./notification-eligibility.service";

@Module({
  providers: [NotificationEligibilityService],
  exports: [NotificationEligibilityService],
})
export class NotificationsModule {}
