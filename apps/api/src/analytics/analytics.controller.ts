import { Controller, Get, Inject, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";

import { ClerkAuthGuard } from "../auth/clerk-auth.guard";
import { AnalyticsService } from "./analytics.service";

interface AuthenticatedRequest extends Request {
  user: { sub: string };
}

@Controller("analytics")
@UseGuards(ClerkAuthGuard)
export class AnalyticsController {
  constructor(@Inject(AnalyticsService) private readonly analyticsService: AnalyticsService) {}

  @Get()
  getSummary(@Req() req: AuthenticatedRequest) {
    return this.analyticsService.getSummary(req.user.sub);
  }
}
