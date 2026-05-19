import { Controller, Get, Inject, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";

import { ClerkAuthGuard } from "../auth/clerk-auth.guard";
import { ActivityService } from "./activity.service";

interface AuthenticatedRequest extends Request {
  user: { sub: string };
}

@Controller()
@UseGuards(ClerkAuthGuard)
export class ActivityController {
  constructor(@Inject(ActivityService) private readonly activityService: ActivityService) {}

  @Get("activity")
  listActivity(@Req() req: AuthenticatedRequest) {
    return this.activityService.listRecentActivity(req.user.sub);
  }

  @Get("notifications")
  listNotifications(@Req() req: AuthenticatedRequest) {
    return this.activityService.listNotificationLogs(req.user.sub);
  }

  @Get("emails")
  listEmails(@Req() req: AuthenticatedRequest) {
    return this.activityService.listEmailHistory(req.user.sub);
  }
}
